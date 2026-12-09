import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { and, eq, inArray } from 'drizzle-orm';
import { enrolments, items, subjectViews, topics } from '@revisionden/db';
import { syncContent, type ContentItem, type ContentTopicTree } from './learning/content-sync';
import {
  courseAllowedItem,
  courseRoutesFor,
  loadSubjectAwards,
  loadSubjectViews,
} from './learning/course-view';
import { createTestContext, type TestContext } from './test/helpers';

/**
 * F39 (Combined Science): content sync stores which topics and items are in the separate science
 * only or in Combined Science only, and which subjects a combined subject draws on. Made-up test
 * content, not educational content.
 */
const citations = [
  {
    source_type: 'specification',
    publisher: 'Test board',
    title: 'Test specification',
    document_ref: 'TEST-CM',
    url: 'https://example.com/test-spec',
    location: 'Test reference',
    supports: ['question'],
  },
];

const tree: ContentTopicTree = {
  id: 'cm-tree',
  subject: 'cm-physics',
  board: 'test-board',
  topics: [
    {
      id: 'cm-unit',
      title: 'Unit',
      children: [
        {
          id: 'cm-shared',
          title: 'Shared topic',
          citations,
          learning_points: [{ id: 'cm-lp-shared' }, { id: 'cm-lp-sep', separate_only: true }],
        },
        { id: 'cm-own-sep', title: 'Separate-only topic', citations, separate_only: true },
      ],
    },
    {
      id: 'cm-sep-section',
      title: 'Separate-only section',
      separate_only: true,
      children: [{ id: 'cm-under-sep', title: 'Under it', citations }],
    },
    {
      id: 'cm-comb-section',
      title: 'Combined-only section',
      combined_only: true,
      children: [{ id: 'cm-under-comb', title: 'Under it', citations }],
    },
  ],
};

const question = (id: string, topic: string, learning_point?: string): ContentItem => ({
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
  verification: { status: 'verified', version: 1, checks: [] },
  ...(learning_point ? { learning_point } : {}),
});

let t: TestContext;

beforeAll(async () => {
  t = await createTestContext();
  await syncContent(t.db, {
    topicTrees: [tree],
    items: [
      question('cm-q-shared', 'cm-shared'),
      question('cm-q-shared-lp', 'cm-shared', 'cm-lp-shared'),
      question('cm-q-sep-lp', 'cm-shared', 'cm-lp-sep'),
      question('cm-q-own-sep', 'cm-own-sep'),
      question('cm-q-under-sep', 'cm-under-sep'),
      question('cm-q-under-comb', 'cm-under-comb'),
    ],
    subjects: [
      { id: 'cm-physics', draws_on: undefined },
      { id: 'cm-combined', draws_on: ['cm-biology', 'cm-physics'] },
    ],
  });
});
afterAll(async () => {
  await t.close();
});

describe('content sync stores course marks (F39)', () => {
  it('marks topics separate only or combined only, inherited by every topic below', async () => {
    const rows = await t.db
      .select({ id: topics.id, sep: topics.separateOnly, comb: topics.combinedOnly })
      .from(topics)
      .where(inArray(topics.id, ['cm-shared', 'cm-own-sep', 'cm-under-sep', 'cm-under-comb']));
    expect(Object.fromEntries(rows.map((r) => [r.id, [r.sep, r.comb]]))).toEqual({
      'cm-shared': [false, false],
      'cm-own-sep': [true, false],
      'cm-under-sep': [true, false],
      'cm-under-comb': [false, true],
    });
  });

  it('marks an item from its topic and its learning point', async () => {
    const rows = await t.db
      .select({ id: items.contentId, sep: items.separateOnly, comb: items.combinedOnly })
      .from(items)
      .where(
        inArray(items.contentId, [
          'cm-q-shared',
          'cm-q-shared-lp',
          'cm-q-sep-lp',
          'cm-q-own-sep',
          'cm-q-under-sep',
          'cm-q-under-comb',
        ]),
      );
    expect(Object.fromEntries(rows.map((r) => [r.id, [r.sep, r.comb]]))).toEqual({
      'cm-q-shared': [false, false],
      'cm-q-shared-lp': [false, false],
      'cm-q-sep-lp': [true, false],
      'cm-q-own-sep': [true, false],
      'cm-q-under-sep': [true, false],
      'cm-q-under-comb': [false, true],
    });
  });
});

