/**
 * Calculation steps (AP18): a number and a deck of step cards. The pupil decides which steps to
 * do and in what order; the running value does the arithmetic, like a calculator. Nothing here
 * says which cards are right: the value reached is sent as the question's answer and marked by
 * the API like any other.
 */
export interface StepCard {
  label: string;
  op: 'mul' | 'div' | 'pow' | 'root' | 'add' | 'invert';
  n: number;
  /** A quantity the question names, used once. */
  once?: boolean;
}
export interface StepsPuzzle {
  kind: 'steps';
  /** What the starting number is, when the question names it. */
  startLabel?: string;
  start: number;
  /** The question asks for a fraction, so values are written as one. */
  fraction?: boolean;
  cards: readonly StepCard[];
}

/** Values stay between 1/limit and the limit, so the line always fits a small phone. */
export const STEP_LIMIT = 1e9;

const named = (value: number, name?: string) => valueText(value) + (name ? ` (${name})` : '');
const mul = (n: number, name?: string): StepCard => ({
  label: `× ${named(n, name)}`,
  op: 'mul',
  n,
  once: name !== undefined,
});
const div = (n: number, name?: string): StepCard => ({
  label: `÷ ${named(n, name)}`,
  op: 'div',
  n,
  once: name !== undefined,
});
const pow = (label: string, n: number): StepCard => ({ label, op: 'pow', n });
const root = (label: string, n: number): StepCard => ({ label, op: 'root', n });

const square = pow('Square', 2);
const cube = pow('Cube', 3);

/** Grouped in threes, with no floating-point tails; as a fraction when asked and there is one. */
export function valueText(value: number, fraction = false): string {
  const text = plain(value, fraction);
  if (text.includes('/')) return text;
  const [whole, part] = text.split('.') as [string, string?];
  const grouped = whole.replace(/\B(?=(\d{3})+$)/g, ',');
  return part ? `${grouped}.${part}` : grouped;
}
const plain = (value: number, fraction = false) =>
  (fraction && asFraction(value)) ||
  Number(value.toPrecision(10)).toLocaleString('en-GB', {
    useGrouping: false,
    maximumFractionDigits: 10,
  });

/** The value over its smallest whole denominator, or null when it is whole or has none to 1,000. */
function asFraction(value: number): string | null {
  for (let under = 1; under <= 1000; under++) {
    const over = Math.round(value * under);
    if (Math.abs(value * under - over) < 1e-9) return under === 1 ? null : `${over}/${under}`;
  }
  return null;
}

export const steps: Record<string, StepsPuzzle> = {
  'alevel-maths-b1-0101': {
    kind: 'steps',
    start: 27,
    cards: [square, cube, root('Square root', 2), root('Cube root', 3)],
  },
  'alevel-maths-b1-0102': {
    kind: 'steps',
    start: 16,
    cards: [cube, pow('Fourth power', 4), root('Cube root', 3), root('Fourth root', 4)],
  },
  'alevel-maths-b1-0103': {
    kind: 'steps',
    start: 32,
    cards: [cube, pow('Fifth power', 5), root('Cube root', 3), root('Fifth root', 5)],
  },
  'alevel-maths-b1-0104': {
    kind: 'steps',
    start: 8,
    fraction: true,
    cards: [
      square,
      cube,
      root('Square root', 2),
      root('Cube root', 3),
      { label: '1 ÷ the number', op: 'invert', n: 1 },
    ],
  },
  'alevel-maths-b1-0107': {
    kind: 'steps',
    startLabel: 'Power of 5 so far',
    start: 0,
    fraction: true,
    cards: [
      { label: '+ 2', op: 'add', n: 2 },
      { label: '× 2', op: 'mul', n: 2 },
      { label: '+ 1/2', op: 'add', n: 0.5 },
      { label: '× 1/2', op: 'mul', n: 0.5 },
    ],
  },
  'gcse-physics-1-1-1-t-gpe-find-gravitational-potential-energy-01': {
    kind: 'steps',
    startLabel: 'Mass in kg',
    start: 2,
    cards: [
      mul(10, 'height'),
      div(10, 'height'),
      mul(12, 'field strength'),
      div(12, 'field strength'),
    ],
  },
  'gcse-physics-1-1-1-t-gpe-find-gravitational-field-strength-01': {
    kind: 'steps',
    startLabel: 'Energy gained in J',
    start: 44,
    cards: [mul(2, 'mass'), div(2, 'mass'), mul(11, 'height'), div(11, 'height')],
  },
  'gcse-physics-1-1-1-t-kinetic-energy-find-kinetic-energy-01': {
    kind: 'steps',
    startLabel: 'Speed in m/s',
    start: 12,
    cards: [mul(12, 'mass'), square, mul(0.5), mul(2)],
  },
  'gcse-chemistry-1-1-1-0102': {
    kind: 'steps',
    startLabel: 'Radius of the model nucleus in mm',
    start: 2,
    cards: [mul(10_000), div(10_000), mul(1000), div(1000)],
  },
  'gcse-cs-ocr-1-2-3-a-0101': {
    kind: 'steps',
    startLabel: 'File size in GB',
    start: 3,
    cards: [mul(8), div(8), mul(1000), div(1000), mul(1024), div(1024)],
  },
  'gcse-cs-ocr-1-2-3-a-0102': {
    kind: 'steps',
    startLabel: 'Photo size in bits',
    start: 48_000,
    cards: [mul(8), div(8), mul(1000), div(1000)],
  },
};

/** The value after a step, or null when it would not fit on the line. */
export function applyStep(value: number, { op, n }: StepCard): number | null {
  const next = {
    mul: () => value * n,
    div: () => value / n,
    pow: () => value ** n,
    // Rounded so an exact root is exact (27 to the power 1/3 is not quite 3 in floating point).
    root: () => Number((value ** (1 / n)).toPrecision(12)),
    add: () => value + n,
    invert: () => 1 / value,
  }[op]();
  return next > STEP_LIMIT || (next !== 0 && next < 1 / STEP_LIMIT) ? null : next;
}

/** Whether a card has no more turns: a named quantity goes into the calculation once. */
export const isSpent = ({ cards }: StepsPuzzle, played: readonly number[], at: number): boolean =>
  cards[at]!.once === true && played.includes(at);

/** The value after the played cards (each a position in the deck). */
export const stepValue = (puzzle: StepsPuzzle, played: readonly number[]): number =>
  played.reduce((value, at) => applyStep(value, puzzle.cards[at]!) ?? value, puzzle.start);

/** The answer to send: the value reached, once at least one step is done. */
export const stepAnswer = (puzzle: StepsPuzzle, played: readonly number[]): string | null =>
  played.length ? plain(stepValue(puzzle, played), puzzle.fraction) : null;
