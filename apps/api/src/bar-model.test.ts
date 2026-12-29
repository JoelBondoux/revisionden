import { it, expect } from 'vitest';
import { items, mastery } from '@revisionden/db';
import { LearnAttemptResponseSchema, LessonResponseSchema, barModel } from '@revisionden/core';
import { createTestContext, jsonRequest } from './test/helpers';
import { testTopicTree } from './test/learning-fixtures';
import { syncContent } from './learning/content-sync';
import bank from '../../../content/items/gcse-maths-higher/ratio/r5.json';
import fractionsInRatio from '../../../content/items/gcse-maths-higher/number/n11.json';
import operators from '../../../content/items/gcse-maths-higher/number/n12.json';
import ratios from '../../../content/items/gcse-maths-higher/ratio/r4.json';
import percentages from '../../../content/items/gcse-maths-higher/ratio/r9.json';
import expected from '../../../content/items/gcse-maths-higher/probability/p2.json';

const topic = 'gcse-maths-h-r5';
const tree = {
  ...testTopicTree,
  topics: [{ id: topic, title: 'Dividing in a ratio', spec_ref: ['R5'] }],
};
const verified = <T extends { verification: object }>(list: T[]) =>
  list.map((i) => ({ ...i, verification: { ...i.verification, status: 'verified' } }));

it('only previews a complete bar model in a weak topic with drafts enabled, keeping the marked question budget', async () => {
  for (const serveDraftContent of [true, false]) {
    const t = await createTestContext({ serveDraftContent });
    try {
      // Without 0101 (the third source) there is no preview.
      const others = bank.filter((i) => !i.id.endsWith('0101'));
      await syncContent(t.db, { topicTrees: [tree], items: verified(others) });
      const { headers, studentId } = await t.familyStudent('bar_preview');
      const get = async () => {
        const r = await t.app.request('/v1/student/learn/lesson?topicId=' + topic + '&count=1', {
          headers,
        });
        expect(r.status).toBe(200);
        return LessonResponseSchema.parse(await r.json());
      };
      expect((await get()).barModel).toBeUndefined();
      await t.db.insert(mastery).values({ studentId, topicId: topic, value: 0.3 });
      expect((await get()).barModel).toBeUndefined();
      await syncContent(t.db, { topicTrees: [tree], items: verified(bank) });
      const result = await get();
      expect(result.items).toHaveLength(1);
      if (serveDraftContent) {
        expect(result.barModel).toEqual({
          topic: 'r5',
          hints: barModel.lessons.r5.map((task) => bank.find((i) => i.id === task.source)!.hint),
        });
        expect(barModel.shownSources(topic)).not.toContain(result.items[0]!.contentId);
        expect(result.draftContent).toBe(true);
      } else expect(result.barModel).toBeUndefined();
      // A strong topic gets the ordinary lesson.
      await t.db.update(mastery).set({ value: 0.9 });
      expect((await get()).barModel).toBeUndefined();
    } finally {
      await t.close();
    }
  }
});

