import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { enrolments } from '@revisionden/db';
import { syncContent, type ContentItem, type ContentTopicTree } from './learning/content-sync';
import { createTestContext, type TestContext } from './test/helpers';

/**
 * Owner decision (2026-12-10, "shorten lessons on those four topics"): a single-topic lesson on
 * an owner-approved topic has the approved number of questions, once the topic has that many
 * look-alike families. The real list ships empty, so this test supplies its own rows.
 */
vi.mock('@revisionden/core', async (importOriginal) => {
  const real = await importOriginal<typeof import('@revisionden/core')>();
  return {
    ...real,
    SHORT_LESSONS: [
      { topic: 'sl-ready', lessonLength: 3, approvedBy: 'owner', date: '2026-12-10' },
      { topic: 'sl-narrow', lessonLength: 3, approvedBy: 'owner', date: '2026-12-10' },
    ],
  };
});

const citations = [
  {
    source_type: 'specification',
    publisher: 'Test board',
    title: 'Test specification',
    document_ref: 'TEST-SL',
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
const WORDS = ['Alpha', 'Bravo', 'Charlie', 'Delta'];
const tree: ContentTopicTree = {
  id: 'sl-tree',
  subject: SUBJECT,
  board: 'test-board',
  topics: [
    {
      id: 'sl-unit',
      title: 'Unit',
      children: [
        {
          id: 'sl-ready',
          title: 'Ready',
          citations,
          learning_points: WORDS.map((w) => ({ id: `sl-lp-${w}` })),
        },
        {
          id: 'sl-narrow',
          title: 'Narrow',
          citations,
          learning_points: [{ id: 'sl-lp-n1' }, { id: 'sl-lp-n2' }],
        },
        {
          id: 'sl-other',
          title: 'Other',
          citations,
          learning_points: WORDS.map((w) => ({ id: `sl-lp-o-${w}` })),
        },
      ],
    },
  ],
};

let t: TestContext;
beforeAll(async () => {
  t = await createTestContext();
  const content: ContentItem[] = [
    // Four families, two seeds each: enough for an approved length of 3.
    ...WORDS.flatMap((w) =>
      [1, 2].map((n) => q(`sl-r-${w}-${n}`, 'sl-ready', `sl-lp-${w}`, `${w} question ${n}`)),
    ),
    // Two families only: fewer than the approved 3, so the standard lesson stands.
    ...[1, 2, 3].flatMap((n) => [
      q(`sl-n1-${n}`, 'sl-narrow', 'sl-lp-n1', `November question ${n}`),
      q(`sl-n2-${n}`, 'sl-narrow', 'sl-lp-n2', `Oscar question ${n}`),
    ]),
    // Not on the list: never shortened.
    ...WORDS.flatMap((w) =>
      [1, 2].map((n) => q(`sl-o-${w}-${n}`, 'sl-other', `sl-lp-o-${w}`, `${w} other ${n}`)),
    ),
  ];
  await syncContent(t.db, { topicTrees: [tree], items: content });
});
afterAll(async () => {
  await t.close();
});

async function lesson(nickname: string, topicId: string) {
  const kid = await t.familyStudent(nickname);
  await t.db
    .insert(enrolments)
    .values({ studentId: kid.studentId, subjectId: SUBJECT, board: 'not_sure', tier: 'higher' });
  const res = await t.app.request(`/v1/student/learn/lesson?topicId=${topicId}`, {
    headers: kid.headers,
  });
  expect(res.status).toBe(200);
  return ((await res.json()) as { items: { id: string }[] }).items;
}

describe('owner-approved short lessons', () => {
  it('a listed topic with enough families has the approved length', async () => {
    expect(await lesson('sl_ready', 'sl-ready')).toHaveLength(3);
  });

  it('a listed topic with too few families keeps the standard lesson', async () => {
    expect(await lesson('sl_narrow', 'sl-narrow')).toHaveLength(6);
  });

  it('a topic that is not listed is never shortened', async () => {
    expect(await lesson('sl_other', 'sl-other')).toHaveLength(8);
  });
});
