import { it, expect } from 'vitest';
import { items, mastery } from '@revisionden/db';
import { LearnAttemptResponseSchema, LessonResponseSchema, moveCards } from '@revisionden/core';
import { createTestContext, jsonRequest } from './test/helpers';
import { testTopicTree } from './test/learning-fixtures';
import { syncContent } from './learning/content-sync';
import bank from '../../../content/items/gcse-maths-higher/algebra/a21.json';
import formulae from '../../../content/items/gcse-maths-higher/algebra/a5.json';

const topic = 'gcse-maths-h-a21';
const tree = {
  ...testTopicTree,
  topics: [
    { id: topic, title: 'Forming equations', spec_ref: ['A21'] },
    { id: 'gcse-maths-h-a5', title: 'Formulae', spec_ref: ['A5'] },
  ],
};
const verified = <T extends { verification: object }>(list: T[]) =>
  list.map((i) => ({ ...i, verification: { ...i.verification, status: 'verified' } }));

async function setUp(nickname: string, serveDraftContent = true) {
  // A21 0101 and 0103 are typed working, which is only served when a maths engine can mark it.
  const t = await createTestContext({
    serveDraftContent,
    mathsEngine: {
      async checkWorking() {
        return { firstWrongLine: 0, finalAnswerCorrect: false };
      },
    },
  });
  await syncContent(t.db, {
    topicTrees: [tree],
    items: [...verified(bank), ...verified(formulae)],
  });
  const ids = Object.fromEntries(
    (await t.db.select({ id: items.id, contentId: items.contentId }).from(items)).map((r) => [
      r.contentId!,
      r.id,
    ]),
  );
  const { headers, studentId } = await t.familyStudent(nickname);
  const attempt = async (contentId: string, answer: unknown, retry = false) => {
    const r = await t.app.request(
      '/v1/student/learn/attempts',
      jsonRequest(
        'POST',
        {
          itemId: ids[contentId],
          answer,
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
  return { t, ids, headers, studentId, attempt };
}

it('previews move cards only in a weak topic with drafts enabled, keeping the question budget', async () => {
  for (const serveDraftContent of [true, false]) {
    const { t, headers, studentId } = await setUp('cards_preview', serveDraftContent);
    try {
      const get = async (id: string) => {
        const r = await t.app.request('/v1/student/learn/lesson?topicId=' + id + '&count=1', {
          headers,
        });
        expect(r.status).toBe(200);
        return LessonResponseSchema.parse(await r.json());
      };
      expect((await get(topic)).moveCards).toBeUndefined();
      await t.db.insert(mastery).values([
        { studentId, topicId: topic, value: 0.3 },
        { studentId, topicId: 'gcse-maths-h-a5', value: 0.3 },
      ]);
      for (const short of ['a21', 'a5'] as const) {
        const result = await get('gcse-maths-h-' + short);
        expect(result.items).toHaveLength(1);
        if (!serveDraftContent) {
          expect(result.moveCards).toBeUndefined();
          continue;
        }
        const all = [...bank, ...formulae];
        expect(result.moveCards).toEqual({
          topic: short,
          hints: moveCards.lessons[short].map((s) => all.find((i) => i.id === s.source)!.hint),
        });
        expect(moveCards.allSources()).not.toContain(result.items[0]!.contentId);
      }
    } finally {
      await t.close();
    }
  }
});

it('never offers a move-card source as help after a miss, in its topic or another', async () => {
  const { t, ids, studentId, attempt } = await setUp('cards_help');
  try {
    await t.db.insert(mastery).values({ studentId, topicId: topic, value: 0.3 });
    const shown = new Set(moveCards.allSources().map((id) => ids[id]));
    // In A21: missing 0113 would offer 0112 as a similar question.
    for (const retry of [false, true, false]) {
      const help = await attempt('gcse-maths-h-a21-0113', 'wrong', retry);
      expect(help.correct).toBe(false);
      for (const offered of [help.similar, help.easier, help.confidence])
        expect(shown.has(offered?.id ?? '')).toBe(false);
    }
    // Across topics: a right A21 0112 must not come back as a confidence question after an A5 miss.
    expect((await attempt('gcse-maths-h-a21-0112', 3)).correct).toBe(true);
    const help = await attempt('gcse-maths-h-a5-0101', 3);
    expect(help.correct).toBe(false);
    expect(shown.has(help.confidence?.id ?? '')).toBe(false);
  } finally {
    await t.close();
  }
});
