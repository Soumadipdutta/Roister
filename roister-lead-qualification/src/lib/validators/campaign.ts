
import { z } from "zod";

export const createCampaignSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, "Campaign name must contain at least 3 characters")
    .max(255, "Campaign name cannot exceed 255 characters"),

  description: z
    .string()
    .trim()
    .max(2000, "Description cannot exceed 2000 characters")
    .optional(),
});

export type CreateCampaignInput = z.infer<
  typeof createCampaignSchema
>;
