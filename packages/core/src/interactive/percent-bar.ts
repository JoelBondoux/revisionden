/**
 * AP8 percentage bar (R9): a bar that stands for 100% of the original amount, split into equal
 * parts of a whole percentage. The pupil values one part and adds or removes parts for the
 * change. Every number comes from the source item's prompt; the checks are worked out here, so
 * the web component only draws and calls these pure functions.
 */
export const MAX_PARTS = 20;

export interface Change {
  kind: 'percent';
  source: string;
  /** The item's own prompt. */
  prompt: string;
  /** The original amount (100%), when the item gives it. */
  whole?: number;
  /** The amount after the change, when the item gives it. */
  after?: number;
  /** The percentage change, signed, when the item gives it. */
  change?: number;
  unit: '£' | 'cm';
  /** What the item asks for: the amount after, the percentage change, or the original. */
  ask: 'after' | 'change' | 'whole';
  /** The item's own explanation, shown after the pupil's own working once solved. */
  explanation: string;
}

/**
 * Interface text. It says what to do or what happened, never a mathematical fact: a test
 * rejects any digit, relation symbol or maths word here.
 */
export const ui = {
  r9: 'Grow or shrink it',
  change: 'Show the change',
  changeHow: 'Grow or shrink the bar to show the change.',
  grow: 'Grow the bar',
  shrink: 'Shrink the bar',
  notWhole: 'The change does not fit these parts exactly. Try another split.',
  start: 'Where it started',
} as const;

export const lessons: readonly [Change, Change, Change] = [
  {
    kind: 'percent',
    source: 'gcse-maths-h-r9-0102',
    prompt: 'A price of £45 is reduced by 20%. Work out the new price.',
    whole: 45,
    change: -20,
    unit: '£',
    ask: 'after',
    explanation: 'A 20% reduction leaves 80%. 0.8 × 45 = 36, so the new price is £36.',
  },
  {
    kind: 'percent',
    source: 'gcse-maths-h-r9-0106',
    prompt:
      'A plant grows from 20 cm tall to 27 cm tall. Work out the percentage increase in its height.',
    whole: 20,
    after: 27,
    unit: 'cm',
    ask: 'change',
    explanation:
      'The increase is 27 − 20 = 7 cm. As a percentage of the original: 7/20 × 100 = 35%.',
  },
  {
    kind: 'percent',
    source: 'gcse-maths-h-r9-0108',
    prompt:
      'After a 15% reduction, a jacket costs £68. The price before the reduction was £x. Work out x.',
    after: 68,
    change: -15,
    unit: '£',
    ask: 'whole',
    explanation:
      'After the reduction the jacket costs 85% of the original, so 0.85x = 68 and x = 68 ÷ 0.85 = 80. Check: 15% of £80 is £12, and 80 − 12 = 68.',
  },
];

export const money = (task: Change, n: number) =>
  task.unit === '£' ? '£' + n : n + ' ' + task.unit;
/** What the bar's 100% reads: the item's original amount, or "?" when that is the question. */
export const wholeLabel = (task: Change) =>
  task.whole === undefined ? '?' : money(task, task.whole);
/** The percentage one part stands for. */
export const partPercent = (parts: number) => 100 / parts;
/** Parts of the bar that make the item's percentage after the change (a fraction if none do). */
const partsAfter = (task: Change, parts: number) => (100 + task.change!) / partPercent(parts);

/**
 * A split is fair when each part is a whole percentage and the item's amount shares evenly
 * (the whole; or, while the whole is "?", the amount after the change between its own parts).
 * A fair split that cannot show the change as whole parts is not a mistake: it is 'change', and
 * the pupil is told so and splits again. Nothing here depends on the unknown whole.
 */
export function judgeSplit(task: Change, parts: number): 'ok' | 'unfair' | 'change' {
  if (100 % parts) return 'unfair';
  if (task.whole === undefined) {
    const after = partsAfter(task, parts);
    if (!Number.isInteger(after)) return 'change';
    return task.after! % after ? 'unfair' : 'ok';
  }
  if (task.whole % parts) return 'unfair';
  const moved =
    task.after !== undefined
      ? (task.after - task.whole) / (task.whole / parts)
      : task.change! / partPercent(parts);
  return Number.isInteger(moved) ? 'ok' : 'change';
}

/** With the whole known, the pupil values a part first; with it unknown, marks the change first. */
export const stagesOf = (task: Change) =>
  task.whole === undefined
    ? (['split', 'change', 'value'] as const)
    : (['split', 'value', 'change'] as const);

/** The largest value one part can take on the slider: an amount the item gives. */
export const valueMax = (task: Change) => task.whole ?? task.after!;
/** The most parts the change stage offers: half as many again as the split. */
export const changeMax = (_task: Change, parts: number) => Math.ceil(parts * 1.5);

/** One part's value is right when the counted parts come to the amount the item gives. */
export const judgeValue = (task: Change, parts: number, counted: number, value: number) =>
  task.whole !== undefined ? value * parts === task.whole : value * counted === task.after;

/** The changed bar is right when it shows the item's percentage, or its amount after. */
export function judgeChange(task: Change, parts: number, moved: number) {
  if (task.ask === 'change') return moved * (task.whole! / parts) === task.after;
  return moved * partPercent(parts) === 100 + task.change!;
}

/** "5 × £9 = £45": what the counted parts come to at the chosen value. */
export const valueText = (task: Change, counted: number, value: number) =>
  `${counted} × ${money(task, value)} = ${money(task, counted * value)}`;

/**
 * "4 parts: 80% = £36", or only the percentage while one part has no value yet. When the item
 * asks for the percentage change (0106), the line shows amounts only, so it never states a
 * percentage the pupil is looking for: "27 parts = 27 cm".
 */
const partsWord = (n: number) => n + (n === 1 ? ' part' : ' parts');
export function changeText(task: Change, parts: number, moved: number, value?: number) {
  if (task.ask === 'change') return `${partsWord(moved)} = ${money(task, moved * value!)}`;
  const said = `${partsWord(moved)}: ${moved * partPercent(parts)}%`;
  return value === undefined ? said : said + ' = ' + money(task, moved * value);
}

/** What a solved puzzle says: the pupil's own bar worked out, then the item's way, set apart. */
export function solvedText(task: Change, parts: number, moved: number, value: number) {
  const m = (n: number) => money(task, n);
  const one = m(value);
  let own: string;
  if (task.whole === undefined)
    own =
      `${moved} parts are ${m(task.after!)}, so one part is ${m(task.after!)} ÷ ${moved} = ${one}.` +
      ` 100% is ${parts} parts: ${parts} × ${one} = ${m(parts * value)}.`;
  else {
    own = `${parts} parts are ${m(task.whole)}, so one part is ${m(task.whole)} ÷ ${parts} = ${one}`;
    if (task.ask === 'change') {
      const past = moved - parts;
      const each = partPercent(parts);
      own +=
        `, and ${each}%. ${m(task.after!)} is ${moved} parts, ${past} parts past 100%:` +
        ` ${past} × ${each}% = ${past * each}%.`;
    } else own += `. The bar is now ${moved} parts: ${moved} × ${one} = ${m(moved * value)}.`;
  }
  return own + ' Another way: ' + task.explanation;
}
