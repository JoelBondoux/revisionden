/**
 * AP9 line drawing (A9, A10): the pupil places points on the AP5 grid and the straight line
 * through them is drawn. Any two different grid points on the item's line are right. Every
 * number comes from the source item; the checks and live text are pure functions here.
 */
import type { Point } from './line-plotter';

/** A straight line written x·X + y·Y = c, with whole numbers. */
export interface Linear {
  x: number;
  y: number;
  c: number;
}
/** One term of an equation as the item writes it: a number times x or y, or a number alone. */
export type Term = readonly [number, 'x' | 'y' | ''];

export interface LineTask {
  kind: 'line';
  source: string;
  /** The item's own prompt (or flashcard front). */
  prompt: string;
  /** The line the item asks about. */
  line: Linear;
  /** What the item asks for: the equation, the gradient or where it crosses the y-axis. */
  ask: 'equation' | 'gradient' | 'intercept';
  /** A point the item gives, fixed on the grid: the pupil places only one more. */
  fixed?: Point;
  /** A line the item gives, drawn on the grid (A9 0109's y = 5x + 2). */
  given?: Linear;
  /** A10: the item's own equation, side by side, to check each placed point in. */
  form?: { left: readonly Term[]; right: readonly Term[] };
  explanation: string;
}

export const lessons: {
  a9: readonly [LineTask, LineTask, LineTask];
  a10: readonly [LineTask, LineTask, LineTask];
} = {
  a9: [
    {
      kind: 'line',
      source: 'gcse-maths-h-a9-0104',
      prompt:
        'Find the equation of the straight line with gradient −3 that passes through (2, 1). Give your answer in the form y = mx + c.',
      line: { x: 3, y: 1, c: 7 },
      ask: 'equation',
      fixed: [2, 1],
      explanation: '1 = −3 × 2 + c, so c = 7: y = −3x + 7.',
    },
    {
      kind: 'line',
      source: 'gcse-maths-h-a9-0109',
      prompt: 'Find the equation of the line parallel to y = 5x + 2 that passes through (0, −3).',
      line: { x: -5, y: 1, c: -3 },
      ask: 'equation',
      fixed: [0, -3],
      given: { x: -5, y: 1, c: 2 },
      explanation:
        'Parallel lines have the same gradient, so the gradient is 5. The line passes through (0, −3), so the y-intercept is −3. The equation is y = 5x − 3.',
    },
    {
      kind: 'line',
      source: 'gcse-maths-h-a9-0111',
      prompt: 'The y-intercept of the line y = 7x − 4 (give the y-value)',
      line: { x: -7, y: 1, c: -4 },
      ask: 'intercept',
      explanation:
        'In y = mx + c, the line crosses the y-axis at y = c. In y = 7x − 4, c = −4. Check: when x = 0, y = 7 × 0 − 4 = −4.',
    },
  ],
  a10: [
    {
      kind: 'line',
      source: 'gcse-maths-h-a10-0101',
      prompt: 'Write down the gradient of the line 2y = 6x + 8.',
      line: { x: -6, y: 2, c: 8 },
      ask: 'gradient',
      form: {
        left: [[2, 'y']],
        right: [
          [6, 'x'],
          [8, ''],
        ],
      },
      explanation: 'Divide by 2: y = 3x + 4, so the gradient is 3.',
    },
    {
      kind: 'line',
      source: 'gcse-maths-h-a10-0103',
      prompt: 'Find the y-coordinate where the line 4y − 2x = 12 crosses the y-axis.',
      line: { x: -2, y: 4, c: 12 },
      ask: 'intercept',
      form: {
        left: [
          [4, 'y'],
          [-2, 'x'],
        ],
        right: [[12, '']],
      },
      explanation: 'Put x = 0: 4y = 12, so y = 3.',
    },
    {
      kind: 'line',
      source: 'gcse-maths-h-a10-0110',
      prompt: 'The gradient of the line x + 2y = 10',
      line: { x: 1, y: 2, c: 10 },
      ask: 'gradient',
      form: {
        left: [
          [1, 'x'],
          [2, 'y'],
        ],
        right: [[10, '']],
      },
      explanation:
        'Rearrange into y = mx + c: 2y = −x + 10, so y = −1/2 x + 5. The gradient is the number multiplying x: −1/2.',
    },
  ],
};

const signed = (n: number) => String(n).replace('-', '−');
const pointText = ([x, y]: Point) => '(' + signed(x) + ', ' + signed(y) + ')';
const same = (p: Point, q: Point) => p[0] === q[0] && p[1] === q[1];
const onLine = (line: Linear, [x, y]: Point) => line.x * x + line.y * y === line.c;

/** Where the pupil's points begin: one point beside a fixed one, or two apart on the x-axis. */
export const starts = (task: LineTask): Point[] =>
  task.fixed
    ? [[0, 0]]
    : [
        [-3, 0],
        [3, 0],
      ];
