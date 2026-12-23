import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fileURLToPath } from 'node:url';
import { enrolments, items } from '@revisionden/db';
import { readContentDir } from './learning/content-files';
import { syncContent } from './learning/content-sync';
import { createTestContext, type TestContext } from './test/helpers';

/**
 * S8: which pupils get the transformer and gas questions, with the real topic tree and the real
 * items. The transformer power equation is on the Combined Science list (Higher); transformer
 * turns and pressure x volume are in separate Physics only (turns Higher, gases both tiers).
 */
const LEAVES = ['gcse-physics-6-4-3', 'gcse-physics-7-5-1', 'gcse-physics-8-3-2'];
const FAMILIES = {
  power: 'transformer-power-four-ways',
  turns: 'transformer-turns-four-ways',
  gas: 'gas-pressure-volume-four-ways',
};

let t: TestContext;
const familyOf = new Map<string, string>();

beforeAll(async () => {
  t = await createTestContext();
  const dir = fileURLToPath(new URL('../../../content', import.meta.url));
  const content = await readContentDir(dir);
  const wanted = content.items.filter((i) =>
    Object.values(FAMILIES).includes((i as { look_alike?: string }).look_alike ?? ''),
  );
  expect(wanted).toHaveLength(24);
  await syncContent(t.db, {
    topicTrees: content.topicTrees.filter((tree) => tree.subject === 'gcse-physics'),
    // In this test database only: as if approved, because a draft is never served to anyone.
    items: wanted.map((i) => ({
      ...i,
      verification: { ...i.verification, status: 'verified' as const },
    })),
    subjects: content.subjects,
  });
  const family = new Map(wanted.map((i) => [i.id, (i as { look_alike?: string }).look_alike!]));
  for (const row of await t.db.select().from(items))
    if (row.contentId) familyOf.set(row.id, family.get(row.contentId)!);
});
afterAll(async () => {
  await t.close();
});

/** How many questions of each kind this pupil is given, over the three topics. */
async function given(nickname: string, subjectId: string, tier: string) {
  const kid = await t.familyStudent(nickname);
  await t.db
    .insert(enrolments)
    .values({ studentId: kid.studentId, subjectId, board: 'not_sure', tier });
  const served = new Set<string>();
  for (const leaf of LEAVES) {
    const res = await t.app.request(`/v1/student/learn/lesson?topicId=${leaf}&count=20`, {
      headers: kid.headers,
    });
    expect(res.status, leaf).toBe(200);
    for (const item of ((await res.json()) as { items: { id: string }[] }).items)
      served.add(item.id);
  }
  const count = (family: string) => [...served].filter((id) => familyOf.get(id) === family).length;
  return {
    power: count(FAMILIES.power),
    turns: count(FAMILIES.turns),
    gas: count(FAMILIES.gas),
  };
}

describe('who gets the GCSE Physics transformer and gas questions', () => {
  it.each([
    ['Combined Higher', 'gcse-combined-science', 'higher', { power: 8, turns: 0, gas: 0 }],
    ['Combined Foundation', 'gcse-combined-science', 'foundation', { power: 0, turns: 0, gas: 0 }],
    [
      'Combined, tier not sure',
      'gcse-combined-science',
      'not_sure',
      { power: 0, turns: 0, gas: 0 },
    ],
    ['separate Higher', 'gcse-physics', 'higher', { power: 8, turns: 8, gas: 8 }],
    ['separate Foundation', 'gcse-physics', 'foundation', { power: 0, turns: 0, gas: 8 }],
  ])('%s', async (_name, subject, tier, expected) => {
    const nickname = `s8_${subject.slice(5, 9)}_${tier.slice(0, 3)}`;
    expect(await given(nickname, subject, tier)).toEqual(expected);
  });
});
