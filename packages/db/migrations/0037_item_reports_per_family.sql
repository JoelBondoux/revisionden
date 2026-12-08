CREATE TABLE "report_allowances" (
	"family_id" uuid NOT NULL,
	"day" date NOT NULL,
	"used" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "report_allowances_family_id_day_pk" PRIMARY KEY("family_id","day")
);
--> statement-breakpoint
ALTER TABLE "item_reports" ADD COLUMN "hides_globally" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "report_allowances" ADD CONSTRAINT "report_allowances_family_id_families_id_fk" FOREIGN KEY ("family_id") REFERENCES "public"."families"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
-- F34: keep one report per family per item version before the unique index. A decided report
-- wins over an open one, then the earliest.
DELETE FROM "item_reports" r USING (
  SELECT "id", row_number() OVER (
    PARTITION BY "family_id", "item_id", "item_version"
    ORDER BY ("status" <> 'open') DESC, "created_at", "id"
  ) AS n FROM "item_reports"
) d WHERE r."id" = d."id" AND d.n > 1;--> statement-breakpoint
-- A report-caused hide with no open report left would never be released (Codex on #598): give
-- the item back its status, as deciding the last open report would have done.
UPDATE "items" i SET "status" = coalesce(q."previous_status", 'draft')
FROM "quarantined_items" q
WHERE i."content_id" = q."item_id" AND q."cause" = 'report' AND i."status" = 'quarantined'
  AND NOT EXISTS (
    SELECT 1 FROM "item_reports" r WHERE r."item_id" = q."item_id" AND r."status" = 'open'
  );--> statement-breakpoint
DELETE FROM "quarantined_items" q
WHERE q."cause" = 'report'
  AND NOT EXISTS (
    SELECT 1 FROM "item_reports" r WHERE r."item_id" = q."item_id" AND r."status" = 'open'
  );--> statement-breakpoint
CREATE UNIQUE INDEX "item_reports_family_item_version_idx" ON "item_reports" USING btree ("family_id","item_id","item_version");