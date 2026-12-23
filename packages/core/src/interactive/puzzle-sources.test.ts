import { it, expect } from 'vitest';
import * as sources from './puzzle-sources';
import * as numberLine from './number-line';
import * as barModel from './bar-model';
import * as linePlotter from './line-plotter';
import * as moveCards from './move-cards';
import * as factorGrid from './factor-grid';
import { BALANCE_SOURCES } from './balance';

// One list of every item a puzzle shows unmarked, so no route serves one as a marked question.
it('lists every source of every puzzle type, from the puzzle data itself', () => {
  const all = new Set(sources.puzzleSources());
  const families = [
    [numberLine, numberLine.topics],
    [barModel, barModel.topics],
    [linePlotter, linePlotter.topics],
    [moveCards, moveCards.topics],
  ] as const;
  for (const [family, topics] of families)
    for (const topic of topics)
      for (const id of family.shownSources('gcse-maths-h-' + topic)) expect(all).toContain(id);
  for (const id of factorGrid.allSources()) expect(all).toContain(id);
  for (const id of BALANCE_SOURCES) expect(all).toContain(id);
  // Every topic with a puzzle is covered: each has three sources here.
  const topics = [
    ...families.flatMap(([, list]) => list.map((t) => 'gcse-maths-h-' + t)),
    factorGrid.TOPIC,
    'gcse-maths-h-a17',
  ];
  for (const topic of topics)
    expect([...all].filter((id) => id.startsWith(topic + '-')).length, topic).toBeGreaterThan(0);
  expect(sources.puzzleTopics().sort()).toEqual([...new Set(topics)].sort());
  // Nothing else: every listed id belongs to a puzzle topic.
  for (const id of all)
    expect(
      topics.some((t) => id.startsWith(t + '-')),
      id,
    ).toBe(true);
});