it('never offers a bar-model source as help after a missed question in that topic', async () => {
  const t = await createTestContext({ serveDraftContent: true });
  try {
    await syncContent(t.db, { topicTrees: [tree], items: verified(bank) });
    const ids = Object.fromEntries(
      (await t.db.select({ id: items.id, contentId: items.contentId }).from(items)).map((r) => [
        r.contentId!,
        r.id,
      ]),
    );
    const { headers, studentId } = await t.familyStudent('bar_help');
    await t.db.insert(mastery).values({ studentId, topicId: topic, value: 0.3 });
    const shown = new Set(barModel.shownSources(topic).map((id) => ids[id]));
    for (const retry of [false, true, false]) {
      const r = await t.app.request(
        '/v1/student/learn/attempts',
        jsonRequest(
          'POST',
          {
            itemId: ids['gcse-maths-h-r5-0102'],
            answer: '1',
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

it('never offers a bar-model source as a confidence question after a miss in another topic (Codex P2)', async () => {
  const t = await createTestContext({ serveDraftContent: true });
  try {
    await syncContent(t.db, {
      topicTrees: [
        {
          ...testTopicTree,
          topics: [
            ...tree.topics,
            { id: 'gcse-maths-h-r4', title: 'Ratio notation', spec_ref: ['R4'] },
          ],
        },
      ],
      items: [...verified(bank), ...verified(ratios)],
    });
    const ids = Object.fromEntries(
      (await t.db.select({ id: items.id, contentId: items.contentId }).from(items)).map((r) => [
        r.contentId!,
        r.id,
      ]),
    );
    const { headers } = await t.familyStudent('bar_confidence');
    const attempt = async (contentId: string, answer: string) => {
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
    // An earlier session: the student got R5 0101 right.
    expect((await attempt('gcse-maths-h-r5-0101', '36')).correct).toBe(true);
    // Now a warm-up from R4 is missed.
    const help = await attempt('gcse-maths-h-r4-0101', 'wrong');
    expect(help.correct).toBe(false);
    expect(help.confidence?.id).not.toBe(ids['gcse-maths-h-r5-0101']);
  } finally {
    await t.close();
  }
});

it.each([
  ['n11', fractionsInRatio],
  ['n12', operators],
  ['p2', expected],
  ['r4', ratios],
] as const)('previews the %s bar model from its own sources', async (short, list) => {
  const id = 'gcse-maths-h-' + short;
  const t = await createTestContext({ serveDraftContent: true });
  try {
    await syncContent(t.db, {
      topicTrees: [{ ...testTopicTree, topics: [{ id, title: short, spec_ref: [short] }] }],
      items: verified([...list]),
    });
    const { headers, studentId } = await t.familyStudent('bar_' + short);
    await t.db.insert(mastery).values({ studentId, topicId: id, value: 0.3 });
    const r = await t.app.request('/v1/student/learn/lesson?topicId=' + id + '&count=3', {
      headers,
    });
    const result = LessonResponseSchema.parse(await r.json());
    const steps = barModel.lessons[short];
    expect(result.barModel).toEqual({
      topic: short,
      hints: steps.map((s) => list.find((i) => i.id === s.source)!.hint),
    });
    for (const step of steps)
      expect(result.items.map((i) => i.contentId)).not.toContain(step.source);
    expect(result.items.length).toBeGreaterThan(0);
  } finally {
    await t.close();
  }
});

it('previews the R9 percentage bars only when typed working can be served (AP8)', async () => {
  // R9 0108 is typed working, which is only served when a maths engine can mark it.
  const id = 'gcse-maths-h-r9';
  for (const engine of [true, false]) {
    const t = await createTestContext({
      serveDraftContent: true,
      ...(engine
        ? {
            mathsEngine: {
              async checkWorking() {
                return { firstWrongLine: 0, finalAnswerCorrect: false };
              },
            },
          }
        : {}),
    });
    try {
      await syncContent(t.db, {
        topicTrees: [{ ...testTopicTree, topics: [{ id, title: 'r9', spec_ref: ['R9'] }] }],
        items: verified([...percentages]),
      });
      const { headers, studentId } = await t.familyStudent('bar_r9');
      await t.db.insert(mastery).values({ studentId, topicId: id, value: 0.3 });
      const r = await t.app.request('/v1/student/learn/lesson?topicId=' + id + '&count=3', {
        headers,
      });
      const result = LessonResponseSchema.parse(await r.json());
      if (!engine) {
        expect(result.barModel).toBeUndefined();
        continue;
      }
      expect(result.barModel).toEqual({
        topic: 'r9',
        hints: barModel.lessons.r9.map((s) => percentages.find((i) => i.id === s.source)!.hint),
      });
      for (const step of barModel.lessons.r9)
        expect(result.items.map((i) => i.contentId)).not.toContain(step.source);
      expect(result.items.length).toBeGreaterThan(0);
    } finally {
      await t.close();
    }
  }
});
