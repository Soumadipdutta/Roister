
import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
// import { stringify } from "csv-stringify/sync";

import { db } from "@/lib/db";
import { campaigns, leads } from "@/lib/db/schema";

type RouteContext = {
  params: Promise<{ campaignId: string }>;
};

function escapeCsvValue(value: unknown): string {
  const text = value == null ? "" : String(value);

  // Escape embedded quotes and wrap values containing CSV special characters.
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }

  return text;
}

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
  .select({
    id: campaigns.id,
    name: campaigns.name,
  })
  .from(campaigns)
  .where(eq(campaigns.id, campaignId))
  .limit(1);

    if (!campaign) {
      return NextResponse.json(
        { success: false, message: "Campaign not found" },
        { status: 404 }
      );
    }

console.log("[EXPORT] Campaign query completed:", !!campaign);
console.log("[EXPORT] Starting qualified leads query");

    const qualifiedLeads = await db
      .select({
        firstName: leads.firstName,
        lastName: leads.lastName,
        fullName: leads.fullName,
        title: leads.title,
        email: leads.email,
        companyName: leads.companyName,
        companyDomain: leads.companyDomain,
        companyDescription: leads.companyDescription,
        industry: leads.industry,
        employeeCount: leads.employeeCount,
        location: leads.location,
        companyFitScore: leads.companyFitScore,
        companyFitReason: leads.companyFitReason,
        titleFitScore: leads.titleFitScore,
        titleFitReason: leads.titleFitReason,
        finalStatus: leads.finalStatus,
        finalReason: leads.finalReason,
      })
      .from(leads)
      .where(
        and(
          eq(leads.campaignId, campaignId),
          eq(leads.finalStatus, "qualified")
        )
      )
      .orderBy(asc(leads.rowNumber));

    if (qualifiedLeads.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "No qualified leads available for export",
        },
        { status: 404 }
      );
    }

    console.log(
  "[EXPORT] Qualified leads query completed:",
  qualifiedLeads.length
);
       const csvColumns = [
      "firstName",
      "lastName",
      "fullName",
      "title",
      "email",
      "companyName",
      "companyDomain",
      "companyDescription",
      "industry",
      "employeeCount",
      "location",
      "companyFitScore",
      "companyFitReason",
      "titleFitScore",
      "titleFitReason",
      "finalStatus",
      "finalReason",
    ] as const;

    const header = csvColumns.join(",");

    const rows = qualifiedLeads.map((lead) =>
      csvColumns
        .map((column) => escapeCsvValue(lead[column]))
        .join(",")
    );

    const csv = "\uFEFF" + [header, ...rows].join("\r\n");

    const filename = `${campaign.name
      .trim()
      .replace(/[^a-zA-Z0-9_-]+/g, "_")}_qualified_leads.csv`;

    return new Response(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
    } catch (error) {
    console.error("CSV export error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to export qualified leads",
        debug:
          error instanceof Error
            ? {
                name: error.name,
                message: error.message,
                stack: error.stack,
              }
            : String(error),
      },
      { status: 500 }
    );
  }
}
