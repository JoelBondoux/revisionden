import { it, expect } from 'vitest';
import { items, mastery } from '@revisionden/db';
import { LearnAttemptResponseSchema, LessonResponseSchema, linePlotter } from '@revisionden/core';
import { createTestContext, jsonRequest } from './test/helpers';
import { testTopicTree } from './test/learning-fixtures';
import { syncContent } from './learning/content-sync';
import bank from '../../../content/items/gcse-maths-higher/algebra/a8.json';
import lines from '../../../content/items/gcse-maths-higher/algebra/a9.json';
import equations from '../../../content/items/gcse-maths-higher/algebra/a10.json';
import graphs from '../../../content/items/gcse-maths-higher/algebra/a12.json';
import angles from '../../../content/items/gcse-maths-higher/geometry/g3.json';
import transforms from '../../../content/items/gcse-maths-higher/geometry/g7.json';
import combined from '../../../content/items/gcse-maths-higher/geometry/g8.json';

const topic = 'gcse-maths-h-a8';
const tree = {
  ...testTopicTree,
  topics: [{ id: topic, title: 'Coordinates', spec_ref: ['A8'] }],
};
const verified = <T extends { verification: object }>(list: T[]) =>
  list.map((i) => ({ ...i, verification: { ...i.verification, status: 'verified' } }));

it('only previews a complete line plotter in a weak topic with drafts enabled, keeping the marked question budget', async () => {
  for (const serveDraftContent of [true, false]) {
    const t = await createTestContext({ serveDraftContent });
    try {
      // Without 0101 (the third source) there is no preview.
      const others = bank.filter((i) => !i.id.endsWith('0103'));
      await syncContent(t.db, { topicTrees: [tree], items: verified(others) });
      const { headers, studentId } = await t.familyStudent('plot_preview');
      const get = async () => {
        const r = await t.app.request('/v1/student/learn/lesson?topicId=' + topic + '&count=1', {
          headers,
        });
        expect(r.status).toBe(200);
        return LessonResponseSchema.parse(await r.json());
      };
      expect((await get()).linePlotter).toBeUndefined();
      await t.db.insert(mastery).values({ studentId, topicId: topic, value: 0.3 });
      expect((await get()).linePlotter).toBeUndefined();
      await syncContent(t.db, { topicTrees: [tree], items: verified(bank) });
      const result = await get();
      expect(result.items).toHaveLength(1);
      if (serveDraftContent) {
        expect(result.linePlotter).toEqual({
          topic: 'a8',
          hints: linePlotter.lessons.a8.map((task) => bank.find((i) => i.id === task.source)!.hint),
        });
        expect(linePlotter.shownSources(topic)).not.toContain(result.items[0]!.contentId);
        expect(result.draftContent).toBe(true);
      } else expect(result.linePlotter).toBeUndefined();
      // A strong topic gets the ordinary lesson.
      await t.db.update(mastery).set({ value: 0.9 });
      expect((await get()).linePlotter).toBeUndefined();
    } finally {
      await t.close();
    }
  }
});

it('never offers a line-plotter source as help after a missed question in that topic', async () => {
  const t = await createTestContext({ serveDraftContent: true });
  try {
    await syncContent(t.db, { topicTrees: [tree], items: verified(bank) });
    const ids = Object.fromEntries(
      (await t.db.select({ id: items.id, contentId: items.contentId }).from(items)).map((r) => [
        r.contentId!,
        r.id,
      ]),
    );
    const { headers, studentId } = await t.familyStudent('plot_help');
    await t.db.insert(mastery).values({ studentId, topicId: topic, value: 0.3 });
    const shown = new Set(linePlotter.shownSources(topic).map((id) => ids[id]));
    for (const retry of [false, true, false]) {
      const r = await t.app.request(
        '/v1/student/learn/attempts',
        jsonRequest(
          'POST',
          {
            itemId: ids['gcse-maths-h-a8-0102'],
            answer: 0,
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

it('never offers a line-plotter source as a confidence question after a miss in another topic', async () => {
  const t = await createTestContext({ serveDraftContent: true });
  try {
    await syncContent(t.db, {
      topicTrees: [
        {
          ...testTopicTree,
          topics: [
            ...tree.topics,
            { id: 'gcse-maths-h-a9', title: 'Straight lines', spec_ref: ['A9'] },
          ],
        },
      ],
      items: [...verified(bank), ...verified(lines)],
    });
    const ids = Object.fromEntries(
      (await t.db.select({ id: items.id, contentId: items.contentId }).from(items)).map((r) => [
        r.contentId!,
        r.id,
      ]),
    );
    const { headers } = await t.familyStudent('plot_confidence');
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
    // An earlier session: the student got A8 0101 right.
    expect((await attempt('gcse-maths-h-a8-0101', 1)).correct).toBe(true);
    // Now an A9 question is missed.
    const help = await attempt('gcse-maths-h-a9-0106', 0);
    expect(help.correct).toBe(false);
    expect(help.confidence?.id).not.toBe(ids['gcse-maths-h-a8-0101']);
  } finally {
    await t.close();
  }
});

it.each([
  ['a9', lines],
  ['a10', equations],
  ['a12', graphs],
  ['g3', angles],
  ['g7', transforms],
  ['g8', combined],
] as const)(
  'previews the %s line drawing, curve reader, angle turner or transformation from its own sources (AP9, AP10, AP13, AP14)',
  async (short, list) => {
    const id = 'gcse-maths-h-' + short;
    const t = await createTestContext({ serveDraftContent: true });
    try {
      await syncContent(t.db, {
        topicTrees: [{ ...testTopicTree, topics: [{ id, title: short, spec_ref: [short] }] }],
        items: verified([...list]),
      });
      const { headers, studentId } = await t.familyStudent('plot_' + short);
      await t.db.insert(mastery).values({ studentId, topicId: id, value: 0.3 });
      const r = await t.app.request('/v1/student/learn/lesson?topicId=' + id + '&count=3', {
        headers,
      });
      const result = LessonResponseSchema.parse(await r.json());
      const steps = linePlotter.lessons[short];
      expect(result.linePlotter).toEqual({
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
