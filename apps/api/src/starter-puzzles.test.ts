import { describe, expect, it } from 'vitest';
import { mastery } from '@revisionden/db';
import {
  LearnAttemptResponseSchema,
  LessonResponseSchema,
  StartingTestResponseSchema,
  starter,
} from '@revisionden/core';
import { createTestContext, jsonRequest } from './test/helpers';
import { testTopicTree } from './test/learning-fixtures';
import { syncContent } from './learning/content-sync';
import atoms from '../../../content/items/gcse-chemistry/atomic-structure/gcse-chemistry-1-1-1.json';
import ordering from '../../../content/items/gcse-maths-higher/number/n1.json';

const topic = 'gcse-chemistry-1-1-1';
const line = 'gcse-maths-h-n1';
const tree = {
  ...testTopicTree,
  topics: [
    {
      id: 'starter-unit',
      title: 'A unit',
      children: [
        { id: topic, title: 'The nuclear model', spec_ref: ['C1'] },
        { id: line, title: 'Ordering numbers', spec_ref: ['N1'] },
      ],
    },
  ],
};

async function setUp(nickname: string, starterPuzzles: boolean, serveDraftContent = true) {
  const t = await createTestContext({
    serveDraftContent,
    config: { starterPuzzles },
  });
  await syncContent(t.db, { topicTrees: [tree], items: [...atoms, ...ordering] });
  const { headers, studentId } = await t.familyStudent(nickname);
  const lesson = async (query: string) => {
    const r = await t.app.request(`/v1/student/learn/lesson?${query}`, { headers });
    expect(r.status).toBe(200);
    return LessonResponseSchema.parse(await r.json());
  };
  return { t, headers, studentId, lesson };
}

describe('starter puzzles (AP18)', () => {
  it('opens a new pupil’s lesson with them, each still a marked question', async () => {
    const { t, headers, lesson } = await setUp('starter_on', true);
    try {
      const { items: served } = await lesson(`topicId=${topic}`);
      expect(served.map((i) => [i.contentId, i.puzzle])).toEqual([
        ['gcse-chemistry-1-1-1-0101', true],
        ['gcse-chemistry-1-1-1-0103', undefined],
        ['gcse-chemistry-1-1-1-0102', true],
      ]);
      // The lesson keeps its own order and length: only the answer areas change.
      expect((await lesson(`topicId=${topic}&count=1`)).items.map((i) => i.puzzle)).toEqual([true]);
      const first = served[0]!;
      if (first.type !== 'multiple_choice') throw Error('expected options');
      const puzzle = starter.builds[first.contentId!]!;
      const r = await t.app.request(
        '/v1/student/learn/attempts',
        jsonRequest(
          'POST',
          {
            itemId: first.id,
            answer: starter.buildAnswer(puzzle, [0, 0], first.options),
            timeMs: 1000,
            mode: 'learn',
          },
          headers,
        ),
      );
      const marked = LearnAttemptResponseSchema.parse(await r.json());
      expect(marked.correct).toBe(true);
      expect(marked.xpEarned).toBe(10);
    } finally {
      await t.close();
    }
  });

  it('changes nothing with the switch off', async () => {
    const { t, lesson } = await setUp('starter_off', false);
    try {
      const { items: served, numberLine } = await lesson(`topicId=${topic}`);
      expect(served.map((i) => i.contentId)).toEqual([
        'gcse-chemistry-1-1-1-0101',
        'gcse-chemistry-1-1-1-0103',
        'gcse-chemistry-1-1-1-0102',
      ]);
      expect(served.some((i) => i.puzzle)).toBe(false);
      expect(numberLine).toBeUndefined();
      expect((await lesson(`topicId=${line}`)).numberLine).toBeUndefined();
    } finally {
      await t.close();
    }
  });

  it('keeps the content gate: a draft is never served as a puzzle with drafts off', async () => {
    const { t, lesson } = await setUp('starter_gate', true, false);
    try {
      expect((await lesson(`topicId=${topic}`)).items).toEqual([]);
    } finally {
      await t.close();
    }
  });

  it('leaves the starting test, subject lessons and unit lessons as ordinary questions', async () => {
    const { t, headers, lesson } = await setUp('starter_test', true);
    try {
      for (const query of [`subjectId=${tree.subject}`, 'topicId=starter-unit']) {
        const { items } = await lesson(query);
        expect(items.some((i) => starter.starterPuzzleOf(i.contentId))).toBe(true);
        expect(items.some((i) => i.puzzle)).toBe(false);
      }
      const r = await t.app.request(
        '/v1/student/learn/starting-tests',
        jsonRequest('POST', { subjectId: tree.subject }, headers),
      );
      const test = StartingTestResponseSchema.parse(await r.json());
      expect(test.items.length).toBeGreaterThan(0);
      expect(test.items.some((i) => i.puzzle)).toBe(false);
    } finally {
      await t.close();
    }
  });

  it('leaves a warm-up as an ordinary question, even one with a puzzle', async () => {
    const { t, headers, studentId, lesson } = await setUp('starter_warm', true);
    try {
      // A miss on the one without a puzzle brings back another question on the same point.
      const { items: served } = await lesson(`topicId=${topic}`);
      const missed = served.find((i) => !i.puzzle)!;
      const answer = { itemId: missed.id, answer: 'protons', timeMs: 1000, mode: 'learn' };
      await t.app.request('/v1/student/learn/attempts', jsonRequest('POST', answer, headers));
      t.clock.advance(24 * 60 * 60 * 1000);
      const r = await t.app.request(`/v1/student/learn/lesson?topicId=${topic}`, {
        headers: await t.signInStudent(studentId),
      });
      const { items } = LessonResponseSchema.parse(await r.json());
      const warm = items.filter((i) => i.warmUp);
      expect(warm.some((i) => starter.starterPuzzleOf(i.contentId))).toBe(true);
      expect(warm.some((i) => i.puzzle)).toBe(false);
    } finally {
      await t.close();
    }
  });

  it('opens GCSE Maths with its number-line puzzles for a new pupil, not only a weak spot', async () => {
    const { t, studentId, lesson } = await setUp('starter_line', true);
    try {
      expect((await lesson(`topicId=${line}`)).numberLine?.topic).toBe('n1');
      await t.db.insert(mastery).values({ studentId, topicId: line, value: 0.9 });
      expect((await lesson(`topicId=${line}`)).numberLine).toBeUndefined();
    } finally {
      await t.close();
    }
  });
});
