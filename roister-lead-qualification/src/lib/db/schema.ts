
import {
  pgTable,
  uuid,
  varchar,
  text,
  integer,
  boolean,
  timestamp,
  jsonb,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";

// ==========================================
// 1. CAMPAIGNS
// ==========================================

export const campaigns = pgTable("campaigns", {
  id: uuid("id").defaultRandom().primaryKey(),

  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),

  status: varchar("status", { length: 30 })
    .notNull()
    .default("draft"),

  stats: jsonb("stats").$type<Record<string, number>>()
    .notNull()
    .default({}),

  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),

  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
});

// ==========================================
// 2. CAMPAIGN FILES
// ==========================================

export const campaignFiles = pgTable("campaign_files", {
  id: uuid("id").defaultRandom().primaryKey(),

  campaignId: uuid("campaign_id")
    .notNull()
    .references(() => campaigns.id, { onDelete: "cascade" }),

  fileType: varchar("file_type", { length: 30 }).notNull(),
  // csv or icp

  originalFileName: varchar("original_file_name", {
    length: 255,
  }).notNull(),

  mimeType: varchar("mime_type", { length: 100 }),

  fileSizeBytes: integer("file_size_bytes"),

  storageKey: text("storage_key"),

  extractedText: text("extracted_text"),

  uploadedAt: timestamp("uploaded_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
}, (table) => [
  index("campaign_files_campaign_idx").on(table.campaignId),
]);

// ==========================================
// 3. LEADS
// ==========================================

export const leads = pgTable("leads", {
  id: uuid("id").defaultRandom().primaryKey(),

  campaignId: uuid("campaign_id")
    .notNull()
    .references(() => campaigns.id, { onDelete: "cascade" }),

  rowNumber: integer("row_number").notNull(),

  // Person information
  firstName: varchar("first_name", { length: 150 }),
  lastName: varchar("last_name", { length: 150 }),
  fullName: varchar("full_name", { length: 255 }),

  title: varchar("title", { length: 255 }),

  email: varchar("email", { length: 320 }),
  normalizedEmail: varchar("normalized_email", { length: 320 }),
  emailDomain: varchar("email_domain", { length: 255 }),

  // Company information
  companyName: varchar("company_name", { length: 255 }),
  companyDomain: varchar("company_domain", { length: 255 }),
  companyDescription: text("company_description"),
  industry: varchar("industry", { length: 255 }),
  employeeCount: varchar("employee_count", { length: 50 }),
  location: varchar("location", { length: 255 }),

  // Preserve original CSV row
  rawData: jsonb("raw_data")
    .$type<Record<string, unknown>>()
    .notNull()
    .default({}),

  // Preprocessing
  preprocessingStatus: varchar("preprocessing_status", { length: 30 })
    .notNull()
    .default("pending"),

  preprocessingReason: text("preprocessing_reason"),

  // Company qualification
  companyFitStatus: varchar("company_fit_status", { length: 30 })
    .notNull()
    .default("pending"),

  companyFitScore: integer("company_fit_score"),
  companyFitReason: text("company_fit_reason"),

  // Title qualification
  titleFitStatus: varchar("title_fit_status", { length: 30 })
    .notNull()
    .default("pending"),
  titleFitScore: integer("title_fit_score"),
  titleFitReason: text("title_fit_reason"),

  // Post-fit validation
  isPersonalEmail: boolean("is_personal_email"),
  isDomainMatched: boolean("is_domain_matched"),

  // Final result
  finalStatus: varchar("final_status", { length: 30 })
    .notNull()
    .default("pending"),

  finalReason: text("final_reason"),

  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),

  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
}, (table) => [
  index("leads_campaign_idx").on(table.campaignId),
  index("leads_final_status_idx").on(table.campaignId, table.finalStatus),
  index("leads_company_fit_idx").on(table.campaignId, table.companyFitStatus),
  index("leads_title_fit_idx").on(table.campaignId, table.titleFitStatus),
  uniqueIndex("leads_campaign_row_unique")
    .on(table.campaignId, table.rowNumber),
]);

// ==========================================
// 4. CAMPAIGN PROMPTS
// ==========================================

export const campaignPrompts = pgTable("campaign_prompts", {
  id: uuid("id").defaultRandom().primaryKey(),

  campaignId: uuid("campaign_id")
    .notNull()
    .references(() => campaigns.id, { onDelete: "cascade" }),

  promptType: varchar("prompt_type", { length: 50 }).notNull(),
  // company_fit or title_fit

  promptText: text("prompt_text").notNull(),

  version: integer("version").notNull().default(1),

  isActive: boolean("is_active").notNull().default(true),

  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
}, (table) => [
  index("campaign_prompts_campaign_idx").on(table.campaignId),
]);

// ==========================================
// 5. PROCESSING JOBS
// ==========================================

export const processingJobs = pgTable("processing_jobs", {
  id: uuid("id").defaultRandom().primaryKey(),

  campaignId: uuid("campaign_id")
    .notNull()
    .references(() => campaigns.id, { onDelete: "cascade" }),

  jobType: varchar("job_type", { length: 50 }).notNull(),

  status: varchar("status", { length: 30 })
    .notNull()
    .default("queued"),

  currentStage: varchar("current_stage", { length: 50 }),

  totalRows: integer("total_rows").notNull().default(0),
  processedRows: integer("processed_rows").notNull().default(0),

  checkpointRow: integer("checkpoint_row").notNull().default(0),

  attempts: integer("attempts").notNull().default(0),

  startedAt: timestamp("started_at", { withTimezone: true }),
  finishedAt: timestamp("finished_at", { withTimezone: true }),

  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
}, (table) => [
  index("processing_jobs_campaign_idx").on(table.campaignId),
  index("processing_jobs_status_idx").on(table.status),
]);

// ==========================================
// 6. PROCESSING ERRORS
// ==========================================

export const processingErrors = pgTable("processing_errors", {
  id: uuid("id").defaultRandom().primaryKey(),

  campaignId: uuid("campaign_id")
    .notNull()
    .references(() => campaigns.id, { onDelete: "cascade" }),

  jobId: uuid("job_id")
    .references(() => processingJobs.id, { onDelete: "set null" }),

  leadId: uuid("lead_id")
    .references(() => leads.id, { onDelete: "set null" }),

  rowNumber: integer("row_number"),

  stage: varchar("stage", { length: 50 }).notNull(),

  errorCode: varchar("error_code", { length: 100 }),

  message: text("message").notNull(),

  details: jsonb("details").$type<Record<string, unknown>>(),

  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
}, (table) => [
  index("processing_errors_campaign_idx").on(table.campaignId),
  index("processing_errors_job_idx").on(table.jobId),
]);
