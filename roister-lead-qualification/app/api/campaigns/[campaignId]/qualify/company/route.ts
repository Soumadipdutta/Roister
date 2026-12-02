
import { NextRequest, NextResponse } from "next/server";
import { and, asc, desc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  campaignPrompts,
  leads,
  processingErrors,
} from "@/lib/db/schema";
import { classifyCompanyFit } from "@/lib/ai/company-fit";

type RouteContext = {
  params: Promise<{ campaignId: string }>;
};

const BATCH_SIZE = 10;

export async function POST(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const { campaignId } = await context.params;

    // 1. Validate campaign ID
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

    // 2. Fetch the active company-fit prompt
    const [activePrompt] = await db
      .select()
      .from(campaignPrompts)
      .where(
        and(
          eq(campaignPrompts.campaignId, campaignId),
          eq(campaignPrompts.promptType, "company_fit"),
          eq(campaignPrompts.isActive, true)
        )
      )
      .orderBy(desc(campaignPrompts.version))
      .limit(1);

    if (!activePrompt) {
      return NextResponse.json(
        {
          success: false,
          message: "Generate a company-fit prompt before classification",
        },
        { status: 404 }
      );
    }

    // 3. Fetch the next batch of eligible leads
    const batch = await db
      .select()
      .from(leads)
      .where(
        and(
          eq(leads.campaignId, campaignId),
          eq(leads.preprocessingStatus, "passed"),
          eq(leads.companyFitStatus, "pending")
        )
      )
      .orderBy(asc(leads.rowNumber))
      .limit(BATCH_SIZE);

    if (batch.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No pending company-fit leads remain",
        data: {
          batchSize: 0,
          processed: 0,
          companyFit: 0,
          companyNoFit: 0,
          failed: 0,
          remaining: 0,
        },
      });
    }

    let companyFit = 0;
    let companyNoFit = 0;
    let failed = 0;

    // 4. Process leads sequentially
    for (const lead of batch) {
      try {
        const result = await classifyCompanyFit(
          activePrompt.promptText,
          {
            companyName: lead.companyName,
            companyDescription: lead.companyDescription,
            industry: lead.industry,
            employeeCount: lead.employeeCount,
            location: lead.location,
          }
        );

        if (result.fit) {
          await db
            .update(leads)
            .set({
              companyFitStatus: "fit",
              companyFitScore: result.score,
              companyFitReason: result.reason,
            })
            .where(eq(leads.id, lead.id));

          companyFit++;
        } else {
          await db
            .update(leads)
            .set({
              companyFitStatus: "no_fit",
              companyFitScore: result.score,
              companyFitReason: result.reason,
              titleFitStatus: "skipped",
              finalStatus: "rejected",
              finalReason: `Company did not match ICP: ${result.reason}`,
            })
            .where(eq(leads.id, lead.id));

          companyNoFit++;
        }
      } catch (error) {
        failed++;

        const errorMessage =
          error instanceof Error
            ? error.message
            : "Unknown company-fit processing error";

        const errorStatus =
          typeof error === "object" &&
          error !== null &&
          "status" in error
            ? String(error.status)
            : null;

        // Keep the lead pending so it can be retried
        await db.insert(processingErrors).values({
          campaignId,
          leadId: lead.id,
          rowNumber: lead.rowNumber,
          stage: "company_fit",
          errorCode: errorStatus
            ? `GEMINI_${errorStatus}`
            : "COMPANY_FIT_FAILED",
          message: errorMessage.slice(0, 2000),
          details: {
            companyName: lead.companyName,
            model: process.env.GEMINI_MODEL ?? "default",
          },
        });
      }
    }

    // 5. Count remaining eligible leads
    const remainingLeads = await db
      .select({ id: leads.id })
      .from(leads)
      .where(
        and(
          eq(leads.campaignId, campaignId),
          eq(leads.preprocessingStatus, "passed"),
          eq(leads.companyFitStatus, "pending")
        )
      );

    return NextResponse.json({
      success: true,
      message: "Company-fit batch processing completed",
      data: {
        batchSize: batch.length,
        processed: companyFit + companyNoFit,
        companyFit,
        companyNoFit,
        failed,
        remaining: remainingLeads.length,
      },
    });
  } catch (error) {
    console.error("Company-fit batch error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Company-fit batch processing failed",
      },
      { status: 500 }
    );
  }
}
