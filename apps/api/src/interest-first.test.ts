import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { DailySetResponseSchema } from '@revisionden/core';
import { attempts, flashcards, items, topics } from '@revisionden/db';
import { createTestContext, jsonRequest, type TestContext } from './test/helpers';

/**
 * F36: study subjects come first. Interest subjects only fill daily 5-a-day places that study
 * subjects cannot. Made-up content (not educational).
 */
let t: TestContext;
type H = Record<string, string>;

/** A topic in a subject with n made-up multiple-choice questions; returns their ids. */
async function topicWith(topicId: string, subjectId: string, n: number) {
  await t.db.insert(topics).values({ id: topicId, subjectId, board: 'test-board', title: topicId });
  const rows = await t.db
    .insert(items)
    .values(
      Array.from({ length: n }, (_, i) => ({
        topicId,
        type: 'multiple_choice' as const,
        body: { prompt: `Made-up question ${i + 1}`, options: ['a', 'b'] },
        answer: { key: { option: 0 } },
        status: 'verified' as const,
        contentId: `${topicId}-${i + 1}`,
      })),
    )
    .returning({ id: items.id });
  return rows.map((r) => r.id);
}

beforeAll(async () => {
  t = await createTestContext();
});
afterAll(async () => {
  await t.close();
});

/** A Year 11 pupil with a study subject and an interest subject, each with one topic practised. */
async function pupil(nickname: string, study: [string, string[]], interest: [string, string[]]) {
  const kid = await t.familyStudent(nickname);
  const studyAdd = await t.app.request(
    `/v1/students/${kid.studentId}/subjects`,
    jsonRequest('POST', { subjectId: study[0], board: 'AQA', tier: 'higher' }, kid.parent.headers),
  );
  expect(studyAdd.status).toBe(201);
  const funAdd = await t.app.request(
    '/v1/student/subjects',
    jsonRequest('POST', { subjectId: interest[0], board: 'AQA', tier: 'higher' }, kid.headers),
  );
  expect(funAdd.status).toBe(201);
  const earlier = new Date(t.clock.now().getTime() - 2 * 86_400_000);
  await t.db.insert(attempts).values(
    [study[1][0]!, interest[1][0]!].map((itemId) => ({
      studentId: kid.studentId,
      itemId,
      answer: 1,
      correct: false,
      score: 0,
      timeMs: 1000,
      mode: 'learn' as const,
      createdAt: earlier,
    })),
  );
  return kid;
}

async function daily(headers: H) {
  const res = await t.app.request('/v1/student/daily', { headers });
  expect(res.status).toBe(200);
  return DailySetResponseSchema.parse(await res.json());
}

describe('the daily 5-a-day puts study subjects first (F36)', () => {
  it('fills every place from study subjects when they have enough questions', async () => {
    const maths = await topicWith('f36-maths', 'gcse-maths', 6);
    const physics = await topicWith('f36-physics', 'gcse-physics', 6);
    const kid = await pupil('f36_daily_a', ['gcse-maths', maths], ['gcse-physics', physics]);
    const set = await daily(kid.headers);
    expect(set.total).toBe(5);
    expect(new Set(set.items.map((i) => i.topicId))).toEqual(new Set(['f36-maths']));
  });

  it('uses interest subjects only for the places study subjects cannot fill, after them', async () => {
    const biology = await topicWith('f36-biology', 'gcse-biology', 2);
    const german = await topicWith('f36-german', 'gcse-german', 6);
    const kid = await pupil('f36_daily_b', ['gcse-biology', biology], ['gcse-german', german]);
    const set = await daily(kid.headers);
    expect(set.items.map((i) => i.topicId)).toEqual([
      'f36-biology',
      'f36-biology',
      'f36-german',
      'f36-german',
      'f36-german',
    ]);
    // Sanity: the topics are the subjects they say they are.
    const [row] = await t.db.select().from(topics).where(eq(topics.id, 'f36-german'));
    expect(row!.subjectId).toBe('gcse-german');
  });
});

describe('flashcards put study subjects first (F36)', () => {
  /** Made-up own cards in a topic, all due yesterday. */
  async function dueCards(studentId: string, topicId: string, n: number) {
    await t.db.insert(flashcards).values(
      Array.from({ length: n }, (_, i) => ({
        studentId,
        topicId,
        origin: 'own' as const,
        front: `Made-up front ${i + 1}`,
        back: `Made-up back ${i + 1}`,
        dueAt: new Date(t.clock.now().getTime() - 86_400_000 + i),
      })),
    );
  }
  const todays = async (headers: H) => {
    const res = await t.app.request('/v1/student/flashcards', { headers });
    expect(res.status).toBe(200);
    return ((await res.json()) as { due: { topicId: string }[] }).due.map((c) => c.topicId);
  };

  it('fills the 20 a day from study cards before any interest card', async () => {
    await topicWith('f36-cards-chem', 'gcse-chemistry', 1);
    await topicWith('f36-cards-french', 'gcse-french', 1);
    const kid = await pupil(
      'f36_cards_a',
      ['gcse-chemistry', await topicWith('f36-chem-q', 'gcse-chemistry', 1)],
      ['gcse-french', await topicWith('f36-french-q', 'gcse-french', 1)],
    );
    await dueCards(kid.studentId, 'f36-cards-french', 5);
    await dueCards(kid.studentId, 'f36-cards-chem', 25);
    const due = await todays(kid.headers);
    expect(due).toHaveLength(20);
    expect(new Set(due)).toEqual(new Set(['f36-cards-chem']));
  });

  it('uses interest cards for the places left, after the study cards', async () => {
    await topicWith('f36-cards-stats', 'gcse-statistics', 1);
    await topicWith('f36-cards-spanish', 'gcse-spanish', 1);
    const kid = await pupil(
      'f36_cards_b',
      ['gcse-statistics', await topicWith('f36-stats-q', 'gcse-statistics', 1)],
      ['gcse-spanish', await topicWith('f36-spanish-q', 'gcse-spanish', 1)],
    );
    await dueCards(kid.studentId, 'f36-cards-spanish', 15);
    await dueCards(kid.studentId, 'f36-cards-stats', 10);
    const due = await todays(kid.headers);
    expect(due).toHaveLength(20);
    expect(due.slice(0, 10).every((topic) => topic === 'f36-cards-stats')).toBe(true);
    expect(due.slice(10).every((topic) => topic === 'f36-cards-spanish')).toBe(true);
  });
});
