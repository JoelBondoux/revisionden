/**
 * AP10 curve reader (A12): the item's curve drawn on its own axes. The pupil slides a marker
 * along it to the x the item names, then reads y off the gridlines and sets it. The curve's y
 * value is never printed before a correct Check; a non-visual pupil is told the same thing a
 * sighted one counts: how many gridlines from the x-axis the guide meets. Every number comes from
 * the source item; the checks and text are pure functions here.
 */
export type Fn = 'cube' | 'sin' | 'pow2' | 'squareLessOne' | 'recip';

/** An axis: its ends, the gap between gridlines, the gap between labelled numbers, its unit. */
export interface Axis {
  min: number;
  max: number;
  grid: number;
  label: number;
  unit?: '°';
}

interface Base {
  source: string;
  /** The item's own prompt (or flashcard front), powers written as superscripts. */
  prompt: string;
  x: Axis;
  y: Axis;
  /** Where the marker can stop along the curve. */
  xs: readonly number[];
  /** Where the marker starts: on the grid for every curve, never at the answer. */
  start: number;
  /** The item's own explanation, if it has one. */
  explanation?: string;
}
/** Read y off one curve at the x the item names (0109, 0106). */
export interface ReadTask extends Base {
  kind: 'read';
  curve: Fn;
  target: number;
}
/** Which of the item's graphs passes through a point (0104): visit each, then pick one. */
export interface PickTask extends Base {
  kind: 'pick';
  curves: readonly { fn: Fn; label: string }[];
  answer: number;
  explanation: string;
}
export type CurveTask = ReadTask | PickTask;

const range = (from: number, to: number, step: number) =>
  Array.from({ length: Math.round((to - from) / step) + 1 }, (_, i) => from + i * step);

export const lessons: readonly [CurveTask, CurveTask, CurveTask] = [
  {
    kind: 'read',
    source: 'gcse-maths-h-a12-0109',
    prompt: 'The value of y on the graph of y = x³ when x = −2',
    curve: 'cube',
    target: -2,
    start: 1,
    x: { min: -3, max: 3, grid: 1, label: 1 },
    y: { min: -10, max: 10, grid: 1, label: 2 },
    xs: range(-3, 3, 1),
    explanation: 'Substitute x = −2: (−2)³ = (−2) × (−2) × (−2) = −8.',
  },
  {
    kind: 'pick',
    source: 'gcse-maths-h-a12-0104',
    prompt: 'Which of these graphs passes through the point (0, 1)?',
    curves: [
      { fn: 'pow2', label: 'y = 2ˣ' },
      { fn: 'squareLessOne', label: 'y = x² − 1' },
      { fn: 'cube', label: 'y = x³' },
      { fn: 'recip', label: 'y = 1/x' },
    ],
    answer: 0,
    start: -1,
    x: { min: -3, max: 3, grid: 1, label: 1 },
    y: { min: -4, max: 4, grid: 1, label: 2 },
    xs: range(-3, 3, 1),
    explanation: 'At x = 0: 2⁰ = 1, 0² − 1 = −1 and 0³ = 0, and 1/x has no value at x = 0.',
  },
  {
    kind: 'read',
    source: 'gcse-maths-h-a12-0106',
    prompt:
      'The graph of y = sin x is drawn for 0° ≤ x ≤ 360°. What is the value of y when x = 270°?',
    curve: 'sin',
    target: 270,
    start: 0,
    x: { min: 0, max: 360, grid: 90, label: 90, unit: '°' },
    y: { min: -1.5, max: 1.5, grid: 0.5, label: 0.5 },
    xs: range(0, 360, 30),
    explanation:
      'The sine wave takes 360° to repeat. 270° is three quarters of the way along, where it is at its lowest point, so sin 270° = −1.',
  },
];

