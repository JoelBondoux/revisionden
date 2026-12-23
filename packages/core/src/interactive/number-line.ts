/** J18 number line previews. Integer ticks keep tenths, thousandths and fifteenths exact. */
import * as place from './place-value';

export const topics = ['n1', 'p3', 'a22', 'n16', 'n15', 'n2'] as const;
export type Topic = (typeof topics)[number];
export type Choice = { tick: number; side: 'left' | 'right'; closed: boolean };
export type Sign = '<' | '>' | '≤' | '≥';
/** c + x·x on the left (written constant first when `constFirst`), compared with `right`. */
export interface Inequality {
  x: number;
  c: number;
  sign: Sign;
  right: number;
  constFirst: boolean;
}
export type Op = { kind: 'add' | 'mul' | 'div'; k: number };
export interface Solve {
  start: Inequality;
  steps: { choices: [Op, Op]; correct: 0 | 1 }[];
  /** Numbers the pupil tests in the original inequality. */
  numbers: number[];
}
interface Task {
  source: string;
  /** Pupil-facing question: the item's own prompt, or a question using only its numbers. */
  prompt: string;
  min: number;
  max: number;
  start: number;
  target: number;
  scale: 'units' | 'decimal' | 'fraction' | 'tenths' | 'hundredths';
  // Points from the comparison prompt, labelled on the line.
  points?: readonly number[];
  region?: Omit<Choice, 'tick'>;
  /** The source item's own explanation, shown once the puzzle is solved. */
  explanation: string;
  solve?: Solve;
  /** A two-ended answer (an error interval): both ends and whether each is included. */
  interval?: Interval;
}
export interface Interval {
  low: number;
  high: number;
  lowClosed: boolean;
  highClosed: boolean;
  /** The item's own letter for the quantity. */
  letter: string;
}
/**
 * Interface text. It describes what to do or what happened, never a mathematical fact: a test
 * rejects any digit or relation symbol here.
 */
export const ui = {
  n1: 'Ordering numbers',
  p3: 'Probability scale',
  a22: 'Inequalities',
  n16: 'Bounds',
  n15: 'Error intervals',
  slideN1: 'Slide the marker onto your choice.',
  slideP3: 'Slide the marker to the probability.',
  slideA22: 'Slide the dot to the number, then choose the inequality.',
  slideN15: 'Set both ends, then choose a symbol for each end.',
  lowerEnd: 'Lower end',
  upperEnd: 'Upper end',
  yourInterval: 'Your interval',
  balance: 'Do the same to both sides',
  pick: 'Pick every number that works for x.',
  picked: 'Here’s what works',
  tapPick: 'Tap a number to pick it. Tap again to put it back.',
  keep: 'Keep it!',
  remove: 'Tap again to remove it.',
  retry: 'Try again.',
  works: 'works.',
  fails: 'doesn’t work.',
  exactly: 'Exactly!',
  choose: 'Choose the inequality.',
  notQuite: 'Not quite.',
  elsewhere: 'Try another spot. The marker hasn’t quite landed yet.',
} as const;
const probability = { min: 0, max: 10, scale: 'tenths' } as const;
const inequality = { min: 0, max: 10, start: 0, scale: 'units' } as const;
const add = (k: number): Op => ({ kind: 'add', k });
const mul = (k: number): Op => ({ kind: 'mul', k });
const div = (k: number): Op => ({ kind: 'div', k });
type Sequence = readonly [Task, Task, Task];
/** AP12 (N2): the place-value slider, in `place-value.ts`. */
export type Shift = place.Shift;
export const isShift = (task: Task | Shift): task is Shift =>
  'kind' in task && task.kind === 'shift';
