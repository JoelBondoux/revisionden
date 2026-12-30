import { it, expect } from 'vitest';
import { mastery } from '@revisionden/db';
import { LessonResponseSchema, frequencyTree } from '@revisionden/core';
import { createTestContext } from './test/helpers';
import { testTopicTree } from './test/learning-fixtures';
import { syncContent } from './learning/content-sync';
import bank from '../../../content/items/gcse-maths-higher/probability/p9.json';

const topic = 'gcse-maths-h-p9';
const tree = {
  ...testTopicTree,
  topics: [{ id: topic, title: 'Conditional probability', spec_ref: ['P9'] }],
};
const verified = <T extends { verification: object }>(list: T[]) =>
  list.map((i) => ({ ...i, verification: { ...i.verification, status: 'verified' } }));

it('only previews the frequency trees in a weak topic with drafts enabled and all three sources, keeping the marked question budget', async () => {
  for (const serveDraftContent of [true, false]) {
    const t = await createTestContext({ serveDraftContent });
    try {
      // Without 0117 (the third source) there is no preview.
      const others = bank.filter((i) => !i.id.endsWith('0117'));
      await syncContent(t.db, { topicTrees: [tree], items: verified(others) });
      const { headers, studentId } = await t.familyStudent('tree_preview');
      const get = async () => {
        const r = await t.app.request('/v1/student/learn/lesson?topicId=' + topic + '&count=3', {
          headers,
        });
        expect(r.status).toBe(200);
        return LessonResponseSchema.parse(await r.json());
      };
      expect((await get()).frequencyTree).toBeUndefined();
      await t.db.insert(mastery).values({ studentId, topicId: topic, value: 0.3 });
      expect((await get()).frequencyTree).toBeUndefined();
      await syncContent(t.db, { topicTrees: [tree], items: verified(bank) });
      const result = await get();
      expect(result.items).toHaveLength(3);
      if (serveDraftContent) {
        expect(result.frequencyTree).toEqual({
          topic: 'p9',
          hints: frequencyTree.lessons.p9.map((s) => bank.find((i) => i.id === s.source)!.hint),
        });
        expect(result.draftContent).toBe(true);
        for (const source of frequencyTree.shownSources(topic))
          expect(result.items.map((i) => i.contentId)).not.toContain(source);
      } else expect(result.frequencyTree).toBeUndefined();
      // A strong topic gets the ordinary lesson.
      await t.db.update(mastery).set({ value: 0.9 });
      expect((await get()).frequencyTree).toBeUndefined();
    } finally {
      await t.close();
    }
  }
});
