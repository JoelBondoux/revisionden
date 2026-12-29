import { describe, it, expect } from 'vitest';
import * as plot from './line-plotter';
import a8 from '../../../../content/items/gcse-maths-higher/algebra/a8.json';
import g7 from '../../../../content/items/gcse-maths-higher/geometry/g7.json';
import g8 from '../../../../content/items/gcse-maths-higher/geometry/g8.json';
import * as draw from './line-draw';
import * as curves from './curve-reader';
import * as turns from './angle-turner';

const items = [...a8, ...g7, ...g8];
const plain = (s: string) => s.replaceAll('−', '-');
const RELATION = /[<>≤≥=]/;
/** Words that would state a mathematical fact in interface text. */
const MATHS_WORDS =
  /\b(positive|negative|sign|axis|axes|origin|coordinates?|same|equal\w*|add\w*|subtract\w*|plus|minus|more|less|greater|larger|smaller)\b/i;

for (const topic of ['a8', 'g7', 'g8'] as const) {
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
      expect(plain(plot.pointText(task.target)).replace(' ', '')).toBe(key!.replace(' ', ''));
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
  for (const topic of ['a8', 'g7', 'g8'] as const)
    for (const task of plot.lessons[topic])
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

describe('transformations on the grid (AP14: G7, G8)', () => {
  const tasks = [...plot.lessons.g7, ...plot.lessons.g8];

  it('serves G7 and G8 as line-plotter point puzzles', () => {
    expect(plot.lessons.g7.map((t) => t.source)).toEqual([
      'gcse-maths-h-g7-0101',
      'gcse-maths-h-g7-0104',
      'gcse-maths-h-g7-0108',
    ]);
    expect(plot.lessons.g8.map((t) => t.source)).toEqual([
      'gcse-maths-h-g8-0101',
      'gcse-maths-h-g8-0103',
      'gcse-maths-h-g8-0105',
    ]);
    for (const topic of ['g7', 'g8'] as const) {
      expect(plot.plotTopicOf('gcse-maths-h-' + topic)).toBe(topic);
      expect(plot.ui[topic]).toBeTruthy();
      for (const task of plot.lessons[topic]) {
        expect(plot.isLine(task) || plot.isCurve(task) || plot.isTurn(task)).toBe(false);
      }
    }
    // At least one other ordinary question is left in each topic.
    for (const [topic, bank] of [
      ['g7', g7],
      ['g8', g8],
    ] as const) {
      const shown = new Set(plot.shownSources('gcse-maths-h-' + topic));
      expect(bank.filter((i) => i.type !== 'flashcard' && !shown.has(i.id)).length).toBeGreaterThan(
        0,
      );
    }
  });

  it('starts on the point the question moves, drawn as the labelled start mark', () => {
    for (const task of tasks) {
      expect(task.marks).toEqual([{ at: task.start, label: plot.ui.start }]);
      expect(task.prompt).toContain(plot.pointText(task.start));
    }
  });

  it('draws the centre only where the question turns or enlarges about the origin', () => {
    for (const task of tasks)
      expect(task.centre ?? false).toBe(/origin|centre \(0, 0\)/.test(task.prompt));
  });

  it('draws the mirror line only for a reflection in y = x, and it is y = x', () => {
    for (const task of tasks) {
      expect(task.mirror !== undefined).toBe(task.prompt.includes('the line y = x'));
      if (task.mirror) {
        expect(task.mirror).toEqual({ x: -1, y: 1, c: 0 });
        expect(task.mirrorLabel).toBe('y = x');
      }
    }
  });

  it("knows a middle position only where the item's own explanation names it", () => {
    for (const task of tasks) {
      if (!task.middle) continue;
      expect(task.explanation).toContain(plot.pointText(task.middle));
      expect(task.middle).not.toEqual(task.target);
    }
    expect(plot.lessons.g8[0].middle).toEqual([2, -3]);
    expect(plot.lessons.g8[2].middle).toEqual([1, 5]);
    expect(plot.lessons.g8[1].middle).toBeUndefined();
  });

  it('judges the final position only, and says a middle stop is just where the point is', () => {
    const [reflections] = plot.lessons.g8;
    expect(plot.verdict(reflections, [-2, -3])).toBe('right');
    expect(plot.verdict(reflections, [2, -3])).toBe('middle');
    expect(plot.verdict(reflections, [2, 3])).toBe('wrong');
    expect(plot.verdict(plot.lessons.g7[0], [3, -5])).toBe('right');
    expect(plot.middleText([2, -3])).toBe('Your point is at (2, −3).');
    expect(plot.ui.yours).not.toMatch(/nearly|step|almost/i);
  });

  it('describes for a screen reader exactly what is drawn, from the task', () => {
    expect(plot.lessons.g7.map(plot.drawnText)).toEqual([
      'Start at (3, 5).',
      'Start at (5, 2). Centre at (0, 0).',
      'Start at (2, 1). Centre at (0, 0).',
    ]);
    expect(plot.lessons.g8.map(plot.drawnText)).toEqual([
      'Start at (2, 3).',
      'Start at (1, 4).',
      'Start at (5, 1). Centre at (0, 0). Dashed line y = x.',
    ]);
    // A8's unlabelled marks are named as marked points; a lesson with none says nothing.
    expect(plot.drawnText(plot.lessons.a8[2])).toBe(
      'Marked point at (−2, 3). Marked point at (5, 3). Marked point at (5, −1).',
    );
    expect(plot.drawnText(plot.lessons.a8[0])).toBe('');
  });
});
