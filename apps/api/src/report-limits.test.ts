import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { itemReports, items } from '@revisionden/db';
import { syncContent } from './learning/content-sync';
import { quarantinedItemIds } from './routes/quarantine';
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

beforeAll(async () => {
  t = await createTestContext();
  await syncContent(t.db, { topicTrees: [testTopicTree], items: testItems });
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
    const bodies = await Promise.all(both.map((r) => r.json()));
    expect(bodies[0].reportId).toBe(bodies[1].reportId);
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

    // A day later the family's reports hide items for everyone again.
    t.clock.advance(DAY + 1000);
    const again = await t.signInStudent(spammer.studentId); // the old session has expired
    const later = await report(again, 'cap-item-later');
    expect(await later.json()).toMatchObject({ quarantined: true });
  });
});
