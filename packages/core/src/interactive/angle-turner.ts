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
 * step; only the result is kept between the ends. A tap with no movement changes nothing;
 * nothing pulls towards an arm.
 */
export function dragTurn(startX: number, directions: readonly number[]) {
  // Added up unclamped, so coming back past an end lands where the finger is; only the result is
  // kept between the ends.
  let x = startX;
  for (let i = 1; i < directions.length; i++) x += turnStep(directions[i - 1]!, directions[i]!);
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

/** The drawing's layout, in its own units: its size, centre, room round it, arcs and labels. */
export const SIZE = 300;
export const CENTRE = SIZE / 2;
export const PAD = 22;
export const ARC = 30;
export const X_ARC = ARC - 8;
export const FONT = 17;

/** A label's box: its centre and half its width and height, from its letters. */
export interface Box {
  x: number;
  y: number;
  hw: number;
  hh: number;
  text?: string;
}
/**
 * Half a label's width, wide enough for the widest font a family can choose: in the dyslexia
 * font "x" measures 13.5 units at 17 units, so 0.8 of the font size a letter, plus a little.
 */
export const halfWidth = (text: string) => (text.length * FONT * 0.8) / 2 + 1;
// Measured in the browser: the text box of a 17-unit label is about 23.5 units tall.
const HALF_HEIGHT = 12.5;
/** The least space between two labels, so "x" never reads as part of "95°". */
const LABEL_GAP = 8;
const point = (direction: number, r: number) => {
  const a = (direction * Math.PI) / 180;
  return [CENTRE + r * Math.cos(a), CENTRE - r * Math.sin(a)] as const;
};

/** The given angles: where each starts, its size and its arc's radius. */
export function givenArcs(task: Turn) {
  const turned = arms(task);
  if (task.shape === 'cross') return [{ from: 0, size: task.given[0]!, r: ARC }];
  return task.given.map((size, i) => ({
    from: turned[task.shape === 'line' ? 0 : i]!,
    size,
    r: ARC + 6 * (i % 2),
  }));
}

/** Each given angle's label: on the middle of its angle, clear of its arc and both arms. */
export function givenLabels(task: Turn): (Box & { arc: number })[] {
  return givenArcs(task).map(({ from, size, r }) => {
    const text = size + '°';
    const half = Math.hypot(halfWidth(text), HALF_HEIGHT);
    const [x, y] = point(from + size / 2, labelDistance(size, half, r));
    return { x, y, hw: halfWidth(text), hh: HALF_HEIGHT, text, arc: r };
  });
}

type Point = readonly [number, number];

/** Whether a point lies inside a box grown by a margin. */
const inside = (b: Box, [x, y]: readonly [number, number], m = 2) =>
  Math.abs(x - b.x) <= b.hw + m && Math.abs(y - b.y) <= b.hh + m;

/** A line, arm or arc as the points sampled along it. */
interface Stroke {
  name: string;
  points: Point[];
}

/** What is drawn at this x, worked out once so that many label spots can be tried against it. */
function drawn(task: Turn, x: number) {
  const centre: Point = [CENTRE, CENTRE];
  const along = (to: Point, name: string): Stroke => {
    const points: Point[] = [];
    for (let t = 0; t <= 1; t += 1 / 80)
      points.push([centre[0] + (to[0] - centre[0]) * t, centre[1] + (to[1] - centre[1]) * t]);
    return { name, points };
  };
  const arcAlong = (from: number, size: number, r: number, name: string): Stroke => {
    const points: Point[] = [];
    for (let d = 0; d <= size; d += 1) points.push(point(from + d, r));
    return { name, points };
  };
  const handle = point(pupilArm(task, x), ARM);
  return {
    lines: [
      ...arms(task).map((direction) => along(point(direction, ARM), 'a line')),
      along(handle, 'your arm'),
    ],
    // The handle, a circle at the end of the arm, and the dot at the centre.
    circles: [
      { at: handle, r: 16, name: 'your handle' },
      { at: centre, r: 6, name: 'the centre' },
    ],
    arcs: [
      ...givenArcs(task).map(({ from, size, r }) => arcAlong(from, size, r, 'an arc')),
      arcAlong(xFrom(task), x, X_ARC, 'your arc'),
    ],
    labels: givenLabels(task),
  };
}

/**
 * The names of everything in the drawing that a label's box would touch, one at a time, so a
 * search can give up on a spot at the first.
 */
function* touched({ lines, circles, arcs, labels }: ReturnType<typeof drawn>, box: Box) {
  const touches = ({ points }: Stroke) => points.some((p) => inside(box, p));
  for (const line of lines) if (touches(line)) yield line.name;
  for (const { at, r, name } of circles) {
    const nx = Math.max(box.x - box.hw, Math.min(at[0], box.x + box.hw));
    const ny = Math.max(box.y - box.hh, Math.min(at[1], box.y + box.hh));
    if (Math.hypot(at[0] - nx, at[1] - ny) < r + 2) yield name;
  }
  for (const arc of arcs) if (touches(arc)) yield arc.name;
  for (const l of labels)
    if (
      l.text !== box.text &&
      Math.abs(l.x - box.x) < l.hw + box.hw + LABEL_GAP &&
      Math.abs(l.y - box.y) < l.hh + box.hh + LABEL_GAP
    )
      yield 'the ' + l.text + ' label';
  const lo = -PAD + 1;
  const hi = SIZE + PAD - 1;
  if (box.x - box.hw < lo || box.x + box.hw > hi || box.y - box.hh < lo || box.y + box.hh > hi)
    yield 'the edge';
}

/**
 * Everything a label's box would touch at this x: a line or arm, the pupil's arm, an arc, the
 * handle, a given label, or the edge of the drawing's room. Sampled finely, so it is plain and
 * testable; an empty list means the spot is clear.
 */
export const clashes = (task: Turn, x: number, box: Box): string[] => [
  ...touched(drawn(task, x), box),
];

/**
 * Where x's label goes: the clear spot nearest its ideal place on the middle of its angle,
 * searched within its own angle and out to past the ends of the arms. Undefined if none is clear.
 */
export function xLabelSpot(task: Turn, x: number): Box | undefined {
  const hw = halfWidth('x');
  const ideal = point(xFrom(task) + x / 2, labelDistance(x, Math.hypot(hw, HALF_HEIGHT), X_ARC));
  // How far each spot is from the ideal is worked out once, not on every comparison of the sort.
  const spots: { spot: Box; away: number }[] = [];
  for (let t = 1; t < 32; t++)
    for (let d = 20; d <= ARM + 40; d += 2) {
      const [px, py] = point(xFrom(task) + (x * t) / 32, d);
      spots.push({
        spot: { x: px, y: py, hw, hh: HALF_HEIGHT, text: 'x' },
        away: Math.hypot(px - ideal[0], py - ideal[1]),
      });
    }
  spots.sort((a, b) => a.away - b.away);
  const drawing = drawn(task, x);
  return spots.find(({ spot }) => touched(drawing, spot).next().done)?.spot;
}
