/**
 * Every item a puzzle shows unmarked, from every puzzle type's own data, so a new type or topic
 * cannot be missed. While puzzles are served (drafts on), none of these may come back as a
 * marked question, a warm-up or help after a miss, in any topic.
 */
import * as numberLine from './number-line';
import * as barModel from './bar-model';
import * as linePlotter from './line-plotter';
import * as moveCards from './move-cards';
import * as factorGrid from './factor-grid';
import { BALANCE_SOURCES } from './balance';

const BALANCE_TOPIC = 'gcse-maths-h-a17';

export const puzzleSources = (): string[] => [
  ...new Set([
    ...numberLine.allSources(),
    ...barModel.allSources(),
    ...linePlotter.allSources(),
    ...moveCards.allSources(),
    ...factorGrid.allSources(),
    ...BALANCE_SOURCES,
  ]),
];

/** Every topic with a puzzle. */
export const puzzleTopics = (): string[] => [
  ...new Set([
    ...[numberLine.topics, barModel.topics, linePlotter.topics, moveCards.topics].flatMap((list) =>
      list.map((t) => 'gcse-maths-h-' + t),
    ),
    factorGrid.TOPIC,
    BALANCE_TOPIC,
  ]),
];
