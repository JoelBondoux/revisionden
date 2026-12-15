ALTER TABLE "items" ADD COLUMN "servable_since" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "whats_new_seen_at" timestamp with time zone;--> statement-breakpoint
-- W10: items verified before this change count as long servable, so they never show as new.
UPDATE "items" SET "servable_since" = '2000-01-01T00:00:00Z' WHERE "status" = 'verified';
