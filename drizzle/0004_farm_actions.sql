CREATE TABLE "farm_plots" (
	"zone" text NOT NULL,
	"plot" text NOT NULL,
	"owner_id" integer NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "farm_plots_zone_plot_pk" PRIMARY KEY("zone","plot")
);
--> statement-breakpoint
DROP INDEX "farm_tiles_owner_xy_uq";--> statement-breakpoint
ALTER TABLE "players" ADD COLUMN "stamina" double precision;--> statement-breakpoint
ALTER TABLE "players" ADD COLUMN "stamina_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "farm_tiles" ADD COLUMN "zone" text NOT NULL;--> statement-breakpoint
ALTER TABLE "farm_tiles" ADD COLUMN "planted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "farm_tiles" ADD COLUMN "last_harvest_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "farm_tiles" ADD COLUMN "waterings" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "farm_plots" ADD CONSTRAINT "farm_plots_owner_id_players_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."players"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "farm_plots_owner_idx" ON "farm_plots" USING btree ("owner_id");--> statement-breakpoint
CREATE UNIQUE INDEX "farm_tiles_zone_xy_uq" ON "farm_tiles" USING btree ("zone","tx","ty");--> statement-breakpoint
CREATE INDEX "farm_tiles_owner_idx" ON "farm_tiles" USING btree ("owner_id");--> statement-breakpoint
ALTER TABLE "farm_tiles" DROP COLUMN "planted_day";--> statement-breakpoint
ALTER TABLE "farm_tiles" DROP COLUMN "growth_days";--> statement-breakpoint
ALTER TABLE "farm_tiles" DROP COLUMN "last_watered_day";--> statement-breakpoint
ALTER TABLE "farm_tiles" DROP COLUMN "last_eval_day";--> statement-breakpoint
ALTER TABLE "farm_tiles" DROP COLUMN "watered_every_day";