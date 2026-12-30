import { it, expect } from 'vitest';
import * as curve from './curve-reader';
import a12 from '../../../../content/items/gcse-maths-higher/algebra/a12.json';

const plain = (s: string) =>
  s
    .replaceAll('−', '-')
    .replaceAll('ˣ', '^x')
    .replaceAll('⁰', '^0')
    .replaceAll('²', '^2')
    .replaceAll('³', '^3');
const [cube, pick, sine] = curve.lessons;

it('matches every A12 source: prompt, explanation, options and checks', () => {
  expect(curve.lessons.map((t) => t.source)).toEqual([
    'gcse-maths-h-a12-0109',
    'gcse-maths-h-a12-0104',
    'gcse-maths-h-a12-0106',
  ]);
  for (const task of curve.lessons) {
    const item = a12.find((i) => i.id === task.source)!;
    expect(item.verification.checks.every((c) => c.result === 'pass')).toBe(true);
    expect(plain(task.prompt)).toBe(item.prompt ?? item.front);
    // Powers are superscripts on screen, never "2^x".
    expect(task.prompt).not.toContain('^');
    if (item.explanation) expect(plain(task.explanation!)).toBe(item.explanation);
    else expect(task.explanation).toBeUndefined();
  }
  const item = a12.find((i) => i.id === pick.source)!;
  expect(pick.kind === 'pick' && pick.curves.map((c) => plain(c.label))).toEqual(item.options);
});

it('reads the item’s answer off its own curve, on a gridline inside the axes', () => {
  for (const task of [cube, sine]) {
    if (task.kind !== 'read') throw new Error('a reading puzzle');
    const item = a12.find((i) => i.id === task.source)!;
    const answer = Number(item.back ?? (item.answer as { value: string }).value);
    expect(curve.valueAt(task.curve, task.target)).toBe(answer);
    expect(task.xs).toContain(task.target);
    expect(answer).toBeGreaterThan(task.y.min);
    expect(answer).toBeLessThan(task.y.max);
    // Gridlines close enough to tell the answer from its neighbours.
    expect(Number.isInteger(answer / task.y.grid)).toBe(true);
    const right = curve.yChoices(task).filter((y) => curve.judgeY(task, y));
    expect(right).toEqual([answer]);
    expect(task.xs.filter((x) => curve.judgeX(task, x))).toEqual([task.target]);
  }
  // Sine runs a little past ±1 and keeps the degree sign.
  expect(sine.y.min).toBeLessThan(-1);
  expect(sine.y.max).toBeGreaterThan(1);
  expect(curve.xText(sine, 270)).toBe('x = 270°');
  expect(curve.xText(cube, -2)).toBe('x = −2');
});

it('has exactly one graph through (0, 1) in 0104, and 1/x has no point there', () => {
  if (pick.kind !== 'pick') throw new Error('a picking puzzle');
  const at = pick.curves.map((c) => curve.valueAt(c.fn, 0));
  expect(at).toEqual([1, -1, 0, undefined]);
  expect(curve.judgePick(pick, pick.answer)).toBe(true);
  for (let i = 0; i < pick.curves.length; i++)
    expect(curve.judgePick(pick, i)).toBe(i === pick.answer);
  expect(pick.xs).toContain(0);
});

it('guides a reader by gridlines, never printing the curve’s y value', () => {
  if (cube.kind !== 'read' || sine.kind !== 'read' || pick.kind !== 'pick') throw new Error();
  expect(curve.guideText(cube, cube.curve, -2)).toBe(
    'The guide across meets the y-axis on a gridline, 8 lines below the x-axis.',
  );
  expect(curve.guideText(cube, cube.curve, 1)).toBe(
    'The guide across meets the y-axis on a gridline, 1 line above the x-axis.',
  );
  expect(curve.guideText(cube, cube.curve, -3)).toBe('The curve is below the grid here.');
  expect(curve.guideText(cube, cube.curve, 0)).toBe('The curve meets the x-axis here.');
  expect(curve.guideText(sine, sine.curve, 270)).toBe(
    'The guide across meets the y-axis on a gridline, 2 lines below the x-axis.',
  );
  expect(curve.guideText(sine, sine.curve, 60)).toBe(
    'The guide across meets the y-axis between gridlines, between 1 and 2 lines above the x-axis.',
  );
  expect(curve.guideText(pick, 'recip', 0)).toBe('y = 1/x has no point at x = 0.');
  // No live text ever states a y value as "y = …" or the answer's own number.
  for (const task of [cube, sine])
    for (const x of task.xs) {
      const said = curve.xText(task, x) + ' ' + curve.guideText(task, task.curve, x);
      expect(said).not.toMatch(/y = /);
      // The answer's own number: −8 for the cube, −1 for sine (whose x values are in degrees).
      expect(said).not.toMatch(task === cube ? /−8/ : /−1\b/);
    }
});

it('says what the pupil read once solved, then the item’s way if it has one', () => {
  expect(curve.solvedText(cube)).toBe(
    'At x = −2, the curve is at y = −8. Another way: ' + cube.explanation,
  );
  expect(curve.solvedText(sine)).toBe(
    'At x = 270°, the curve is at y = −1. Another way: ' + sine.explanation,
  );
  const bare = { ...sine };
  delete bare.explanation;
  expect(curve.solvedText(bare)).toBe('At x = 270°, the curve is at y = −1.');
  expect(curve.solvedText(pick)).toBe(
    'At x = 0, y = 2ˣ is at y = 1. Another way: ' + pick.explanation,
  );
});

it('traces each curve inside the axes, broken where it leaves them or has no value', () => {
  if (pick.kind !== 'pick') throw new Error();
  const pieces = curve.trace('recip', pick.x, pick.y);
  expect(pieces.length).toBe(2);
  for (const piece of pieces)
    for (const [, y] of piece) {
      expect(y).toBeGreaterThanOrEqual(pick.y.min);
      expect(y).toBeLessThanOrEqual(pick.y.max);
    }
  expect(curve.trace('cube', cube.x, cube.y)).toHaveLength(1);
});

it('lists the y values the pupil can set: every gridline on the axis', () => {
  expect(curve.yChoices(sine)).toEqual([-1.5, -1, -0.5, 0, 0.5, 1, 1.5]);
  expect(curve.yChoices(cube)[0]).toBe(cube.y.min);
  expect(curve.yText(-0.5)).toBe('y = −0.5');
});

it('opens every puzzle with its marker on the grid, on every curve, away from the answer', () => {
  for (const task of curve.lessons) {
    expect(task.xs).toContain(task.start);
    expect(task.start).not.toBe(task.kind === 'read' ? task.target : 0);
    const fns = task.kind === 'read' ? [task.curve] : task.curves.map((c) => c.fn);
    for (const fn of fns) {
      const y = curve.valueAt(fn, task.start);
      expect(y).toBeDefined();
      expect(y!).toBeGreaterThanOrEqual(task.y.min);
      expect(y!).toBeLessThanOrEqual(task.y.max);
    }
  }
});

it('says to everyone when the curve is off the grid at the marker', () => {
  expect(curve.offGrid(cube, 'cube', -3)).toBe(true);
  expect(curve.offGrid(cube, 'cube', -2)).toBe(false);
  expect(curve.offGrid(pick, 'recip', 0)).toBe(false);
});

it('snaps a dragged position to the nearest stop along the curve', () => {
  expect(curve.nearestStop(cube, -2.4)).toBe(-2);
  expect(curve.nearestStop(cube, -9)).toBe(-3);
  expect(curve.nearestStop(sine, 250)).toBe(240);
  expect(curve.nearestStop(sine, 260)).toBe(270);
});
