import { it, expect } from 'vitest';
import * as bar from './bar-model';
import r5 from '../../../../content/items/gcse-maths-higher/ratio/r5.json';

const items = [...r5];
const plain = (s: string) => s.replaceAll('−', '-');
const RELATION = /[<>≤≥=]/;
/** Words that would state a mathematical fact in interface text. */
const MATHS_WORDS =
  /\b(equal\w*|total|altogether|add|sum|multiply\w*|divide\w*|times|ratio|fraction|larger|smaller|bigger|more|less|greater|half|each)\b/i;

for (const topic of bar.topics) {
  it('matches every ' + topic + ' source and its answer', () => {
    for (const task of bar.lessons[topic]) {
      const item = items.find((i) => i.id === task.source)!;
      expect(item.topic).toBe('gcse-maths-h-' + topic);
      expect(item.verification.checks.every((c) => c.result === 'pass')).toBe(true);
      // The prompt and the solved explanation are the item's own words.
      expect(plain(task.prompt)).toBe(item.prompt ?? item.front);
      expect(plain(task.explanation)).toBe(item.explanation);
      const answer = item.back ?? item.answer?.value;
      expect(String(bar.shareValue(task, task.ask))).toBe(answer);
      // Every number on the bar comes from the prompt.
      for (const n of [task.total, ...task.parts]) expect(task.prompt).toContain(String(n));
    }
  });
}

it('accepts only the split, the part value and the share the item works out', () => {
  for (const topic of bar.topics)
    for (const task of bar.lessons[topic]) {
      const count = task.parts[0] + task.parts[1];
      for (let n = 1; n <= bar.MAX_PARTS; n++) expect(bar.judgeSplit(task, n)).toBe(n === count);
      for (let v = 1; v <= task.total; v++)
        expect(bar.judgeUnit(task, v)).toBe(v * count === task.total);
      expect(bar.judgeShare(task, task.ask)).toBe(true);
      expect(bar.judgeShare(task, task.ask === 0 ? 1 : 0)).toBe(false);
    }
});

it('works out what the bar shows, in the lesson’s notation', () => {
  const task = bar.lessons.r5[2];
  expect(bar.unitCheck(task, 5, 12)).toBe('5 × £12 = £60');
  expect(bar.unitCheck(task, 5, 11)).toBe('5 × £11 = £55');
  expect(bar.money(task, 36)).toBe('£36');
  expect(bar.unitCheck(bar.lessons.r5[0], 5, 4)).toBe('5 × 4 = 20');
  expect(bar.shareValue(task, 0)).toBe(24);
});

it('states no relation or number in interface text', () => {
  for (const text of Object.values(bar.ui)) {
    expect(text).not.toMatch(RELATION);
    expect(text).not.toMatch(/\d/);
    expect(text).not.toMatch(MATHS_WORDS);
  }
});

it('names the shown sources only for a bar-model topic', () => {
  expect(bar.shownSources('gcse-maths-h-r5')).toEqual([
    'gcse-maths-h-r5-0111',
    'gcse-maths-h-r5-0112',
    'gcse-maths-h-r5-0101',
  ]);
  expect(bar.shownSources('gcse-maths-h-r50')).toEqual([]);
  expect(bar.barTopicOf('gcse-maths-h-r5')).toBe('r5');
  expect(bar.allSources()).toEqual(bar.shownSources('gcse-maths-h-r5'));
});
