/**
 * Starter puzzles (AP18): the first questions of each subject's first topic (and a few more like
 * them in the same topics), answered by doing something instead of typing or picking. The question
 * stays the item's own and is marked by the API as usual, so no puzzle holds a right answer (this
 * file ships to the browser).
 * Served only with the API's STARTER_PUZZLES switch, which is off until the owner decides.
 */
import { schedules, squares, type SchedulePuzzle, type SquarePuzzle } from './alevel';
import { steps, valueText, type StepsPuzzle } from './steps';
import {
  builds,
  gaps,
  places,
  sorts,
  type BuildPuzzle,
  type GapPuzzle,
  type PlacePuzzle,
  type SortPuzzle,
} from './words';

export * from './alevel';
export * from './steps';
export * from './words';

export type StarterPuzzle =
  StepsPuzzle | SortPuzzle | GapPuzzle | PlacePuzzle | BuildPuzzle | SchedulePuzzle | SquarePuzzle;

const all = new Map<string, StarterPuzzle>(
  [steps, sorts, gaps, places, builds, schedules, squares].flatMap((group) =>
    Object.entries<StarterPuzzle>(group),
  ),
);

export const starterIds: readonly string[] = [...all.keys()];

export const starterPuzzleOf = (contentId: string | null | undefined): StarterPuzzle | undefined =>
  contentId ? all.get(contentId) : undefined;

/** The instruction a puzzle shows. */
export function howTo(puzzle: StarterPuzzle): string {
  switch (puzzle.kind) {
    case 'steps':
      return 'Choose the steps, in order. Each one changes the number.';
    case 'sort':
      return 'Sort every card.';
    case 'gap':
      return 'Tap the letters that fill the gap, in order.';
    case 'place':
      return `Slide each amount to its size in ${puzzle.unit}. The furthest along is your answer.`;
    case 'build':
      return 'Build the nucleus: choose one from each row.';
    case 'schedule':
      return `Choose which process runs next.${
        puzzle.quantum ? ` Each turn lasts up to ${puzzle.quantum} units.` : ''
      }`;
    case 'square':
      return puzzle.known
        ? 'Use the first two sliders to make the other factor, so that it all multiplies out to match the question. Then set the roots.'
        : 'Use the first two sliders to make a square that matches the question. Then set the roots.';
  }
}

/** What read aloud says for the puzzle, after the question: what to do, then the choices. */
export function starterSpeech(puzzle: StarterPuzzle): string {
  const how = howTo(puzzle);
  switch (puzzle.kind) {
    case 'steps': {
      const from = `${puzzle.startLabel ?? 'Start'}: ${valueText(puzzle.start, puzzle.fraction)}.`;
      return `${how} ${from} Steps: ${puzzle.cards.map((c) => c.label).join('; ')}.`;
    }
    case 'sort':
      return `${how} Groups: ${puzzle.bins.join('; ')}.`;
    case 'gap':
      return `${how} Letters: ${puzzle.tiles.join(', ')}.`;
    case 'build':
      return `${how} ${puzzle.rows
        .map((r) => `${r.label}: ${r.choices.map((c) => c.label).join(', or ')}.`)
        .join(' ')}`;
    default:
      return how;
  }
}
