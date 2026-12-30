import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { and, eq, inArray } from 'drizzle-orm';
import { attempts, enrolments, flashcards, items, topics } from '@revisionden/db';
import type { StudentTier } from '@revisionden/core';
import {
  assertTierFlags,
  auditTierFlags,
  syncContent,
  type ContentItem,
  type ContentTopicTree,
} from './learning/content-sync';
import { createTestContext, jsonRequest, type TestContext } from './test/helpers';

type H = Record<string, string>;

/**
 * F30: a Foundation pupil (and a Not sure pupil, until a tier is chosen) is never served a
 * Higher-only item, on any path that picks one. Made-up content: not educational.
 */
const SUBJECT = 'tier-test-subject';
const citations = [
  {
    source_type: 'specification',
    publisher: 'Test board',
    title: 'Test specification',
    document_ref: 'TEST-T',
    url: 'https://example.com/test-spec',
    location: 'Test reference',
    supports: ['question'],
  },
];
const verified = { status: 'verified', version: 1, checks: [] };

const tree: ContentTopicTree = {
  id: 'tier-test-tree',
  subject: SUBJECT,
  board: 'test-board',
  topics: [
    {
      id: 'tier-unit',
      title: 'Tier unit',
      children: [
        {
          id: 'tier-topic-both',
          title: 'Topic for both tiers',
          spec_ref: ['T1'],
          citations,
          learning_points: [{ id: 'tier-lp-both' }, { id: 'tier-lp-higher', tier: 'higher' }],
        },
        {
          id: 'tier-topic-higher',
          title: 'Higher-only topic',
          spec_ref: ['T2'],
          citations,
          higher_only: true,
          children: [{ id: 'tier-topic-higher-child', title: 'Under a Higher topic', citations }],
        },
      ],
    },
  ],
};

const question = (id: string, topic: string, extra: Partial<ContentItem> = {}): ContentItem => ({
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
  verification: verified,
  ...extra,
});

const content: ContentItem[] = [
  question('tier-both-1', 'tier-topic-both', { learning_point: 'tier-lp-both' }),
  question('tier-both-2', 'tier-topic-both', { learning_point: 'tier-lp-both' }),
  question('tier-both-3', 'tier-topic-both'),
  question('tier-item-higher', 'tier-topic-both', {
    learning_point: 'tier-lp-both',
    tier: 'higher',
  }),
  question('tier-lp-higher-1', 'tier-topic-both', { learning_point: 'tier-lp-higher' }),
  question('tier-topic-higher-1', 'tier-topic-higher'),
  question('tier-topic-higher-2', 'tier-topic-higher-child'),
  question('tier-card-both', 'tier-topic-both', {
    type: 'flashcard',
    front: 'Front',
    back: 'Back',
  }),
  question('tier-card-higher', 'tier-topic-higher-child', {
    type: 'flashcard',
    front: 'Front',
    back: 'Back',
  }),
];
const HIGHER = [
  'tier-item-higher',
  'tier-lp-higher-1',
  'tier-topic-higher-1',
  'tier-topic-higher-2',
  'tier-card-higher',
];

let t: TestContext;
const idOf = new Map<string, string>();
let higherIds: string[];

beforeAll(async () => {
  t = await createTestContext();
  await syncContent(t.db, { topicTrees: [tree], items: content });
  const rows = await t.db.select().from(items);
  for (const r of rows) if (r.contentId) idOf.set(r.contentId, r.id);
  higherIds = HIGHER.map((c) => idOf.get(c)!);
});

afterAll(async () => {
  await t.close();
});

/** A pupil on this tier who has already answered every item once (wrong), Higher ones included. */
async function pupil(nickname: string, tier: StudentTier) {
  const kid = await t.familyStudent(nickname, [SUBJECT]);
  await t.db
    .update(enrolments)
    .set({ tier })
    .where(and(eq(enrolments.studentId, kid.studentId), eq(enrolments.subjectId, SUBJECT)));
  // As if answered before a tier change: the strongest test for recall, warm-ups and the 5-a-day.
  const earlier = new Date(t.clock.now().getTime() - 3 * 86_400_000);
  await t.db.insert(attempts).values(
    [...idOf]
      .filter(([c]) => !c.startsWith('tier-card'))
      .map(([, itemId]) => ({
        studentId: kid.studentId,
        itemId,
        answer: 'right',
        correct: true,
        score: 1,
        timeMs: 1000,
        mode: 'learn',
        createdAt: earlier,
      })),
  );
  return kid;
}

async function json(path: string, headers: H, init: RequestInit = {}) {
  const res = await t.app.request(path, { ...init, headers: { ...headers, ...init.headers } });
  expect(res.status, path).toBeLessThan(300);
  return res.json();
}

/** Every Higher-only item id that appears anywhere in a response. */
function higherIn(body: unknown): string[] {
  const text = JSON.stringify(body);
  return higherIds.filter((id) => text.includes(id));
}

