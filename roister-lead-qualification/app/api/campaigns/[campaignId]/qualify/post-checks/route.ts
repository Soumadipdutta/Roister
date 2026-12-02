
import { NextRequest, NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";

import { db } from "@/lib/db";
import {
  leads,
  processingErrors,
} from "@/lib/db/schema";

import {
  cleanCompanyName,
  cleanPersonName,
  isCompanyDomainMatched,
  isPersonalEmail,
} from "@/lib/qualification/data-checks";

type RouteContext = {
  params: Promise<{ campaignId: string }>;
};

const BATCH_SIZE = 100;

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

    const batch = await db
      .select()
      .from(leads)
      .where(
        and(
          eq(leads.campaignId, campaignId),
          eq(leads.companyFitStatus, "fit"),
          eq(leads.titleFitStatus, "fit"),
          eq(leads.finalStatus, "pending")
        )
      )
      .orderBy(asc(leads.rowNumber))
      .limit(BATCH_SIZE);

    if (batch.length === 0) {
      return NextResponse.json({
        success: true,
        message: "No pending leads require post-qualification checks",
        data: {
          processed: 0,
          qualified: 0,
          rejected: 0,
          failed: 0,
          remaining: 0,
        },
      });
    }

    let qualified = 0;
    let rejected = 0;
    let failed = 0;

    for (const lead of batch) {
      try {
        const personalEmail = isPersonalEmail(lead.email);

        const domainMatched = isCompanyDomainMatched(
          lead.email,
          lead.companyDomain
        );

        const personalEmailRejected =
          personalEmail && !domainMatched;

        const domainMismatch =
          !domainMatched && !personalEmail;

        const cleanedFirstName = cleanPersonName(lead.firstName);
        const cleanedLastName = cleanPersonName(lead.lastName);
        const cleanedCompanyName = cleanCompanyName(
          lead.companyName
        );

        const checksPassed =
          !personalEmailRejected &&
          !domainMismatch &&
          Boolean(cleanedFirstName || cleanedLastName) &&
          Boolean(cleanedCompanyName);

        const reasons: string[] = [];

        if (personalEmailRejected) {
          reasons.push("Personal email address is not allowed");
        }

        if (domainMismatch) {
          reasons.push("Email domain does not match company domain");
        }

        if (!cleanedFirstName && !cleanedLastName) {
          reasons.push("Contact name is missing");
        }

        if (!cleanedCompanyName) {
          reasons.push("Company name is missing");
        }

        await db
          .update(leads)
          .set({
            firstName: cleanedFirstName,
            lastName: cleanedLastName,
            fullName: [cleanedFirstName, cleanedLastName]
              .filter(Boolean)
              .join(" ") || null,
            companyName: cleanedCompanyName,
            isPersonalEmail: personalEmail,
            isDomainMatched: domainMatched,
            finalStatus: checksPassed ? "qualified" : "rejected",
            finalReason: checksPassed
              ? "Company fit, title fit, and all post-qualification checks passed"
              : reasons.join("; "),
          })
          .where(eq(leads.id, lead.id));

        if (checksPassed) {
          qualified++;
        } else {
          rejected++;
        }
      } catch (error) {
        failed++;

        const errorMessage =
          error instanceof Error
            ? error.message
            : "Unknown post-qualification error";

        await db.insert(processingErrors).values({
          campaignId,
          leadId: lead.id,
          rowNumber: lead.rowNumber,
          stage: "post_checks",
          errorCode: "POST_CHECKS_FAILED",
          message: errorMessage.slice(0, 2000),
          details: {
            email: lead.email,
            companyName: lead.companyName,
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
          eq(leads.titleFitStatus, "fit"),
          eq(leads.finalStatus, "pending")
        )
      );

    return NextResponse.json({
      success: true,
      message: "Post-qualification checks completed",
      data: {
        batchSize: batch.length,
        processed: qualified + rejected,
        qualified,
        rejected,
        failed,
        remaining: remainingLeads.length,
      },
    });
  } catch (error) {
    console.error("Post-qualification checks error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Post-qualification checks failed",
      },
      { status: 500 }
    );
  }
}
