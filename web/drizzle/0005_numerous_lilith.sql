ALTER TABLE "user_pass_claims" ALTER COLUMN "claimed_at" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "user_pass_claims" ALTER COLUMN "claimed_at" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "user_pass_claims" ADD COLUMN "unlocked_at" timestamp with time zone DEFAULT now() NOT NULL;