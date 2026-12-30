/**
 * J18 frequency tree (AP17): a group split into two, then each part split into two again. The
 * pupil fills the boxes, picks the boxes the question chooses from, then writes the probability as a
 * fraction and simplifies it. Every number comes from the source item's prompt; the pupil's checks are worked out here, so the web component only
 * draws and calls these pure functions.
 */
export const topics = ['p9'] as const;
export type Topic = (typeof topics)[number];

/** The boxes, top down: the whole group, its two parts (a, b), then each part's own two. */
export const BOXES = ['whole', 'a', 'b', 'a1', 'a2', 'b1', 'b2'] as const;
export type Box = (typeof BOXES)[number];
/** The boxes with a split under them. */
export type Parent = 'whole' | 'a' | 'b';
export type Leaf = 'a1' | 'a2' | 'b1' | 'b2';
/** The boxes the pupil fills: every one but the whole group. */
export const FILL = ['a', 'b', 'a1', 'a2', 'b1', 'b2'] as const;
export type Fill = (typeof FILL)[number];
export type Counts = Readonly<Record<Fill, number>>;

/** One part of the group: its name, how many it holds, and how many are in its first box. */
interface Branch {
  name: string;
  count: number;
  first: number;
}
export interface Tree {
  source: string;
  /** The item's own prompt. */
  prompt: string;
  whole: { name: string; count: number };
  a: Branch;
  b: Branch;
  /** What each part is split into, first box then second. Names are written as in a sentence. */
  into: readonly [string, string];
  /** The boxes the question chooses from. */
  choose: readonly Leaf[];
  /** The one of those the question asks about: the top of the fraction. */
  ask: Leaf;
  /** The item's own explanation, shown once the puzzle is solved. */
  explanation: string;
}

/**
 * Interface text. It says what to do or what happened, never a mathematical fact: a test
 * rejects any digit, relation symbol or maths word here ("More" is the step button's name).
 */
export const ui = {
  p9: 'Split the group',
  tree: 'The tree',
  fill: 'Fill the tree',
  fillHow: 'Tap a box, then set its number.',
  // Says whom to tap without naming the group: finding it is what the step is for (owner, 29 Dec).
  pick: 'Who could be chosen?',
  pickHow: 'Tap every box of people who could be chosen.',
  write: 'Write the probability',
  writeHow: 'Set the top number and the bottom number.',
  simplify: 'Now write it in its simplest form.',
  notSimplest: 'Not the simplest form yet.',
  top: 'Top number',
  bottom: 'Bottom number',
  lookTop: 'Look at the top number: who does the question ask about?',
  lookBottom: 'Look at the bottom number: who could be chosen?',
  notSet: 'not set',
  soFar: 'So far:',
  fewer: 'Fewer',
  more: 'More',
  retry: 'Try again.',
  lookAgain: 'Look at this box again:',
  picked: 'Picked:',
  nonePicked: 'No box picked yet.',
} as const;

export const lessons: Record<Topic, readonly [Tree, Tree, Tree]> = {
  p9: [
    {
      source: 'gcse-maths-h-p9-0101',
      prompt:
        'A club has 20 boys and 30 girls. 12 of the boys and 9 of the girls play chess. A chess player is chosen at random. Work out the probability that they are a girl. Give your answer as a fraction in its simplest form.',
      whole: { name: 'the club', count: 50 },
      a: { name: 'boys', count: 20, first: 12 },
      b: { name: 'girls', count: 30, first: 9 },
      into: ['chess', 'no chess'],
      choose: ['a1', 'b1'],
      ask: 'b1',
      explanation: 'There are 12 + 9 = 21 chess players, and 9 are girls: 9/21 = 3/7.',
    },
    {
      source: 'gcse-maths-h-p9-0116',
      prompt:
        'In a survey, 30 adults and 20 children were asked a question. 18 adults and 15 children said yes. A child is chosen at random. Work out the probability that they said yes. Give your answer as a fraction in its simplest form.',
      whole: { name: 'everyone asked', count: 50 },
      a: { name: 'adults', count: 30, first: 18 },
      b: { name: 'children', count: 20, first: 15 },
      into: ['said yes', 'did not say yes'],
      choose: ['b1', 'b2'],
      ask: 'b1',
      explanation:
        'Given it is a child, look only at the 20 children: 15 said yes, so 15/20 = 3/4.',
    },
    {
      source: 'gcse-maths-h-p9-0117',
      prompt:
        'Of 50 students, 30 study French, 25 study Spanish and 10 study both. A student who studies Spanish is chosen at random. Work out the probability that they also study French. Give your answer as a fraction in its simplest form.',
      whole: { name: 'the students', count: 50 },
      a: { name: 'French', count: 30, first: 10 },
      b: { name: 'no French', count: 20, first: 15 },
      into: ['Spanish', 'no Spanish'],
      choose: ['a1', 'b1'],
      ask: 'a1',
      explanation:
        'Given they study Spanish, look only at the 25 Spanish students. 10 of them also study French: 10/25 = 2/5.',
    },
  ],
};

/** The frequency-tree topic behind a GCSE Maths Higher topic id, if it has one. */
export const treeTopicOf = (topicId: string): Topic | undefined =>
  topics.find((t) => topicId === 'gcse-maths-h-' + t);
/** The items a topic's trees show unmarked, so they never come back as marked questions. */
export function shownSources(topicId: string): string[] {
  const topic = treeTopicOf(topicId);
  return topic ? lessons[topic].map((task) => task.source) : [];
}
export const allSources = (): string[] =>
  topics.flatMap((t) => lessons[t].map((task) => task.source));

