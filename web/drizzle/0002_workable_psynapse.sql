CREATE TABLE "slack_chat_messages" (
	"id" serial PRIMARY KEY NOT NULL,
	"slack_ts" text NOT NULL,
	"author" text NOT NULL,
	"content" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "slack_chat_messages_slack_ts_unique" UNIQUE("slack_ts")
);
--> statement-breakpoint
CREATE INDEX "slack_chat_messages_created_at_idx" ON "slack_chat_messages" USING btree ("created_at");