/**
 * Starter puzzles (AP18): the first questions of each subject's first topic, answered by doing
 * something instead of typing or picking. The question stays the item's own and is marked by the
 * API as usual, so no puzzle holds a right answer (this file ships to the browser).
 * Served only with the API's STARTER_PUZZLES switch, which is off until the owner decides.
 */
import { schedules, squares, type SchedulePuzzle, type SquarePuzzle } from './alevel';
import { steps, type StepsPuzzle } from './steps';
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

/** Within a topic, the order a lesson opens with. */
export const starterIds: readonly string[] = [
  'alevel-maths-b1-0101',
  'alevel-maths-b1-0102',
  'alevel-maths-b1-0103',
  'alevel-fm-b1-0005',
  'alevel-fm-b1-0001',
  'alevel-fm-b1-0002',
  'alevel-cs-ocr-1-2-1-d-t-fcfs-finish-01',
  'alevel-cs-ocr-1-2-1-d-t-sjf-order-01',
  'alevel-cs-ocr-1-2-1-d-t-round-robin-finish-01',
  'gcse-biology-1-1-1-0101',
  'gcse-chemistry-1-1-1-0101',
  'gcse-chemistry-1-1-1-0102',
  'gcse-physics-1-1-1-t-gpe-find-gravitational-potential-energy-01',
  'gcse-physics-1-1-1-t-gpe-find-gravitational-field-strength-01',
  'gcse-physics-1-1-1-t-kinetic-energy-find-kinetic-energy-01',
  'gcse-cs-ocr-1-2-3-a-0101',
  'gcse-cs-ocr-1-2-3-a-0102',
  'gcse-cs-ocr-1-2-3-a-0103',
  'gcse-fr-vowels-nasals-0102',
  'gcse-fr-vowels-nasals-0201',
  'gcse-fr-vowels-nasals-0401',
];

export const starterPuzzleOf = (contentId: string | null | undefined): StarterPuzzle | undefined =>
  contentId ? all.get(contentId) : undefined;

/** A lesson's starters first, in their own order, then everything else as it was. */
export function startersFirst<T>(rows: readonly T[], idOf: (row: T) => string | null): T[] {
  const at = (row: T) => starterIds.indexOf(idOf(row) ?? '');
  return [
    ...rows.filter((r) => at(r) >= 0).sort((a, b) => at(a) - at(b)),
    ...rows.filter((r) => at(r) < 0),
  ];
}
