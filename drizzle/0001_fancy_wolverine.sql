CREATE TABLE "idempotency_keys" (
	"key" text PRIMARY KEY NOT NULL,
	"player_id" integer,
	"result" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "scheduler_state" (
	"job" text PRIMARY KEY NOT NULL,
	"last_run_at" timestamp NOT NULL
);
