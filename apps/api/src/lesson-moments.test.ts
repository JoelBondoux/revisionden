import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  LearnAttemptResponseSchema,
  LessonResponseSchema,
  type LearnAttemptResponse,
} from '@revisionden/core';
import { attempts } from '@revisionden/db';
import { syncContent } from './learning/content-sync';
import { createTestContext, jsonRequest, type TestContext } from './test/helpers';
import { testItems, testTopicTree } from './test/learning-fixtures';

/** PL6: an answer says how the student's level and topic stand, for the end of the lesson. */
type H = Record<string, string>;
const DAY = 86_400_000;
let t: TestContext;

beforeAll(async () => {
  t = await createTestContext();
  await syncContent(t.db, { topicTrees: [testTopicTree], items: testItems });
});
afterAll(async () => {
  await t.close();
});

async function choiceItem(headers: H): Promise<string> {
  const res = await t.app.request('/v1/student/learn/lesson?topicId=test-topic-a&count=20', {
    headers,
  });
  const { items } = LessonResponseSchema.parse(await res.json());
  return items.find((i) => 'prompt' in i && i.prompt === 'Test question 1')!.id;
}

async function answer(headers: H, itemId: string, option = 1, mode = 'learn') {
  t.clock.advance(20_000);
  const res = await t.app.request(
    '/v1/student/learn/attempts',
    jsonRequest('POST', { timeMs: 1000, mode, itemId, answer: option }, headers),
  );
  expect(res.status).toBe(200);
  return LearnAttemptResponseSchema.parse(await res.json()) as LearnAttemptResponse;
}

/** XP earned yesterday, so the next answer starts from a known level. */
const earlierXp = (studentId: string, itemId: string, xpEarned: number) =>
  t.db.insert(attempts).values({
    studentId,
    itemId,
    correct: false,
    score: 0,
    timeMs: 1000,
    itemVersion: 1,
    mode: 'learn',
    xpEarned,
    createdAt: new Date(t.clock.now().getTime() - DAY),
  });

describe('level and topic after an answer (PL6)', () => {
  it('says when an answer reaches a level, once', async () => {
    const { headers, studentId } = await t.familyStudent('level_kid');
    const item = await choiceItem(headers);
    await earlierXp(studentId, item, 285);
    // Level 2 is at 300 XP.
    expect((await answer(headers, item)).level).toEqual({
      level: 1,
      xpIntoLevel: 295,
      xpForNext: 300,
      up: false,
    });
    expect((await answer(headers, item)).level).toEqual({
      level: 2,
      xpIntoLevel: 5,
      xpForNext: 350,
      up: true,
    });
    expect((await answer(headers, item)).level).toMatchObject({ level: 2, up: false });
  });

  it('says how the topic stands and when an answer masters it', async () => {
    const { headers } = await t.familyStudent('topic_kid');
    const item = await choiceItem(headers);
    const wrong = await answer(headers, item, 0);
    expect(wrong.topic).toMatchObject({ topicId: 'test-topic-a', mastered: false });
    expect(wrong.topic!.title).not.toBe('');
    const seen = [wrong.topic!];
    for (let i = 0; i < 14; i += 1) seen.push((await answer(headers, item)).topic!);
    expect(seen.at(-1)).toMatchObject({ mastered: true, justMastered: false });
    expect(seen.filter((s) => s.justMastered)).toHaveLength(1);
    const first = seen.find((s) => s.justMastered)!;
    expect(first.masteryPercent).toBeGreaterThanOrEqual(80);
    expect(seen[seen.indexOf(first) - 1]!.masteryPercent).toBeLessThan(80);
  });

  it('stays quiet in Test mode', async () => {
    const { headers } = await t.familyStudent('test_mode_kid');
    const body = await answer(headers, await choiceItem(headers), 1, 'test');
    expect(body.level).toBeUndefined();
    expect(body.topic).toBeUndefined();
  });
});
