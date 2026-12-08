ALTER TABLE "users" ADD COLUMN "completed_intro" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "is_trial" boolean DEFAULT false NOT NULL;