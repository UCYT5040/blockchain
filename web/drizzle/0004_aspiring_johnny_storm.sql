CREATE TYPE "public"."pass_option_kind" AS ENUM('resource', 'resource_group', 'tokens');--> statement-breakpoint
CREATE TYPE "public"."recipe_craft_status" AS ENUM('pending', 'fulfilled', 'cancelled');--> statement-breakpoint
CREATE TYPE "public"."resource_rarity" AS ENUM('common', 'uncommon', 'rare', 'epic', 'legendary');--> statement-breakpoint
CREATE TABLE "pass_segment_options" (
	"id" serial PRIMARY KEY NOT NULL,
	"segment_id" integer NOT NULL,
	"kind" "pass_option_kind" NOT NULL,
	"resource_id" integer,
	"resource_group_id" integer,
	"quantity" integer DEFAULT 1 NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "pass_segment_options_quantity_check" CHECK ("pass_segment_options"."quantity" > 0),
	CONSTRAINT "pass_segment_options_kind_target_check" CHECK (("pass_segment_options"."kind" = 'resource' AND "pass_segment_options"."resource_id" IS NOT NULL AND "pass_segment_options"."resource_group_id" IS NULL) OR ("pass_segment_options"."kind" = 'resource_group' AND "pass_segment_options"."resource_group_id" IS NOT NULL AND "pass_segment_options"."resource_id" IS NULL) OR ("pass_segment_options"."kind" = 'tokens' AND "pass_segment_options"."resource_id" IS NULL AND "pass_segment_options"."resource_group_id" IS NULL))
);
--> statement-breakpoint
CREATE TABLE "pass_segments" (
	"id" serial PRIMARY KEY NOT NULL,
	"position" integer NOT NULL,
	"token_cost" integer DEFAULT 1 NOT NULL,
	"label" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "pass_segments_token_cost_check" CHECK ("pass_segments"."token_cost" >= 0)
);
--> statement-breakpoint
CREATE TABLE "recipe_crafts" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"recipe_id" integer NOT NULL,
	"consumed_resources" jsonb NOT NULL,
	"status" "recipe_craft_status" DEFAULT 'pending' NOT NULL,
	"notes" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recipe_inputs" (
	"id" serial PRIMARY KEY NOT NULL,
	"recipe_id" integer NOT NULL,
	"slot_index" integer NOT NULL,
	"resource_id" integer,
	"resource_group_id" integer,
	CONSTRAINT "recipe_inputs_slot_index_check" CHECK ("recipe_inputs"."slot_index" >= 0 AND "recipe_inputs"."slot_index" <= 8),
	CONSTRAINT "recipe_inputs_target_check" CHECK (("recipe_inputs"."resource_id" IS NOT NULL) <> ("recipe_inputs"."resource_group_id" IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "resource_groups" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"dollar_value_cents" integer NOT NULL,
	"rarity" "resource_rarity" DEFAULT 'common' NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "resource_groups_name_unique" UNIQUE("name"),
	CONSTRAINT "resource_groups_dollar_value_cents_check" CHECK ("resource_groups"."dollar_value_cents" >= 0)
);
--> statement-breakpoint
CREATE TABLE "resources" (
	"id" serial PRIMARY KEY NOT NULL,
	"group_id" integer NOT NULL,
	"name" text NOT NULL,
	"image" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"dollar_value_cents_override" integer,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "resources_name_unique" UNIQUE("name"),
	CONSTRAINT "resources_dollar_value_cents_override_check" CHECK ("resources"."dollar_value_cents_override" IS NULL OR "resources"."dollar_value_cents_override" >= 0)
);
--> statement-breakpoint
CREATE TABLE "user_pass_claims" (
	"id" serial PRIMARY KEY NOT NULL,
	"user_id" integer NOT NULL,
	"segment_id" integer,
	"option_id" integer,
	"token_cost" integer NOT NULL,
	"granted_resource_id" integer,
	"granted_quantity" integer DEFAULT 0 NOT NULL,
	"granted_tokens" integer DEFAULT 0 NOT NULL,
	"claimed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_resources" (
	"user_id" integer NOT NULL,
	"resource_id" integer NOT NULL,
	"quantity" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_resources_user_id_resource_id_pk" PRIMARY KEY("user_id","resource_id"),
	CONSTRAINT "user_resources_quantity_check" CHECK ("user_resources"."quantity" >= 0)
);
--> statement-breakpoint
ALTER TABLE "recipes" ALTER COLUMN "tokens" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "pass_segment_options" ADD CONSTRAINT "pass_segment_options_segment_id_pass_segments_id_fk" FOREIGN KEY ("segment_id") REFERENCES "public"."pass_segments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pass_segment_options" ADD CONSTRAINT "pass_segment_options_resource_id_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."resources"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pass_segment_options" ADD CONSTRAINT "pass_segment_options_resource_group_id_resource_groups_id_fk" FOREIGN KEY ("resource_group_id") REFERENCES "public"."resource_groups"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_crafts" ADD CONSTRAINT "recipe_crafts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_crafts" ADD CONSTRAINT "recipe_crafts_recipe_id_recipes_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipes"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_inputs" ADD CONSTRAINT "recipe_inputs_recipe_id_recipes_id_fk" FOREIGN KEY ("recipe_id") REFERENCES "public"."recipes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_inputs" ADD CONSTRAINT "recipe_inputs_resource_id_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."resources"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recipe_inputs" ADD CONSTRAINT "recipe_inputs_resource_group_id_resource_groups_id_fk" FOREIGN KEY ("resource_group_id") REFERENCES "public"."resource_groups"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resources" ADD CONSTRAINT "resources_group_id_resource_groups_id_fk" FOREIGN KEY ("group_id") REFERENCES "public"."resource_groups"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_pass_claims" ADD CONSTRAINT "user_pass_claims_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_pass_claims" ADD CONSTRAINT "user_pass_claims_segment_id_pass_segments_id_fk" FOREIGN KEY ("segment_id") REFERENCES "public"."pass_segments"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_pass_claims" ADD CONSTRAINT "user_pass_claims_option_id_pass_segment_options_id_fk" FOREIGN KEY ("option_id") REFERENCES "public"."pass_segment_options"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_pass_claims" ADD CONSTRAINT "user_pass_claims_granted_resource_id_resources_id_fk" FOREIGN KEY ("granted_resource_id") REFERENCES "public"."resources"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_resources" ADD CONSTRAINT "user_resources_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_resources" ADD CONSTRAINT "user_resources_resource_id_resources_id_fk" FOREIGN KEY ("resource_id") REFERENCES "public"."resources"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "pass_segment_options_segment_id_idx" ON "pass_segment_options" USING btree ("segment_id");--> statement-breakpoint
CREATE INDEX "pass_segments_position_idx" ON "pass_segments" USING btree ("position");--> statement-breakpoint
CREATE INDEX "recipe_crafts_user_id_idx" ON "recipe_crafts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "recipe_crafts_recipe_id_idx" ON "recipe_crafts" USING btree ("recipe_id");--> statement-breakpoint
CREATE INDEX "recipe_crafts_status_idx" ON "recipe_crafts" USING btree ("status");--> statement-breakpoint
CREATE UNIQUE INDEX "recipe_inputs_recipe_slot_uidx" ON "recipe_inputs" USING btree ("recipe_id","slot_index");--> statement-breakpoint
CREATE INDEX "recipe_inputs_recipe_id_idx" ON "recipe_inputs" USING btree ("recipe_id");--> statement-breakpoint
CREATE INDEX "resources_group_id_idx" ON "resources" USING btree ("group_id");--> statement-breakpoint
CREATE INDEX "user_pass_claims_user_id_idx" ON "user_pass_claims" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "user_pass_claims_user_segment_uidx" ON "user_pass_claims" USING btree ("user_id","segment_id");