const CHILDREN = { whole: ['a', 'b'], a: ['a1', 'a2'], b: ['b1', 'b2'] } as const;
const PARENTS = ['whole', 'a', 'b'] as const;
export const parentOf = (box: Fill): Parent =>
  box === 'a' || box === 'b' ? 'whole' : box.startsWith('a') ? 'a' : 'b';

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** A box's own words, as written in a sentence. */
function words(task: Tree, box: Box): string {
  if (box === 'whole' || box === 'a' || box === 'b') return task[box].name;
  return task.into[box.endsWith('1') ? 0 : 1];
}
/** What a box reads on the tree: "No chess". */
export const labelOf = (task: Tree, box: Box) => capital(words(task, box));
/** A box named with its branch: "Girls, no chess". */
export const nameOf = (task: Tree, box: Box) =>
  box === 'whole' || parentOf(box) === 'whole'
    ? labelOf(task, box)
    : labelOf(task, parentOf(box)) + ', ' + words(task, box);

/** What the item puts in a box. */
export function target(task: Tree, box: Fill): number {
  if (box === 'a' || box === 'b') return task[box].count;
  const { count, first } = task[parentOf(box) as 'a' | 'b'];
  return box.endsWith('1') ? first : count - first;
}

export const empty: Counts = { a: 0, b: 0, a1: 0, a2: 0, b1: 0, b2: 0 };
/** A box can hold anything from nobody to the whole group. */
export const setCount = (task: Tree, counts: Counts, box: Fill, n: number): Counts => ({
  ...counts,
  [box]: Math.min(task.whole.count, Math.max(0, n)),
});

const sumOf = (counts: Counts, parent: Parent) =>
  CHILDREN[parent].reduce((sum, box) => sum + counts[box], 0);
/** What a split comes to, worked out live: "9 + 18 = 27". */
export const sumText = (counts: Counts, parent: Parent) =>
  CHILDREN[parent].map((box) => counts[box]).join(' + ') + ' = ' + sumOf(counts, parent);
/** A box and its split, said without judging either: "Girls, no chess: 18. 9 + 18 = 27." */
export const boxText = (task: Tree, counts: Counts, box: Fill) =>
  `${nameOf(task, box)}: ${counts[box]}. ${sumText(counts, parentOf(box))}.`;

/**
 * What is wrong with a filled tree, or nothing when it is the item's. First, from the top down, a
 * split that does not come to the box above it; then, when every split fits, the first box whose
 * number is not the question's.
 */
export function problemIn(task: Tree, counts: Counts): string | undefined {
  for (const parent of PARENTS) {
    const holds = parent === 'whole' ? task.whole.count : counts[parent];
    if (sumOf(counts, parent) === holds) continue;
    const [first, second] = CHILDREN[parent];
    const pair = capital(words(task, first) + ' and ' + words(task, second));
    return `${labelOf(task, parent)}: ${holds}. ${pair}: ${sumText(counts, parent)}.`;
  }
  const off = FILL.find((box) => counts[box] !== target(task, box));
  return off && `${ui.lookAgain} ${nameOf(task, off)}.`;
}

/** The lowest boxes a box stands for: "Girls" is both of its own boxes. */
function leavesOf(box: Box): readonly Leaf[] {
  if (box === 'whole') return [...CHILDREN.a, ...CHILDREN.b];
  return box === 'a' || box === 'b' ? CHILDREN[box] : [box];
}
/**
 * Right when the picked boxes cover exactly the group the question chooses from, however it is
 * picked: "Children" is as right as both of the children's boxes.
 */
export function judgePick(task: Tree, picked: readonly Box[]) {
  const covered = new Set(picked.flatMap(leavesOf));
  return covered.size === task.choose.length && task.choose.every((box) => covered.has(box));
}
/** What is picked, by name and in the tree's order; never whether it is right. */
export function pickedText(task: Tree, picked: readonly Box[]) {
  if (!picked.length) return ui.nonePicked;
  const names = BOXES.filter((box) => picked.includes(box)).map((box) => nameOf(task, box));
  return `${ui.picked} ${names.join('; ')}.`;
}

/** The probability the pupil writes. A number that is not set yet is 0. */
export interface Fraction {
  top: number;
  bottom: number;
}
export const noFraction: Fraction = { top: 0, bottom: 0 };
export const fractionText = ({ top, bottom }: Fraction) => `${top || '?'}/${bottom || '?'}`;

const gcd = (a: number, b: number): number => (b ? gcd(b, a % b) : a);
/**
 * 'simplest': the finished answer. 'right': equal to it, in any other form. Otherwise which number
 * to look at again: 'top' when the bottom is already the group chosen from (or the finished
 * answer's), or else 'bottom'.
 */
export function judgeFraction(task: Tree, { top, bottom }: Fraction) {
  const asked = target(task, task.ask);
  const from = task.choose.reduce((sum, box) => sum + target(task, box), 0);
  if (bottom > 0 && top * from === asked * bottom)
    return gcd(top, bottom) === 1 ? 'simplest' : 'right';
  return bottom === from || bottom === from / gcd(asked, from) ? 'top' : 'bottom';
}
/** What Pip says about a fraction that is not finished, given the right one written before it. */
export function fractionProblem(task: Tree, now: Fraction, before?: Fraction): string {
  const verdict = judgeFraction(task, now);
  if (verdict === 'right')
    return before ? ui.notSimplest : `${fractionText(now)} is right. ${ui.simplify}`;
  if (before) return `${ui.retry} ${fractionText(now)} is not the same as ${fractionText(before)}.`;
  return `${ui.retry} ${verdict === 'top' ? ui.lookTop : ui.lookBottom}`;
}
