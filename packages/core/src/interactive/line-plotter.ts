/**
 * J18 line plotter (AP5): a point moved on a coordinate grid. Every number comes from the source
 * item's prompt; the checks are pure functions here, so the web component only draws.
 */
import * as draw from './line-draw';
import * as curves from './curve-reader';
import * as turns from './angle-turner';

export const topics = ['a8', 'a9', 'a10', 'a12', 'g3'] as const;
export type Topic = (typeof topics)[number];
/** The grid runs from −RANGE to RANGE on both axes. */
export const RANGE = 5;
export type Point = readonly [number, number];
export type Direction = 'left' | 'right' | 'up' | 'down';

export interface PlotTask {
  source: string;
  /** The item's own prompt. */
  prompt: string;
  /** Where the movable point begins. */
  start: Point;
  target: Point;
  /** Points the prompt gives, drawn on the grid. A label, if any, is interface text. */
  marks: readonly { at: Point; label?: string }[];
  /** The item's own explanation, shown once the puzzle is solved. */
  explanation: string;
}

/**
 * Interface text. It says what to do or what happened, never a mathematical fact: a test
 * rejects any digit, relation symbol or maths word here.
 */
export const ui = {
  a8: 'Points on a grid',
  a9: 'Draw the line',
  a10: 'Line from a rule',
  first: 'First point',
  second: 'Second point',
  which: 'Point to move',
  a12: 'Read the curve',
  g3: turns.ui.g3,
  slide: 'Slide along the curve',
  slideHow: 'Slide the marker to where the question asks, then check.',
  notThere: 'That is not where the question asks. Slide on, then check again.',
  read: 'Set your reading',
  readHow: 'Follow the guide across and set the reading it meets.',
  lower: 'Lower',
  higher: 'Higher',
  reading: 'Your reading',
  graphs: 'The graphs',
  pickThis: 'Pick this graph',
  chooseHow: 'Choose a graph to look at, slide along it, then pick the one the question asks for.',
  how: 'Drag the point, or move it with the buttons.',
  point: 'Your point',
  left: 'Left',
  right: 'Right',
  up: 'Up',
  down: 'Down',
  at: 'Point at',
  retry: 'Try again.',
  grid: 'Grid',
  start: 'Start',
} as const;

/** AP9 (A9, A10): a line through points the pupil places, in `line-draw.ts`. */
export type LineTask = draw.LineTask;
/** AP10 (A12): reading a curve, in `curve-reader.ts`. */
export type CurveTask = curves.CurveTask;
/** AP13 (G3): the angle turner, in `angle-turner.ts`. */
export type TurnTask = turns.Turn;
export type Task = PlotTask | LineTask | CurveTask | TurnTask;
export const isLine = (task: Task): task is LineTask => 'kind' in task && task.kind === 'line';
export const isTurn = (task: Task): task is TurnTask => 'kind' in task && task.kind === 'turn';
export const isCurve = (task: Task): task is CurveTask =>
  'kind' in task && (task.kind === 'read' || task.kind === 'pick');

const a8: readonly [PlotTask, PlotTask, PlotTask] = [
  {
    source: 'gcse-maths-h-a8-0101',
    prompt: 'Which point is 3 units to the left of the y-axis and 2 units below the x-axis?',
    start: [0, 0],
    target: [-3, -2],
    marks: [],
    explanation:
      'Left of the y-axis means a negative x-coordinate and below the x-axis means a negative y-coordinate: (−3, −2).',
  },
  {
    source: 'gcse-maths-h-a8-0106',
    prompt:
      'Start at the point (−4, −1). Move 6 units to the right and 5 units up. Write down the coordinates of the point you reach.',
    start: [-4, -1],
    target: [2, 4],
    marks: [{ at: [-4, -1], label: ui.start }],
    explanation:
      'Moving right adds to the x-coordinate: −4 + 6 = 2. Moving up adds to the y-coordinate: −1 + 5 = 4. The point is (2, 4).',
  },
  {
    source: 'gcse-maths-h-a8-0103',
    prompt:
      'Three corners of a rectangle are at (−2, 3), (5, 3) and (5, −1). Write down the coordinates of the fourth corner.',
    start: [0, 0],
    target: [-2, -1],
    marks: [{ at: [-2, 3] }, { at: [5, 3] }, { at: [5, -1] }],
    explanation:
      'The fourth corner lines up with the other corners. It has the same x-coordinate as (−2, 3) and the same y-coordinate as (5, −1), so it is (−2, −1).',
  },
];
/** Three puzzles a topic: points (A8), lines (A9, A10), then curves (A12). */
export const lessons = {
  a8,
  a9: draw.lessons.a9,
  a10: draw.lessons.a10,
  a12: curves.lessons,
  g3: turns.lessons,
};

/** The line-plotter topic behind a GCSE Maths Higher topic id, if it has one. */
export const plotTopicOf = (topicId: string): Topic | undefined =>
  topics.find((t) => topicId === 'gcse-maths-h-' + t);
/** The items a topic's plotter shows unmarked, so they never come back as marked help. */
export function shownSources(topicId: string): string[] {
  const topic = plotTopicOf(topicId);
  return topic ? lessons[topic].map((task) => task.source) : [];
}

/**
 * Every line-plotter source. Help after a miss can come from any topic in the subject (a
 * confidence question), so none of these may come back as marked help while drafts are served.
 */
export const allSources = (): string[] =>
  topics.flatMap((t) => lessons[t].map((task) => task.source));

const clamp = (n: number) => Math.min(RANGE, Math.max(-RANGE, n));
const steps: Record<Direction, Point> = { left: [-1, 0], right: [1, 0], up: [0, 1], down: [0, -1] };
export function move([x, y]: Point, direction: Direction): Point {
  const [dx, dy] = steps[direction];
  return [clamp(x + dx), clamp(y + dy)];
}
/** The nearest grid point to a dragged position. */
export const snap = (x: number, y: number): Point => [clamp(Math.round(x)), clamp(Math.round(y))];
export const judge = (task: PlotTask, [x, y]: Point) =>
  x === task.target[0] && y === task.target[1];
const signed = (n: number) => String(n).replace('-', '−');
export const pointText = ([x, y]: Point) => '(' + signed(x) + ', ' + signed(y) + ')';
