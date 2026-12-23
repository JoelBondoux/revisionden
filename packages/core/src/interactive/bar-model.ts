/**
 * J18 bar model (AP4): a bar that stands for a total, split into equal parts and shared in a
 * ratio. Every number comes from the source item's prompt; the pupil's checks are worked out
 * here, so the web component only draws and calls these pure functions.
 */
export const topics = ['r5', 'n11', 'n12'] as const;
export type Topic = (typeof topics)[number];
export const MAX_PARTS = 10;

export interface Share {
  source: string;
  /** The item's own prompt (or flashcard front). */
  prompt: string;
  /** The whole the bar stands for, when the item gives it. */
  total?: number;
  /** When the item gives one share's amount instead of the whole (N11 0005). */
  known?: { share: 0 | 1; amount: number };
  /** 'fraction': the item asks what fraction of the whole a share is, so no value stage. */
  answer?: 'fraction';
  /** The ratio, first share then second. */
  parts: readonly [number, number];
  /** Which share the item asks for. */
  ask: 0 | 1;
  unit: '' | '£';
  /** The item's own explanation, shown once the puzzle is solved. */
  explanation: string;
}

/**
 * Interface text. It says what to do or what happened, never a mathematical fact: a test
 * rejects any digit, relation symbol or maths word here.
 */
export const ui = {
  r5: 'Share it out',
  n11: 'Parts of a whole',
  n12: 'Part of an amount',
  split: 'Split the bar',
  splitHow: 'Choose how many parts the bar needs.',
  value: 'One part',
  valueHow: 'Choose what one part is worth.',
  pick: 'Pick the share',
  pickHow: 'Tap the share the question asks for.',
  first: 'First share',
  second: 'Second share',
  fewer: 'Remove a part',
  moreParts: 'Another part',
  lower: 'Lower',
  higher: 'Higher',
  retry: 'Try again.',
  bar: 'The bar',
} as const;

type Sequence = readonly [Share, Share, Share];
export const lessons: Record<Topic, Sequence> = {
  r5: [
    {
      source: 'gcse-maths-h-r5-0111',
      prompt: 'Share 20 in the ratio 1 : 4. What is the smaller share?',
      total: 20,
      parts: [1, 4],
      ask: 0,
      unit: '',
      explanation: 'There are 5 parts, so one part is 20 ÷ 5 = 4.',
    },
    {
      source: 'gcse-maths-h-r5-0112',
      prompt: 'Share 30 in the ratio 1 : 2. What is the larger share?',
      total: 30,
      parts: [1, 2],
      ask: 1,
      unit: '',
      explanation:
        'There are 3 parts, so one part is 30 ÷ 3 = 10. The larger share is 2 parts: 20.',
    },
    {
      source: 'gcse-maths-h-r5-0101',
      prompt: 'Share £60 in the ratio 2 : 3. How much is the larger share?',
      total: 60,
      parts: [2, 3],
      ask: 1,
      unit: '£',
      explanation:
        'There are 2 + 3 = 5 parts. One part is £60 ÷ 5 = £12. The larger share is 3 parts: 3 × £12 = £36.',
    },
  ],
  n11: [
    {
      source: 'gcse-maths-h-n11-0007',
      prompt: 'In the ratio 1 : 3, what fraction of the whole is the first part?',
      parts: [1, 3],
      ask: 0,
      unit: '',
      answer: 'fraction',
      explanation:
        'The whole is 1 + 3 = 4 parts. The first part is 1 of them, so it is 1/4 of the whole.',
    },
    {
      source: 'gcse-maths-h-n11-0001',
      prompt:
        'Red and blue counters are in a bag in the ratio 3 : 5. What fraction of the counters are red?',
      parts: [3, 5],
      ask: 0,
      unit: '',
      answer: 'fraction',
      explanation:
        'Add the parts of the ratio to find the total: 3 + 5 = 8. Red is 3 of those 8 parts, so 3/8 of the counters are red.',
    },
    {
      source: 'gcse-maths-h-n11-0005',
      prompt:
        'In a bag, 3/7 of the sweets are mints and the rest are toffees. There are 24 toffees. How many mints are there?',
      parts: [3, 4],
      known: { share: 1, amount: 24 },
      ask: 0,
      unit: '',
      explanation:
        'If 3/7 are mints, then 4/7 are toffees. 4/7 is 24 sweets, so 1/7 is 24 ÷ 4 = 6. Mints are 3/7, so 3 × 6 = 18 mints.',
    },
  ],
  n12: [
    {
      source: 'gcse-maths-h-n12-0008',
      prompt: '1/4 of 36',
      total: 36,
      parts: [1, 3],
      ask: 0,
      unit: '',
      explanation: 'To find a quarter, divide by 4: 36 ÷ 4 = 9.',
    },
    {
      source: 'gcse-maths-h-n12-0001',
      prompt: 'Work out 3/8 of 96',
      total: 96,
      parts: [3, 5],
      ask: 0,
      unit: '',
      explanation: 'Find 1/8 first: 96 ÷ 8 = 12. Then 3/8 is three times that: 3 × 12 = 36.',
    },
    {
      source: 'gcse-maths-h-n12-0007',
      prompt: '25% of 80',
      total: 80,
      parts: [1, 3],
      ask: 0,
      unit: '',
      explanation: '25% is a quarter. 80 ÷ 4 = 20.',
    },
  ],
};

