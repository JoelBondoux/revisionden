import { it, expect } from 'vitest';
import { mastery } from '@revisionden/db';
import { LessonResponseSchema } from '@revisionden/core';
import { createTestContext } from './test/helpers';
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
