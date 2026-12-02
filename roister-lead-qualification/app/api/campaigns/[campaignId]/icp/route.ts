import "pdf-parse/worker";
import { PDFParse } from "pdf-parse";

import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { campaigns, campaignFiles } from "@/lib/db/schema";

// export const runtime = "nodejs";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ campaignId: string }> }
) {
  const { campaignId } = await params;
  let parser: PDFParse | null = null;

  try {
    // 1. Validate campaign
    const [campaign] = await db
      .select({ id: campaigns.id })
      .from(campaigns)
      .where(eq(campaigns.id, campaignId))
      .limit(1);

    if (!campaign) {
      return NextResponse.json(
        { success: false, message: "Campaign not found." },
        { status: 404 }
      );
    }

    // 2. Get uploaded PDF
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, message: "Please upload a PDF using the 'file' field." },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json(
        { success: false, message: "Only PDF files are supported." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, message: "PDF must be non-empty and no larger than 10 MB." },
        { status: 400 }
      );
    }

    // 3. Prevent accidental replacement of an existing ICP
    const [existingIcp] = await db
      .select({ id: campaignFiles.id })
      .from(campaignFiles)
      .where(
        and(
          eq(campaignFiles.campaignId, campaignId),
          eq(campaignFiles.fileType, "icp_pdf")
        )
      )
      .limit(1);

    if (existingIcp) {
      return NextResponse.json(
        {
          success: false,
          message: "An ICP PDF already exists for this campaign.",
        },
        { status: 409 }
      );
    }

    // 4. Read and validate PDF signature
    const buffer = Buffer.from(await file.arrayBuffer());

    const pdfSignature = buffer.subarray(0, 5).toString("ascii");

    if (pdfSignature !== "%PDF-") {
      return NextResponse.json(
        { success: false, message: "The uploaded file is not a valid PDF." },
        { status: 400 }
      );
    }

    // 5. Extract text using pdf-parse v2
    parser = new PDFParse({ data: buffer });

    const result = await parser.getText();
    const extractedText = result.text.trim();

    if (!extractedText) {
      return NextResponse.json(
        {
          success: false,
          message:
            "No readable text was found in this PDF. It may be a scanned document requiring OCR.",
        },
        { status: 422 }
      );
    }

    // 6. Save ICP file metadata and extracted text
    const [savedFile] = await db
      .insert(campaignFiles)
      .values({
        campaignId,
        fileType: "icp_pdf",
        originalFileName: file.name,
        mimeType: file.type || "application/pdf",
        fileSizeBytes: file.size,
        storageKey: null,
        extractedText,
      })
      .returning({
        id: campaignFiles.id,
        originalFileName: campaignFiles.originalFileName,
        fileSizeBytes: campaignFiles.fileSizeBytes,
        uploadedAt: campaignFiles.uploadedAt,
      });

    return NextResponse.json(
      {
        success: true,
        message: "ICP PDF uploaded and text extracted successfully.",
        data: {
          ...savedFile,
          totalPages: result.total,
          extractedCharacters: extractedText.length,
          preview: extractedText.slice(0, 500),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("ICP PDF upload error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to upload or extract ICP PDF.",
      },
      { status: 500 }
    );
  } finally {
    if (parser) {
      await parser.destroy();
    }
  }
}
