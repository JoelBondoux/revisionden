import { it, expect } from 'vitest';
import * as draw from './line-draw';
import * as plot from './line-plotter';
import a9 from '../../../../content/items/gcse-maths-higher/algebra/a9.json';
import a10 from '../../../../content/items/gcse-maths-higher/algebra/a10.json';

const items = [...a9, ...a10];
const plain = (s: string) => s.replaceAll('−', '-');
const R = plot.RANGE;
const grid: plot.Point[] = [];
for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) grid.push([x, y]);
const tasks = [...draw.lessons.a9, ...draw.lessons.a10];
const on = (t: draw.LineTask, [x, y]: plot.Point) => t.line.x * x + t.line.y * y === t.line.c;
const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));

it('matches every A9 and A10 source: prompt, explanation and checks', () => {
  expect(draw.lessons.a9.map((t) => t.source.slice(-7))).toEqual(['a9-0104', 'a9-0109', 'a9-0111']);
  expect(draw.lessons.a10.map((t) => t.source.slice(-8))).toEqual([
    'a10-0101',
    'a10-0103',
    'a10-0110',
  ]);
  for (const task of tasks) {
    const item = items.find((i) => i.id === task.source)!;
    expect(item.topic).toBe(task.source.slice(0, -5));
    expect(item.verification.checks.every((c) => c.result === 'pass')).toBe(true);
    expect(plain(task.prompt)).toBe(item.prompt ?? item.front);
    expect(plain(task.explanation)).toBe(item.explanation);
    // A given point or line is the item's own, and on the grid.
    if (task.fixed) expect(task.prompt).toContain(plot.pointText(task.fixed));
    if (task.fixed) expect(on(task, task.fixed)).toBe(true);
  }
});

/** The answer the pupil's two points give, worked out here apart from the code. */
function answerFrom(points: plot.Point[]) {
  const [[x1, y1], [x2, y2]] = points as [plot.Point, plot.Point];
  const [rise, run] = [y2! - y1!, x2! - x1!];
  const g = gcd(rise, run) * Math.sign(run);
  const m = [rise / g, run / g] as const;
  const mText = m[1] === 1 ? String(m[0]) : m[0] + '/' + m[1];
  const c = y1! - (x1! * m[0]) / m[1];
  return { mText, c, equation: `y = ${m[0]}x ${c < 0 ? '-' : '+'} ${Math.abs(c)}` };
}

it('accepts any two different grid points on the line, and gives the item’s answer', () => {
  for (const task of tasks) {
    const item = items.find((i) => i.id === task.source)!;
    const a = item.answer as { accepted?: string[]; value?: string } | null;
    const fits = grid.filter((p) => on(task, p));
    // At least two grid points fit, so the line can always be built on the grid.
    expect(fits.length).toBeGreaterThanOrEqual(2);
    const pairs = task.fixed
      ? grid.map((p) => [p] as plot.Point[])
      : grid.flatMap((p) => grid.map((q) => [p, q] as plot.Point[]));
    let right = 0;
    for (const moved of pairs) {
      const all = task.fixed ? [task.fixed, ...moved] : moved;
      const distinct = all[0]![0] !== all[1]![0] || all[0]![1] !== all[1]![1];
      const want = distinct && all.every((p) => on(task, p));
      expect(draw.judgeLine(task, moved)).toBe(want);
      if (!want) continue;
      right++;
      const { mText, c, equation } = answerFrom(all);
      if (a?.accepted) expect(a.accepted).toContain(equation);
      else if (task.ask === 'gradient') expect(mText).toBe(a?.value ?? item.back);
      else expect(String(c)).toBe(a?.value ?? item.back);
    }
    expect(right).toBeGreaterThan(0);
    // The puzzle never starts solved.
    expect(draw.judgeLine(task, draw.starts(task))).toBe(false);
  }
});

it('says the step between the points, in any order, flat, upright or on top of each other', () => {
  expect(draw.stepText([2, 1], [3, -2])).toBe('Across 1, down 3.');
  expect(draw.stepText([3, -2], [2, 1])).toBe('Across 1, down 3.');
  expect(draw.stepText([1, 4], [3, -2])).toBe('Across 2, down 6.');
  expect(draw.stepText([0, -3], [1, 2])).toBe('Across 1, up 5.');
  expect(draw.stepText([-2, 1], [2, 1])).toBe('Across 4, flat.');
  expect(draw.stepText([1, 3], [1, -1])).toBe('Straight up 4.');
  expect(draw.stepText([1, 1], [1, 1])).toBe('Both points are in the same place.');
});

it('checks a placed point in the item’s own equation (A10 only)', () => {
  const [twoY, fourY, xTwoY] = draw.lessons.a10;
  expect(draw.fitText(twoY, [0, 4])).toBe('(0, 4): 2 × 4 = 8 and 6 × 0 + 8 = 8, so it fits.');
  expect(draw.fitText(twoY, [1, 4])).toBe(
    '(1, 4): 2 × 4 = 8 and 6 × 1 + 8 = 14, so it does not fit.',
  );
  expect(draw.fitText(fourY, [-2, 2])).toBe('(−2, 2): 4 × 2 − 2 × (−2) = 12, so it fits.');
  expect(draw.fitText(fourY, [0, 0])).toBe('(0, 0): 4 × 0 − 2 × 0 = 0, not 12.');
  expect(draw.fitText(xTwoY, [2, 4])).toBe('(2, 4): 2 + 2 × 4 = 10, so it fits.');
  expect(draw.fitText(xTwoY, [-3, 0])).toBe('(−3, 0): (−3) + 2 × 0 = −3, not 10.');
});

it('never says right or wrong in A9 before Check', () => {
  for (const task of draw.lessons.a9) {
    expect(task.form).toBeUndefined();
    for (const p of grid) {
      const said = draw.liveText(task, task.fixed ? [p] : [p, [0, 0]], 0);
      expect(said).not.toMatch(/fit|right|wrong|try/i);
    }
  }
  // A10 adds the equation check for the point being moved.
  const [twoY] = draw.lessons.a10;
  expect(
    draw.liveText(
      twoY,
      [
        [0, 4],
        [3, 0],
      ],
      0,
    ),
  ).toBe(
    'First point at (0, 4). (0, 4): 2 × 4 = 8 and 6 × 0 + 8 = 8, so it fits. Across 3, down 4.',
  );
});

it('says what the pupil built, then the item’s explanation set apart', () => {
  const [steep] = draw.lessons.a9;
  expect(draw.solvedText(steep, [[3, -2]])).toBe(
    'Your line goes through (2, 1) and (3, −2): across 1, down 3. Another way: ' +
      steep.explanation,
  );
  const [twoY] = draw.lessons.a10;
  expect(
    draw.solvedText(twoY, [
      [0, 4],
      [-1, 1],
    ]),
  ).toBe(
    'Your line goes through (−1, 1) and (0, 4): across 1, up 3. Another way: ' + twoY.explanation,
  );
});

it('draws a line across the whole grid', () => {
  // y = 5x + 2 from its lowest to its highest point on the grid.
  expect(draw.ends({ x: -5, y: 1, c: 2 })).toEqual([
    [-1.4, -5],
    [0.6, 5],
  ]);
  expect(draw.ends({ x: 1, y: 0, c: 2 })).toEqual([
    [2, -5],
    [2, 5],
  ]);
  expect(draw.lineThrough([1, 1], [1, 1])).toBeUndefined();
  expect(draw.lineThrough([2, 1], [3, -2])).toEqual({ x: 3, y: 1, c: 7 });
});
