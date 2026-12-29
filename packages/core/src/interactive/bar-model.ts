/**
 * J18 bar model (AP4): a bar that stands for a total, split into equal parts and shared in a
 * ratio. Every number comes from the source item's prompt; the pupil's checks are worked out
 * here, so the web component only draws and calls these pure functions.
 */
import * as percent from './percent-bar';

export const topics = ['r5', 'n11', 'n12', 'r4', 'r9', 'p2'] as const;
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
  /**
   * 'fraction': the item asks what fraction of the whole a share is, so no value stage.
   * 'total': the item asks how many parts there are (R4 0110), so the split is the answer.
   */
  answer?: 'fraction' | 'total';
  /** The ratio, first share then second. */
  parts: readonly [number, number];
  /** Which share the item asks for. */
  ask: 0 | 1;
  unit: '' | '£';
  /** The item's own explanation, shown once the puzzle is solved. */
  explanation: string;
  /**
   * AP15 (P2): the bar is a number of trials, so a share is named by the bar itself ("1 part:
   * 20"), not as a first or second share, which means nothing for a dice, a coin or a bag.
   */
  trials?: true;
}

/**
 * AP7b two-bar grouping (R4): one bar per share, made of blocks, grouped into equal groups.
 * The groups on each bar make an equal ratio; the question asks for one of them.
 */
export interface Groups {
  kind: 'groups';
  source: string;
  prompt: string;
  /** The ratio, first bar then second, in blocks. */
  parts: readonly [number, number];
  /** 'simplest': group as far as both bars go. 'unit': make the first bar one group (1 : n). */
  goal: 'simplest' | 'unit';
  explanation: string;
}
/** AP8 (R9): a percentage bar, in `percent-bar.ts`. */
export type Change = percent.Change;
export type Task = Share | Groups | Change;
export const isGroups = (task: Task): task is Groups => 'kind' in task && task.kind === 'groups';
export const isPercent = (task: Task): task is Change => 'kind' in task && task.kind === 'percent';
export const isShare = (task: Task): task is Share => !('kind' in task);

/**
 * Interface text. It says what to do or what happened, never a mathematical fact: a test
 * rejects any digit, relation symbol or maths word here.
 */
export const ui = {
  r5: 'Share it out',
  n11: 'Parts of a whole',
  n12: 'Part of an amount',
  p2: 'What to expect',
  r4: 'Group it up',
  r9: percent.ui.r9,
  group: 'Group the bars',
  groupHow: 'Choose a group size that fits both bars.',
  shrink: 'Shrink the groups',
  grow: 'Grow the groups',
  bars: 'The two bars',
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
  p2Pick: 'Tap how many times you would expect.',
  notWhole: 'The amount does not fit these parts exactly. Try another split.',
  bar: 'The bar',
} as const;

