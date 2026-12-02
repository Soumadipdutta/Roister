
import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { parse } from "csv-parse/sync";

import { db } from "@/lib/db";
import {
  campaigns,
  campaignFiles,
  leads,
  processingErrors,
} from "@/lib/db/schema";

const BATCH_SIZE = 100;
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB

type CsvRow = Record<string, string>;

function getValue(row: CsvRow, key: string): string {
  return String(row[key] ?? "").trim();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getDomainFromWebsite(website: string): string | null {
  if (!website) return null;

  try {
    const normalized = /^https?:\/\//i.test(website)
      ? website
      : `https://${website}`;

    return new URL(normalized).hostname
      .toLowerCase()
      .replace(/^www\./, "");
  } catch {
    return null;
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ campaignId: string }> }
) {
  try {
    const { campaignId } = await params;
    const formData = await request.formData();
    const file = formData.get("file");

    // 1. Validate uploaded file
    if (!(file instanceof File)) {
      return NextResponse.json(
        { success: false, message: "Please upload a CSV file using the 'file' field." },
        { status: 400 }
      );
    }

    if (!file.name.toLowerCase().endsWith(".csv")) {
      return NextResponse.json(
        { success: false, message: "Only CSV files are supported." },
        { status: 400 }
      );
    }

    if (file.size === 0 || file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { success: false, message: "File must be non-empty and no larger than 10 MB." },
        { status: 400 }
      );
    }

    // 2. Verify campaign exists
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

    // Prevent accidental duplicate imports into the same campaign.
    const existingLeads = await db
      .select({ id: leads.id })
      .from(leads)
      .where(eq(leads.campaignId, campaignId))
      .limit(1);

    if (existingLeads.length > 0) {
      return NextResponse.json(
        {
          success: false,
          message: "This campaign already contains leads. Create a new campaign for another import.",
        },
        { status: 409 }
      );
    }

    // 3. Parse CSV
    const buffer = Buffer.from(await file.arrayBuffer());
    const skippedCsvErrors: Array<{ message: string; raw: string }> = [];

    let records: CsvRow[];

    try {
      records = parse(buffer, {
        columns: true,
        bom: true,
        trim: true,
        skip_empty_lines: true,
        relax_column_count: true,
        skip_records_with_error: true,
        on_skip: (error, raw) => {
            skippedCsvErrors.push({
            message: error?.message ?? "Unknown CSV parsing error",
            raw: String(raw ?? "").slice(0, 500),
            });
        },
      }) as CsvRow[];
    } catch {
      return NextResponse.json(
        { success: false, message: "Unable to parse the CSV file. Check its format and headers." },
        { status: 400 }
      );
    }

    if (records.length === 0) {
      return NextResponse.json(
        { success: false, message: "The CSV contains no readable data rows." },
        { status: 400 }
      );
    }

    // 4. Validate and map every row
    const seenEmails = new Set<string>();

    const stats = {
      totalImported: records.length + skippedCsvErrors.length,
      blankEmail: 0,
      malformedEmail: 0,
      duplicateEmail: 0,
      remainingAfterPreprocessing: 0,
      csvParseErrors: skippedCsvErrors.length,
    };

    const mappedLeads = records.map((row, index) => {
      const rawEmail = getValue(row, "Email");
      const normalizedEmail = rawEmail.toLowerCase();

      let preprocessingStatus = "passed";
      let preprocessingReason: string | null = null;

      if (!rawEmail) {
        preprocessingStatus = "rejected";
        preprocessingReason = "blank_email";
        stats.blankEmail++;
      } else if (!isValidEmail(rawEmail)) {
        preprocessingStatus = "rejected";
        preprocessingReason = "malformed_email";
        stats.malformedEmail++;
      } else if (seenEmails.has(normalizedEmail)) {
        preprocessingStatus = "rejected";
        preprocessingReason = "duplicate_email";
        stats.duplicateEmail++;
      } else {
        seenEmails.add(normalizedEmail);
        stats.remainingAfterPreprocessing++;
      }

      const website = getValue(row, "Company Website");
      const companyName =
        getValue(row, "Company Name") ||
        getValue(row, "Organization");

      return {
        campaignId,
        rowNumber: index + 2,

        firstName: getValue(row, "First Name") || null,
        lastName: getValue(row, "Last Name") || null,
        fullName: getValue(row, "Full Name") || null,
        title: getValue(row, "Title") || null,

        email: rawEmail || null,
        normalizedEmail:
          rawEmail && isValidEmail(rawEmail) ? normalizedEmail : null,
        emailDomain:
          rawEmail && isValidEmail(rawEmail)
            ? normalizedEmail.split("@")[1]
            : null,

        companyName: companyName || null,
        companyDomain: getDomainFromWebsite(website),
        companyDescription:
          getValue(row, "Company Description") ||
          getValue(row, "Company SEO Description") ||
          null,
        industry:
          getValue(row, "Company Industry") ||
          getValue(row, "Company Industry Tags") ||
          null,
        employeeCount: getValue(row, "Company Employee Count") || null,
        location:
          getValue(row, "Location") ||
          getValue(row, "Company Location") ||
          null,

        rawData: row,

        preprocessingStatus,
        preprocessingReason,

        companyFitStatus: "pending",
        companyFitScore: null,
        companyFitReason: null,

        titleFitStatus: "pending",
        titleFitReason: null,

        isPersonalEmail: false,
        isDomainMatched: false,

        finalStatus: "pending",
        finalReason: null,
      };
    });

    // 5. Insert leads in batches
    for (let i = 0; i < mappedLeads.length; i += BATCH_SIZE) {
      const batch = mappedLeads.slice(i, i + BATCH_SIZE);
      await db.insert(leads).values(batch);
    }

    // 6. Save CSV parsing errors for audit
    if (skippedCsvErrors.length > 0) {
      await db.insert(processingErrors).values(
        skippedCsvErrors.map((error) => ({
          campaignId,
          rowNumber: null,
          stage: "csv_parsing",
          errorCode: "CSV_PARSE_ERROR",
          message: error.message,
          details: { raw: error.raw },
        }))
      );
    }

    // 7. Save uploaded file metadata
    await db.insert(campaignFiles).values({
      campaignId,
      fileType: "leads_csv",
      originalFileName: file.name,
      mimeType: file.type || "text/csv",
      fileSizeBytes: file.size,
      storageKey: null,
      extractedText: null,
    });

    // 8. Update campaign statistics
    await db
      .update(campaigns)
      .set({ stats })
      .where(eq(campaigns.id, campaignId));

    return NextResponse.json(
      {
        success: true,
        message: "CSV uploaded and processed successfully.",
        data: {
          campaignId,
          fileName: file.name,
          ...stats,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("CSV upload error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to upload and process CSV.",
      },
      { status: 500 }
    );
  }
}