/** Every point of the line: the fixed one, if any, then the pupil's. */
const pointsOf = (task: LineTask, moved: readonly Point[]): Point[] =>
  task.fixed ? [task.fixed, ...moved] : [...moved];

/** Right when the two points differ and both lie on the item's line. */
export function judgeLine(task: LineTask, moved: readonly Point[]) {
  const [p, q] = pointsOf(task, moved);
  return !!p && !!q && !same(p, q) && onLine(task.line, p) && onLine(task.line, q);
}

/** The step from the left point to the right one: "Across 2, down 6." Never right or wrong. */
export function stepText(p: Point, q: Point) {
  if (same(p, q)) return 'Both points are in the same place.';
  const [a, b] = p[0] < q[0] || (p[0] === q[0] && p[1] < q[1]) ? [p, q] : [q, p];
  const across = b[0] - a[0];
  const rise = b[1] - a[1];
  if (across === 0) return `Straight up ${rise}.`;
  if (rise === 0) return `Across ${across}, flat.`;
  return `Across ${across}, ${rise > 0 ? 'up' : 'down'} ${Math.abs(rise)}.`;
}

/** One side of the item's equation with the point put in: "6 × 0 + 8", and what it comes to. */
function side(terms: readonly Term[], [x, y]: Point) {
  let text = '';
  let value = 0;
  terms.forEach(([coef, v], i) => {
    const n = v === 'x' ? x : v === 'y' ? y : 1;
    value += coef * n;
    const put = n < 0 ? '(' + signed(n) + ')' : String(n);
    const size = Math.abs(coef);
    const body = v === '' ? String(size) : size === 1 ? put : size + ' × ' + put;
    text += i === 0 ? (coef < 0 ? '−' : '') + body : (coef < 0 ? ' − ' : ' + ') + body;
  });
  return { text, value };
}

/** A10: the point put into the item's own equation, worked out live. */
export function fitText(task: LineTask, p: Point) {
  const left = side(task.form!.left, p);
  const right = side(task.form!.right, p);
  const head = pointText(p) + ': ';
  const fits = left.value === right.value;
  // A side that is a number alone is compared, not worked out.
  if (task.form!.right.every(([, v]) => v === ''))
    return (
      head +
      `${left.text} = ${signed(left.value)}` +
      (fits ? ', so it fits.' : `, not ${signed(right.value)}.`)
    );
  return (
    head +
    `${left.text} = ${signed(left.value)} and ${right.text} = ${signed(right.value)}` +
    (fits ? ', so it fits.' : ', so it does not fit.')
  );
}

/** Pip's line while the pupil moves a point: where it is, its equation check (A10), the step. */
export function liveText(task: LineTask, moved: readonly Point[], active: number) {
  const name = task.fixed ? 'Your point' : active === 0 ? 'First point' : 'Second point';
  const point = moved[active]!;
  const [p, q] = pointsOf(task, moved);
  // A10 names the point once, in its equation check: "First point (0, 4): 2 × 4 = 8 ...".
  const where = task.form ? `${name} ${fitText(task, point)}` : `${name} at ${pointText(point)}.`;
  return where + ' ' + stepText(p!, q!);
}

/** What a solved puzzle says: the pupil's own line, then the item's way, set apart. */
export function solvedText(task: LineTask, moved: readonly Point[]) {
  const [p, q] = pointsOf(task, moved);
  const [a, b] = p![0] <= q![0] ? [p!, q!] : [q!, p!];
  const step = stepText(a, b).replace(/^A/, 'a').replace(/^S/, 's');
  return `Your line goes through ${pointText(a)} and ${pointText(b)}: ${step} Another way: ${task.explanation}`;
}

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : Math.abs(a));
/** The line through two points, in lowest terms with a positive y (or x) part. */
export function lineThrough(p: Point, q: Point): Linear | undefined {
  if (same(p, q)) return undefined;
  let x = q[1] - p[1];
  let y = p[0] - q[0];
  let c = x * p[0] + y * p[1];
  const g = gcd(gcd(x, y), c) || 1;
  const s = y < 0 || (y === 0 && x < 0) ? -1 : 1;
  [x, y, c] = [(s * x) / g, (s * y) / g, (s * c) / g];
  return { x, y, c };
}

/** Where a line meets the edge of the grid, so it can be drawn right across it. */
export function ends(line: Linear, range = 5): [number, number][] {
  const found: [number, number][] = [];
  const add = (x: number, y: number) => {
    const r = (n: number) => Math.round(n * 1e6) / 1e6;
    const p: [number, number] = [r(x), r(y)];
    if (
      Math.abs(p[0]) <= range &&
      Math.abs(p[1]) <= range &&
      !found.some((f) => f[0] === p[0] && f[1] === p[1])
    )
      found.push(p);
  };
  for (const edge of [-range, range]) {
    if (line.y !== 0) add(edge, (line.c - line.x * edge) / line.y);
    if (line.x !== 0) add((line.c - line.y * edge) / line.x, edge);
  }
  return found.sort((a, b) => a[0] - b[0] || a[1] - b[1]).slice(0, 2);
}