type ShareTopic = Exclude<Topic, 'r4' | 'r9'>;
const shareLessons: Record<ShareTopic, readonly [Share, Share, Share]> = {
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
  // AP15: P2 expected outcomes. The bar is the number of trials, split into the item's equally
  // likely parts; the asked share is the outcome the item expects.
  p2: [
    {
      source: 'gcse-maths-h-p2-0101',
      trials: true,
      prompt: 'A fair dice is rolled 120 times. How many times would you expect it to land on 6?',
      total: 120,
      parts: [1, 5],
      ask: 0,
      unit: '',
      explanation: 'Each number has probability 1/6. Expected number of 6s = 1/6 × 120 = 20.',
    },
    {
      source: 'gcse-maths-h-p2-0103',
      trials: true,
      prompt: 'A fair coin is flipped 90 times. How many heads would you expect?',
      total: 90,
      parts: [1, 1],
      ask: 0,
      unit: '',
      explanation: 'P(heads) = 1/2, so the expected number of heads is 1/2 × 90 = 45.',
    },
    {
      source: 'gcse-maths-h-p2-0104',
      trials: true,
      prompt:
        'A bag has 3 red and 7 blue counters. A counter is taken at random and put back, 50 times. How many times would you expect a red counter?',
      total: 50,
      parts: [3, 7],
      ask: 0,
      unit: '',
      explanation: 'P(red) = 3/10. Expected number = 3/10 × 50 = 15.',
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
const r4: readonly [Share, Groups, Groups] = [
  {
    source: 'gcse-maths-h-r4-0110',
    prompt: 'How many parts are there in total in the ratio 2 : 7?',
    parts: [2, 7],
    ask: 0,
    unit: '',
    answer: 'total',
    explanation: 'Add the parts: 2 + 7 = 9.',
  },
  {
    kind: 'groups',
    source: 'gcse-maths-h-r4-0101',
    prompt: 'Write the ratio 12 : 18 in its simplest form.',
    parts: [12, 18],
    goal: 'simplest',
    explanation:
      'The highest common factor of 12 and 18 is 6. 12 ÷ 6 = 2 and 18 ÷ 6 = 3, so 12 : 18 = 2 : 3.',
  },
  {
    kind: 'groups',
    source: 'gcse-maths-h-r4-0111',
    prompt: 'The ratio 3 : 12 written as 1 : n. What is n?',
    parts: [3, 12],
    goal: 'unit',
    explanation: 'Divide both parts by 3: 3 : 12 = 1 : 4.',
  },
];
/** Three puzzles a topic: the share-bar topics, R4 (parts in all, then grouping), R9 (percentage). */
export const lessons = { ...shareLessons, r4, r9: percent.lessons };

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
 * 'ok': a split the question can use. 'unusable': a fair split (a whole number of each share's
 * parts) whose parts would not be whole amounts, like 4 parts of 90: not a miss, the pupil is told
 * so and splits again, as R9 does. 'unfair': anything else.
 */
export function splitVerdict(task: Share, parts: number): 'ok' | 'unusable' | 'unfair' {
  const k = scale(task, parts);
  if (!Number.isInteger(k) || k < 1) return 'unfair';
  // How many parts there are has one answer: the item's own count.
  if (task.answer === 'total') return k === 1 ? 'ok' : 'unfair';
  if (task.answer === 'fraction') return 'ok';
  const whole = task.known
    ? Number.isInteger(task.known.amount / (task.parts[task.known.share] * k))
    : Number.isInteger(task.total! / parts);
  return whole ? 'ok' : 'unusable';
}
/**
 * Any split the question can use is right: a whole number of the item's parts each, with every
 * part a whole number (so 1 : 3 may be split into 4 or 8, and 20 in 1 : 4 into 5 or 10).
 */
export const judgeSplit = (task: Share, parts: number) => splitVerdict(task, parts) === 'ok';
/** A share named by the bar itself: how many of the pupil's parts it is, and what they come to. */
export function countLabel(task: Share, share: 0 | 1, parts: number) {
  const n = task.parts[share] * scale(task, parts);
  return n + (n === 1 ? ' part: ' : ' parts: ') + money(task, shareValue(task, share));
}
/** The parts of the share the check counts: the whole bar, or the known share. */
const counted = (task: Share, parts: number) =>
  task.known ? task.parts[task.known.share] * scale(task, parts) : parts;
const target = (task: Share) => (task.known ? task.known.amount : task.total!);
export const judgeUnit = (task: Share, parts: number, value: number) =>
  value * counted(task, parts) === target(task);
/**
 * Right when the picked share is worth what the asked share is: either one when the ratio's two
 * parts are equal (P2 0103's coin, 45 and 45). Equal parts are equal values, at any split.
 */
export const judgeShare = (task: Share, share: 0 | 1) => task.parts[share] === task.parts[task.ask];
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

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/** The largest group the pupil can choose: the first bar's length. */
export const groupMax = (task: Groups) => task.parts[0];
/** A group size fits when it uses up both bars with nothing left over. */
export const groupsFit = (task: Groups, size: number) =>
  task.parts[0] % size === 0 && task.parts[1] % size === 0;
/** Right when it fits and gives the form asked for: simplest, or the first bar one group. */
export function judgeGroups(task: Groups, size: number) {
  if (!groupsFit(task, size)) return false;
  const [a, b] = [task.parts[0] / size, task.parts[1] / size];
  return task.goal === 'simplest' ? gcd(a, b) === 1 : a === 1;
}
const groupsWord = (n: number) => n + (n === 1 ? ' group' : ' groups');
/** What the pupil's groups make, worked out live: "12 is 2 groups and 18 is 3 groups, so ...". */
export function groupText(task: Groups, size: number) {
  const [a, b] = task.parts;
  const head = 'Groups of ' + size + ': ';
  if (!groupsFit(task, size))
    return (
      head +
      task.parts
        .filter((n) => n % size)
        .map((n) => n + ' leaves ' + (n % size) + ' over')
        .join(' and ') +
      '.'
    );
  const [x, y] = [a / size, b / size];
  return `${head}${a} is ${groupsWord(x)} and ${b} is ${groupsWord(y)}, so ${a} : ${b} = ${x} : ${y}.`;
}
/** Which group a block of a bar is in at this size, or "over" when it is left over. */
export function groupOfBlock(task: Groups, bar: 0 | 1, size: number, block: number) {
  const whole = task.parts[bar] - (task.parts[bar] % size);
  return block < whole ? Math.floor(block / size) : 'over';
}
/** Only one grouping is right, so a solved grouping puzzle shows the item's own explanation. */
export const groupSolvedText = (task: Groups) => task.explanation;