/** The bar-model topic behind a GCSE Maths Higher topic id, if it has one. */
export const barTopicOf = (topicId: string): Topic | undefined =>
  topics.find((t) => topicId === 'gcse-maths-h-' + t);
/** The items a topic's bar model shows unmarked, so they never come back as marked help. */
export function shownSources(topicId: string): string[] {
  const topic = barTopicOf(topicId);
  return topic ? lessons[topic].map((task) => task.source) : [];
}

/**
 * Every bar-model source. Help after a miss can come from any topic in the subject (a
 * confidence question), so none of these may come back as marked help while drafts are served.
 */
export const allSources = (): string[] =>
  topics.flatMap((t) => lessons[t].map((task) => task.source));

const count = (task: Share) => task.parts[0] + task.parts[1];
/** How many of the pupil's parts make one of the item's: 2 when 1 : 3 is split into 8. */
const scale = (task: Share, parts: number) => parts / count(task);
export const money = (task: Share, n: number) => task.unit + n;
/** What the bar's whole reads: the item's whole, or "?" when it gives one share instead. */
export const wholeLabel = (task: Share) =>
  task.total === undefined ? '?' : money(task, task.total);
/**
 * Any split the question can use is right: a whole number of the item's parts each, with every
 * part a whole number (so 1 : 3 may be split into 4 or 8, and 20 in 1 : 4 into 5 or 10).
 */
export function judgeSplit(task: Share, parts: number) {
  const k = scale(task, parts);
  if (!Number.isInteger(k) || k < 1) return false;
  if (task.answer === 'fraction') return true;
  if (task.known) return Number.isInteger(task.known.amount / (task.parts[task.known.share] * k));
  return Number.isInteger(task.total! / parts);
}
/** The parts of the share the check counts: the whole bar, or the known share. */
const counted = (task: Share, parts: number) =>
  task.known ? task.parts[task.known.share] * scale(task, parts) : parts;
const target = (task: Share) => (task.known ? task.known.amount : task.total!);
export const judgeUnit = (task: Share, parts: number, value: number) =>
  value * counted(task, parts) === target(task);
export const judgeShare = (task: Share, share: 0 | 1) => share === task.ask;
export function shareValue(task: Share, share: 0 | 1) {
  if (task.known) return (task.parts[share] * task.known.amount) / task.parts[task.known.share];
  return (task.parts[share] * task.total!) / count(task);
}
/** A share as a fraction of the pupil's own split, e.g. "2/8" for 1 : 3 in eight parts. */
export const fractionOf = (task: Share, share: 0 | 1, parts: number) =>
  task.parts[share] * scale(task, parts) + '/' + parts;
/** What the counted parts come to at the chosen value, e.g. "5 × £11 = £55" or "4 × 6 = 24". */
export function unitCheck(task: Share, parts: number, value: number) {
  const n = counted(task, parts);
  return n + ' × ' + money(task, value) + ' = ' + money(task, n * value);
}
/** Which share a part of the bar belongs to at the pupil's split ("none" before a usable split). */
export function shareOfCell(task: Share, parts: number, cell: number) {
  if (!judgeSplit(task, parts)) return 'none';
  return cell < task.parts[0] * scale(task, parts) ? 'first' : 'second';
}
/** The largest value one part can take on the slider: the whole, or the known share. */
export const valueMax = (task: Share) => (task.known ? task.known.amount : task.total!);
/** Two fractions written as "a/b" are equal when a × d = c × b (so 9/24 = 3/8). */
export function equalFractions(a: string, b: string) {
  const [p, q] = a.split('/').map(Number);
  const [r, s] = b.split('/').map(Number);
  return p! * s! === r! * q! && q !== 0 && s !== 0;
}
/**
 * A fraction answer is right when the picked share, as a fraction of the pupil's own split, is
 * equal to the item's: every equal form counts, never only the simplest.
 */
export const judgeFraction = (task: Share, share: 0 | 1, parts: number) =>
  equalFractions(
    fractionOf(task, share, parts),
    fractionOf(task, task.ask, task.parts[0] + task.parts[1]),
  );
/**
 * What a solved puzzle says. On the item's own bar it is the item's explanation, word for word.
 * On a finer split it is the pupil's own bar worked out (live arithmetic, no other maths), then
 * the item's explanation, set apart as "Another way:" (Codex on #1097).
 */
export function solvedText(task: Share, parts: number, value?: number) {
  if (parts === count(task)) return task.explanation;
  const asked = task.parts[task.ask] * scale(task, parts);
  let own: string;
  if (task.answer === 'fraction')
    own = `There are ${parts} parts and the share is ${asked} of them: ${asked}/${parts}.`;
  else {
    const one = money(task, value!);
    const counted = task.known ? task.parts[task.known.share] * scale(task, parts) : parts;
    own = task.known
      ? `${counted} parts are ${money(task, task.known.amount)}, so one part is ${money(task, task.known.amount)} ÷ ${counted} = ${one}.`
      : `There are ${parts} parts, so one part is ${money(task, task.total!)} ÷ ${parts} = ${one}.`;
    own += ` The share is ${asked} parts: ${asked} × ${one} = ${money(task, asked * value!)}.`;
  }
  return own + ' Another way: ' + task.explanation;
}