const clean = (n: number) => Math.round(n * 1e9) / 1e9 + 0;
/** The curve's y at x, or undefined where it has none (1/x at 0). */
export function valueAt(fn: Fn, x: number): number | undefined {
  switch (fn) {
    case 'cube':
      return clean(x ** 3);
    case 'sin':
      return clean(Math.sin((x * Math.PI) / 180));
    case 'pow2':
      return clean(2 ** x);
    case 'squareLessOne':
      return clean(x * x - 1);
    case 'recip':
      return x === 0 ? undefined : clean(1 / x);
  }
}

const signed = (n: number) => String(n).replace('-', '−');
export const xText = (task: CurveTask, x: number) => `x = ${signed(x)}${task.x.unit ?? ''}`;
export const yText = (y: number) => `y = ${signed(y)}`;
/** Every gridline on the y-axis: the values the pupil can set. */
export const yChoices = (task: CurveTask) => range(task.y.min, task.y.max, task.y.grid).map(clean);
export const judgeX = (task: ReadTask, x: number) => x === task.target;
export const judgeY = (task: ReadTask, y: number) => valueAt(task.curve, task.target) === y;
export const judgePick = (task: PickTask, index: number) => index === task.answer;

const lines = (n: number) => n + (n === 1 ? ' line' : ' lines');
/**
 * For a reader who cannot see the graph: where the guide across from the marker meets the
 * y-axis, counted in gridlines from the x-axis, as a sighted pupil would count them.
 */
export function guideText(task: CurveTask, fn: Fn, x: number) {
  const y = valueAt(fn, x);
  if (y === undefined) {
    const label = task.kind === 'pick' ? task.curves.find((c) => c.fn === fn)!.label : 'The curve';
    return `${label} has no point at ${xText(task, x)}.`;
  }
  if (y < task.y.min) return 'The curve is below the grid here.';
  if (y > task.y.max) return 'The curve is above the grid here.';
  if (y === 0) return 'The curve meets the x-axis here.';
  const count = Math.abs(y) / task.y.grid;
  const side = y > 0 ? 'above' : 'below';
  if (Number.isInteger(clean(count)))
    return `The guide across meets the y-axis on a gridline, ${lines(clean(count))} ${side} the x-axis.`;
  const low = Math.floor(count);
  return `The guide across meets the y-axis between gridlines, between ${low} and ${low + 1} lines ${side} the x-axis.`;
}

/** True where the curve has a value at x but it lies above or below the grid. */
export function offGrid(task: CurveTask, fn: Fn, x: number) {
  const y = valueAt(fn, x);
  return y !== undefined && (y < task.y.min || y > task.y.max);
}
/** The stop along the curve nearest a dragged x (the first, on a tie). */
export const nearestStop = (task: CurveTask, x: number) =>
  task.xs.reduce((best, stop) => (Math.abs(stop - x) < Math.abs(best - x) ? stop : best));

/** What a solved puzzle says: the pupil's own reading, then the item's way if it has one. */
export function solvedText(task: CurveTask) {
  const own =
    task.kind === 'read'
      ? `At ${xText(task, task.target)}, the curve is at ${yText(valueAt(task.curve, task.target)!)}.`
      : `At x = 0, ${task.curves[task.answer]!.label} is at y = 1.`;
  return task.explanation ? own + ' Another way: ' + task.explanation : own;
}

/**
 * Points along a curve for drawing, kept inside the axes: a new piece starts wherever the curve
 * leaves them or has no value (1/x at 0).
 */
export function trace(fn: Fn, x: Axis, y: Axis, steps = 240): [number, number][][] {
  const pieces: [number, number][][] = [];
  let piece: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const at = x.min + ((x.max - x.min) * i) / steps;
    const v = fn === 'recip' && Math.abs(at) < 1e-9 ? undefined : valueAt(fn, at);
    if (v === undefined || v < y.min || v > y.max) {
      if (piece.length > 1) pieces.push(piece);
      piece = [];
      continue;
    }
    piece.push([at, v]);
  }
  if (piece.length > 1) pieces.push(piece);
  return pieces;
}
