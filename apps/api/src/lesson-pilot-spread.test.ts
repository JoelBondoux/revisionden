import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LessonResponseSchema } from '@revisionden/core';
import { items } from '@revisionden/db';
import { syncContent, type ContentItem, type ContentTopicTree } from './learning/content-sync';
import { createTestContext, type TestContext } from './test/helpers';

/**
 * Catch-up review of #768 (via the lead, 2026-12-10): look-alikes were spread out before hidden
 * interactive pilot steps were taken out, so questions kept apart only by a pilot step came back
 * together. Spreading now happens on the questions the lesson actually shows. Made-up content.
 */
const citations = [
  {
    source_type: 'specification',
    publisher: 'Test board',
    title: 'Test specification',
    document_ref: 'TEST-F45P',
    url: 'https://example.com/test-spec',
    location: 'Test reference',
    supports: ['question'],
  },
];
const TOPIC = 'f45p-topic';
const q = (id: string, lp: string, prompt: string): ContentItem => ({
  id,
  topic: TOPIC,
  type: 'short_answer',
  difficulty: 3,
  learning_point: lp,
  prompt,
  answer: { accepted: ['right'] },
  marks: 1,
  source_ref: 'Test reference',
  checked_by: ['author'],
  citations,
  verification: { status: 'verified', version: 1, checks: [] },
});
const pilot = (id: string, b: number, c: number, pair: [number, number]): ContentItem => ({
  id,
  topic: TOPIC,
  type: 'area_model',
  mode: 'explore',
  // Harder than the questions, so the spread puts the pilot steps late, between look-alikes.
  difficulty: 5,
  prompt: `Make x^2 + ${b}x + ${c} into a rectangle.`,
  quadratic: { b, c },
  answer: { pair },
  marks: 1,
  tags: ['interactive-pilot'],
  source_ref: 'Test reference',
  checked_by: ['maths-engine'],
  citations,
  verification: { status: 'verified', version: 1, checks: [] },
});
const tree: ContentTopicTree = {
  id: 'f45p-tree',
  subject: 'gcse-maths',
  board: 'test-board',
  topics: [
    {
      id: TOPIC,
      title: 'Pilot spread topic',
      citations,
      learning_points: [{ id: 'f45p-lp-a' }, { id: 'f45p-lp-b' }, { id: 'f45p-lp-c' }],
    },
  ],
};
const content: ContentItem[] = [
  q('f45p-a1', 'f45p-lp-a', 'Kilo asks something here'),
  q('f45p-a2', 'f45p-lp-a', 'Lima asks something here'),
  q('f45p-a3', 'f45p-lp-a', 'Mike asks something here'),
  pilot('f45p-p1', 5, 6, [2, 3]),
  pilot('f45p-p2', 7, 12, [3, 4]),
  pilot('f45p-p3', 6, 8, [2, 4]),
  q('f45p-b1', 'f45p-lp-b', 'November asks something here'),
  q('f45p-c1', 'f45p-lp-c', 'Oscar asks something here'),
];

let t: TestContext;

beforeAll(async () => {
  t = await createTestContext();
  await syncContent(t.db, { topicTrees: [tree], items: content });
});

afterAll(async () => {
  await t.close();
});

describe('look-alikes spread after hidden pilot steps are taken out', () => {
  it('never puts two of a learning point side by side when another can go between', async () => {
    const { headers } = await t.familyStudent('f45p_pupil');
    const res = await t.app.request(`/v1/student/learn/lesson?topicId=${TOPIC}&count=10`, {
      headers,
    });
    expect(res.status).toBe(200);
    const ids = LessonResponseSchema.parse(await res.json()).items.map((i) => i.id);
    const rows = await t.db.select().from(items);
    const lpOf = new Map(rows.map((r) => [r.id, r.learningPoint]));
    const lp = (id: string) => lpOf.get(id);
    expect(ids).toHaveLength(5);
    for (let i = 1; i < ids.length; i++) {
      expect(lp(ids[i]!), ids.map(lp).join(',')).not.toBe(lp(ids[i - 1]!));
    }
  });
});
