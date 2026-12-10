import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { and, eq } from 'drizzle-orm';
import { ProgressSchema, UnmarkedAttemptResponseSchema } from '@revisionden/core';
import { attempts, items } from '@revisionden/db';
import { syncContent } from './learning/content-sync';
import {
  MathsEngineError,
  MathsEngineTimeoutError,
  type MathsEngine,
} from './learning/maths-engine';
import { createTestContext, jsonRequest, type TestContext } from './test/helpers';
import { TEST_SUBJECT, testItems, testTopicTree } from './test/learning-fixtures';

/**
 * F43: the maths engine is set up but too slow (past the time cap) or cannot be reached. Typed
 * working is then unmarked, as with no engine (F12): nothing is saved, the pupil loses nothing.
 */
type H = Record<string, string>;
let failure: Error = new MathsEngineTimeoutError();
const engine: MathsEngine = {
  checkWorking: async () => {
    throw failure;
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

async function answerWorking(headers: H) {
  return t.app.request(
    '/v1/student/learn/attempts',
    jsonRequest(
      'POST',
      { itemId: workedId, answer: { lines: ['x = 2'] }, timeMs: 1000, mode: 'learn' },
      headers,
    ),
  );
}

describe('a slow or unreachable maths engine leaves typed working unmarked (F43)', () => {
  for (const [why, error] of [
    ['too slow (past the time cap)', new MathsEngineTimeoutError()],
    ['unreachable', new MathsEngineError('The maths engine could not be reached')],
  ] as const) {
    it(`when it is ${why}: unmarked, nothing recorded, no XP, streak or mastery change`, async () => {
      failure = error;
      const { headers, studentId } = await t.familyStudent(`f43_${why.length}`, [TEST_SUBJECT]);
      const progress = async () =>
        ProgressSchema.parse(
          await (await t.app.request('/v1/student/learn/progress', { headers })).json(),
        );
      const before = await progress();
      const res = await answerWorking(headers);
      expect(res.status).toBe(200);
      expect(UnmarkedAttemptResponseSchema.parse(await res.json())).toEqual({
        unmarked: true,
        itemId: workedId,
      });
      const saved = await t.db
        .select()
        .from(attempts)
        .where(and(eq(attempts.studentId, studentId), eq(attempts.itemId, workedId)));
      expect(saved).toEqual([]);
      expect(await progress()).toEqual(before);
    });
  }
});
