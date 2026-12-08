import { Hono } from 'hono';
import { and, eq, ne, sql } from 'drizzle-orm';
import { z } from 'zod';
import {
  itemReports,
  items,
  quarantinedItems,
  REPORT_REASONS,
  reportAllowances,
  type Database,
} from '@revisionden/db';
import type { AppEnv } from '../context';
import { notFound } from '../errors';
import { readJson } from '../http';
import type { Clock } from '../rate-limit';

/** Content ids, as in content/ (lowercase words joined by hyphens). */
export const ContentIdSchema = z
  .string()
  .max(120)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'must be a content id');

// Only a reason: no free text, so a report can never carry personal data. The version comes
// from the item when it is in the database.
const ReportSchema = z
  .object({ itemVersion: z.number().int().min(1).optional(), reason: z.enum(REPORT_REASONS) })
  .strict();

/** Content ids of every item hidden from students. */
export async function quarantinedItemIds(db: Database): Promise<Set<string>> {
  const rows = await db.select({ itemId: quarantinedItems.itemId }).from(quarantinedItems);
  return new Set(rows.map((r) => r.itemId));
}

export async function isQuarantined(db: Database, itemId: string): Promise<boolean> {
  const [row] = await db
    .select({ itemId: quarantinedItems.itemId })
    .from(quarantinedItems)
    .where(eq(quarantinedItems.itemId, itemId));
  return Boolean(row);
}

/**
 * Hides an item now: records it in quarantined_items and sets its status in items to
 * 'quarantined', which the learning loop's content gate never serves. A stronger cause
 * (confirmed error) replaces a weaker one (report).
 */
export async function quarantine(
  db: Database,
  itemId: string,
  itemVersion: number,
  cause: 'report' | 'confirmed_error' | 'batch_failed',
) {
  const [row] = await db
    .select({ status: items.status })
    .from(items)
    .where(eq(items.contentId, itemId));
  const values = {
    itemId,
    itemVersion,
    cause,
    previousStatus: row && row.status !== 'quarantined' ? row.status : null,
  };
  if (cause === 'report') {
    await db.insert(quarantinedItems).values(values).onConflictDoNothing();
  } else {
    await db
      .insert(quarantinedItems)
      .values(values)
      .onConflictDoUpdate({ target: quarantinedItems.itemId, set: { cause, itemVersion } });
  }
  await db.update(items).set({ status: 'quarantined' }).where(eq(items.contentId, itemId));
}

/** Releases an item hidden only by reports once none is left open, restoring its status. */
export async function releaseIfNoOpenReports(db: Database, itemId: string, exceptReportId: string) {
  const open = await db
    .select({ id: itemReports.id })
    .from(itemReports)
    .where(
      and(
        eq(itemReports.itemId, itemId),
        eq(itemReports.status, 'open'),
        // F34: a family-only report (over that family's daily cap) never keeps it hidden for all.
        eq(itemReports.hidesGlobally, true),
        ne(itemReports.id, exceptReportId),
      ),
    );
  if (open.length > 0) return;
  const released = await db
    .delete(quarantinedItems)
    .where(and(eq(quarantinedItems.itemId, itemId), eq(quarantinedItems.cause, 'report')))
    .returning({ previousStatus: quarantinedItems.previousStatus });
  if (released.length === 0) return;
  await db
    .update(items)
    // Unknown previous status: 'draft', which is never served in production.
    .set({ status: released[0]!.previousStatus ?? 'draft' })
    .where(and(eq(items.contentId, itemId), eq(items.status, 'quarantined')));
}

/**
 * Run after every content sync (which copies statuses from content/): keeps quarantined items
 * hidden, and lifts a confirmed-error quarantine once a newer version of the item has arrived
 * (a fixed version has been through the pipeline again).
 */
export async function reapplyQuarantine(db: Database) {
  await db.execute(sql`
    delete from ${quarantinedItems} q using ${items} i
    where i.content_id = q.item_id and q.cause = 'confirmed_error' and i.version > q.item_version`);
  await db.execute(sql`
    update ${quarantinedItems} q set previous_status = i.status from ${items} i
    where i.content_id = q.item_id and i.status <> 'quarantined'`);
  await db.execute(sql`
    update ${items} set status = 'quarantined'
    where content_id in (select item_id from ${quarantinedItems})`);
}

const isUuid = (id: string) => z.string().uuid().safeParse(id).success;

/** F34: reports a family may make in a day that hide an item for every family. */
export const DAILY_HIDING_REPORTS = 20;

/**
 * F34: claims one of the family's reports that hide for everyone today. One atomic upsert, so a
 * burst of reports at once can't pass the cap (no transactions on the Neon HTTP driver).
 */