type LineTopic = Exclude<Topic, 'n2'>;
const lineLessons: Record<LineTopic, Sequence> = {
  n1: [
    {
      source: 'gcse-maths-h-n1-0009',
      prompt: 'Which is larger, −3 or −7?',
      min: -10,
      max: 0,
      start: -5,
      target: -3,
      scale: 'units',
      points: [-7, -3],
      explanation:
        'On a number line, −3 is to the right of −7, so −3 is larger. A negative number closer to zero is the larger one.',
    },
    {
      source: 'gcse-maths-h-n1-0010',
      prompt: 'Which is smaller, 0.45 or 0.405?',
      min: 0,
      max: 10,
      start: 5,
      target: 1,
      scale: 'decimal',
      points: [1, 10],
      explanation:
        'Line up the decimal places: 0.450 and 0.405. The tenths are both 4; in the hundredths, 0 is less than 5, so 0.405 is smaller.',
    },
    {
      source: 'gcse-maths-h-n1-0011',
      prompt: 'Which is larger, 2/3 or 0.6?',
      min: 5,
      max: 15,
      start: 7,
      target: 10,
      scale: 'fraction',
      points: [9, 10],
      explanation:
        'As decimals, 2/3 = 0.666... and 0.6 = 0.600. 0.666... is bigger, so 2/3 is larger.',
    },
  ],
  p3: [
    {
      ...probability,
      source: 'gcse-maths-h-p3-0110',
      prompt: 'Where does an impossible event go?',
      start: 5,
      target: 0,
      explanation: 'An impossible event is at the bottom of the scale: 0.',
    },
    {
      ...probability,
      source: 'gcse-maths-h-p3-0109',
      prompt: 'Where does a certain event go?',
      start: 0,
      target: 10,
      explanation: 'A certain event is at the top of the 0 to 1 scale: 1.',
    },
    {
      ...probability,
      source: 'gcse-maths-h-p3-0102',
      prompt: 'Where is an even chance?',
      start: 10,
      target: 5,
      explanation: '0.5 is halfway between 0 and 1: the event is as likely to happen as not.',
    },
  ],
  a22: [
    {
      ...inequality,
      source: 'gcse-maths-h-a22-0110',
      prompt: 'Solve 2x > 10',
      target: 5,
      region: { side: 'right', closed: false },
      explanation: 'Divide both sides by 2 (a positive number, so the sign stays the same): x > 5.',
      solve: {
        start: { x: 2, c: 0, sign: '>', right: 10, constFirst: false },
        steps: [{ choices: [div(2), mul(2)], correct: 0 }],
        numbers: [4, 5, 6, 10],
      },
    },
    {
      ...inequality,
      source: 'gcse-maths-h-a22-0101',
      prompt: 'Solve 3x − 5 < 16',
      target: 7,
      region: { side: 'left', closed: false },
      explanation: 'Add 5: 3x < 21. Divide by 3: x < 7.',
      solve: {
        start: { x: 3, c: -5, sign: '<', right: 16, constFirst: false },
        steps: [
          { choices: [add(-5), add(5)], correct: 1 },
          { choices: [div(3), mul(3)], correct: 0 },
        ],
        numbers: [5, 6, 7, 8],
      },
    },
    {
      ...inequality,
      source: 'gcse-maths-h-a22-0102',
      prompt: 'Solve 7 − 2x ≥ 1',
      target: 3,
      region: { side: 'left', closed: true },
      explanation: 'Subtract 7: −2x ≥ −6. Divide by −2 and reverse the sign: x ≤ 3.',
      solve: {
        start: { x: -2, c: 7, sign: '≥', right: 1, constFirst: true },
        steps: [
          { choices: [add(7), add(-7)], correct: 1 },
          { choices: [div(2), div(-2)], correct: 1 },
        ],
        numbers: [1, 2, 3, 4],
      },
    },
  ],
  n16: [
    {
      source: 'gcse-maths-h-n16-0007',
      prompt: 'A value is 7, correct to the nearest whole number. Its upper bound',
      min: 60,
      max: 80,
      start: 70,
      target: 75,
      scale: 'tenths',
      points: [70],
      explanation:
        'Values from 6.5 up to (but not including) 7.5 round to 7. The upper bound is 7.5: half a unit above 7.',
    },
    {
      source: 'gcse-maths-h-n16-0008',
      prompt: 'A value is 3.4, correct to 1 decimal place. Its lower bound',
      min: 330,
      max: 350,
      start: 340,
      target: 335,
      scale: 'hundredths',
      points: [340],
      explanation:
        'Values from 3.35 up to (but not including) 3.45 round to 3.4. The lower bound is 3.35: 0.05 below 3.4.',
    },
    {
      source: 'gcse-maths-h-n16-0009',
      prompt: 'A value is 250, correct to the nearest 10. Its upper bound',
      min: 240,
      max: 260,
      start: 250,
      target: 255,
      scale: 'units',
      points: [250],
      explanation:
        'Values from 245 up to (but not including) 255 round to 250. The upper bound is 255: 5 above 250.',
    },
  ],
  n15: [
    {
      source: 'gcse-maths-h-n15-0004',
      prompt:
        'A length, l cm, is 8.4 cm correct to 1 decimal place. Which is the error interval for l?',
      min: 830,
      max: 850,
      start: 830,
      target: 835,
      scale: 'hundredths',
      points: [840],
      interval: { low: 835, high: 845, lowClosed: true, highClosed: false, letter: 'l' },
      explanation:
        'Numbers from 8.35 up to (but not including) 8.45 round to 8.4. 8.35 rounds up to 8.4, but 8.45 rounds up to 8.5.',
    },
    {
      source: 'gcse-maths-h-n15-0006',
      prompt:
        'A mass, m grams, is 300 g correct to the nearest 10 g. Which is the error interval for m?',
      min: 290,
      max: 310,
      start: 290,
      target: 295,
      scale: 'units',
      points: [300],
      interval: { low: 295, high: 305, lowClosed: true, highClosed: false, letter: 'm' },
      explanation: 'Half of 10 g is 5 g, so m is from 295 g up to (but not including) 305 g.',
    },
    {
      source: 'gcse-maths-h-n15-0005',
      prompt:
        'A number, x, is truncated to 1 decimal place. The result is 5.7. Which is the error interval for x?',
      min: 560,
      max: 590,
      start: 560,
      target: 570,
      scale: 'hundredths',
      points: [570],
      interval: { low: 570, high: 580, lowClosed: true, highClosed: false, letter: 'x' },
      explanation:
        'Truncating cuts off the digits after the first decimal place. Any number from 5.7 up to (but not including) 5.8 truncates to 5.7.',
    },
  ],
};
/** Three puzzles a topic: the number-line topics, then the N2 place-value slider. */
export const lessons = { ...lineLessons, n2: place.lessons };
/** A number-line puzzle by topic and place; a place-value one is not a number-line task. */
export function lineTask(topic: Topic, index: number): Task {
  const task = lessons[topic][index]!;
  if (isShift(task)) throw new Error('A place-value puzzle is not drawn on a number line.');
  return task;
}
/** The number-line topic behind a GCSE Maths Higher topic id, if it has one. */
export const lineTopicOf = (topicId: string): Topic | undefined =>
  topics.find((t) => topicId === 'gcse-maths-h-' + t);
