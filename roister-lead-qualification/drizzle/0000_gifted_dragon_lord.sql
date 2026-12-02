CREATE TABLE "campaign_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"campaign_id" uuid NOT NULL,
	"file_type" varchar(30) NOT NULL,
	"original_file_name" varchar(255) NOT NULL,
	"mime_type" varchar(100),
	"file_size_bytes" integer,
	"storage_key" text,
	"extracted_text" text,
	"uploaded_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "campaign_prompts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"campaign_id" uuid NOT NULL,
	"prompt_type" varchar(50) NOT NULL,
	"prompt_text" text NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "campaigns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" text,
	"status" varchar(30) DEFAULT 'draft' NOT NULL,
	"stats" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "leads" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"campaign_id" uuid NOT NULL,
	"row_number" integer NOT NULL,
	"first_name" varchar(150),
	"last_name" varchar(150),
	"full_name" varchar(255),
	"title" varchar(255),
	"email" varchar(320),
	"normalized_email" varchar(320),
	"email_domain" varchar(255),
	"company_name" varchar(255),
	"company_domain" varchar(255),
	"company_description" text,
	"industry" varchar(255),
	"employee_count" integer,
	"location" varchar(255),
	"raw_data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"preprocessing_status" varchar(30) DEFAULT 'pending' NOT NULL,
	"preprocessing_reason" text,
	"company_fit_status" varchar(30) DEFAULT 'pending' NOT NULL,
	"company_fit_score" integer,
	"company_fit_reason" text,
	"title_fit_status" varchar(30) DEFAULT 'pending' NOT NULL,
	"title_fit_reason" text,
	"is_personal_email" boolean,
	"is_domain_matched" boolean,
	"final_status" varchar(30) DEFAULT 'pending' NOT NULL,
	"final_reason" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "processing_errors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"campaign_id" uuid NOT NULL,
	"job_id" uuid,
	"lead_id" uuid,
	"row_number" integer,
	"stage" varchar(50) NOT NULL,
	"error_code" varchar(100),
	"message" text NOT NULL,
	"details" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "processing_jobs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"campaign_id" uuid NOT NULL,
	"job_type" varchar(50) NOT NULL,
	"status" varchar(30) DEFAULT 'queued' NOT NULL,
	"current_stage" varchar(50),
	"total_rows" integer DEFAULT 0 NOT NULL,
	"processed_rows" integer DEFAULT 0 NOT NULL,
	"checkpoint_row" integer DEFAULT 0 NOT NULL,
	"attempts" integer DEFAULT 0 NOT NULL,
	"started_at" timestamp with time zone,
	"finished_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "campaign_files" ADD CONSTRAINT "campaign_files_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "campaign_prompts" ADD CONSTRAINT "campaign_prompts_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "leads" ADD CONSTRAINT "leads_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "processing_errors" ADD CONSTRAINT "processing_errors_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "processing_errors" ADD CONSTRAINT "processing_errors_job_id_processing_jobs_id_fk" FOREIGN KEY ("job_id") REFERENCES "public"."processing_jobs"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "processing_errors" ADD CONSTRAINT "processing_errors_lead_id_leads_id_fk" FOREIGN KEY ("lead_id") REFERENCES "public"."leads"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "processing_jobs" ADD CONSTRAINT "processing_jobs_campaign_id_campaigns_id_fk" FOREIGN KEY ("campaign_id") REFERENCES "public"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "campaign_files_campaign_idx" ON "campaign_files" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "campaign_prompts_campaign_idx" ON "campaign_prompts" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "leads_campaign_idx" ON "leads" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "leads_final_status_idx" ON "leads" USING btree ("campaign_id","final_status");--> statement-breakpoint
CREATE INDEX "leads_company_fit_idx" ON "leads" USING btree ("campaign_id","company_fit_status");--> statement-breakpoint
CREATE INDEX "leads_title_fit_idx" ON "leads" USING btree ("campaign_id","title_fit_status");--> statement-breakpoint
CREATE UNIQUE INDEX "leads_campaign_row_unique" ON "leads" USING btree ("campaign_id","row_number");--> statement-breakpoint
CREATE INDEX "processing_errors_campaign_idx" ON "processing_errors" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "processing_errors_job_idx" ON "processing_errors" USING btree ("job_id");--> statement-breakpoint
CREATE INDEX "processing_jobs_campaign_idx" ON "processing_jobs" USING btree ("campaign_id");--> statement-breakpoint
CREATE INDEX "processing_jobs_status_idx" ON "processing_jobs" USING btree ("status");