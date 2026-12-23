import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { balance, LessonResponseSchema } from '@revisionden/core';
import { mastery, reviewPoints } from '@revisionden/db';
import { syncContent, type ContentItem } from './learning/content-sync';
import { createTestContext, type TestContext } from './test/helpers';
import { TEST_SUBJECT, testItems, testTopicTree } from './test/learning-fixtures';

// Lesson pilot W8 (owner, 2026-11-26): the area model steps show only when the topic is a weak
// spot, first in the lesson, and never in subject lessons or for a topic with no history.
const pilotStep: ContentItem = {
  id: 'test-area-0001',
  topic: 'test-topic-a',
  type: 'area_model',
  mode: 'explore',
  // Easiest on the point, so a due review point would pick it as a warm-up if nothing stopped it.
  difficulty: 1,
  prompt: 'Make x^2 + 5x + 6 into a rectangle.',
  quadratic: { b: 5, c: 6 },
  answer: { pair: [2, 3] },
  marks: 1,
  tags: ['interactive-pilot'],
  source_ref: 'Test specification reference T1',
  checked_by: ['maths-engine'],
  verification: { status: 'verified', version: 1, checks: [] },
};

let t: TestContext;

beforeAll(async () => {
  t = await createTestContext();
  await syncContent(t.db, { topicTrees: [testTopicTree], items: [...testItems, pilotStep] });
});

afterAll(async () => {
  await t.close();
});

async function lessonItems(headers: Record<string, string>, query: string) {
  const res = await t.app.request(`/v1/student/learn/lesson?${query}`, { headers });
  expect(res.status).toBe(200);
  return LessonResponseSchema.parse(await res.json()).items;
}

async function lessonTypes(headers: Record<string, string>, query: string) {
  return (await lessonItems(headers, query)).map((i) => i.type);
}

/** A learning point on the pilot's topic, due for review, so the lesson gets warm-ups. */
async function duePoint(studentId: string) {
  await t.db.insert(reviewPoints).values({
    studentId,
    learningPoint: 'test-topic-a',
    topicId: 'test-topic-a',
    dueDay: '2000-01-01',
  });
}

async function studentWithMastery(nickname: string, value?: number) {
  const student = await t.familyStudent(nickname);
  if (value !== undefined) {
    await t.db
      .insert(mastery)
      .values({ studentId: student.studentId, topicId: 'test-topic-a', value: value / 100 });
  }
  return student;
}

describe('the interactive pilot in the lesson route', () => {
  it('comes first in the topic lesson when the topic is a weak spot', async () => {
    const { headers } = await studentWithMastery('pilot_weak', 59);
    const types = await lessonTypes(headers, 'topicId=test-topic-a&count=20');
    expect(types[0]).toBe('area_model');
    expect(types.filter((x) => x === 'area_model')).toHaveLength(1);
    expect(types.length).toBeGreaterThan(1);
  });

  it('is left out at exactly 60 mastery', async () => {
    const { headers } = await studentWithMastery('pilot_sixty', 60);
    expect(await lessonTypes(headers, 'topicId=test-topic-a&count=20')).not.toContain('area_model');
  });

  it('is left out for a topic with no history yet', async () => {
    const { headers } = await studentWithMastery('pilot_new');
    expect(await lessonTypes(headers, 'topicId=test-topic-a&count=20')).not.toContain('area_model');
  });

  it('is left out of a unit challenge and a subject lesson, even for a weak spot', async () => {
    const { headers } = await studentWithMastery('pilot_mixed', 30);
    expect(await lessonTypes(headers, 'topicId=test-unit&count=20')).not.toContain('area_model');
    expect(await lessonTypes(headers, `subjectId=${TEST_SUBJECT}&count=20`)).not.toContain(
      'area_model',
    );
  });

  describe('with a learning point due on the topic (warm-ups, Codex P2)', () => {
    it('never brings the pilot back as a warm-up in a subject lesson or unit challenge', async () => {
      const { headers, studentId } = await studentWithMastery('pilot_warm_mixed', 30);
      await duePoint(studentId);
      expect(await lessonTypes(headers, `subjectId=${TEST_SUBJECT}&count=20`)).not.toContain(
        'area_model',
      );
      expect(await lessonTypes(headers, 'topicId=test-unit&count=20')).not.toContain('area_model');
    });

    it('never brings the pilot back once the topic reaches 60', async () => {
      const { headers, studentId } = await studentWithMastery('pilot_warm_sixty', 60);
      await duePoint(studentId);
      expect(await lessonTypes(headers, 'topicId=test-topic-a&count=20')).not.toContain(
        'area_model',
      );
    });

    it('keeps the pilot in its own place in an eligible lesson, not as a warm-up', async () => {
      const { headers, studentId } = await studentWithMastery('pilot_warm_weak', 40);
      await duePoint(studentId);
      const list = await lessonItems(headers, 'topicId=test-topic-a&count=20');
      const pilot = list.filter((i) => i.type === 'area_model');
      expect(pilot).toHaveLength(1);
      expect(pilot[0]!.warmUp).toBeFalsy();
      expect(list.filter((i) => !i.warmUp)[0]!.type).toBe('area_model');
    });
  });
});
function balanceSteps(): ContentItem[] {
  return balance.BALANCE_SOURCES.map((source, i) => ({
    ...pilotStep,
    type: 'balance',
    id: 'test-balance-' + i,
    difficulty: balance.BALANCE_SOURCES.length - i,
    source,
  }));
}

