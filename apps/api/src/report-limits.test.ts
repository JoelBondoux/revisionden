import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { itemReports, items, reportAllowances, reviewerRoles, students } from '@revisionden/db';
import { syncContent, type ContentItem } from './learning/content-sync';
import {
  claimHidingAllowance,
  quarantine,
  quarantinedItemIds,
  refundHidingAllowance,
  settleLostDuplicate,
} from './routes/quarantine';
import { createTestContext, jsonRequest, type TestContext } from './test/helpers';
import { TEST_SUBJECT, testItems, testTopicTree } from './test/learning-fixtures';

type H = Record<string, string>;

/**
 * F34 (lead ruling on a Codex security finding): one account could hide every item for every
 * family by scripting reports. A family's repeat report of the same item version adds nothing,
 * and over 20 reports in 24 hours a report is still recorded for triage but no longer hides the
 * item for everyone; it still hides it for the reporting family.
 */
let t: TestContext;
const DAY = 86_400_000;

/** Made-up items to report (not educational content), so each report names a real item. */
const extra = (id: string, version = 1): ContentItem => ({
  ...testItems[1]!,
  id,
  topic: 'test-topic-b',
  verification: { status: 'verified', version, checks: [] },
});
const REPORTABLE = [
  'repeat-item',
  'versioned-item',
  'double-tap-item',
  'cap-item-later',
  'shared-item',
  'race-item-a',
  'race-item-b',
  'race-item-c',
  ...Array.from({ length: 20 }, (_, i) => `cap-item-${i + 1}`),
  ...Array.from({ length: 25 }, (_, i) => `burst-item-${i + 1}`),
  ...Array.from({ length: 20 }, (_, i) => `fill-item-${i + 1}`),
];
const content = (overrides: ContentItem[] = []) => ({
  topicTrees: [testTopicTree],
  items: [
    ...testItems.filter((i) => !overrides.some((o) => o.id === i.id)),
    ...REPORTABLE.map((id) => extra(id)),
    ...overrides,
  ],
});

beforeAll(async () => {
  t = await createTestContext();
  await syncContent(t.db, content());
});
afterAll(async () => {
  await t.close();
});

const report = (headers: H, itemId: string, itemVersion = 1, base = '/v1/student') =>
  t.app.request(
    `${base}/items/${itemId}/reports`,
    jsonRequest('POST', { itemVersion, reason: 'wrong_answer' }, headers),
  );

const reportsFor = async (itemId: string) =>
  t.db.select().from(itemReports).where(eq(itemReports.itemId, itemId));

describe('one report per family per item version (F34)', () => {
  it('a repeat report from the same family is accepted but adds no new report', async () => {
    const kid = await t.familyStudent('repeat_kid', [TEST_SUBJECT]);
    const first = await report(kid.headers, 'repeat-item');
    expect(first.status).toBe(201);
    const second = await report(kid.headers, 'repeat-item');
    expect(second.status).toBe(200);
    expect(await second.json()).toMatchObject({ quarantined: true });
    // The family's parent reporting it too counts as the same family.
    const parent = await report(kid.parent.headers, 'repeat-item', 1, '/v1');
    expect(parent.status).toBe(200);
    expect(await reportsFor('repeat-item')).toHaveLength(1);
  });

  it('two taps at once make one report, and both are told it is hidden', async () => {
    const kid = await t.familyStudent('double_tap_kid', [TEST_SUBJECT]);
    const both = await Promise.all([
      report(kid.headers, 'double-tap-item'),
      report(kid.headers, 'double-tap-item'),
    ]);
    expect(both.map((r) => r.status).sort()).toEqual([200, 201]);
    const bodies = (await Promise.all(both.map((r) => r.json()))) as { reportId: string }[];
    expect(bodies[0]!.reportId).toBe(bodies[1]!.reportId);
    expect(await reportsFor('double-tap-item')).toHaveLength(1);
  });

  it('a report of a newer version, or from another family, is a new report', async () => {
    const one = await t.familyStudent('version_kid', [TEST_SUBJECT]);
    const two = await t.familyStudent('other_family_kid', [TEST_SUBJECT]);
    expect((await report(one.headers, 'versioned-item', 1)).status).toBe(201);
    expect((await report(one.headers, 'versioned-item', 2)).status).toBe(201);
    expect((await report(two.headers, 'versioned-item', 2)).status).toBe(201);
    expect(await reportsFor('versioned-item')).toHaveLength(3);
  });
});

