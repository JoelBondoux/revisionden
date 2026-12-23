/**
 * AP12 place-value slider (N2): fixed place-value columns, thousands to thousandths, with the
 * point always between the ones and the tenths. The whole-number product's digits start in the
 * ones and slide right through the columns; empty columns up to the point show a placed zero.
 * Every number comes from the source item; the checks and text are pure functions here.
 */

export interface Shift {
  kind: 'shift';
  source: string;
  /** The item's own prompt (or flashcard front). */
  prompt: string;
  /** The whole-number calculation the item gives, shown above the columns. */
  calc: string;
  /** The whole-number product's digits. */
  digits: string;
  /** How many columns right the digits move to give the item's answer. */
  places: number;
  explanation: string;
}

/** The columns: a short label on screen, the full name for screen readers. */
export const COLUMNS = [
  { short: 'Th', name: 'thousands' },
  { short: 'H', name: 'hundreds' },
  { short: 'T', name: 'tens' },
  { short: 'O', name: 'ones' },
  { short: 't', name: 'tenths' },
  { short: 'h', name: 'hundredths' },
  { short: 'th', name: 'thousandths' },
] as const;
/** The point sits after this column (the ones). */
export const POINT_AFTER = 3;

/**
 * Interface text. It says what to do or what happened, never a mathematical fact: a test
 * rejects any digit, relation symbol or maths word here.
 */
export const ui = {
  n2: 'Slide the digits',
  how: 'Slide the digits through the columns, then check.',
  left: 'Left',
  right: 'Right',
  columns: 'Columns',
  retry: 'Try again.',
} as const;

export const lessons: readonly [Shift, Shift, Shift] = [
  {
    kind: 'shift',
    source: 'gcse-maths-h-n2-0013',
    prompt: '0.3 × 0.2',
    calc: '3 × 2 = 6',
    digits: '6',
    places: 2,
    explanation:
      '3 × 2 = 6. There are 2 decimal places in total (one in each number), so 0.3 × 0.2 = 0.06.',
  },
  {
    kind: 'shift',
    source: 'gcse-maths-h-n2-0009',
    prompt: 'You are told that 37 × 64 = 2368. Use this to work out 3.7 × 0.64',
    calc: '37 × 64 = 2368',
    digits: '2368',
    places: 3,
    explanation:
      '3.7 is 37 ÷ 10 and 0.64 is 64 ÷ 100. So 3.7 × 0.64 = 2368 ÷ (10 × 100) = 2368 ÷ 1000 = 2.368.',
  },
  {
    kind: 'shift',
    source: 'gcse-maths-h-n2-0010',
    prompt: 'You are told that 23 × 45 = 1035. Use this to work out 0.23 × 4.5',
    calc: '23 × 45 = 1035',
    digits: '1035',
    places: 3,
    explanation:
      '0.23 is 23 ÷ 100 and 4.5 is 45 ÷ 10. So 0.23 × 4.5 = 1035 ÷ (100 × 10) = 1035 ÷ 1000 = 1.035.',
  },
];

const LAST = COLUMNS.length - 1;
/** Every slide that keeps all the digits in the columns: from whole (0) to the last column. */
export function shiftsFor(task: Shift) {
  const from = Math.max(0, task.digits.length - 1 - POINT_AFTER);
  const to = LAST - POINT_AFTER;
  return Array.from({ length: to - from + 1 }, (_, i) => from + i);
}
export const judge = (task: Shift, shift: number) => shift === task.places;

/** What each column holds after a slide: a digit of the product, a placed zero, or nothing. */
export function cells(task: Shift, shift: number): { digit?: string; zero: boolean }[] {
  const last = POINT_AFTER + shift;
  const first = last - task.digits.length + 1;
  return COLUMNS.map((_, i) => {
    if (i >= first && i <= last) return { digit: task.digits[i - first]!, zero: false };
    // Between the point and the digits, and an empty ones column, hold a placed zero.
    if (i >= POINT_AFTER && i < first) return { digit: '0', zero: true };
    return { zero: false };
  });
}

/** The number the columns show, e.g. "0.06" or "236.8". */
export function numberText(task: Shift, shift: number) {
  const shown = cells(task, shift).map((c) => c.digit ?? '');
  const whole = shown.slice(0, POINT_AFTER + 1).join('') || '0';
  const tail = shown.slice(POINT_AFTER + 1).join('');
  return tail ? whole + '.' + tail : whole;
}

export const liveText = (task: Shift, shift: number) => 'Your number: ' + numberText(task, shift);
export const placesWord = (n: number) => n + (n === 1 ? ' place' : ' places');
export const solvedText = (task: Shift) =>
  `You moved the digits ${placesWord(task.places)} right: ${numberText(task, task.places)}. Another way: ${task.explanation}`;

/**
 * A drag moves the digits by the number of columns the pointer travelled since it went down,
 * from whichever digit was picked up, kept in range. A tap with no movement changes nothing.
 */
export function dragShift(task: Shift, startShift: number, startColumn: number, column: number) {
  const allowed = shiftsFor(task);
  const want = startShift + (column - startColumn);
  return Math.min(allowed[allowed.length - 1]!, Math.max(allowed[0]!, want));
}
