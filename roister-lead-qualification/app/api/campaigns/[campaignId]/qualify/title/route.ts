
import { NextRequest, NextResponse } from "next/server";
import { and, asc, desc, eq, isNull, or } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  campaignPrompts,
  leads,
  processingErrors,
} from "@/lib/db/schema";
import { classifyTitleFit } from "@/lib/ai/title-fit";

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

    const [activePrompt] = await db
      .select()
      .from(campaignPrompts)
      .where(
        and(
          eq(campaignPrompts.campaignId, campaignId),
          eq(campaignPrompts.promptType, "title_fit"),
          eq(campaignPrompts.isActive, true)
        )
      )
      .orderBy(desc(campaignPrompts.version))
      .limit(1);

    if (!activePrompt) {
      return NextResponse.json(
        {
          success: false,
          message: "Generate a title-fit prompt before classification",
        },
        { status: 404 }
      );
    }

    // Only company-fit leads are eligible for title evaluation.
    const batch = await db
      .select()
      .from(leads)
.where(
  and(
    eq(leads.campaignId, campaignId),
    eq(leads.companyFitStatus, "fit"),
    or(
      eq(leads.titleFitStatus, "pending"),
      and(
        eq(leads.titleFitStatus, "fit"),
        isNull(leads.titleFitScore)
      )
    )
  )
)
      .orderBy(asc(leads.rowNumber))
      .limit(BATCH_SIZE);

    if (batch.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No pending title-fit leads remain",
        data: {
          batchSize: 0,
          processed: 0,
          titleFit: 0,
          titleNoFit: 0,
          failed: 0,
          remaining: 0,
        },
      });
    }

    let titleFit = 0;
    let titleNoFit = 0;
    let failed = 0;

    for (const lead of batch) {
      try {
        const result = await classifyTitleFit(
          activePrompt.promptText,
          {
            firstName: lead.firstName,
            lastName: lead.lastName,
            title: lead.title,
            companyName: lead.companyName,
            companyDescription: lead.companyDescription,
            industry: lead.industry,
          }
        );

        if (result.fit) {
          await db
            .update(leads)
            .set({
              titleFitStatus: "fit",
              titleFitScore: result.score,
              titleFitReason: result.reason,
            })
            .where(eq(leads.id, lead.id));

          titleFit++;
        } else {
          await db
            .update(leads)
            .set({
              titleFitStatus: "no_fit",
              titleFitScore: result.score,
              titleFitReason: result.reason,
              finalStatus: "rejected",
              finalReason: `Job title did not match ICP: ${result.reason}`,
            })
            .where(eq(leads.id, lead.id));

          titleNoFit++;
        }
      } catch (error) {
        failed++;

        const errorMessage =
          error instanceof Error
            ? error.message
            : "Unknown title-fit processing error";

        const errorStatus =
          typeof error === "object" &&
          error !== null &&
          "status" in error
            ? String(error.status)
            : null;

        await db.insert(processingErrors).values({
          campaignId,
          leadId: lead.id,
          rowNumber: lead.rowNumber,
          stage: "title_fit",
          errorCode: errorStatus
            ? `GEMINI_${errorStatus}`
            : "TITLE_FIT_FAILED",
          message: errorMessage.slice(0, 2000),
          details: {
            title: lead.title,
            model: process.env.GEMINI_MODEL ?? "default",
          },
        });
      }
    }

    const remainingLeads = await db
      .select({ id: leads.id })
      .from(leads)
      .where(
  and(
    eq(leads.campaignId, campaignId),
    eq(leads.companyFitStatus, "fit"),
    or(
      eq(leads.titleFitStatus, "pending"),
      and(
        eq(leads.titleFitStatus, "fit"),
        isNull(leads.titleFitScore)
      )
    )
  )
)

    return NextResponse.json({
      success: true,
      message: "Title-fit batch processing completed",
      data: {
        batchSize: batch.length,
        processed: titleFit + titleNoFit,
        titleFit,
        titleNoFit,
        failed,
        remaining: remainingLeads.length,
      },
    });
  } catch (error) {
    console.error("Title-fit batch error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Title-fit batch processing failed",
      },
      { status: 500 }
    );
  }
}
