/**
 * J18 outcome grid (AP16): every outcome of two things happening (two dice, a coin and a dice),
 * drawn as a grid. The pupil marks the ones the question asks for. The row and column values and
 * the event come from the source item; what each outcome shows is worked out here, so the web
 * component only draws and calls these pure functions.
 */
export const topics = ['p7'] as const;
export type Topic = (typeof topics)[number];

interface Side {
  /** Short name in the grid's corner, e.g. "1st" or "Coin". */
  name: string;
  values: readonly string[];
}
export interface Grid {
  source: string;
  /** The item's own prompt. */
  prompt: string;
  /** Down the side (rows), then across the top (columns). */
  down: Side;
  across: Side;
  /** What an outcome shows: the two scores added, multiplied, or both side by side ("H2"). */
  shows: 'sum' | 'product' | 'pair';
  /** The outcomes the item asks for, as it words the event. */
  asks: (down: string, across: string) => boolean;
  /** The item's own explanation, shown once the puzzle is solved. */
  explanation: string;
}

/**
 * Interface text. It says what to do, never a mathematical fact: a test rejects any digit,
 * relation symbol or maths word here.
 */
export const ui = {
  p7: 'Pick the outcomes',
  how: 'Tap every outcome the question asks for.',
  grid: 'The outcomes',
  retry: 'Try again.',
} as const;

const upTo = (n: number) => Array.from({ length: n }, (_, i) => String(i + 1));
const first = (n: number): Side => ({ name: '1st', values: upTo(n) });
const second = (n: number): Side => ({ name: '2nd', values: upTo(n) });

export const lessons: Record<Topic, readonly [Grid, Grid, Grid]> = {
  p7: [
    {
      source: 'gcse-maths-h-p7-0101',
      prompt:
        'Two fair dice are rolled and the scores are added. Work out the probability of a total of 7. Give your answer as a fraction in its simplest form.',
      down: first(6),
      across: second(6),
      shows: 'sum',
      asks: (a, b) => Number(a) + Number(b) === 7,
      explanation:
        'Of the 36 equally likely pairs, 6 give 7: (1,6), (2,5), (3,4), (4,3), (5,2), (6,1). 6/36 = 1/6.',
    },
    {
      source: 'gcse-maths-h-p7-0105',
      prompt:
        'A fair coin is flipped and a fair dice is rolled. Work out the probability of getting heads and an even number. Give your answer as a fraction in its simplest form.',
      down: { name: 'Coin', values: ['heads', 'tails'] },
      across: { name: 'Dice', values: upTo(6) },
      shows: 'pair',
      asks: (coin, dice) => coin === 'heads' && Number(dice) % 2 === 0,
      explanation: 'There are 2 × 6 = 12 outcomes. Heads with 2, 4 or 6 is 3 of them: 3/12 = 1/4.',
    },
    {
      source: 'gcse-maths-h-p7-0106',
      prompt:
        'Two fair spinners are each numbered 1 to 4. They are spun and the numbers are multiplied. Work out the probability that the product is 4. Give your answer as a fraction.',
      down: first(4),
      across: second(4),
      shows: 'product',
      asks: (a, b) => Number(a) * Number(b) === 4,
      explanation:
        'There are 4 × 4 = 16 outcomes. A product of 4 comes from (1,4), (2,2) and (4,1): 3/16.',
    },
  ],
};

/** The outcome-grid topic behind a GCSE Maths Higher topic id, if it has one. */
export const gridTopicOf = (topicId: string): Topic | undefined =>
  topics.find((t) => topicId === 'gcse-maths-h-' + t);
/** Every item an outcome grid shows unmarked, so none comes back as a marked question. */
export const allSources = (): string[] =>
  topics.flatMap((t) => lessons[t].map((task) => task.source));

/** A row or column heading: a number as it is, a word by its first letter ("H" for heads). */
export const heading = (value: string) =>
  /^\d+$/.test(value) ? value : value.charAt(0).toUpperCase();

export interface Outcome {
  /** What the cell shows. */
  label: string;
  /** What a screen reader says: the cell's label, then the two things that made it. */
  name: string;
  fits: boolean;
}
/** Every outcome, row by row. */
export function outcomes({ down, across, shows, asks }: Grid): Outcome[] {
  return down.values.flatMap((a) =>
    across.values.map((b) => {
      const label =
        shows === 'pair'
          ? heading(a) + heading(b)
          : String(shows === 'sum' ? Number(a) + Number(b) : Number(a) * Number(b));
      const name = `${label}: ${down.name} ${a}, ${across.name} ${b}`;
      return { label, name, fits: asks(a, b) };
    }),
  );
}

export type Marks = ReadonlySet<number>;
/** Marks an outcome, or unmarks it if it is marked already. */
export function toggle(marks: Marks, index: number): Marks {
  const next = new Set(marks);
  if (!next.delete(index)) next.add(index);
  return next;
}
/** Right when every outcome the question asks for is marked, and no other. */
export const judge = (task: Grid, marks: Marks) =>
  outcomes(task).every((outcome, i) => outcome.fits === marks.has(i));
/** Pip's line as the pupil marks: only a count, never whether the marks are right. */
export const markedText = (task: Grid, count: number) =>
  `You have marked ${count} of the ${outcomes(task).length} outcomes.`;

/** Where a key moves the focus from an outcome (it stops at the edges), or nothing for other keys. */
export function move(task: Grid, from: number, key: string): number | undefined {
  const wide = task.across.values.length;
  const column = from % wide;
  switch (key) {
    case 'ArrowLeft':
      return column > 0 ? from - 1 : from;
    case 'ArrowRight':
      return column < wide - 1 ? from + 1 : from;
    case 'ArrowUp':
      return from >= wide ? from - wide : from;
    case 'ArrowDown':
      return from + wide < wide * task.down.values.length ? from + wide : from;
    case 'Home':
      return from - column;
    case 'End':
      return from - column + wide - 1;
    default:
      return undefined;
  }
}
