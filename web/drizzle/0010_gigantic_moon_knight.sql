CREATE TABLE "computer_pairing_sessions" (
	"id" serial PRIMARY KEY NOT NULL,
	"code" text NOT NULL,
	"claim_token_hash" text NOT NULL,
	"in_game_computer_id" integer,
	"computer_label" text,
	"approved_computer_id" integer,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "computer_pairing_sessions_claim_token_hash_unique" UNIQUE("claim_token_hash")
);
--> statement-breakpoint
ALTER TABLE "computer_pairing_sessions" ADD CONSTRAINT "computer_pairing_sessions_approved_computer_id_computers_id_fk" FOREIGN KEY ("approved_computer_id") REFERENCES "public"."computers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "computer_pairing_sessions_code_idx" ON "computer_pairing_sessions" USING btree ("code");--> statement-breakpoint
CREATE INDEX "computer_pairing_sessions_expires_at_idx" ON "computer_pairing_sessions" USING btree ("expires_at");