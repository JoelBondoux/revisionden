import { it, expect } from 'vitest';
import { mastery } from '@revisionden/db';
import { LessonResponseSchema } from '@revisionden/core';
import { createTestContext } from './test/helpers';
import { testTopicTree } from './test/learning-fixtures';
import { syncContent } from './learning/content-sync';
import bank from '../../../content/items/gcse-maths-higher/number/n1.json';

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
