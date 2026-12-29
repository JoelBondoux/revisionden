import { it, expect } from 'vitest';
import { mastery } from '@revisionden/db';
import { LessonResponseSchema, outcomeGrid } from '@revisionden/core';
import { createTestContext } from './test/helpers';
import { testTopicTree } from './test/learning-fixtures';
import { syncContent } from './learning/content-sync';
import bank from '../../../content/items/gcse-maths-higher/probability/p7.json';

const topic = 'gcse-maths-h-p7';
const tree = {
  ...testTopicTree,
  topics: [{ id: topic, title: 'Possibility spaces', spec_ref: ['P7'] }],
};
const verified = <T extends { verification: object }>(list: T[]) =>
  list.map((i) => ({ ...i, verification: { ...i.verification, status: 'verified' } }));

it('only previews a complete outcome grid in a weak topic with drafts enabled, keeping the marked question budget', async () => {
  for (const serveDraftContent of [true, false]) {
    const t = await createTestContext({ serveDraftContent });
    try {
      // Without 0106 (the third source) there is no preview.
      const others = bank.filter((i) => !i.id.endsWith('0106'));
      await syncContent(t.db, { topicTrees: [tree], items: verified(others) });
      const { headers, studentId } = await t.familyStudent('grid_preview');
      const get = async (count = 1) => {
        const r = await t.app.request(
          '/v1/student/learn/lesson?topicId=' + topic + '&count=' + count,
          { headers },
        );
        expect(r.status).toBe(200);
        return LessonResponseSchema.parse(await r.json());
      };
      expect((await get()).outcomeGrid).toBeUndefined();
      await t.db.insert(mastery).values({ studentId, topicId: topic, value: 0.3 });
      expect((await get()).outcomeGrid).toBeUndefined();
      await syncContent(t.db, { topicTrees: [tree], items: verified(bank) });
      const result = await get();
      expect(result.items).toHaveLength(1);
      if (serveDraftContent) {
        expect(result.outcomeGrid).toEqual({
          topic: 'p7',
          hints: outcomeGrid.lessons.p7.map((task) => bank.find((i) => i.id === task.source)!.hint),
        });
        expect(result.draftContent).toBe(true);
        // None of the three comes back as a marked question, however long the lesson.
        const served = (await get(20)).items.map((i) => i.contentId);
        expect(served.length).toBeGreaterThan(0);
        for (const source of outcomeGrid.allSources()) expect(served).not.toContain(source);
      } else expect(result.outcomeGrid).toBeUndefined();
      // A strong topic gets the ordinary lesson.
      await t.db.update(mastery).set({ value: 0.9 });
      expect((await get()).outcomeGrid).toBeUndefined();
    } finally {
      await t.close();
    }
  }
});
