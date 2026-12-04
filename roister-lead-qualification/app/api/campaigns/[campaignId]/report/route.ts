
import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { leads, campaigns, campaignFiles } from "@/lib/db/schema";



type RouteContext = {
  params: Promise<{ campaignId: string }>;
};

export async function GET(
  _request: Request,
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

    const [campaign] = await db
      .select()
      .from(campaigns)
      .where(eq(campaigns.id, campaignId))
      .limit(1);

    const [files] = await db
  .select({
    csvCount: sql<number>`count(*) filter (
      where ${campaignFiles.fileType} = 'leads_csv'
    )::int`,
    icpCount: sql<number>`count(*) filter (
      where ${campaignFiles.fileType} = 'icp_pdf'
    )::int`,
  })
  .from(campaignFiles)
  .where(eq(campaignFiles.campaignId, campaignId));

  
    
    if (!campaign) {
      return NextResponse.json(
        { success: false, message: "Campaign not found" },
        { status: 404 }
      );
    }

    

    const [stats] = await db
      .select({
        totalImported: sql<number>`count(*)::int`,

        blankEmail: sql<number>`count(*) filter (
          where ${leads.preprocessingReason} = 'blank_email'
        )::int`,

        malformedEmail: sql<number>`count(*) filter (
          where ${leads.preprocessingReason} = 'malformed_email'
        )::int`,

        duplicateEmail: sql<number>`count(*) filter (
          where ${leads.preprocessingReason} = 'duplicate_email'
        )::int`,

        preprocessingRejected: sql<number>`count(*) filter (
          where ${leads.preprocessingStatus} = 'rejected'
        )::int`,

        remainingAfterPreprocessing: sql<number>`count(*) filter (
          where ${leads.preprocessingStatus} = 'passed'
        )::int`,

        companyFit: sql<number>`count(*) filter (
          where ${leads.companyFitStatus} = 'fit'
        )::int`,

        companyNoFit: sql<number>`count(*) filter (
          where ${leads.companyFitStatus} = 'no_fit'
        )::int`,

        companyPending: sql<number>`count(*) filter (
          where ${leads.preprocessingStatus} = 'passed'
          and ${leads.companyFitStatus} = 'pending'
        )::int`,

        titleFit: sql<number>`count(*) filter (
          where ${leads.titleFitStatus} = 'fit'
        )::int`,

        titleNoFit: sql<number>`count(*) filter (
          where ${leads.titleFitStatus} = 'no_fit'
        )::int`,

        titlePending: sql<number>`count(*) filter (
          where ${leads.companyFitStatus} = 'fit'
          and ${leads.titleFitStatus} = 'pending'
        )::int`,

        personalEmailDrops: sql<number>`count(*) filter (
          where ${leads.isPersonalEmail} = true
          and ${leads.finalStatus} = 'rejected'
        )::int`,

        domainMismatchDrops: sql<number>`count(*) filter (
          where ${leads.isDomainMatched} = false
          and ${leads.finalStatus} = 'rejected'
          and ${leads.companyFitStatus} = 'fit'
          and ${leads.titleFitStatus} = 'fit'
        )::int`,

        finalQualified: sql<number>`count(*) filter (
          where ${leads.finalStatus} = 'qualified'
        )::int`,

        finalRejected: sql<number>`count(*) filter (
          where ${leads.finalStatus} = 'rejected'
        )::int`,

        finalPending: sql<number>`count(*) filter (
          where ${leads.preprocessingStatus} = 'passed'
          and ${leads.finalStatus} = 'pending'
        )::int`,
      })
      .from(leads)
      .where(eq(leads.campaignId, campaignId));

      const hasCsv = files.csvCount > 0;
const hasIcp = files.icpCount > 0;

const qualificationStarted =
  stats.companyFit > 0 ||
  stats.companyNoFit > 0 ||
  stats.finalQualified > 0 ||
  stats.finalRejected > 0;

let derivedStatus = "draft";

if (hasCsv && hasIcp) {
  if (!qualificationStarted) {
    derivedStatus = "ready";
  } else if (
    stats.companyPending === 0 &&
    stats.titlePending === 0 &&
    stats.finalPending === 0
  ) {
    derivedStatus = "completed";
  } else {
    derivedStatus = "processing";
  }
}

    return NextResponse.json({
      success: true,
      data: {
        campaign: {
          id: campaign.id,
          name: campaign.name,
          status: derivedStatus,
        },
        statistics: stats,
        processingComplete: stats.companyPending === 0 &&
          stats.titlePending === 0 &&
          stats.finalPending === 0,
      },
    });
  } catch (error) {
    console.error("Campaign report error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to generate campaign report",
      },
      { status: 500 }
    );
  }
}
