import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { enrolments, items } from '@revisionden/db';
import {
  itemBody,
  syncContent,
  type ContentItem,
  type ContentTopicTree,
} from './learning/content-sync';
import { familyOfItem } from './learning/items';
import { createTestContext, jsonRequest, type TestContext } from './test/helpers';

/**
 * F44 (owner bug report via the lead, 2026-12-10): near-identical questions side by side in the
 * starting test, from different topics and learning points with the same opening. Families
 * (content look_alike, else the opening with numbers masked) are kept apart in every picker's
 * order; which questions are picked does not change. Made-up test content.
 */
const citations = [
  {
    source_type: 'specification',
    publisher: 'Test board',
    title: 'Test specification',
    document_ref: 'TEST-F44',
    url: 'https://example.com/test-spec',
    location: 'Test reference',
    supports: ['question'],
  },
];
const SUBJECT = 'gcse-maths';
const q = (id: string, topic: string, lp: string, prompt: string): ContentItem => ({
  id,
  topic,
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
const leaf = (id: string, lps: string[]) => ({
  id,
  title: id,
  citations,
  learning_points: lps.map((lp) => ({ id: lp })),
});
const PRINT = 'What does this program print when the input is';
const others = ['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8'];
const tree: ContentTopicTree = {
  id: 'f44-tree',
  subject: SUBJECT,
  board: 'test-board',
  topics: [
    {
      id: 'f44-unit',
      title: 'Unit',
      children: [
        leaf('f44-loops', ['f44-lp-loop']),
        leaf('f44-recursion', ['f44-lp-rec']),
        leaf('f44-sched', ['f44-lp-fcfs', 'f44-lp-sjf', 'f44-lp-define']),
        ...others.map((t) => leaf(`f44-${t}`, [`f44-lp-${t}`])),
      ],
    },
  ],
};

let t: TestContext;
const familyOf = new Map<string, string>();

beforeAll(async () => {
  t = await createTestContext();
  const content: ContentItem[] = [
    q('f44-loop-1', 'f44-loops', 'f44-lp-loop', `${PRINT} 3?`),
    q('f44-rec-1', 'f44-recursion', 'f44-lp-rec', `${PRINT} 7?`),
    q('f44-fcfs-1', 'f44-sched', 'f44-lp-fcfs', 'Processes A, B, C and D arrive at 0, 2. FCFS?'),
    q('f44-sjf-1', 'f44-sched', 'f44-lp-sjf', 'Processes A, B, C and D arrive at 1, 3. SJF?'),
    q('f44-def-1', 'f44-sched', 'f44-lp-define', 'Define a scheduling algorithm in one line.'),
    ...others.map((o) => q(`f44-${o}-1`, `f44-${o}`, `f44-lp-${o}`, `Unrelated ${o} question`)),
  ];
  await syncContent(t.db, { topicTrees: [tree], items: content });
  const rows = await t.db.select().from(items);
  for (const r of rows) {
    const prompt = (r.body as { prompt?: string }).prompt ?? '';
    familyOf.set(
      r.id,
      prompt.startsWith('What does') ? 'print' : prompt.startsWith('Processes') ? 'sched' : r.id,
    );
  }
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
const apart = (ids: string[]) => {
  const fam = ids.map((id) => familyOf.get(id));
  for (let i = 1; i < fam.length; i++) expect(fam[i], fam.join(',')).not.toBe(fam[i - 1]);
};

describe('look-alike families are kept apart (F44)', () => {
  it('the starting test never puts the two program-print twins side by side', async () => {
    for (let n = 0; n < 12; n++) {
      t.clock.advance(60_000);
      const kid = await pupil(`f44_start_${n}`);
      const res = await t.app.request(
        '/v1/student/learn/starting-tests',
        jsonRequest('POST', { subjectId: SUBJECT }, kid.headers),
      );
      const ids = ((await res.json()) as { items: { id: string }[] }).items.map((i) => i.id);
      expect(ids).toHaveLength(10);
      apart(ids);
    }
  });

  it('a topic lesson keeps scheduling twins on different learning points apart', async () => {
    const kid = await pupil('f44_topic');
    const res = await t.app.request('/v1/student/learn/lesson?topicId=f44-sched&count=3', {
      headers: kid.headers,
    });
    const ids = ((await res.json()) as { items: { id: string }[] }).items.map((i) => i.id);
    expect(ids).toHaveLength(3);
    apart(ids);
  });

  it("carries content's look_alike through sync, and it wins over the opening", () => {
    const item = {
      ...q('f44-x', 'f44-loops', 'f44-lp-loop', `${PRINT} 9?`),
      look_alike: 'cs-trace-print',
    };
    const body = itemBody(item);
    expect(body).toMatchObject({ lookAlike: 'cs-trace-print' });
    expect(familyOfItem({ id: 'x', learningPoint: 'f44-lp-loop', body })).toBe('cs-trace-print');
    expect(itemBody({ ...item, look_alike: undefined })).not.toHaveProperty('lookAlike');
  });
});
