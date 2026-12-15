import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { and, eq } from 'drizzle-orm';
import { enrolments, students } from '@revisionden/db';
import { WhatsNewResponseSchema } from '@revisionden/core';
import { syncContent, type ContentItem, type ContentTopicTree } from './learning/content-sync';
import { createTestContext, jsonRequest, type TestContext } from './test/helpers';

/**
 * W10 "What's new for you": topics in the student's study subjects with questions that became
 * servable since the student last looked (or joined). Made-up test content.
 */
const citations = [
  {
    source_type: 'specification',
    publisher: 'Test board',
    title: 'Test specification',
    document_ref: 'TEST-WN',
    url: 'https://example.com/test-spec',
    location: 'Test reference',
    supports: ['question'],
  },
];

const tree = (subject: string, topicIds: string[]): ContentTopicTree => ({
  id: `${subject}-tree`,
  subject,
  board: 'test-board',
  topics: topicIds.map((id) => ({ id, title: `Title of ${id}`, citations })),
});

const question = (id: string, topic: string, status = 'verified'): ContentItem => ({
  id,
  topic,
  type: 'short_answer',
  difficulty: 2,
  prompt: `Test question ${id}`,
  answer: { accepted: ['right'] },
  marks: 1,
  source_ref: 'Test reference',
  checked_by: ['author'],
  citations,
  verification: { status, version: 1, checks: [] },
});

const trees = [
  tree('wn-study', ['wn-old', 'wn-new', 'wn-later', 'wn-draft']),
  tree('wn-fun', ['wn-fun-new']),
  tree('wn-other', ['wn-other-new']),
];
const JOINED = new Date('2026-12-01T10:00:00Z');
let t: TestContext;
let headers: Record<string, string>;
let studentId: string;

async function sync(content: ContentItem[], now: Date) {
  await syncContent(t.db, { topicTrees: trees, items: content }, { now });
}

async function whatsNew(h = headers) {
  const res = await t.app.request('/v1/student/whats-new', { headers: h });
  expect(res.status).toBe(200);
  return WhatsNewResponseSchema.parse(await res.json());
}

const before = [question('wn-q-old', 'wn-old')];
const after = [
  ...before,
  question('wn-q-new', 'wn-new'),
  question('wn-q-draft', 'wn-draft', 'draft'),
  question('wn-q-fun', 'wn-fun-new'),
  question('wn-q-other', 'wn-other-new'),
];

beforeAll(async () => {
  t = await createTestContext({ serveDraftContent: true });
  await sync(before, new Date('2026-11-20T10:00:00Z'));
  const student = await t.familyStudent('wn_kid', ['wn-study', 'wn-fun']);
  ({ headers, studentId } = student);
  await t.db.update(students).set({ createdAt: JOINED }).where(eq(students.id, studentId));
  await t.db
    .update(enrolments)
    .set({ kind: 'interest' })
    .where(and(eq(enrolments.studentId, studentId), eq(enrolments.subjectId, 'wn-fun')));
  await sync(after, new Date('2026-12-05T10:00:00Z'));
});

afterAll(async () => {
  await t.close();
});

describe("What's new for you (W10)", () => {
  it('lists study-subject topics with questions verified since the student joined', async () => {
    const body = await whatsNew();
    expect(body.seenAt).toBeNull();
    expect(body.topics).toEqual([
      { topicId: 'wn-new', subjectId: 'wn-study', title: 'Title of wn-new' },
    ]);
  });

  it('clears the list once the student has opened the page', async () => {
    // The student opens the page the day after those questions went live.
    t.clock.advance(new Date('2026-12-06T10:00:00Z').getTime() - t.clock.now().getTime());
    headers = await t.signInStudent(studentId);
    const res = await t.app.request('/v1/student/whats-new/seen', jsonRequest('POST', {}, headers));
    expect(res.status).toBe(204);
    const body = await whatsNew();
    expect(body.seenAt).toBe(t.clock.now().toISOString());
    expect(body.topics).toEqual([]);
  });

  it('lists a topic again when more questions go live after that', async () => {
    const later = t.clock.now().getTime() + 24 * 60 * 60 * 1000;
    await sync([...after, question('wn-q-later', 'wn-later')], new Date(later));
    t.clock.advance(2 * 24 * 60 * 60 * 1000);
    headers = await t.signInStudent(studentId);
    expect((await whatsNew()).topics.map((x) => x.topicId)).toEqual(['wn-later']);
  });

  it('is for a signed-in student only', async () => {
    expect((await t.app.request('/v1/student/whats-new')).status).toBe(401);
    const res = await t.app.request('/v1/student/whats-new/seen', jsonRequest('POST', {}, {}));
    expect(res.status).toBe(401);
  });
});
