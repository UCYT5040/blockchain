CREATE TYPE "public"."llama_deal_direction" AS ENUM('in', 'out');--> statement-breakpoint
CREATE TABLE "flags" (
	"key" text PRIMARY KEY NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"updated_by_user_id" integer,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "llama_deal_trades" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"deal_id" integer NOT NULL,
	"week_key" text NOT NULL,
	"direction" "llama_deal_direction" NOT NULL,
	"resource_id" integer NOT NULL,
	"quantity" integer NOT NULL,
	"llama_delta" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "llama_deals_weeks" (
	"week_key" text PRIMARY KEY NOT NULL,
	"seed" text NOT NULL,
	"stats" jsonb DEFAULT '{"activeUsersCount":0,"candidateResourceCount":0,"unlockedRecipeResourceCount":0}'::jsonb NOT NULL,
	"generated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "llama_weekly_deals" (
	"id" serial PRIMARY KEY NOT NULL,
	"week_key" text NOT NULL,
	"direction" "llama_deal_direction" NOT NULL,
	"sort_order" integer NOT NULL,
	"resource_id" integer NOT NULL,
	"quantity" integer NOT NULL,
	"llama_price" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "llama_weekly_deals_quantity_pos" CHECK ("llama_weekly_deals"."quantity" > 0),
	CONSTRAINT "llama_weekly_deals_price_pos" CHECK ("llama_weekly_deals"."llama_price" > 0)
);
--> statement-breakpoint
CREATE TABLE "user_llama_balances" (
	"user_id" integer NOT NULL,
	"week_key" text NOT NULL,
	"balance" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_llama_balances_user_id_week_key_pk" PRIMARY KEY("user_id","week_key"),
	CONSTRAINT "user_llama_balances_non_negative" CHECK ("user_llama_balances"."balance" >= 0)
);
--> statement-breakpoint
ALTER TABLE "flags" ADD CONSTRAINT "flags_updated_by_user_id_users_id_fk" FOREIGN KEY ("updated_by_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "llama_deal_trades" ADD CONSTRAINT "llama_deal_trades_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "llama_deal_trades" ADD CONSTRAINT "llama_deal_trades_deal_id_llama_weekly_deals_id_fk" FOREIGN KEY ("deal_id") REFERENCES "public"."llama_weekly_deals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "llama_deal_trades" ADD CONSTRAINT "llama_deal_trades_resource_id_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."resources"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "llama_weekly_deals" ADD CONSTRAINT "llama_weekly_deals_week_key_llama_deals_weeks_week_key_fk" FOREIGN KEY ("week_key") REFERENCES "public"."llama_deals_weeks"("week_key") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "llama_weekly_deals" ADD CONSTRAINT "llama_weekly_deals_resource_id_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."resources"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_llama_balances" ADD CONSTRAINT "user_llama_balances_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "llama_deal_trades_user_week_idx" ON "llama_deal_trades" USING btree ("user_id","week_key");--> statement-breakpoint
CREATE INDEX "llama_deal_trades_deal_id_idx" ON "llama_deal_trades" USING btree ("deal_id");--> statement-breakpoint
CREATE UNIQUE INDEX "llama_weekly_deals_week_dir_order_uidx" ON "llama_weekly_deals" USING btree ("week_key","direction","sort_order");--> statement-breakpoint
CREATE INDEX "llama_weekly_deals_week_key_idx" ON "llama_weekly_deals" USING btree ("week_key");