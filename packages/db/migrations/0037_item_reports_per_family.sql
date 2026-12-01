-- F34: keep one report per family per item version before the unique index. A decided report
-- wins over an open one, then the earliest.
DELETE FROM "item_reports" r USING (
  SELECT "id", row_number() OVER (
    PARTITION BY "family_id", "item_id", "item_version"
    ORDER BY ("status" <> 'open') DESC, "created_at", "id"
  ) AS n FROM "item_reports"
) d WHERE r."id" = d."id" AND d.n > 1;--> statement-breakpoint
CREATE UNIQUE INDEX "item_reports_family_item_version_idx" ON "item_reports" USING btree ("family_id","item_id","item_version");--> statement-breakpoint
CREATE INDEX "item_reports_family_created_idx" ON "item_reports" USING btree ("family_id","created_at");
