
import { NextRequest, NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";

import { db } from "@/lib/db";
import { campaignPrompts } from "@/lib/db/schema";

type RouteContext = {
  params: Promise<{ campaignId: string }>;
};

const uuidSchema = z.string().uuid();

const updatePromptSchema = z.object({
  promptId: z.string().uuid(),
  promptText: z.string().trim().min(100).max(15000),
});

export async function GET(
  _request: NextRequest,
  context: RouteContext
) {
  try {
    const { campaignId } = await context.params;

    if (!uuidSchema.safeParse(campaignId).success) {
      return NextResponse.json(
        { success: false, message: "Invalid campaign ID" },
        { status: 400 }
      );
    }

    const prompts = await db
      .select()
      .from(campaignPrompts)
      .where(
        and(
          eq(campaignPrompts.campaignId, campaignId),
          eq(campaignPrompts.isActive, true)
        )
      )
      .orderBy(desc(campaignPrompts.version));

    return NextResponse.json({
      success: true,
      count: prompts.length,
      data: prompts,
    });
  } catch (error) {
    console.error("Fetch prompts error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to fetch prompts" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const { campaignId } = await context.params;

    if (!uuidSchema.safeParse(campaignId).success) {
      return NextResponse.json(
        { success: false, message: "Invalid campaign ID" },
        { status: 400 }
      );
    }

    const body: unknown = await request.json();
    const validation = updatePromptSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid prompt data",
          errors: validation.error.flatten(),
        },
        { status: 400 }
      );
    }

    const { promptId, promptText } = validation.data;

    const [updatedPrompt] = await db
      .update(campaignPrompts)
      .set({ promptText })
      .where(
        and(
          eq(campaignPrompts.id, promptId),
          eq(campaignPrompts.campaignId, campaignId),
          eq(campaignPrompts.isActive, true)
        )
      )
      .returning();

    if (!updatedPrompt) {
      return NextResponse.json(
        {
          success: false,
          message: "Active prompt not found for this campaign",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Prompt updated successfully",
      data: updatedPrompt,
    });
  } catch (error) {
    console.error("Update prompt error:", error);

    return NextResponse.json(
      { success: false, message: "Failed to update prompt" },
      { status: 500 }
    );
  }
}
