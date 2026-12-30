/**
 * Starter puzzles that sort, spell, place or build (AP18). Each turns what the pupil did into an
 * answer to the item (an option's position, or text). None says which answer is right.
 */

/** Cards (the item's options) sorted into two places; one place holds the answer. */
export interface SortPuzzle {
  kind: 'sort';
  bins: readonly [string, string];
  answerBin: 0 | 1;
}
export const sorts: Record<string, SortPuzzle> = {
  'gcse-fr-vowels-nasals-0102': {
    kind: 'sort',
    bins: ['Same sound as “beau”', 'Different sound'],
    answerBin: 0,
  },
  'gcse-fr-vowels-nasals-0401': {
    kind: 'sort',
    bins: ['You say the last letter', 'The last letter is silent'],
    answerBin: 1,
  },
  'gcse-biology-1-1-1-0101': {
    kind: 'sort',
    bins: ['Genetic material in a nucleus', 'Genetic material not in a nucleus'],
    answerBin: 1,
  },
};
/** The only card in the answer's place, once every card is sorted. */
export function sortAnswer(
  { answerBin }: SortPuzzle,
  placed: readonly (number | null)[],
): number | null {
  const there = placed.flatMap((bin, card) => (bin === answerBin ? [card] : []));
  return placed.includes(null) || there.length !== 1 ? null : there[0]!;
}

/** Letter tiles for a gap in a word. */
export interface GapPuzzle {
  kind: 'gap';
  before: string;
  after: string;
  letters: number;
  tiles: readonly string[];
}
export const gaps: Record<string, GapPuzzle> = {
  'gcse-fr-vowels-nasals-0201': {
    kind: 'gap',
    before: 'J’',
    after: 'me le sport',
    letters: 2,
    tiles: ['a', 'e', 'i', 'o', 'u'],
  },
};
export const gapAnswer = ({ letters, tiles }: GapPuzzle, chosen: readonly number[]) =>
  chosen.length === letters ? chosen.map((at) => tiles[at]).join('') : null;

/** Each option placed on one shared scale; the furthest along is the answer. */
export interface PlacePuzzle {
  kind: 'place';
  unit: string;
  max: number;
}
export const places: Record<string, PlacePuzzle> = {
  'gcse-cs-ocr-1-2-3-a-0103': { kind: 'place', unit: 'MB', max: 10 },
};
export function placeAnswer(at: readonly (number | null)[]): number | null {
  if (at.includes(null)) return null;
  const top = Math.max(...(at as number[]));
  return at.filter((v) => v === top).length === 1 ? at.indexOf(top) : null;
}

/** A description built from one choice in each row; together they name one option. */
export interface BuildPuzzle {
  kind: 'build';
  rows: readonly {
    label: string;
    /** `says` is the option's own wording for the choice. */
    choices: readonly { label: string; says: string }[];
  }[];
}
export const builds: Record<string, BuildPuzzle> = {
  'gcse-chemistry-1-1-1-0101': {
    kind: 'build',
    rows: [
      {
        label: 'Charge of the nucleus',
        choices: [
          { label: 'Positive', says: 'a positive charge' },
          { label: 'Negative', says: 'a negative charge' },
        ],
      },
      {
        label: 'Its share of the atom’s mass',
        choices: [
          { label: 'Most of it', says: 'most of the atom’s mass' },
          { label: 'Very little of it', says: 'very little of the atom’s mass' },
        ],
      },
    ],
  },
};
export function buildAnswer(
  { rows }: BuildPuzzle,
  picks: readonly (number | null)[],
  options: readonly string[],
): number | null {
  if (picks.includes(null)) return null;
  const at = options.findIndex((o) => rows.every((r, i) => o.includes(r.choices[picks[i]!]!.says)));
  return at < 0 ? null : at;
}