export async function claimHidingAllowance(db: Database, familyId: string, day: string) {
  const claimed = await db
    .insert(reportAllowances)
    .values({ familyId, day, used: 1 })
    .onConflictDoUpdate({
      target: [reportAllowances.familyId, reportAllowances.day],
      set: { used: sql`${reportAllowances.used} + 1` },
      setWhere: sql`${reportAllowances.used} < ${DAILY_HIDING_REPORTS}`,
    })
    .returning({ used: reportAllowances.used });
  return claimed.length > 0;
}

/** Gives back a claim whose report turned out to be a repeat (never below zero). */
export async function refundHidingAllowance(db: Database, familyId: string, day: string) {
  await db
    .update(reportAllowances)
    .set({ used: sql`${reportAllowances.used} - 1` })
    .where(
      and(
        eq(reportAllowances.familyId, familyId),
        eq(reportAllowances.day, day),
        sql`${reportAllowances.used} > 0`,
      ),
    );
}

/**
 * F34 (Codex on #598): a duplicate that claimed a slot and hid the item lost the insert race to
 * the family's other report. If that winner is still open and hid only for the family, it takes
 * over the hide for everyone and the slot stays used, so the hide is always backed by a counted
 * report. Otherwise the loser gives its slot back, and if the winner was already decided "no
 * error" (its release ran before the loser's hide landed), the item is released again (lead,
 * train #608). One atomic update for the takeover.
 */
export async function settleLostDuplicate(
  db: Database,
  winnerId: string,
  itemId: string,
  familyId: string,
  day: string,
) {
  const adopted = await db
    .update(itemReports)
    .set({ hidesGlobally: true })
    .where(
      and(
        eq(itemReports.id, winnerId),
        eq(itemReports.status, 'open'),
        eq(itemReports.hidesGlobally, false),
      ),
    )
    .returning({ id: itemReports.id });
  if (adopted.length > 0) return;
  await refundHidingAllowance(db, familyId, day);
  const [winner] = await db
    .select({ status: itemReports.status })
    .from(itemReports)
    .where(eq(itemReports.id, winnerId));
  if (winner?.status === 'no_error') await releaseIfNoOpenReports(db, itemId, winnerId);
}

/** POST /items/:itemId/reports for a student (under /v1/student) or a parent (under /v1). */
export function reportRoutes(db: Database, reportedBy: 'student' | 'parent', clock: Clock) {
  const app = new Hono<AppEnv>();
  app.post('/items/:itemId/reports', async (c) => {
    const param = c.req.param('itemId');
    const input = await readJson(c, ReportSchema);
    // The app knows an item by its database id; content tools use the content id.
    const [row] = await db
      .select({ contentId: items.contentId, version: items.version })
      .from(items)
      .where(
        isUuid(param) ? eq(items.id, param) : eq(items.contentId, ContentIdSchema.parse(param)),
      );
    // F34: a report names an item in the database, so it can't hide made-up ids.
    if (!row?.contentId) throw notFound('No such item');
    const itemId = row.contentId;
    const itemVersion = input.itemVersion ?? row.version;
    const familyId = reportedBy === 'student' ? c.var.student.familyId : c.var.parent.familyId;
    const sameReport = and(
      eq(itemReports.familyId, familyId),
      eq(itemReports.itemId, itemId),
      eq(itemReports.itemVersion, itemVersion),
    );
    // F34: a family's repeat report of the same version adds nothing.
    const [earlier] = await db.select({ id: itemReports.id }).from(itemReports).where(sameReport);
    if (earlier) {
      return c.json({ reportId: earlier.id, quarantined: await isQuarantined(db, itemId) }, 200);
    }
    // F34: over the daily cap the report is kept for triage but hides the item only for this
    // family (the tier filter's pickableFor leaves out items the family has reported). The
    // allowance is claimed with one atomic upsert, so a burst of reports can't pass the cap.
    const day = clock.now().toISOString().slice(0, 10);
    const hides = await claimHidingAllowance(db, familyId, day);
    // Hide first: even if recording the report fails, no student sees the item meanwhile.
    if (hides) await quarantine(db, itemId, itemVersion, 'report');
    const [report] = await db
      .insert(itemReports)
      .values({
        itemId,
        itemVersion,
        reason: input.reason,
        reportedBy,
        familyId,
        hidesGlobally: hides,
        createdAt: clock.now(),
      })
      .onConflictDoNothing()
      .returning({ id: itemReports.id });
    if (!report) {
      // Two taps at once: the other one recorded it. A repeat adds nothing, but a hide this one
      // made must stay backed by a counted report (Codex on #598).
      const [other] = await db.select({ id: itemReports.id }).from(itemReports).where(sameReport);
      if (hides) await settleLostDuplicate(db, other!.id, itemId, familyId, day);
      return c.json({ reportId: other!.id, quarantined: await isQuarantined(db, itemId) }, 200);
    }
    return c.json({ reportId: report.id, quarantined: hides }, 201);
  });
  return app;
}
