
import { NextRequest, NextResponse } from "next/server";
import { desc } from "drizzle-orm";

import { db } from "@/lib/db";
import { campaigns } from "@/lib/db/schema";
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
        { status: 400 }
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
      { status: 201 }
    );
  } catch (error) {
    console.error("Create campaign error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to create campaign",
      },
      { status: 500 }
    );
  }
}

// GET /api/campaigns
// Retrieve all campaigns
export async function GET() {
  try {
    const allCampaigns = await db
      .select()
      .from(campaigns)
      .orderBy(desc(campaigns.createdAt));

    return NextResponse.json({
      success: true,
      count: allCampaigns.length,
      data: allCampaigns,
    });
  } catch (error) {
    console.error("Fetch campaigns error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to fetch campaigns",
      },
      { status: 500 }
    );
  }
}