async function everyPath(headers: H) {
  const bodies: Record<string, unknown> = {
    // Cards: a new pupil's deck is filled from the subject's flashcards on first open.
    cards: await json('/v1/student/flashcards', headers),
    topicLesson: await json('/v1/student/learn/lesson?topicId=tier-topic-both&count=20', headers),
    higherTopicLesson: await json(
      '/v1/student/learn/lesson?topicId=tier-topic-higher&count=20',
      headers,
    ),
    unitLesson: await json('/v1/student/learn/lesson?topicId=tier-unit&count=20', headers),
    subjectLesson: await json(`/v1/student/learn/lesson?subjectId=${SUBJECT}&count=20`, headers),
    topicList: await json(`/v1/student/learn/subjects/${SUBJECT}/topics`, headers),
    daily: await json('/v1/student/daily', headers),
    recall: await json('/v1/student/recall?topicId=tier-topic-both', headers),
    startingTest: await json(
      '/v1/student/learn/starting-tests',
      headers,
      jsonRequest('POST', { subjectId: SUBJECT }, {}),
    ),
  };
  // A wrong answer offers a similar question, an easier one and a confidence one.
  bodies.afterMistake = await json(
    '/v1/student/learn/attempts',
    headers,
    jsonRequest(
      'POST',
      { itemId: idOf.get('tier-both-1'), answer: 'wrong', timeMs: 1000, mode: 'learn' },
      {},
    ),
  );
  return bodies;
}

describe('content sync marks Higher-only items (F30)', () => {
  it('marks an item Higher-only from its own tier, its learning point or any topic above it', async () => {
    const rows = await t.db
      .select({ contentId: items.contentId, higherOnly: items.higherOnly })
      .from(items)
      .where(
        inArray(
          items.contentId,
          content.map((c) => c.id),
        ),
      );
    const marked = rows
      .filter((r) => r.higherOnly)
      .map((r) => r.contentId)
      .sort();
    expect(marked).toEqual([...HIGHER].sort());
  });

  it('marks the topic itself, and every topic below it, with or without questions (PL2)', async () => {
    const rows = await t.db.select().from(topics).where(eq(topics.higherOnly, true));
    expect(rows.map((r) => r.id).sort()).toEqual(['tier-topic-higher', 'tier-topic-higher-child']);
  });
});

describe('no path serves a Higher-only item to a Foundation or Not sure pupil (F30)', () => {
  for (const tier of ['foundation', 'not_sure'] as const) {
    it(`keeps every Higher-only item from a ${tier} pupil`, async () => {
      const { headers, studentId } = await pupil(`tier_${tier}`, tier);
      const bodies = await everyPath(headers);
      for (const [path, body] of Object.entries(bodies)) expect(higherIn(body), path).toEqual([]);
      // Each path did pick something, so the check above is not passing on empty answers.
      const bothIds = ['tier-both-1', 'tier-both-2', 'tier-both-3'].map((c) => idOf.get(c)!);
      for (const path of Object.keys(bodies).filter(
        (p) => !['higherTopicLesson', 'topicList', 'cards'].includes(p),
      )) {
        const text = JSON.stringify(bodies[path]);
        expect(
          bothIds.some((id) => text.includes(id)),
          path,
        ).toBe(true);
      }
      // A Higher-only card the pupil already held (from before a tier change) is hidden, not deleted.
      const [held] = await t.db
        .insert(flashcards)
        .values({
          studentId,
          itemId: idOf.get('tier-topic-higher-1')!,
          topicId: 'tier-topic-higher',
          origin: 'wrong_answer',
          dueAt: new Date(t.clock.now().getTime() - 86_400_000),
        })
        .returning({ id: flashcards.id });
      const cardsNow = JSON.stringify(await json('/v1/student/flashcards', headers));
      expect(cardsNow).not.toContain(held!.id);
      const kept = await t.db.select().from(flashcards).where(eq(flashcards.id, held!.id));
      expect(kept).toHaveLength(1);
      // Cards: the new pupil's deck gets the card for both tiers, never the Higher-only one.
      const cards = await t.db
        .select({ itemId: flashcards.itemId })
        .from(flashcards)
        .where(and(eq(flashcards.studentId, studentId), eq(flashcards.origin, 'deck')));
      expect(cards.map((c) => c.itemId)).toEqual([idOf.get('tier-card-both')]);
      expect(JSON.stringify(bodies.cards)).not.toContain('tier-topic-higher');
      // The Higher-only topic does not show as open in the topic list, so no lesson is empty.
      expect(JSON.stringify(bodies.topicList)).not.toContain('tier-topic-higher');
      // On the map it stays locked (never opens a lesson with no questions).
      const map = JSON.stringify(await json(`/v1/student/map?subjectId=${SUBJECT}`, headers));
      const higherTopic = map.match(/\{[^{}]*"id":"tier-topic-higher-child"[^{}]*\}/)?.[0] ?? '';
      expect(higherTopic).toContain('"status":"locked"');
    });
  }

  for (const tier of ['higher', 'none'] as const) {
    it(`still serves Higher-only items to a ${tier} pupil`, async () => {
      const { headers } = await pupil(`tier_${tier}`, tier);
      const lesson = await json('/v1/student/learn/lesson?topicId=tier-unit&count=20', headers);
      expect(higherIn(lesson).sort()).toEqual([...higherIds].sort());
    });
  }
});

describe('tier audit after content sync (F32, fails closed)', () => {
  it('finds nothing wrong straight after a sync', async () => {
    expect(await auditTierFlags(t.db, { topicTrees: [tree], items: content })).toEqual([]);
  });

  it('names a Higher-only item whose stored flag says it is for both tiers, and refuses', async () => {
    await t.db
      .update(items)
      .set({ higherOnly: false })
      .where(eq(items.contentId, 'tier-lp-higher-1'));
    const synced = { topicTrees: [tree], items: content };
    expect(await auditTierFlags(t.db, synced)).toEqual(['tier-lp-higher-1']);
    await expect(assertTierFlags(t.db, synced)).rejects.toThrow(/tier-lp-higher-1/);
    // A sync puts it right again.
    await syncContent(t.db, synced);
    expect(await auditTierFlags(t.db, synced)).toEqual([]);
  });
});
