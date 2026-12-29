import { it, expect } from 'vitest';
import * as grid from './outcome-grid';
import p7 from '../../../../content/items/gcse-maths-higher/probability/p7.json';

const RELATION = /[<>≤≥=]/;
/** Words that would state a mathematical fact in interface text. */
const MATHS_WORDS =
  /\b(equal\w*|total|altogether|add|sum|multiply\w*|product|divide\w*|times|probability|fraction|more|less|greater|half|each|even|odd)\b/i;
const right = (task: grid.Grid) => grid.outcomes(task).flatMap((o, i) => (o.fits ? [i] : []));

it('uses each source item’s own words, and its marked share of the grid is the item’s answer', () => {
  for (const topic of grid.topics)
    for (const task of grid.lessons[topic]) {
      const item = p7.find((i) => i.id === task.source)!;
      expect(item.topic).toBe('gcse-maths-h-' + topic);
      expect(item.verification.checks.every((c) => c.result === 'pass')).toBe(true);
      expect(task.prompt).toBe(item.prompt);
      expect(task.explanation).toBe(item.explanation);
      const [a, b] = String((item.answer as { value: string }).value)
        .split('/')
        .map(Number);
      expect(right(task).length * b!).toBe(a! * grid.outcomes(task).length);
      // The size of the grid is the number of outcomes the item itself states.
      expect(item.explanation).toContain(String(grid.outcomes(task).length));
    }
});

it('works out what every outcome shows and which ones the question asks for', () => {
  const [dice, coin, spinners] = grid.lessons.p7;
  expect(grid.outcomes(dice)).toHaveLength(36);
  // Row 3, column 4: the first dice is 3 and the second is 4.
  expect(grid.outcomes(dice)[15]).toEqual({ label: '7', name: '7: 1st 3, 2nd 4', fits: true });
  expect(grid.outcomes(dice)[0]).toEqual({ label: '2', name: '2: 1st 1, 2nd 1', fits: false });
  expect(right(dice)).toEqual([5, 10, 15, 20, 25, 30]);
  expect(
    grid
      .outcomes(coin)
      .map((o) => o.label)
      .join(' '),
  ).toBe('H1 H2 H3 H4 H5 H6 T1 T2 T3 T4 T5 T6');
  expect(grid.outcomes(coin)[1]!.name).toBe('H2: Coin heads, Dice 2');
  expect(right(coin)).toEqual([1, 3, 5]);
  expect(grid.outcomes(spinners)).toHaveLength(16);
  expect(right(spinners).map((i) => [Math.floor(i / 4) + 1, (i % 4) + 1])).toEqual([
    [1, 4],
    [2, 2],
    [4, 1],
  ]);
});

it('is right only when every outcome asked for is marked and no other', () => {
  for (const task of grid.lessons.p7) {
    const all = right(task);
    expect(grid.judge(task, new Set(all))).toBe(true);
    expect(grid.judge(task, new Set([...all].reverse()))).toBe(true);
    expect(grid.judge(task, new Set())).toBe(false);
    expect(grid.judge(task, new Set(all.slice(1)))).toBe(false);
    grid.outcomes(task).forEach((o, i) => {
      if (!o.fits) {
        expect(grid.judge(task, new Set([...all, i]))).toBe(false);
        // The right number of marks in the wrong places is still wrong.
        expect(grid.judge(task, new Set([...all.slice(1), i]))).toBe(false);
      }
    });
  }
});

it('marks an outcome, and unmarks it when it is tapped again', () => {
  const one = grid.toggle(new Set(), 4);
  expect([...one]).toEqual([4]);
  expect([...grid.toggle(one, 7)]).toEqual([4, 7]);
  expect([...grid.toggle(one, 4)]).toEqual([]);
  expect([...one]).toEqual([4]);
});

it('counts only what is marked, the same for right and wrong marks', () => {
  const [dice] = grid.lessons.p7;
  expect(grid.markedText(dice, 3)).toBe('You have marked 3 of the 36 outcomes.');
  expect(grid.markedText(dice, 0)).toBe('You have marked 0 of the 36 outcomes.');
});

it('moves around the grid by key and stops at its edges', () => {
  const [, coin] = grid.lessons.p7; // 2 rows of 6
  expect(grid.move(coin, 0, 'ArrowRight')).toBe(1);
  expect(grid.move(coin, 0, 'ArrowDown')).toBe(6);
  expect(grid.move(coin, 7, 'ArrowUp')).toBe(1);
  expect(grid.move(coin, 7, 'ArrowLeft')).toBe(6);
  expect(grid.move(coin, 6, 'ArrowLeft')).toBe(6);
  expect(grid.move(coin, 5, 'ArrowRight')).toBe(5);
  expect(grid.move(coin, 1, 'ArrowUp')).toBe(1);
  expect(grid.move(coin, 8, 'ArrowDown')).toBe(8);
  expect(grid.move(coin, 8, 'Home')).toBe(6);
  expect(grid.move(coin, 8, 'End')).toBe(11);
  expect(grid.move(coin, 8, 'a')).toBeUndefined();
});

it('states no relation, number or maths word in interface text', () => {
  for (const text of Object.values(grid.ui)) {
    expect(text).not.toMatch(RELATION);
    expect(text).not.toMatch(/\d/);
    expect(text).not.toMatch(MATHS_WORDS);
  }
});

it('names the shown sources only for an outcome-grid topic', () => {
  expect(grid.gridTopicOf('gcse-maths-h-p7')).toBe('p7');
  expect(grid.gridTopicOf('gcse-maths-h-p70')).toBeUndefined();
  expect(grid.allSources()).toEqual([
    'gcse-maths-h-p7-0101',
    'gcse-maths-h-p7-0105',
    'gcse-maths-h-p7-0106',
  ]);
});
