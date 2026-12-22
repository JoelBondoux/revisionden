/**
 * J18 bar model (AP4): a bar that stands for a total, split into equal parts and shared in a
 * ratio. Every number comes from the source item's prompt; the pupil's checks are worked out
 * here, so the web component only draws and calls these pure functions.
 */
export const topics = ['r5'] as const;
export type Topic = (typeof topics)[number];
export const MAX_PARTS = 10;

export interface Share {
  source: string;
  /** The item's own prompt (or flashcard front). */
  prompt: string;
  total: number;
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
export const money = (task: Share, n: number) => task.unit + n;
export const judgeSplit = (task: Share, parts: number) => parts === count(task);
export const judgeUnit = (task: Share, value: number) => value * count(task) === task.total;
export const judgeShare = (task: Share, share: 0 | 1) => share === task.ask;
export const shareValue = (task: Share, share: 0 | 1) =>
  (task.parts[share] * task.total) / count(task);
/** What the parts come to at the chosen value, e.g. "5 × £11 = £55". */
export function unitCheck(task: Share, parts: number, value: number) {
  return parts + ' × ' + money(task, value) + ' = ' + money(task, parts * value);
}