describe('reports name a real item (F34)', () => {
  it('refuses a report of a content id that is not in the database, and hides nothing', async () => {
    const kid = await t.familyStudent('unknown_item_kid', [TEST_SUBJECT]);
    expect((await report(kid.headers, 'no-such-item')).status).toBe(404);
    expect(await reportsFor('no-such-item')).toEqual([]);
    expect((await quarantinedItemIds(t.db)).has('no-such-item')).toBe(false);
  });
});

describe('a daily cap on reports that hide items for everyone (F34)', () => {
  it('over 20 reports in 24 hours, a report is recorded but hides the item only for that family', async () => {
    const spammer = await t.familyStudent('cap_kid', [TEST_SUBJECT]);
    const other = await t.familyStudent('cap_other_kid', [TEST_SUBJECT]);
    for (let i = 1; i <= 20; i++) {
      const res = await report(spammer.headers, `cap-item-${i}`);
      expect(res.status).toBe(201);
      expect(await res.json()).toMatchObject({ quarantined: true });
    }
    // The 21st: a real item in a lesson.
    const [row] = await t.db.select().from(items).where(eq(items.contentId, 'test-mc-0001'));
    const over = await report(spammer.headers, 'test-mc-0001');
    expect(over.status).toBe(201);
    expect(await over.json()).toMatchObject({ quarantined: false });
    expect(await reportsFor('test-mc-0001')).toHaveLength(1);
    expect((await quarantinedItemIds(t.db)).has('test-mc-0001')).toBe(false);

    const lesson = async (headers: H) =>
      JSON.stringify(
        await (
          await t.app.request('/v1/student/learn/lesson?topicId=test-topic-a&count=20', {
            headers,
          })
        ).json(),
      );
    expect(await lesson(spammer.headers)).not.toContain(row!.id);
    expect(await lesson(other.headers)).toContain(row!.id);

    // A newer version of the item lifts the family's own hide, as with a confirmed error.
    const [card] = testItems.filter((i) => i.id === 'test-mc-0001');
    await syncContent(
      t.db,
      content([{ ...card!, verification: { ...card!.verification, version: 2 } }]),
    );
    expect(await lesson(spammer.headers)).toContain(row!.id);

    // A day later the family's reports hide items for everyone again.
    t.clock.advance(DAY + 1000);
    const again = await t.signInStudent(spammer.studentId); // the old session has expired
    const later = await report(again, 'cap-item-later');
    expect(await later.json()).toMatchObject({ quarantined: true });
  });
});

describe('the daily cap holds under load and only counts reports that hid for everyone (F34)', () => {
  it('a burst of reports at once from one family hides at most 20 items for everyone', async () => {
    const kid = await t.familyStudent('burst_kid', [TEST_SUBJECT]);
    const ids = Array.from({ length: 25 }, (_, i) => `burst-item-${i + 1}`);
    await Promise.all(ids.map((id) => report(kid.headers, id)));
    const hidden = await quarantinedItemIds(t.db);
    expect(ids.filter((id) => hidden.has(id))).toHaveLength(20);
  });

  it("a family-only report does not keep an item hidden for everyone after another family's report is cleared", async () => {
    const capped = await t.familyStudent('capped_kid', [TEST_SUBJECT]);
    for (let i = 1; i <= 20; i++) await report(capped.headers, `fill-item-${i}`);
    const familyOnly = await report(capped.headers, 'shared-item');
    expect(await familyOnly.json()).toMatchObject({ quarantined: false });
    const other = await t.familyStudent('other_kid', [TEST_SUBJECT]);
    const global = (await (await report(other.headers, 'shared-item')).json()) as {
      reportId: string;
      quarantined: boolean;
    };
    expect(global.quarantined).toBe(true);

    const reviewer = await t.signInParent();
    await t.db.insert(reviewerRoles).values({ authUserId: reviewer.userId, role: 'content-lead' });
    const decided = await t.app.request(
      `/v1/review/reports/${global.reportId}/decision`,
      jsonRequest('POST', { decision: 'no_error' }, reviewer.headers),
    );
    expect(decided.status).toBe(200);
    expect((await quarantinedItemIds(t.db)).has('shared-item')).toBe(false);
  });
});

