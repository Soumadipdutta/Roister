
import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq, ilike, or, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { campaigns, leads } from "@/lib/db/schema";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ campaignId: string }> }
) {
  try {
    const { campaignId } = await params;
    const searchParams = request.nextUrl.searchParams;

    const page = Math.max(1, Number(searchParams.get("page")) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(searchParams.get("limit")) || 20)
    );

    const search = searchParams.get("search")?.trim() || "";
    const status = searchParams.get("status") || "all";

    const [campaign] = await db
      .select({ id: campaigns.id })
      .from(campaigns)
      .where(eq(campaigns.id, campaignId))
      .limit(1);

    if (!campaign) {
      return NextResponse.json(
        { success: false, error: "Campaign not found" },
        { status: 404 }
      );
    }

    const conditions = [eq(leads.campaignId, campaignId)];

    if (status !== "all") {
      const allowedStatuses = ["qualified", "rejected", "pending"];

      if (!allowedStatuses.includes(status)) {
        return NextResponse.json(
          { success: false, error: "Invalid status filter" },
          { status: 400 }
        );
      }

      conditions.push(eq(leads.finalStatus, status));
    }

    if (search) {
      const pattern = `%${search}%`;

      conditions.push(
        or(
          ilike(leads.fullName, pattern),
          ilike(leads.firstName, pattern),
          ilike(leads.lastName, pattern),
          ilike(leads.email, pattern),
          ilike(leads.companyName, pattern),
          ilike(leads.title, pattern)
        )!
      );
    }

    const whereCondition = and(...conditions);

    const [countResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(leads)
      .where(whereCondition);

    const total = countResult?.count ?? 0;
    const totalPages = Math.ceil(total / limit);

    const rows = await db
      .select({
        id: leads.id,
        rowNumber: leads.rowNumber,
        firstName: leads.firstName,
        lastName: leads.lastName,
        fullName: leads.fullName,
        title: leads.title,
        email: leads.email,
        companyName: leads.companyName,
        companyDomain: leads.companyDomain,
        industry: leads.industry,
        employeeCount: leads.employeeCount,
        location: leads.location,
        preprocessingStatus: leads.preprocessingStatus,
        preprocessingReason: leads.preprocessingReason,
        companyFitStatus: leads.companyFitStatus,
        companyFitScore: leads.companyFitScore,
        companyFitReason: leads.companyFitReason,
        titleFitStatus: leads.titleFitStatus,
        titleFitScore: leads.titleFitScore,
        titleFitReason: leads.titleFitReason,
        isPersonalEmail: leads.isPersonalEmail,
        isDomainMatched: leads.isDomainMatched,
        finalStatus: leads.finalStatus,
        finalReason: leads.finalReason,
      })
      .from(leads)
      .where(whereCondition)
      .orderBy(desc(leads.createdAt), desc(leads.rowNumber))
      .limit(limit)
      .offset((page - 1) * limit);

    return NextResponse.json({
      success: true,
      data: rows,
      pagination: {
        page,
        limit,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
      filters: { search, status },
    });
  } catch (error) {
    console.error("GET campaign leads error:", error);

    return NextResponse.json(
      { success: false, error: "Failed to fetch campaign leads" },
      { status: 500 }
    );
  }
}
