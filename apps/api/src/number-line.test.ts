import { it, expect } from 'vitest';
import { items, mastery } from '@revisionden/db';
import { LearnAttemptResponseSchema, LessonResponseSchema, numberLine } from '@revisionden/core';
import { createTestContext, jsonRequest } from './test/helpers';
import { testTopicTree } from './test/learning-fixtures';
import { syncContent } from './learning/content-sync';
import bank from '../../../content/items/gcse-maths-higher/number/n1.json';
import inequalities from '../../../content/items/gcse-maths-higher/algebra/a22.json';
import bounds from '../../../content/items/gcse-maths-higher/number/n16.json';
import intervals from '../../../content/items/gcse-maths-higher/number/n15.json';
import operations from '../../../content/items/gcse-maths-higher/number/n2.json';

it('only previews a complete number line in a weak topic with drafts enabled, preserving the marked question budget', async () => {
  const topic = 'gcse-maths-h-n1';
  for (const serveDraftContent of [true, false]) {
    const t = await createTestContext({ serveDraftContent });
    try {
      const sync = async (n: number) =>
        syncContent(t.db, {
          topicTrees: [
            {
              ...testTopicTree,
              topics: [{ id: topic, title: 'Ordering numbers', spec_ref: ['N1'] }],
            },
          ],
          items: bank
            .slice(0, n)
            .map((i) => ({ ...i, verification: { ...i.verification, status: 'verified' } })),
        });
      await sync(10);
      const { headers, studentId } = await t.familyStudent('line_preview');
      const get = async () => {
        const r = await t.app.request('/v1/student/learn/lesson?topicId=' + topic + '&count=1', {
          headers,
        });
        expect(r.status).toBe(200);
        return LessonResponseSchema.parse(await r.json());
      };
      expect((await get()).numberLine).toBeUndefined();
      await t.db.insert(mastery).values({ studentId, topicId: topic, value: 0.3 });
      expect((await get()).numberLine).toBeUndefined();
      await sync(11);
      const result = await get();
      expect(result.items).toHaveLength(1);
      if (serveDraftContent) {
        expect(result.numberLine).toEqual({
          topic: 'n1',
          hints: bank.slice(-3).map((i) => i.hint),
        });
        expect(result.items[0]!.contentId).not.toMatch(/0009|0010|0011/);
        expect(result.draftContent).toBe(true);
      } else expect(result.numberLine).toBeUndefined();
    } finally {
      await t.close();
    }
  }
});

it('never offers a number-line source as help after a missed question in that topic', async () => {
  const topic = 'gcse-maths-h-a22';
  const t = await createTestContext({ serveDraftContent: true });
  try {
    await syncContent(t.db, {
      topicTrees: [
        { ...testTopicTree, topics: [{ id: topic, title: 'Inequalities', spec_ref: ['A22'] }] },
      ],
      items: inequalities.map((i) => ({
        ...i,
        verification: { ...i.verification, status: 'verified' },
      })),
    });
    const ids = Object.fromEntries(
      (await t.db.select({ id: items.id, contentId: items.contentId }).from(items)).map((r) => [
        r.contentId!,
        r.id,
      ]),
    );
    const { headers, studentId } = await t.familyStudent('line_help');
    await t.db.insert(mastery).values({ studentId, topicId: topic, value: 0.3 });
    const shown = new Set(numberLine.lessons.a22.map((step) => ids[step.source]));
    for (const retry of [false, true, false]) {
      const r = await t.app.request(
        '/v1/student/learn/attempts',
        jsonRequest(
          'POST',
          {
            itemId: ids['gcse-maths-h-a22-0104'],
            answer: 1,
            timeMs: 1000,
            mode: 'learn',
            ...(retry ? { retry } : {}),
          },
          headers,
        ),
      );
      expect(r.status).toBe(200);
      const help = LearnAttemptResponseSchema.parse(await r.json());
      expect(help.correct).toBe(false);
      for (const offered of [help.similar, help.easier, help.confidence])
        expect(shown.has(offered?.id ?? '')).toBe(false);
    }
  } finally {
    await t.close();
  }
});

it.each([
  ['n16', bounds],
  ['n15', intervals],
  ['n2', operations],
] as const)(
  'previews the %s number line or place-value slider from its own sources',
  async (short, list) => {
    const topic = 'gcse-maths-h-' + short;
    const t = await createTestContext({ serveDraftContent: true });
    try {
      await syncContent(t.db, {
        topicTrees: [
          { ...testTopicTree, topics: [{ id: topic, title: short, spec_ref: [short] }] },
        ],
        items: list.map((i) => ({ ...i, verification: { ...i.verification, status: 'verified' } })),
      });
      const { headers, studentId } = await t.familyStudent('line_' + short);
      await t.db.insert(mastery).values({ studentId, topicId: topic, value: 0.3 });
      const r = await t.app.request('/v1/student/learn/lesson?topicId=' + topic + '&count=3', {
        headers,
      });
      const result = LessonResponseSchema.parse(await r.json());
      const steps = numberLine.lessons[short];
      expect(result.numberLine).toEqual({
        topic: short,
        hints: steps.map((s) => list.find((i) => i.id === s.source)!.hint),
      });
      for (const step of steps)
        expect(result.items.map((i) => i.contentId)).not.toContain(step.source);
      expect(result.items.length).toBeGreaterThan(0);
    } finally {
      await t.close();
    }
  },
);

it('never offers a number-line source as a confidence question after a miss in another topic', async () => {
  const t = await createTestContext({ serveDraftContent: true });
  try {
    await syncContent(t.db, {
      topicTrees: [
        {
          ...testTopicTree,
          topics: [
            { id: 'gcse-maths-h-a22', title: 'Inequalities', spec_ref: ['A22'] },
            { id: 'gcse-maths-h-n1', title: 'Ordering numbers', spec_ref: ['N1'] },
          ],
        },
      ],
      items: [...inequalities, ...bank].map((i) => ({
        ...i,
        verification: { ...i.verification, status: 'verified' },
      })),
    });
    const ids = Object.fromEntries(
      (await t.db.select({ id: items.id, contentId: items.contentId }).from(items)).map((r) => [
        r.contentId!,
        r.id,
      ]),
    );
    const { headers } = await t.familyStudent('line_confidence');
    const attempt = async (contentId: string, answer: unknown) => {
      const r = await t.app.request(
        '/v1/student/learn/attempts',
        jsonRequest(
          'POST',
          { itemId: ids[contentId], answer, timeMs: 1000, mode: 'learn' },
          headers,
        ),
      );
      expect(r.status).toBe(200);
      return LearnAttemptResponseSchema.parse(await r.json());
    };
    // An earlier session: the student got A22 0101 right.
    expect((await attempt('gcse-maths-h-a22-0101', 'x < 7')).correct).toBe(true);
    // Now an N1 question is missed.
    const help = await attempt('gcse-maths-h-n1-0001', 0);
    expect(help.correct).toBe(false);
    expect(help.confidence?.id).not.toBe(ids['gcse-maths-h-a22-0101']);
  } finally {
    await t.close();
  }
});
