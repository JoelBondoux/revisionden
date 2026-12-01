import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { and, eq } from 'drizzle-orm';
import {
  LearnAttemptResponseSchema,
  ProgressSchema,
  UnreadableAttemptResponseSchema,
} from '@revisionden/core';
import { attempts, flashcards, items } from '@revisionden/db';
import { syncContent } from './learning/content-sync';
import { UnreadableLineError, type MathsEngine } from './learning/maths-engine';
import { createTestContext, jsonRequest, type TestContext } from './test/helpers';
import { TEST_SUBJECT, testItems, testTopicTree } from './test/learning-fixtures';

type H = Record<string, string>;

/**
 * F27 (owner ruling via the lead): a line the maths engine cannot read (a √ typed on a phone
 * keyboard, a stray symbol) is not a wrong answer. Nothing is recorded; the student is asked to
 * retype that line. Only readable working that is wrong is marked wrong.
 */
const engine: MathsEngine = {
  async checkWorking(lines) {
    const unreadable = lines.findIndex((l) => l.includes('@'));
    if (unreadable >= 0) throw new UnreadableLineError(unreadable);
    return { firstWrongLine: null, finalAnswerCorrect: lines.at(-1) === 'x = 2' };
  },
};

let t: TestContext;
let workedId: string;

beforeAll(async () => {
  t = await createTestContext({ mathsEngine: engine });
  await syncContent(t.db, { topicTrees: [testTopicTree], items: testItems });
  const [row] = await t.db.select().from(items).where(eq(items.contentId, 'test-work-0001'));
  workedId = row!.id;
});

afterAll(async () => {
  await t.close();
});

const progress = async (headers: H) =>
  ProgressSchema.parse(
    await (await t.app.request('/v1/student/learn/progress', { headers })).json(),
  );

const send = (headers: H, lines: string[], extra: Record<string, unknown> = {}) =>
  t.app.request(
    '/v1/student/learn/attempts',
    jsonRequest(
      'POST',
      { itemId: workedId, answer: { lines }, timeMs: 1000, mode: 'learn', ...extra },
      headers,
    ),
  );

describe('a line the maths engine cannot read (F27)', () => {
  it('asks for that line again and records nothing: no score, XP, streak, mastery or card', async () => {
    const { headers, studentId } = await t.familyStudent('unread_kid', [TEST_SUBJECT]);
    const before = await progress(headers);
    const res = await send(headers, ['x + 1 = 3', 'x = 2 @'], { helped: true });
    expect(res.status).toBe(200);
    expect(UnreadableAttemptResponseSchema.parse(await res.json())).toEqual({
      unreadable: true,
      itemId: workedId,
      line: 1,
    });
    const saved = await t.db
      .select()
      .from(attempts)
      .where(and(eq(attempts.studentId, studentId), eq(attempts.itemId, workedId)));
    expect(saved).toEqual([]);
    expect(await t.db.select().from(flashcards).where(eq(flashcards.studentId, studentId))).toEqual(
      [],
    );
    expect(await progress(headers)).toEqual(before);
  });

  it('still marks readable working that is wrong as wrong', async () => {
    const { headers, studentId } = await t.familyStudent('wrongline_kid', [TEST_SUBJECT]);
    const res = await send(headers, ['x + 1 = 3', 'x = 5']);
    expect(res.status).toBe(200);
    expect(LearnAttemptResponseSchema.parse(await res.json())).toMatchObject({ correct: false });
    const saved = await t.db.select().from(attempts).where(eq(attempts.studentId, studentId));
    expect(saved).toHaveLength(1);
  });
});