describe('a duplicate that loses a race gives its allowance back (F34, Codex on #598)', () => {
  it('a refunded claim leaves the family with the same number of reports that hide for everyone', async () => {
    const kid = await t.familyStudent('refund_kid', [TEST_SUBJECT]);
    const [{ familyId }] = (await t.db
      .select({ familyId: students.familyId })
      .from(students)
      .where(eq(students.id, kid.studentId))) as [{ familyId: string }];
    const day = t.clock.now().toISOString().slice(0, 10);
    const used = async () =>
      (await t.db.select().from(reportAllowances).where(eq(reportAllowances.familyId, familyId)))[0]
        ?.used ?? 0;
    expect(await claimHidingAllowance(t.db, familyId, day)).toBe(true);
    expect(await claimHidingAllowance(t.db, familyId, day)).toBe(true);
    expect(await used()).toBe(2);
    await refundHidingAllowance(t.db, familyId, day);
    expect(await used()).toBe(1);
    // Never below zero.
    await refundHidingAllowance(t.db, familyId, day);
    await refundHidingAllowance(t.db, familyId, day);
    expect(await used()).toBe(0);
  });
});

describe('a duplicate that hid the item takes over a family-only winner (F34, Codex on #598)', () => {
  const setUp = async (
    nickname: string,
    itemId: string,
    winnerHides: boolean,
    winnerStatus: 'open' | 'no_error' = 'open',
  ) => {
    const kid = await t.familyStudent(nickname, [TEST_SUBJECT]);
    const [{ familyId }] = (await t.db
      .select({ familyId: students.familyId })
      .from(students)
      .where(eq(students.id, kid.studentId))) as [{ familyId: string }];
    const day = t.clock.now().toISOString().slice(0, 10);
    // The losing request claimed the family's 20th slot; the winner was recorded first.
    await t.db.insert(reportAllowances).values({ familyId, day, used: 20 });
    const [winner] = await t.db
      .insert(itemReports)
      .values({
        itemId,
        itemVersion: 1,
        reason: 'wrong_answer',
        reportedBy: 'student',
        familyId,
        hidesGlobally: winnerHides,
        status: winnerStatus,
      })
      .returning({ id: itemReports.id });
    const used = async () =>
      (
        await t.db.select().from(reportAllowances).where(eq(reportAllowances.familyId, familyId))
      )[0]!.used;
    const hides = async () =>
      (await t.db.select().from(itemReports).where(eq(itemReports.id, winner!.id)))[0]!
        .hidesGlobally;
    return { familyId, day, winner: winner!.id, used, hides };
  };

  it('a winner that hid only for the family now owns the hide for everyone, and the slot stays used', async () => {
    const s = await setUp('race_kid_a', 'race-item-a', false);
    await settleLostDuplicate(t.db, s.winner, 'race-item-a', s.familyId, s.day);
    expect(await s.hides()).toBe(true);
    expect(await s.used()).toBe(20);
  });

  it('a winner that already hid for everyone keeps it, and the loser gives its slot back', async () => {
    const s = await setUp('race_kid_b', 'race-item-b', true);
    await settleLostDuplicate(t.db, s.winner, 'race-item-b', s.familyId, s.day);
    expect(await s.hides()).toBe(true);
    expect(await s.used()).toBe(19);
  });

  it('a loser that hid the item after the winner was decided "no error" releases it again (lead, train #608)', async () => {
    // The winner was recorded and decided "no error" (item released) before the loser's hide
    // landed, so nothing open is left to keep the item hidden.
    const s = await setUp('race_kid_c', 'race-item-c', false, 'no_error');
    await quarantine(t.db, 'race-item-c', 1, 'report');
    await settleLostDuplicate(t.db, s.winner, 'race-item-c', s.familyId, s.day);
    expect((await quarantinedItemIds(t.db)).has('race-item-c')).toBe(false);
    const [item] = await t.db.select().from(items).where(eq(items.contentId, 'race-item-c'));
    expect(item!.status).toBe('verified');
    // A decided report never takes the hide over, so the loser's slot comes back.
    expect(await s.hides()).toBe(false);
    expect(await s.used()).toBe(19);
  });
});
