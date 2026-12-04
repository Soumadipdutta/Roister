
import { NextRequest, NextResponse } from "next/server";
import { desc, count, sql } from "drizzle-orm";

import { db } from "@/lib/db";
import { campaigns, leads, campaignFiles } from "@/lib/db/schema";
import { createCampaignSchema } from "@/lib/validators/campaign";

// POST /api/campaigns
// Create a new campaign
export async function POST(request: NextRequest) {
  try {
    const body: unknown = await request.json();

    const validation = createCampaignSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid campaign data",
          errors: validation.error.flatten(),
        },
        { status: 400 },
      );
    }

    const [campaign] = await db
      .insert(campaigns)
      .values({
        name: validation.data.name,
        description: validation.data.description ?? null,
        status: "draft",
      })
      .returning();

    return NextResponse.json(
      {
        success: true,
        message: "Campaign created successfully",
        data: campaign,
      },
      { status: 201 },
    );
  } catch (error) {
    console.error("Create campaign error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to create campaign",
      },
      { status: 500 },
    );
  }
}

// GET /api/campaigns
// Retrieve campaigns with aggregated lead statistics

// GET /api/campaigns
// Retrieve campaigns with aggregated lead statistics and derived status
export async function GET() {
  try {
    const [allCampaigns, leadStats, fileStats] = await Promise.all([
      db
        .select()
        .from(campaigns)
        .orderBy(desc(campaigns.createdAt)),

      db
        .select({
          campaignId: leads.campaignId,
          totalImported: count(),

          preprocessingRejected: count(
            sql`CASE WHEN ${leads.preprocessingStatus} = 'rejected' THEN 1 END`,
          ),

          remainingAfterPreprocessing: count(
            sql`CASE WHEN ${leads.preprocessingStatus} = 'passed' THEN 1 END`,
          ),

          companyFit: count(
            sql`CASE WHEN ${leads.companyFitStatus} = 'fit' THEN 1 END`,
          ),

          companyNoFit: count(
            sql`CASE WHEN ${leads.companyFitStatus} = 'no_fit' THEN 1 END`,
          ),

          finalQualified: count(
            sql`CASE WHEN ${leads.preprocessingStatus} != 'rejected' AND ${leads.finalStatus} = 'qualified' THEN 1 END`,
          ),

          finalRejected: count(
            sql`CASE WHEN ${leads.preprocessingStatus} != 'rejected' AND ${leads.finalStatus} = 'rejected' THEN 1 END`,
          ),

          finalPending: count(
            sql`CASE WHEN ${leads.preprocessingStatus} != 'rejected' AND ${leads.finalStatus} = 'pending' THEN 1 END`,
          ),
        })
        .from(leads)
        .groupBy(leads.campaignId),

      db
        .select({
          campaignId: campaignFiles.campaignId,
csvCount: count(
  sql`CASE WHEN ${campaignFiles.fileType} = 'leads_csv' THEN 1 END`,
),
icpCount: count(
  sql`CASE WHEN ${campaignFiles.fileType} = 'icp_pdf' THEN 1 END`,
),
        })
        .from(campaignFiles)
        .groupBy(campaignFiles.campaignId),
    ]);

    const statsByCampaign = new Map(
      leadStats.map((stat) => [stat.campaignId, stat]),
    );

    const filesByCampaign = new Map(
      fileStats.map((stat) => [stat.campaignId, stat]),
    );

    const campaignsWithStats = allCampaigns.map((campaign) => {
      const stats = statsByCampaign.get(campaign.id);
      const files = filesByCampaign.get(campaign.id);

      const totalImported = stats?.totalImported ?? 0;
      const preprocessingRejected = stats?.preprocessingRejected ?? 0;
      const remainingAfterPreprocessing =
        stats?.remainingAfterPreprocessing ?? 0;
      const companyFit = stats?.companyFit ?? 0;
      const companyNoFit = stats?.companyNoFit ?? 0;
      const finalQualified = stats?.finalQualified ?? 0;
      const finalRejected = stats?.finalRejected ?? 0;
      const finalPending = stats?.finalPending ?? 0;

      const hasCsv = (files?.csvCount ?? 0) > 0;
      const hasIcp = (files?.icpCount ?? 0) > 0;

      const qualificationStarted =
        companyFit > 0 ||
        companyNoFit > 0 ||
        finalQualified > 0 ||
        finalRejected > 0;

      let status = "draft";

      if (hasCsv && hasIcp) {
        if (!qualificationStarted) {
          status = "ready";
        } else if (finalPending === 0) {
          status = "completed";
        } else {
          status = "processing";
        }
      }

      return {
        ...campaign,
        status,
        stats: {
          totalImported,
          preprocessingRejected,
          remainingAfterPreprocessing,
          finalQualified,
          finalRejected,
          finalPending,
        },
      };
    });

    return NextResponse.json({
      success: true,
      count: campaignsWithStats.length,
      data: campaignsWithStats,
    });
  } catch (error) {
    console.error("Fetch campaigns error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch campaigns",
      },
      { status: 500 },
    );
  }
}

