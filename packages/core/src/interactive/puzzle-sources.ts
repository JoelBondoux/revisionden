/**
 * Every item a puzzle shows unmarked, from every puzzle type's own data, so a new type or topic
 * cannot be missed. While puzzles are served (drafts on), none of these may come back as a
 * marked question, a warm-up or help after a miss, in any topic.
 */
import * as numberLine from './number-line';
import * as frequencyTree from './frequency-tree';
import * as barModel from './bar-model';
import * as linePlotter from './line-plotter';
import * as outcomeGrid from './outcome-grid';
import * as moveCards from './move-cards';
import * as factorGrid from './factor-grid';
import { BALANCE_SOURCES } from './balance';

export const puzzleSources = (): string[] => [
  ...new Set([
    ...numberLine.allSources(),
    ...frequencyTree.allSources(),
    ...barModel.allSources(),
    ...linePlotter.allSources(),
    ...outcomeGrid.allSources(),
    ...moveCards.allSources(),
    ...factorGrid.allSources(),
    ...BALANCE_SOURCES,
  ]),
];
