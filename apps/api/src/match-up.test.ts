import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { LearnAttemptResponseSchema, LessonResponseSchema } from '@revisionden/core';
import { attempts } from '@revisionden/db';
import { eq } from 'drizzle-orm';
import { syncContent, type ContentItem } from './learning/content-sync';
import { createTestContext, jsonRequest, type TestContext } from './test/helpers';
import { testItems, testTopicTree } from './test/learning-fixtures';

/**
 * PL8: an ordinary lesson opens with a match-up: three of its own questions, matched to their
 * answers, marked by the API for their usual XP. The questions here are made up.
 */
type H = Record<string, string>;
let t: TestContext;

const template = testItems.find((i) => i.id === 'test-num-0001')!;
const numeric = (n: number, over: Partial<ContentItem> & { value?: string } = {}): ContentItem => {
  const { value = String(n), ...rest } = over;
  return {
    ...template,
    id: `test-num-1${String(n).padStart(3, '0')}`,
    topic: 'test-topic-b',
    prompt: `Made-up sum ${n}`,
    answer: { value, unit: 'cm' },
    verify: { expression: value },
    ...rest,
  } as ContentItem;
};

async function serve(items: ContentItem[]) {
  t = await createTestContext();
  await syncContent(t.db, { topicTrees: [testTopicTree], items });
}
async function lesson(headers: H, query = 'topicId=test-topic-b') {
  const res = await t.app.request(`/v1/student/learn/lesson?${query}`, { headers });
  expect(res.status).toBe(200);
  return LessonResponseSchema.parse(await res.json());
}
const promptOf = (i: object) => ('prompt' in i ? String(i.prompt) : '');

describe('a lesson opens with a match-up (PL8)', () => {
  beforeAll(() => serve([1, 2, 3, 4, 5, 6, 7].map((n) => numeric(n))));
  afterAll(() => t.close());

  it('takes three of the lesson’s own questions and shows their answers in number order', async () => {
    const { headers } = await t.familyStudent('match_kid');
    const { items, matchUp } = await lesson(headers);
    expect(matchUp!.items).toHaveLength(3);
    const numbers = matchUp!.items.map((i) => promptOf(i).replace('Made-up sum ', ''));
    // Every answer belongs to one of them, and the order says nothing about which.
    expect(matchUp!.answers.map((a) => a.value)).toEqual([...numbers].sort());
    expect(matchUp!.answers[0]!.text).toBe(`${matchUp!.answers[0]!.value} cm`);
    // Not asked twice.
    const ids = new Set(matchUp!.items.map((i) => i.id));
    expect(items.some((i) => ids.has(i.id))).toBe(false);
    expect(items.length + 3).toBe(7);
  });

  it('leaves a short lesson as it was: a match-up would take all its questions', async () => {
    const { headers } = await t.familyStudent('match_short');
    for (const count of [1, 2, 3, 4]) {
      const short = await lesson(headers, `topicId=test-topic-b&count=${count}`);
      expect(short.matchUp).toBeUndefined();
      expect(short.items).toHaveLength(count);
    }
  });

  it('looks through the rest of the topic when the lesson has no fair three, at the same length', async () => {
    const { headers } = await t.familyStudent('short_kid');
    const { items, matchUp } = await lesson(headers, 'topicId=test-topic-b&count=5');
    expect(matchUp).toBeDefined();
    expect(items).toHaveLength(2);
  });

  it('marks a matched answer for its usual XP, at half weight for mastery', async () => {
    const typed = await t.familyStudent('typed_kid');
    const matched = await t.familyStudent('matched_kid');
    const answer = async (headers: H, extra: object) => {
      const { matchUp } = await lesson(headers);
      const item = matchUp!.items[0]!;
      const res = await t.app.request(
        '/v1/student/learn/attempts',
        jsonRequest(
          'POST',
          {
            itemId: item.id,
            answer: promptOf(item).replace('Made-up sum ', ''),
            timeMs: 90_000,
            mode: 'learn',
            ...extra,
          },
          headers,
        ),
      );
      expect(res.status).toBe(200);
      return LearnAttemptResponseSchema.parse(await res.json());
    };
    const a = await answer(typed.headers, {});
    const b = await answer(matched.headers, { matched: true });
    expect(b).toMatchObject({ correct: true, xpEarned: a.xpEarned, combo: 1 });
    expect(b.topic!.masteryPercent).toBeLessThan(a.topic!.masteryPercent);
    // Three questions share one clock, so a match-up is never "slow".
    expect(a.shaky).toBe(true);
    expect(b.shaky).toBe(false);
    const saved = await t.db
      .select()
      .from(attempts)
      .where(eq(attempts.studentId, matched.studentId));
    expect(saved).toHaveLength(1);
  });

  it('is not part of a unit challenge or a subject lesson', async () => {
    const { headers } = await t.familyStudent('unit_kid', ['test-subject']);
    expect((await lesson(headers, 'topicId=test-unit')).matchUp).toBeUndefined();
    expect((await lesson(headers, 'subjectId=test-subject')).matchUp).toBeUndefined();
  });
});

describe('when a match-up would not be fair or would not fit', () => {
  afterAll(() => t.close());
  const matchUpFor = async (items: ContentItem[]) => {
    if (t) await t.close().catch(() => undefined);
    await serve(items);
    const { headers } = await t.familyStudent('fair_kid');
    return (await lesson(headers)).matchUp;
  };

  it('needs three different answers, short questions, no unit that gives one away, and questions left over', async () => {
    const same = [1, 2, 3, 4, 5, 6].map((n) => numeric(n, { value: n < 5 ? '9' : String(n) }));
    const used = await matchUpFor(same);
    expect(new Set(used!.answers.map((a) => a.value)).size).toBe(3);

    const long = [1, 2, 3, 4, 5, 6].map((n) =>
      numeric(n, { prompt: `Made-up sum ${n} ${'with many words '.repeat(8)}` }),
    );
    expect(await matchUpFor(long)).toBeUndefined();

    const units = [1, 2, 3, 4, 5, 6].map((n) =>
      numeric(n, { answer: { value: String(n), unit: ['cm', 'kg', 's'][n % 3] } } as never),
    );
    // The numbers alone: "2 kg" could only belong to the question about mass.
    expect((await matchUpFor(units))!.answers.map((a) => a.text)).toEqual(['1', '2', '3']);

    expect(await matchUpFor([1, 2, 3, 4].map((n) => numeric(n)))).toBeUndefined();
  }, 60_000);
});
