import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { attempts, enrolments, items, reviewPoints } from '@revisionden/db';
import { syncContent, type ContentItem } from './learning/content-sync';
import { createTestContext, jsonRequest, type TestContext } from './test/helpers';

/**
 * F42 (owner bug report via the lead, 2026-12-09): four Little Man Computer questions in a row
 * from one template. Items on one learning point (every template's seeds share one) are
 * look-alikes: never two back to back, one of each kind before any repeat, on every path that
 * picks questions. Made-up test content.
 */
const citations = [
  {
    source_type: 'specification',
    publisher: 'Test board',
    title: 'Test specification',
    document_ref: 'TEST-F42',
    url: 'https://example.com/test-spec',
    location: 'Test reference',
    supports: ['question'],
  },
];
const SUBJECT = 'gcse-maths';
const q = (id: string, topic: string, lp: string): ContentItem => ({
  id,
  topic,
  type: 'short_answer',
  difficulty: 2,
  learning_point: lp,
  prompt: `Test question ${id}`,
  answer: { accepted: ['right'] },
  marks: 1,
  source_ref: 'Test reference',
  checked_by: ['author'],
  citations,
  verification: { status: 'verified', version: 1, checks: [] },
});

let t: TestContext;
const lpOf = new Map<string, string>();
type H = Record<string, string>;

beforeAll(async () => {
  t = await createTestContext();
  await syncContent(t.db, {
    topicTrees: [
      {
        id: 'f42-tree',
        subject: SUBJECT,
        board: 'test-board',
        topics: [
          {
            id: 'f42-unit',
            title: 'Unit',
            children: [
              {
                id: 'f42-a',
                title: 'A',
                citations,
                learning_points: [{ id: 'f42-lp-lmc' }, { id: 'f42-lp-trace' }],
              },
              {
                id: 'f42-b',
                title: 'B',
                citations,
                learning_points: [{ id: 'f42-lp-bin' }],
              },
              { id: 'f42-c', title: 'C', citations, learning_points: [{ id: 'f42-lp-only' }] },
            ],
          },
        ],
      },
    ],
    items: [
      // Seven seeds of one template, ids next to each other, as in content.
      ...[1, 2, 3, 4, 5, 6, 7].map((n) => q(`f42-lmc-0${n}`, 'f42-a', 'f42-lp-lmc')),
      q('f42-trace-01', 'f42-a', 'f42-lp-trace'),
      q('f42-trace-02', 'f42-a', 'f42-lp-trace'),
      q('f42-bin-01', 'f42-b', 'f42-lp-bin'),
      // A topic with one learning point: every item is a look-alike of the others.
      ...[1, 2, 3, 4].map((n) => q(`f42-only-0${n}`, 'f42-c', 'f42-lp-only')),
    ],
  });
  for (const r of await t.db.select().from(items))
    if (r.contentId) lpOf.set(r.id, r.learningPoint!);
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
const kinds = (ids: string[]) => ids.map((id) => lpOf.get(id));
const noBackToBack = (ids: string[]) => {
  const k = kinds(ids);
  for (let i = 1; i < k.length; i++) expect(k[i], `items ${i - 1} and ${i}`).not.toBe(k[i - 1]);
};
const lessonIds = async (headers: H, query: string) => {
  const res = await t.app.request(`/v1/student/learn/lesson?${query}`, { headers });
  expect(res.status).toBe(200);
  return ((await res.json()) as { items: { id: string }[] }).items.map((i) => i.id);
};

describe('look-alike questions are spread out (F42)', () => {
  it('a topic lesson gives each kind before a repeat and never two look-alikes in a row', async () => {
    const kid = await pupil('f42_topic');
    const ids = await lessonIds(kid.headers, 'topicId=f42-a&count=4');
    expect(kinds(ids)).toEqual(['f42-lp-lmc', 'f42-lp-trace', 'f42-lp-lmc', 'f42-lp-trace']);
  });

  it('a subject lesson takes one of each kind first, and repeats only when nothing else is left', async () => {
    const kid = await pupil('f42_subject');
    const ids = await lessonIds(kid.headers, `subjectId=${SUBJECT}&count=3`);
    // Four kinds in the subject: three questions are three different kinds.
    expect(new Set(kinds(ids)).size).toBe(3);
    const six = await lessonIds(kid.headers, `subjectId=${SUBJECT}&count=6`);
    noBackToBack(six);
  });

  it('a topic with only one kind still fills the lesson, as there is nothing to interleave', async () => {
    const kid = await pupil('f42_one_kind');
    const ids = await lessonIds(kid.headers, 'topicId=f42-c&count=4');
    expect(ids).toHaveLength(4);
    expect(new Set(kinds(ids))).toEqual(new Set(['f42-lp-only']));
  });

  it('the starting test takes one of each kind before a look-alike', async () => {
    const kid = await pupil('f42_start');
    const res = await t.app.request(
      '/v1/student/learn/starting-tests',
      jsonRequest('POST', { subjectId: SUBJECT }, kid.headers),
    );
    const ids = ((await res.json()) as { items: { id: string }[] }).items.map((i) => i.id);
    expect(new Set(kinds(ids.slice(0, 4))).size).toBe(4);
  });

  it("today's set never gives two look-alikes in a row", async () => {
    const kid = await pupil('f42_daily');
    // Practised on topic A (seven look-alike seeds and two others), seeded from a fixed item
    // (catch-up review of #768: the first unordered row could be a one-item topic).
    const [any] = await t.db.select().from(items).where(eq(items.contentId, 'f42-lmc-01'));
    await t.db.insert(attempts).values({
      studentId: kid.studentId,
      itemId: any!.id,
      correct: true,
      score: 1,
      timeMs: 1000,
      mode: 'learn',
      createdAt: new Date(t.clock.now().getTime() - 86_400_000),
    });
    const res = await t.app.request('/v1/student/daily', { headers: kid.headers });
    // Never passes on an error or a set too short to have a pair (catch-up review of #768).
    expect(res.status).toBe(200);
    const body = (await res.json()) as { items: { id: string }[] };
    expect(body.items.length).toBeGreaterThanOrEqual(2);
    noBackToBack(body.items.map((i) => i.id));
  });

  it("today's set never puts a look-alike right after a warm-up of its kind (catch-up review of #768)", async () => {
    const kid = await pupil('f42_daily_warm');
    const [lmc] = await t.db.select().from(items).where(eq(items.contentId, 'f42-lmc-01'));
    await t.db.insert(attempts).values({
      studentId: kid.studentId,
      itemId: lmc!.id,
      correct: false,
      score: 0,
      timeMs: 1000,
      mode: 'learn',
      createdAt: new Date(t.clock.now().getTime() - 86_400_000),
    });
    // The look-alike seeds' learning point is due, so one of them is today's warm-up.
    await t.db.insert(reviewPoints).values({
      studentId: kid.studentId,
      learningPoint: 'f42-lp-lmc',
      topicId: 'f42-a',
      dueDay: '2000-01-01',
    });
    const res = await t.app.request('/v1/student/daily', { headers: kid.headers });
    expect(res.status).toBe(200);
    const body = (await res.json()) as { items: { id: string; warmUp?: boolean }[] };
    expect(body.items.length).toBeGreaterThanOrEqual(2);
    expect(body.items[0]!.warmUp).toBe(true);
    expect(lpOf.get(body.items[0]!.id)).toBe('f42-lp-lmc');
    noBackToBack(body.items.map((i) => i.id));
  });
});
