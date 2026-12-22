import { it, expect } from 'vitest';
import { items, mastery } from '@revisionden/db';
import { LearnAttemptResponseSchema, LessonResponseSchema, factorGrid } from '@revisionden/core';
import { createTestContext, jsonRequest } from './test/helpers';
import { testTopicTree } from './test/learning-fixtures';
import { syncContent } from './learning/content-sync';
import bank from '../../../content/items/gcse-maths-higher/algebra/a4.json';

it('only previews a complete factor grid in a weak topic with drafts enabled, preserving the marked question budget', async () => {
  const topic = 'gcse-maths-h-a4';
  for (const serveDraftContent of [true, false]) {
    const t = await createTestContext({ serveDraftContent });
    try {
      const sync = async (n: number) =>
        syncContent(t.db, {
          topicTrees: [
            {
              ...testTopicTree,
              topics: [{ id: topic, title: 'Factorising', spec_ref: ['A4'] }],
            },
          ],
          items: bank
            .slice(0, n)
            .map((i) => ({ ...i, verification: { ...i.verification, status: 'verified' } })),
        });
      await sync(6);
      const { headers, studentId } = await t.familyStudent('grid_preview');
      const get = async () => {
        const r = await t.app.request('/v1/student/learn/lesson?topicId=' + topic + '&count=1', {
          headers,
        });
        expect(r.status).toBe(200);
        return LessonResponseSchema.parse(await r.json());
      };
      expect((await get()).factorGrid).toBeUndefined();
      await t.db.insert(mastery).values({ studentId, topicId: topic, value: 0.3 });
      expect((await get()).factorGrid).toBeUndefined();
      await sync(7);
      const result = await get();
      expect(result.items).toHaveLength(1);
      if (serveDraftContent) {
        expect(result.factorGrid).toBe(true);
        expect(result.items[0]!.contentId).not.toMatch(/0105|0106|0107/);
        expect(result.draftContent).toBe(true);
      } else expect(result.factorGrid).toBeUndefined();
    } finally {
      await t.close();
    }
  }
});

it('never offers a demonstrated grid example as help after a missed factorising question', async () => {
  const topic = 'gcse-maths-h-a4';
  const t = await createTestContext({
    serveDraftContent: true,
    mathsEngine: {
      async checkWorking() {
        return { firstWrongLine: 0, finalAnswerCorrect: false };
      },
    },
  });
  try {
    await syncContent(t.db, {
      topicTrees: [
        { ...testTopicTree, topics: [{ id: topic, title: 'Factorising', spec_ref: ['A4'] }] },
      ],
      items: bank.map((i) => ({ ...i, verification: { ...i.verification, status: 'verified' } })),
    });
    const ids = Object.fromEntries(
      (await t.db.select({ id: items.id, contentId: items.contentId }).from(items)).map((r) => [
        r.contentId!,
        r.id,
      ]),
    );
    const { headers, studentId } = await t.familyStudent('grid_help');
    await t.db.insert(mastery).values({ studentId, topicId: topic, value: 0.3 });
    const miss = async (retry: boolean) => {
      const r = await t.app.request(
        '/v1/student/learn/attempts',
        jsonRequest(
          'POST',
          {
            itemId: ids['gcse-maths-h-a4-0108'],
            answer: { lines: ['3x(2x + 5)'] },
            timeMs: 1000,
            mode: 'learn',
            ...(retry ? { retry } : {}),
          },
          headers,
        ),
      );
      expect(r.status).toBe(200);
      return LearnAttemptResponseSchema.parse(await r.json());
    };
    const demos = new Set(factorGrid.challenges.map((c) => ids[c.id]));
    for (const retry of [false, true, false]) {
      const help = await miss(retry);
      for (const offered of [help.similar, help.easier, help.confidence])
        expect(demos.has(offered?.id ?? '')).toBe(false);
    }
  } finally {
    await t.close();
  }
});
