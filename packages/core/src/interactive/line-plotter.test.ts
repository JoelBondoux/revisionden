import { it, expect } from 'vitest';
import * as plot from './line-plotter';
import a8 from '../../../../content/items/gcse-maths-higher/algebra/a8.json';
import * as draw from './line-draw';
import * as curves from './curve-reader';
import * as turns from './angle-turner';

const items = [...a8];
const plain = (s: string) => s.replaceAll('−', '-');
const RELATION = /[<>≤≥=]/;
/** Words that would state a mathematical fact in interface text. */
const MATHS_WORDS =
  /\b(positive|negative|sign|axis|axes|origin|coordinates?|same|equal\w*|add\w*|subtract\w*|plus|minus|more|less|greater|larger|smaller)\b/i;

for (const topic of ['a8'] as const) {
  it('matches every ' + topic + ' source, its marks and its answer', () => {
    for (const task of plot.lessons[topic]) {
      const item = items.find((i) => i.id === task.source)!;
      expect(item.topic).toBe('gcse-maths-h-' + topic);
      expect(item.verification.checks.every((c) => c.result === 'pass')).toBe(true);
      expect(plain(task.prompt)).toBe(item.prompt);
      expect(plain(task.explanation)).toBe(item.explanation);
      // The target is the item's answer, and every marked point is in the prompt.
      const key =
        'accepted' in item.answer! ? item.answer.accepted![0] : item.options![item.answer!.option!];
      expect(plain(plot.pointText(task.target))).toBe(key);
      for (const mark of task.marks) expect(task.prompt).toContain(plot.pointText(mark.at));
      for (const p of [task.start, task.target, ...task.marks.map((m) => m.at)])
        for (const n of p) expect(Math.abs(n)).toBeLessThanOrEqual(plot.RANGE);
      expect(task.start).not.toEqual(task.target);
    }
  });
}

it('accepts only the target point', () => {
  for (const task of plot.lessons.a8)
    for (let x = -plot.RANGE; x <= plot.RANGE; x++)
      for (let y = -plot.RANGE; y <= plot.RANGE; y++)
        expect(plot.judge(task, [x, y])).toBe(x === task.target[0] && y === task.target[1]);
});

it('moves one square at a time and stays on the grid', () => {
  expect(plot.move([0, 0], 'left')).toEqual([-1, 0]);
  expect(plot.move([0, 0], 'up')).toEqual([0, 1]);
  expect(plot.move([plot.RANGE, 2], 'right')).toEqual([plot.RANGE, 2]);
  expect(plot.move([1, -plot.RANGE], 'down')).toEqual([1, -plot.RANGE]);
  expect(plot.snap(2.4, -3.6)).toEqual([2, -4]);
  expect(plot.snap(99, -99)).toEqual([plot.RANGE, -plot.RANGE]);
  expect(plot.pointText([-3, 0])).toBe('(−3, 0)');
});

it('states no relation or number in interface text', () => {
  for (const text of Object.values(plot.ui)) {
    expect(text).not.toMatch(RELATION);
    expect(text).not.toMatch(/\d/);
    expect(text).not.toMatch(MATHS_WORDS);
  }
  for (const task of plot.lessons.a8)
    for (const mark of task.marks) expect(mark.label ?? '').not.toMatch(MATHS_WORDS);
});

it('names the shown sources only for a line-plotter topic', () => {
  expect(plot.shownSources('gcse-maths-h-a8')).toEqual([
    'gcse-maths-h-a8-0101',
    'gcse-maths-h-a8-0106',
    'gcse-maths-h-a8-0103',
  ]);
  expect(plot.shownSources('gcse-maths-h-a80')).toEqual([]);
  expect(plot.plotTopicOf('gcse-maths-h-a8')).toBe('a8');
  expect(plot.allSources().slice(0, 3)).toEqual(plot.shownSources('gcse-maths-h-a8'));
});

it('serves the A9 and A10 line drawings as line-plotter topics (AP9)', () => {
  expect(plot.lessons.a9).toBe(draw.lessons.a9);
  expect(plot.lessons.a10).toBe(draw.lessons.a10);
  for (const topic of ['a9', 'a10'] as const) {
    expect(plot.plotTopicOf('gcse-maths-h-' + topic)).toBe(topic);
    for (const task of plot.lessons[topic]) expect(plot.isLine(task)).toBe(true);
  }
  for (const task of plot.lessons.a8) expect(plot.isLine(task)).toBe(false);
  expect(plot.allSources().length).toBeGreaterThanOrEqual(9);
  expect(plot.shownSources('gcse-maths-h-a10')).toEqual(draw.lessons.a10.map((t) => t.source));
});

it('serves the A12 curve readers as a line-plotter topic (AP10)', () => {
  expect(plot.lessons.a12).toBe(curves.lessons);
  expect(plot.plotTopicOf('gcse-maths-h-a12')).toBe('a12');
  for (const task of plot.lessons.a12) {
    expect(plot.isCurve(task)).toBe(true);
    expect(plot.isLine(task)).toBe(false);
  }
  for (const task of plot.lessons.a9) expect(plot.isCurve(task)).toBe(false);
  expect(plot.allSources().length).toBeGreaterThanOrEqual(12);
});

it('serves the G3 angle turner as a line-plotter topic (AP13)', () => {
  expect(plot.lessons.g3).toBe(turns.lessons);
  expect(plot.plotTopicOf('gcse-maths-h-g3')).toBe('g3');
  for (const task of plot.lessons.g3) expect(plot.isTurn(task)).toBe(true);
  for (const task of plot.lessons.a12) expect(plot.isTurn(task)).toBe(false);
  expect(plot.ui.g3).toBe(turns.ui.g3);
});
