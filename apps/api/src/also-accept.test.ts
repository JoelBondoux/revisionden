import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { LearnAttemptResponseSchema } from '@revisionden/core';
import { enrolments, items } from '@revisionden/db';
import { syncContent, type ContentItem, type ContentTopicTree } from './learning/content-sync';
import { createTestContext, jsonRequest, type TestContext } from './test/helpers';

/**
 * F53 (owner ruling via the lead): a question that asks for "the deceleration" stores a positive
 * size, and −4 is also right, with a short note in Learn mode. In Test mode it still scores right,
 * but the note is not shown (Test mode shows no feedback). Made-up item and note.
 */
const citations = [
  {
    source_type: 'specification',
    publisher: 'Test board',
    title: 'Test specification',
    document_ref: 'TEST-F53',
    url: 'https://example.com/test-spec',
    location: 'Test reference',
    supports: ['question'],
  },
];
const SUBJECT = 'gcse-physics';
const TOPIC = 'f53-topic';
const NOTE = 'Right. A deceleration is usually given as a positive size.';
const tree: ContentTopicTree = {
  id: 'f53-tree',
  subject: SUBJECT,
  board: 'test-board',
  topics: [{ id: TOPIC, title: 'Braking', citations, learning_points: [{ id: 'f53-lp' }] }],
};
const item: ContentItem = {
  id: 'f53-decel-1',
  topic: TOPIC,
  type: 'numeric',
  difficulty: 2,
  learning_point: 'f53-lp',
  prompt: 'A car slows from 20 m/s to 0 in 5 s. Calculate the deceleration.',
  answer: { value: '4', unit: 'm/s²', also_accept: [{ value: '-4', note: NOTE }] },
  marks: 1,
  source_ref: 'Test reference',
  checked_by: ['author'],
  citations,
  verification: { status: 'verified', version: 1, checks: [] },
};

let t: TestContext;
let itemId: string;

beforeAll(async () => {
  t = await createTestContext();
  await syncContent(t.db, { topicTrees: [tree], items: [item] });
  const [row] = await t.db.select().from(items).where(eq(items.contentId, item.id));
  itemId = row!.id;
});

afterAll(async () => {
  await t.close();
});

async function pupil(nickname: string) {
  const kid = await t.familyStudent(nickname);
  await t.db
    .insert(enrolments)
    .values({ studentId: kid.studentId, subjectId: SUBJECT, board: 'not_sure', tier: 'higher' });
  return kid;
}

async function learn(headers: Record<string, string>, answer: string) {
  const res = await t.app.request(
    '/v1/student/learn/attempts',
    jsonRequest('POST', { timeMs: 1000, mode: 'learn', itemId, answer }, headers),
  );
  expect(res.status).toBe(200);
  return LearnAttemptResponseSchema.parse(await res.json());
}

describe('an also-accepted answer and its note (F53)', () => {
  it('Learn mode: −4 is right, with the note in the feedback', async () => {
    const { headers } = await pupil('f53_learn');
    const body = await learn(headers, '−4');
    expect(body.correct).toBe(true);
    expect(body.score).toBe(1);
    expect(body.feedback?.note).toBe(NOTE);
  });

  it('Learn mode: the stored answer is right with no note', async () => {
    const { headers } = await pupil('f53_plain');
    const body = await learn(headers, '4 m/s²');
    expect(body.correct).toBe(true);
    expect(body.feedback?.note).toBeUndefined();
  });

  it('Test mode: −4 still scores right, and no note is shown', async () => {
    const { headers } = await pupil('f53_test');
    const start = await t.app.request(
      '/v1/student/learn/starting-tests',
      jsonRequest('POST', { subjectId: SUBJECT }, headers),
    );
    expect(start.status).toBe(201);
    const test = (await start.json()) as { id: string; items: { id: string }[] };
    expect(test.items.map((i) => i.id)).toContain(itemId);
    const res = await t.app.request(
      '/v1/student/learn/attempts',
      jsonRequest(
        'POST',
        { timeMs: 1000, mode: 'test', startingTestId: test.id, itemId, answer: '-4' },
        headers,
      ),
    );
    expect(res.status).toBe(200);
    const body = LearnAttemptResponseSchema.parse(await res.json());
    expect(body.correct).toBe(true);
    expect(body.score).toBe(1);
    expect(body.feedback).toBeNull();
    expect(JSON.stringify(body)).not.toContain(NOTE);
  });
});
