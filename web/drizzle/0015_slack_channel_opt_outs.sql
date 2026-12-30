CREATE TABLE "slack_channel_opt_outs" (
	"slack_id" text PRIMARY KEY NOT NULL,
	"left_at" timestamp with time zone DEFAULT now() NOT NULL
);