/** The items a topic's number line shows unmarked, so they never come back as marked help. */
export function shownSources(topicId: string): string[] {
  const topic = lineTopicOf(topicId);
  return topic ? lessons[topic].map((task) => task.source) : [];
}
/**
 * Every number-line source. Help after a miss can come from any topic in the subject (a
 * confidence question), so none of these may come back as marked help while drafts are served.
 */
export const allSources = (): string[] =>
  topics.flatMap((t) => lessons[t].map((task) => task.source));
const minus = (n: number) => String(n).replace('-', '−');
const flip: Record<Sign, Sign> = { '<': '>', '>': '<', '≤': '≥', '≥': '≤' };
/** The same move on both sides. Multiplying or dividing by a negative turns the sign round. */
export function apply(q: Inequality, op: Op): Inequality {
  if (op.kind === 'add') return { ...q, c: q.c + op.k, right: q.right + op.k };
  const f = op.kind === 'mul' ? op.k : 1 / op.k;
  return { ...q, x: q.x * f, c: q.c * f, right: q.right * f, sign: f < 0 ? flip[q.sign] : q.sign };
}
export function holds(q: Inequality, n: number) {
  const l = q.x * n + q.c;
  return { '<': l < q.right, '>': l > q.right, '≤': l <= q.right, '≥': l >= q.right }[q.sign];
}
function xTerm(x: number) {
  return (x < 0 ? '−' : '') + (Math.abs(x) === 1 ? '' : Math.abs(x)) + 'x';
}
export function format(q: Inequality) {
  let left = xTerm(q.x);
  if (q.c && q.constFirst) left = minus(q.c) + (q.x < 0 ? ' − ' : ' + ') + left.replace('−', '');
  else if (q.c) left += (q.c < 0 ? ' − ' : ' + ') + Math.abs(q.c);
  return left + ' ' + q.sign + ' ' + minus(q.right);
}
export function opLabel({ kind, k }: Op) {
  if (kind === 'add') return (k < 0 ? '− ' : '+ ') + Math.abs(k);
  return (kind === 'mul' ? '× ' : '÷ ') + (k < 0 ? '(' + minus(k) + ')' : k);
}
/** Says what was done, never what it gives: the pupil reads the result off the scale. */
export function describe({ kind, k }: Op) {
  if (kind === 'add')
    return Math.abs(k) + (k < 0 ? ' subtracted from' : ' added to') + ' both sides.';
  return 'Both sides ' + (kind === 'mul' ? 'multiplied' : 'divided') + ' by ' + minus(k) + '.';
}
/** The left side of the original inequality worked out at n, e.g. "7 − 2 × 5 = −3". */
export function evaluate(q: Inequality, n: number) {
  const product = (q.x === 1 ? '' : Math.abs(q.x) + ' × ') + n;
  const shown = q.constFirst
    ? minus(q.c) + (q.x < 0 ? ' − ' : ' + ') + product
    : (q.x < 0 ? '−' : '') + product + (q.c ? (q.c < 0 ? ' − ' : ' + ') + Math.abs(q.c) : '');
  return shown + ' = ' + minus(q.x * n + q.c);
}
export function symbol({ side, closed }: Omit<Choice, 'tick'>) {
  return side === 'left' ? (closed ? '≤' : '<') : closed ? '≥' : '>';
}
/** Where x = target, x < target and so on are drawn, for x on its own on the left. */
export function regionOf(q: Inequality): Omit<Choice, 'tick'> {
  return {
    side: q.sign === '<' || q.sign === '≤' ? 'left' : 'right',
    closed: q.sign === '≤' || q.sign === '≥',
  };
}
export function label(task: Task, tick: number) {
  switch (task.scale) {
    case 'decimal':
      return String((400 + tick * 5) / 1000);
    case 'fraction':
      return tick === 9 ? '0.6' : tick === 10 ? '2/3' : tick === 15 ? '1' : tick + '/15';
    case 'tenths':
      return String(tick / 10);
    case 'hundredths':
      return String(tick / 100);
    case 'units':
      return String(tick).replace('-', '−');
  }
}
export function judge(task: Task, answer: Choice) {
  if (answer.tick !== task.target) return 'position';
  if (task.region && task.region.side !== answer.side) return 'direction';
  if (task.region && task.region.closed !== answer.closed) return 'endpoint';
  return 'correct';
}
/** The tick that a value sits on, for a value the line shows. */
export function tickOf(task: Task, value: number) {
  for (let tick = task.min; tick <= task.max; tick++)
    if (Number(label(task, tick)) === value) return tick;
  return NaN;
}
const end = (closed: boolean) => (closed ? '≤' : '<');
/** An interval in the item's own notation, for example "8.35 ≤ l < 8.45". */
export function intervalText(task: Task, i: Omit<Interval, 'letter'> & { letter?: string }) {
  const letter = i.letter ?? task.interval!.letter;
  return [
    label(task, i.low),
    end(i.lowClosed),
    letter,
    end(i.highClosed),
    label(task, i.high),
  ].join(' ');
}
/**
 * Moves one end of an interval, stopping at the other end, so the ends never cross and the line
 * never shades a span that the written inequality does not describe.
 */
export function moveEnd<T extends Omit<Interval, 'letter'>>(
  ends: T,
  end: 'low' | 'high',
  tick: number,
): T {
  return end === 'low'
    ? { ...ends, low: Math.min(tick, ends.high) }
    : { ...ends, high: Math.max(tick, ends.low) };
}
export function judgeInterval(task: Task, i: Omit<Interval, 'letter'>) {
  const want = task.interval!;
  if (i.low !== want.low) return 'low';
  if (i.high !== want.high) return 'high';
  if (i.lowClosed !== want.lowClosed || i.highClosed !== want.highClosed) return 'ends';
  return 'correct';
}
