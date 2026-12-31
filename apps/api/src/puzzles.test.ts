import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  LearnAttemptResponseSchema,
  PuzzlesSchema,
  PuzzleSchema,
  type LearnAttemptResponse,
  type Puzzle,
} from '@revisionden/core';
import { attempts, dailyLimits, dailyXp, enrolments } from '@revisionden/db';
import { eq } from 'drizzle-orm';
import { syncContent, type ContentItem } from './learning/content-sync';
import { createTestContext, jsonRequest, type TestContext } from './test/helpers';
import { TEST_SUBJECT, testItems, testTopicTree } from './test/learning-fixtures';

/** PL17: puzzles to choose freely, made from approved questions. The questions here are made up. */
type H = Record<string, string>;
let t: TestContext;
const template = testItems.find((i) => i.id === 'test-num-0001')!;
const numeric = (topic: string, n: number): ContentItem =>
  ({
    ...template,
    id: `test-num-${topic === 'test-topic-a' ? 2 : 3}${String(n).padStart(3, '0')}`,
    topic,
    prompt: `Made-up sum ${n}`,
    answer: { value: String(n), unit: 'cm' },
    verify: { expression: String(n) },
  }) as ContentItem;

beforeAll(async () => {
  t = await createTestContext();
  await syncContent(t.db, {
    topicTrees: [testTopicTree],
    items: [
      ...[1, 2, 3, 4, 5, 6].map((n) => numeric('test-topic-b', n)),
      // Too few for a puzzle.
      ...[1, 2].map((n) => numeric('test-topic-a', n)),
    ],
  });
});
afterAll(() => t.close());

const kid = async (nickname: string) => {
  const student = await t.familyStudent(nickname);
  await t.db
    .insert(enrolments)
    .values({ studentId: student.studentId, subjectId: TEST_SUBJECT, board: 'aqa', tier: 'none' });
  return student;
};
const list = async (headers: H) => {
  const res = await t.app.request('/v1/student/puzzles', { headers });
  expect(res.status).toBe(200);
  return PuzzlesSchema.parse(await res.json());
};
const open = async (headers: H, topicId = 'test-topic-b') => {
  const res = await t.app.request(`/v1/student/puzzles/${topicId}`, { headers });
  expect(res.status).toBe(200);
  return PuzzleSchema.parse(await res.json());
};
const play = async (headers: H, { matchUp }: Puzzle, right: number) => {
  const marked: LearnAttemptResponse[] = [];
  for (const [i, item] of matchUp.items.entries()) {
    const answer = 'prompt' in item ? item.prompt.replace('Made-up sum ', '') : '';
    const res = await t.app.request(
      '/v1/student/learn/attempts',
      jsonRequest(
        'POST',
        {
          itemId: item.id,
          answer: i < right ? answer : '999',
          timeMs: 9000,
          mode: 'learn',
          matched: true,
        },
        headers,
      ),
    );
    expect(res.status).toBe(200);
    marked.push(LearnAttemptResponseSchema.parse(await res.json()));
  }
  return marked;
};
const saved = async (studentId: string) => ({
  answers: (await t.db.select().from(attempts).where(eq(attempts.studentId, studentId))).length,
  xp: (await t.db.select().from(dailyXp).where(eq(dailyXp.studentId, studentId)))[0]?.xp ?? 0,
});

describe('the puzzles to choose from (PL17)', () => {
  it('lists only topics that make a fair puzzle, with one picked for today', async () => {
    const { headers } = await kid('puzzle_kid');
    const { puzzles, limitReached } = await list(headers);
    expect(limitReached).toBe(false);
    expect(puzzles).toEqual([
      expect.objectContaining({
        topicId: 'test-topic-b',
        matched: 0,
        doneToday: false,
        today: true,
      }),
    ]);
  });

  it('gives the same puzzle every time, so a replay is a chance to do better', async () => {
    const { headers } = await kid('replay_kid');
    const first = await open(headers);
    expect(await open(headers)).toEqual(first);
    await play(headers, first, 2);
    expect((await list(headers)).puzzles[0]).toMatchObject({ matched: 2, doneToday: false });
    await play(headers, first, 3);
    expect((await list(headers)).puzzles[0]).toMatchObject({ matched: 3, doneToday: true });
    // A bad go later never takes a match away.
    await play(headers, first, 0);
    expect((await list(headers)).puzzles[0]).toMatchObject({ matched: 3, doneToday: true });
  });

  it('rests a puzzle that is all right until tomorrow', async () => {
    const { headers, studentId } = await kid('rested_kid');
    const { matchUp } = await open(headers);
    await t.db.insert(attempts).values(
      matchUp.items.map((i) => ({
        studentId,
        itemId: i.id,
        correct: true,
        createdAt: new Date(t.clock.now().getTime() - 48 * 60 * 60 * 1000),
      })),
    );
    expect((await list(headers)).puzzles[0]).toMatchObject({ matched: 3, doneToday: false });
  });

  it('says a finished puzzle is resting when it is opened again, however it is reached', async () => {
    const { headers } = await kid('refresh_kid');
    const first = await open(headers);
    expect(first.doneToday).toBe(false);
    await play(headers, first, 3);
    expect((await open(headers)).doneToday).toBe(true);
  });

  it('marks another go at a resting puzzle, and gives nothing for it', async () => {
    const { headers, studentId } = await kid('two_tabs_kid');
    const puzzle = await open(headers);
    const first = await play(headers, puzzle, 3);
    expect(first.every((r) => r.xpEarned > 0)).toBe(true);
    const before = await saved(studentId);
    expect(before.answers).toBe(3);
    // A page left open in another tab can still send its answers.
    const again = await play(headers, puzzle, 2);
    expect(again.map((r) => [r.correct, r.xpEarned, r.flashcardAdded])).toEqual([
      [true, 0, false],
      [true, 0, false],
      [false, 0, false],
    ]);
    expect(again[2]!.feedback?.correctAnswer).toBeTruthy();
    expect(await saved(studentId)).toEqual(before);
  });

  it('counts a puzzle finished on an earlier day as usual', async () => {
    const { headers, studentId } = await kid('next_day_kid');
    const puzzle = await open(headers);
    await t.db.insert(attempts).values(
      puzzle.matchUp.items.map((i) => ({
        studentId,
        itemId: i.id,
        correct: true,
        createdAt: new Date(t.clock.now().getTime() - 48 * 60 * 60 * 1000),
      })),
    );
    expect((await play(headers, puzzle, 3)).every((r) => r.xpEarned > 0)).toBe(true);
    expect((await saved(studentId)).answers).toBe(6);
  });

  it('says when today’s limit has been reached', async () => {
    const { headers, studentId } = await kid('limit_kid');
    await t.db.insert(dailyLimits).values({ studentId, schoolDayMinutes: 15, otherDayMinutes: 15 });
    const { matchUp } = await open(headers);
    const now = t.clock.now().getTime();
    await t.db.insert(attempts).values(
      Array.from({ length: 9 }, (_, i) => ({
        studentId,
        itemId: matchUp.items[0]!.id,
        correct: false,
        createdAt: new Date(now - i * 4 * 60 * 1000),
      })),
    );
    expect((await list(headers)).limitReached).toBe(true);
  });

  it('has no puzzle for a topic without one, and needs a signed-in student', async () => {
    const { headers } = await kid('none_kid');
    for (const id of ['test-topic-a', 'nowhere'])
      expect((await t.app.request(`/v1/student/puzzles/${id}`, { headers })).status).toBe(404);
    expect((await t.app.request('/v1/student/puzzles')).status).toBe(401);
  });
});
