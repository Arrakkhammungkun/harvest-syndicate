CREATE TABLE "economy_ledger" (
	"id" serial PRIMARY KEY NOT NULL,
	"player_id" integer,
	"delta" bigint NOT NULL,
	"reason" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "players" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"cash" bigint DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "players_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "telemetry_events" (
	"id" serial PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"player_id" integer,
	"payload" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "economy_ledger" ADD CONSTRAINT "economy_ledger_player_id_players_id_fk" FOREIGN KEY ("player_id") REFERENCES "public"."players"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ledger_player_idx" ON "economy_ledger" USING btree ("player_id","created_at");--> statement-breakpoint
CREATE INDEX "telemetry_type_idx" ON "telemetry_events" USING btree ("type","created_at");