describe('content sync stores the subjects a combined subject draws on (F39)', () => {
  it('keeps only subjects with draws_on, in order, and reads them back as views', async () => {
    expect(await t.db.select().from(subjectViews)).toEqual([
      { subjectId: 'cm-combined', drawsOn: ['cm-biology', 'cm-physics'], award: null },
    ]);
    expect(await loadSubjectViews(t.db)).toEqual(
      new Map([['cm-combined', ['cm-biology', 'cm-physics']]]),
    );
  });

  it('drops a view that content no longer has, and leaves views alone when no subjects are given', async () => {
    await syncContent(t.db, { topicTrees: [tree], items: [] });
    expect(await t.db.select().from(subjectViews)).toHaveLength(1);
    await syncContent(t.db, { topicTrees: [tree], items: [], subjects: [{ id: 'cm-physics' }] });
    expect(await t.db.select().from(subjectViews)).toEqual([]);
  });
});

describe("content sync stores a subject's award (F40, lead ruling)", () => {
  it('keeps award double from content and reads it back; anything else is no award', async () => {
    await syncContent(t.db, {
      topicTrees: [tree],
      items: [],
      subjects: [
        { id: 'cm-combined', draws_on: ['cm-biology', 'cm-physics'], award: 'double' },
        { id: 'cm-odd', draws_on: ['cm-physics'], award: 'triple' },
      ],
    });
    expect(await loadSubjectAwards(t.db)).toEqual(new Map([['cm-combined', 'double']]));
    await syncContent(t.db, {
      topicTrees: [tree],
      items: [],
      subjects: [{ id: 'cm-combined', draws_on: ['cm-biology', 'cm-physics'] }],
    });
    expect(await loadSubjectAwards(t.db)).toEqual(new Map());
  });
});

describe("a pupil's course routes and the items each course shows (F39)", () => {
  /** Content ids of the cm- items this pupil's course allows. */
  async function allowed(studentId: string) {
    const routes = await courseRoutesFor(t.db, studentId);
    const rows = await t.db
      .select({ id: items.contentId })
      .from(items)
      .where(
        and(
          inArray(items.topicId, ['cm-shared', 'cm-own-sep', 'cm-under-sep', 'cm-under-comb']),
          courseAllowedItem(routes),
        ),
      );
    return rows.map((r) => r.id).sort();
  }
  const enrol = async (studentId: string, subjectId: string) =>
    t.db.insert(enrolments).values({ studentId, subjectId, board: 'not_sure', tier: 'none' });

  beforeAll(async () => {
    await syncContent(t.db, {
      topicTrees: [tree],
      items: [],
      subjects: [{ id: 'cm-combined', draws_on: ['cm-biology', 'cm-physics'] }],
    });
  });

  it('a Combined pupil reaches the drawn-on subjects and never gets a separate-only item', async () => {
    const kid = await t.familyStudent('cm_combined_kid');
    await enrol(kid.studentId, 'cm-combined');
    const routes = await courseRoutesFor(t.db, kid.studentId);
    expect([...routes.keys()]).toEqual(['cm-biology', 'cm-physics']);
    expect(await allowed(kid.studentId)).toEqual([
      'cm-q-shared',
      'cm-q-shared-lp',
      'cm-q-under-comb',
    ]);
  });

  it('a separate-science pupil gets separate-only items and never a combined-only one', async () => {
    const kid = await t.familyStudent('cm_separate_kid');
    await enrol(kid.studentId, 'cm-physics');
    expect(await allowed(kid.studentId)).toEqual([
      'cm-q-own-sep',
      'cm-q-sep-lp',
      'cm-q-shared',
      'cm-q-shared-lp',
      'cm-q-under-sep',
    ]);
  });

  it('a pupil holding both (an older pair) gets what either course shows', async () => {
    const kid = await t.familyStudent('cm_both_kid');
    await enrol(kid.studentId, 'cm-combined');
    await enrol(kid.studentId, 'cm-physics');
    expect(await allowed(kid.studentId)).toHaveLength(6);
    await t.db
      .delete(enrolments)
      .where(and(eq(enrolments.studentId, kid.studentId), eq(enrolments.subjectId, 'cm-physics')));
    expect(await allowed(kid.studentId)).toHaveLength(3);
  });
});