it('keeps a complete local balance sequence before the first marked question even at count one', async () => {
  const ctx = await createTestContext({
    mathsEngine: {
      async checkWorking() {
        throw Error('no marking during selection');
      },
    },
  });
  try {
    const steps = balanceSteps();
    await syncContent(ctx.db, {
      topicTrees: [testTopicTree],
      items: [
        ...testItems,
        ...steps,
        {
          ...pilotStep,
          id: balance.BALANCE_HANDOFF,
          type: 'worked_maths',
          tags: [],
          difficulty: 4,
        },
      ],
    });
    const { headers, studentId } = await ctx.familyStudent('balance_weak');
    const get = async () =>
      LessonResponseSchema.parse(
        await (
          await ctx.app.request('/v1/student/learn/lesson?topicId=test-topic-a&count=1', {
            headers,
          })
        ).json(),
      ).items;
    expect((await get()).some((i) => i.type === 'balance')).toBe(false);
    await ctx.db.insert(mastery).values({ studentId, topicId: 'test-topic-a', value: 0.4 });
    const list = await get();
    expect(list.map((i) => i.contentId)).toEqual([
      ...steps.map((s) => s.id),
      balance.BALANCE_HANDOFF,
    ]);
    expect(list[0]).toMatchObject({ type: 'balance', source: steps[0]!.source });
    expect(list[0]).not.toHaveProperty('answer');
    const res = await ctx.app.request('/v1/student/learn/attempts', {
      method: 'POST',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ itemId: list[0]!.id, answer: '6', timeMs: 500, mode: 'learn' }),
    });
    expect(res.status).toBe(400);
  } finally {
    await ctx.close();
  }
});

it('runs the normal lesson without the balance puzzles when the hand-off cannot be served', async () => {
  // Without a maths engine, the worked-maths hand-off is not selectable.
  const ctx = await createTestContext();
  try {
    await syncContent(ctx.db, {
      topicTrees: [testTopicTree],
      items: [
        ...testItems,
        ...balanceSteps(),
        {
          ...pilotStep,
          id: balance.BALANCE_HANDOFF,
          type: 'worked_maths',
          tags: [],
          difficulty: 4,
        },
      ],
    });
    const { headers, studentId } = await ctx.familyStudent('balance_fallback');
    await ctx.db.insert(mastery).values({ studentId, topicId: 'test-topic-a', value: 0.4 });
    const response = await ctx.app.request(
      '/v1/student/learn/lesson?topicId=test-topic-a&count=1',
      { headers },
    );
    expect(response.status).toBe(200);
    const { items } = LessonResponseSchema.parse(await response.json());
    expect(items).toHaveLength(1);
    expect(items[0]?.type).not.toBe('balance');
    expect(items[0]?.contentId).not.toBe(balance.BALANCE_HANDOFF);
  } finally {
    await ctx.close();
  }
});
