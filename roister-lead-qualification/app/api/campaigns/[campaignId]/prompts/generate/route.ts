
import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import { campaignFiles, campaignPrompts } from "@/lib/db/schema";
import { generateQualificationPrompts } from "@/lib/ai/prompt-generator";

type RouteContext = {
  params: Promise<{ campaignId: string }>;
};

export async function POST(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const { campaignId } = await context.params;

    // Validate campaign ID
    if (
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        campaignId
      )
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid campaign ID" },
        { status: 400 }
      );
    }

    // Fetch the most recently uploaded ICP document
    const [icpFile] = await db
      .select()
      .from(campaignFiles)
      .where(
        and(
          eq(campaignFiles.campaignId, campaignId),
          eq(campaignFiles.fileType, "icp_pdf")
        )
      )
      .orderBy(desc(campaignFiles.uploadedAt))
      .limit(1);

    if (!icpFile || !icpFile.extractedText?.trim()) {
      return NextResponse.json(
        {
          success: false,
          message: "No extracted ICP document found for this campaign",
        },
        { status: 404 }
      );
    }

    // Generate prompts using Gemini
    const generated = await generateQualificationPrompts(
      icpFile.extractedText
    );

    const promptTypes = [
      {
        promptType: "company_fit",
        promptText: generated.companyFitPrompt,
      },
      {
        promptType: "title_fit",
        promptText: generated.titleFitPrompt,
      },
    ] as const;

    const savedPrompts = [];

    for (const prompt of promptTypes) {
      // Find the latest version of this prompt
      const [latestPrompt] = await db
        .select()
        .from(campaignPrompts)
        .where(
          and(
            eq(campaignPrompts.campaignId, campaignId),
            eq(campaignPrompts.promptType, prompt.promptType)
          )
        )
        .orderBy(desc(campaignPrompts.version))
        .limit(1);

      const nextVersion = (latestPrompt?.version ?? 0) + 1;

      // Deactivate the previous active version
      await db
        .update(campaignPrompts)
        .set({ isActive: false })
        .where(
          and(
            eq(campaignPrompts.campaignId, campaignId),
            eq(campaignPrompts.promptType, prompt.promptType),
            eq(campaignPrompts.isActive, true)
          )
        );

      // Save the newly generated prompt
      const [savedPrompt] = await db
        .insert(campaignPrompts)
        .values({
          campaignId,
          promptType: prompt.promptType,
          promptText: prompt.promptText,
          version: nextVersion,
          isActive: true,
        })
        .returning();

      savedPrompts.push(savedPrompt);
    }

    return NextResponse.json(
      {
        success: true,
        message: "Qualification prompts generated successfully",
        data: {
          campaignId,
          model: process.env.GEMINI_MODEL,
          prompts: savedPrompts,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Prompt generation error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to generate qualification prompts",
      },
      { status: 500 }
    );
  }
}

