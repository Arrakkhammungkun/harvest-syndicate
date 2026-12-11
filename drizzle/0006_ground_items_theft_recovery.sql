CREATE TABLE "ground_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"zone" text NOT NULL,
	"tx" smallint NOT NULL,
	"ty" smallint NOT NULL,
	"item_id" text NOT NULL,
	"qty" integer NOT NULL,
	"star" smallint,
	"rotten" boolean DEFAULT false NOT NULL,
	"aged_seconds" double precision DEFAULT 0 NOT NULL,
	"aged_at" timestamp with time zone DEFAULT now() NOT NULL,
	"reserved_for" integer,
	"reserved_until" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "ground_qty_pos" CHECK ("ground_items"."qty" > 0)
);
--> statement-breakpoint
ALTER TABLE "theft_events" ADD COLUMN "star" smallint;--> statement-breakpoint
ALTER TABLE "theft_events" ADD COLUMN "recovered_qty" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "ground_items" ADD CONSTRAINT "ground_items_reserved_for_players_id_fk" FOREIGN KEY ("reserved_for") REFERENCES "public"."players"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "ground_zone_xy_idx" ON "ground_items" USING btree ("zone","tx","ty");--> statement-breakpoint
CREATE INDEX "theft_thief_victim_idx" ON "theft_events" USING btree ("thief_id","victim_id");--> statement-breakpoint
ALTER TABLE "theft_events" ADD CONSTRAINT "theft_recovered_range" CHECK ("theft_events"."recovered_qty" >= 0 and "theft_events"."recovered_qty" <= "theft_events"."qty");