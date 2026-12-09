CREATE TABLE "resource_recycles" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"recycled_resources" jsonb NOT NULL,
	"total_dollar_value_cents" integer NOT NULL,
	"fee_percent" integer DEFAULT 10 NOT NULL,
	"granted_tokens" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "resource_recycles_total_value_check" CHECK ("resource_recycles"."total_dollar_value_cents" >= 0),
	CONSTRAINT "resource_recycles_fee_percent_check" CHECK ("resource_recycles"."fee_percent" >= 0 AND "resource_recycles"."fee_percent" <= 100),
	CONSTRAINT "resource_recycles_granted_tokens_check" CHECK ("resource_recycles"."granted_tokens" > 0)
);
--> statement-breakpoint
ALTER TABLE "resource_recycles" ADD CONSTRAINT "resource_recycles_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "resource_recycles_user_id_idx" ON "resource_recycles" USING btree ("user_id");