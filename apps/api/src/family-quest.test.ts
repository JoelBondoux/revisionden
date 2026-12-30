import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { attempts, items } from '@revisionden/db';
import { FamilyQuestSchema, ParentQuestSchema } from '@revisionden/core';
import { syncContent } from './learning/content-sync';
import { AVATAR, createTestContext, jsonRequest, type TestContext } from './test/helpers';
import { testItems, testTopicTree } from './test/learning-fixtures';

/** PL18: one weekly goal the children of a family share. Off until a parent turns it on. */
type H = Record<string, string>;
let t: TestContext;
let itemId: string;
beforeAll(async () => {
  t = await createTestContext();
  await syncContent(t.db, { topicTrees: [testTopicTree], items: testItems });
  itemId = (await t.db.select({ id: items.id }).from(items).limit(1))[0]!.id;
});
afterAll(() => t.close());

const addSibling = async (parent: { headers: H }, nickname: string) => {
  const res = await t.app.request(
    '/v1/students',
    jsonRequest('POST', { nickname, avatarCode: AVATAR, yearGroup: 10 }, parent.headers),
  );
  expect(res.status).toBe(201);
  const { id } = (await res.json()) as { id: string };
  return { id, headers: await t.signInStudent(id) };
};
const set = (headers: H, on: boolean) =>
  t.app.request('/v1/family/quest', jsonRequest('PUT', { on }, headers));
const parentView = async (headers: H) =>
  ParentQuestSchema.parse(await (await t.app.request('/v1/family/quest', { headers })).json());
const childView = async (headers: H) => {
  const res = await t.app.request('/v1/student/quest', { headers });
  expect(res.status).toBe(200);
  return FamilyQuestSchema.parse(await res.json());
};
const practise = (studentId: string, daysAgo: number) =>
  t.db.insert(attempts).values({
    studentId,
    itemId,
    correct: false,
    createdAt: new Date(t.clock.now().getTime() - daysAgo * 86_400_000),
  });

describe('the family quest (PL18)', () => {
  it('is off until a parent turns it on, and a child cannot', async () => {
    const first = await t.familyStudent('quest_one');
    await addSibling(first.parent, 'quest_two');
    expect(await parentView(first.parent.headers)).toEqual({ on: false, children: 2 });
    expect(await childView(first.headers)).toEqual({ on: false });
    expect((await set(first.headers, true)).status).toBe(401);
    expect((await set(first.parent.headers, true)).status).toBe(200);
    expect((await childView(first.headers)).on).toBe(true);
    // Both parents can see who changed it.
    const log = (await (
      await t.app.request('/v1/family/events', { headers: first.parent.headers })
    ).json()) as { events: { what: string }[] };
    expect(log.events.map((e) => e.what)).toContain('turned on the family picture');
    await set(first.parent.headers, false);
    expect(await childView(first.headers)).toEqual({ on: false });
  });

  it('shows every child the same picture and never who added what', async () => {
    const first = await t.familyStudent('share_one');
    const second = await addSibling(first.parent, 'share_two');
    await set(first.parent.headers, true);
    // Practice in an earlier week than the one it was turned on in never counts.
    for (const ago of [1, 2, 8, 9, 10]) await practise(first.studentId, ago);
    const mine = await childView(first.headers);
    expect(await childView(second.headers)).toEqual(mine);
    expect(Object.keys(mine).sort()).toEqual(['finished', 'on', 'parts', 'picture']);
    expect(JSON.stringify(await parentView(first.parent.headers))).not.toMatch(/share_|days/);
  });

  it('needs two children, and never mixes families', async () => {
    const only = await t.familyStudent('only_one');
    await set(only.parent.headers, true);
    expect(await childView(only.headers)).toEqual({ on: false });
    expect(await parentView(only.parent.headers)).toEqual({ on: true, children: 1 });
  });

  it('is in the family’s data download', async () => {
    const { parent } = await t.familyStudent('export_one');
    await set(parent.headers, true);
    const res = await t.app.request('/v1/export', { headers: parent.headers });
    const body = (await res.json()) as { family: { questOn: boolean; questSince: string } };
    expect(body.family.questOn).toBe(true);
    expect(body.family.questSince).toBeTruthy();
  });

  it('needs a signed-in student or parent', async () => {
    expect((await t.app.request('/v1/student/quest')).status).toBe(401);
    expect((await t.app.request('/v1/family/quest')).status).toBe(401);
  });
});
