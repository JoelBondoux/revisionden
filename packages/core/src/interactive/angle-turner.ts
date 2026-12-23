/**
 * AP13 angle turner (G3): the item's diagram drawn to scale, with one arm the pupil turns to set
 * x in whole degrees. Nothing snaps, and nothing signals when the arm meets a line: the drawing
 * itself never gives the answer away. Every number comes from the source item; the checks and
 * text are pure functions here.
 */
export const MIN = 1;
/** The arm never passes a full turn. */
export const MAX = 359;
/** Arm length in the drawing's units. */
export const ARM = 110;

export interface Turn {
  kind: 'turn';
  source: string;
  /** The item's own prompt. */
  prompt: string;
  /** The diagram: angles on a straight line, two lines crossing, or angles around a point. */
  shape: 'line' | 'cross' | 'point';
  /** The angles the item gives, in degrees, in the order they are drawn. */
  given: readonly number[];
  answer: number;
  /** Where x starts: well away from the answer. */
  start: number;
  explanation: string;
}

/**
 * Interface text. It says what to do or what happened, never a mathematical fact: a test
 * rejects any digit, relation symbol or maths word here.
 */
export const ui = {
  g3: 'Turn the arm',
  how: 'Turn your arm to set x, then check.',
  backLot: 'Back a lot',
  back: 'Back a little',
  on: 'On a little',
  onLot: 'On a lot',
  turning: 'Your arm',
  drawing: 'The drawing',
  retry: 'Try again.',
} as const;

export const lessons: readonly [Turn, Turn, Turn] = [
  {
    kind: 'turn',
    source: 'gcse-maths-h-g3-0101',
    prompt: 'Two angles on a straight line are 128° and x°. Work out x.',
    shape: 'line',
    given: [128],
    answer: 52,
    start: 140,
    explanation: 'Angles on a straight line add up to 180°, so x = 180 − 128 = 52.',
  },
  {
    kind: 'turn',
    source: 'gcse-maths-h-g3-0103',
    prompt:
      'Two straight lines cross. One of the angles is 47°. What is the angle vertically opposite it?',
    shape: 'cross',
    given: [47],
    answer: 47,
    start: 130,
    explanation: 'Vertically opposite angles are equal, so the opposite angle is also 47°.',
  },
  {
    kind: 'turn',
    source: 'gcse-maths-h-g3-0102',
    prompt: 'Four angles around a point are 95°, 110°, 70° and x°. Work out x.',
    shape: 'point',
    given: [95, 110, 70],
    answer: 85,
    start: 30,
    explanation:
      'Angles around a point add up to 360°. 95 + 110 + 70 = 275, so x = 360 − 275 = 85.',
  },
];

/** A turn kept to whole degrees between the ends. */
export const clamp = (x: number) => Math.min(MAX, Math.max(MIN, Math.round(x)));
export const judge = (task: Turn, x: number) => x === task.answer;

const sum = (list: readonly number[]) => list.reduce((a, b) => a + b, 0);
/**
 * The fixed arms, as directions in degrees anticlockwise from the right: the line (0° and 180°)
 * or the first arm (0°), then each given angle in turn.
 */
export function arms(task: Turn): number[] {
  if (task.shape === 'line') return [0, 180, task.given[0]!];
  if (task.shape === 'cross') return [0, 180, task.given[0]!, 180 + task.given[0]!];
  return [0, ...task.given.map((_, i) => sum(task.given.slice(0, i + 1)))];
}
/** The arm x is measured from: after the given angles, or the line opposite the given angle. */
export function xFrom(task: Turn) {
  if (task.shape === 'cross') return 180;
  return sum(task.given);
}
/** The direction of the pupil's arm for an x. */
export const pupilArm = (task: Turn, x: number) => (xFrom(task) + x) % 360;
/** The shortest way round from one pointer direction to the next, in degrees (either sign). */
export const turnStep = (from: number, to: number) => ((((to - from) % 360) + 540) % 360) - 180;
/**
 * A drag turns x by how far the pointer goes round from where the handle was picked up, step by
 * step, kept between the ends as it goes. A tap with no movement changes nothing; nothing pulls
 * towards an arm.
 */
export function dragTurn(startX: number, directions: readonly number[]) {
  let x = startX;
  for (let i = 1; i < directions.length; i++)
    x = Math.min(MAX, Math.max(MIN, x + turnStep(directions[i - 1]!, directions[i]!)));
  return clamp(x);
}

const deg = (n: number) => n + '°';
/** The pupil's x and, where the item adds angles, the total of what is on screen. */
export function liveText(task: Turn, x: number) {
  const own = `x = ${deg(x)}.`;
  if (task.shape === 'cross') return own;
  const parts = [...task.given, x];
  return `${own} ${parts.map(deg).join(' + ')} = ${deg(sum(parts))}.`;
}

/** The drawing in words, for a screen reader: what is given and where x is, never its size. */
export function describe(task: Turn) {
  if (task.shape === 'line')
    return `A straight line with one more arm from a point on it. The ${deg(task.given[0]!)} angle is between the line going right and that arm. x is between that arm and your arm, which turns from it.`;
  if (task.shape === 'cross')
    return `Two straight lines cross. The ${deg(task.given[0]!)} angle is between the line going right and the other line going up. x is the angle vertically opposite it, between the line going left and your arm, which turns from there.`;
  return `Angles around a point: ${task.given.map(deg).join(', ')}, going round in turn from the arm on the right. x is between the last of these arms and your arm, which turns from it.`;
}

/**
 * How far from the centre a label sits, along the middle of its angle, so its whole text box
 * (reaching `half` from its centre) clears its own arc (radius `arc`) and both arms. A very
 * small angle puts it out past the ends of the arms and the handle instead.
 */
export function labelDistance(angle: number, half: number, arc: number) {
  const pastArc = arc + half + 4;
  const offArms = (half + 4) / Math.sin((Math.min(angle, 180) * Math.PI) / 360);
  return Math.min(ARM + 40, Math.max(pastArc, offArms));
}

export const solvedText = (task: Turn) =>
  `Your arm makes x = ${deg(task.answer)}. Another way: ${task.explanation}`;
