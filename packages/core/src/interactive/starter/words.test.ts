import { describe, expect, it } from 'vitest';
import { bankItem, isRight } from './bank.test-helper';
import {
  buildAnswer,
  builds,
  gapAnswer,
  gaps,
  placeAnswer,
  places,
  sortAnswer,
  sorts,
} from './words';

const options = (id: string) => bankItem(id).options!;

describe('sorting cards', () => {
  // Every card's bin, worked out from the item's explanation.
  const RIGHT: Record<string, number[]> = {
    'gcse-fr-vowels-nasals-0102': [0, 1, 1, 1],
    'gcse-fr-vowels-nasals-0401': [0, 0, 0, 1],
    'gcse-biology-1-1-1-0101': [0, 1, 0, 0],
  };
  it.each(Object.keys(sorts))('%s: sorted properly gives the item’s own answer', (id) => {
    expect(isRight(id, sortAnswer(sorts[id]!, RIGHT[id]!))).toBe(true);
  });
  it.each(Object.keys(sorts))('%s: another card in the answer’s place is wrong', (id) => {
    const { answerBin } = sorts[id]!;
    const key = bankItem(id).answer.option;
    options(id).forEach((_, chosen) => {
      if (chosen === key) return;
      const bins = options(id).map((_o, i) => (i === chosen ? answerBin : 1 - answerBin));
      expect(isRight(id, sortAnswer(sorts[id]!, bins))).toBe(false);
    });
  });
  it('gives no answer until every card is sorted with one in the answer’s place', () => {
    const puzzle = sorts['gcse-fr-vowels-nasals-0102']!;
    expect(sortAnswer(puzzle, [0, null, 1, 1])).toBeNull();
    expect(sortAnswer(puzzle, [1, 1, 1, 1])).toBeNull();
    expect(sortAnswer(puzzle, [0, 0, 1, 1])).toBeNull();
  });
});

describe('filling a gap with letter tiles', () => {
  const id = 'gcse-fr-vowels-nasals-0201';
  const tiles = (word: string) => [...word].map((l) => gaps[id]!.tiles.indexOf(l));
  it('spells the item’s answer, in order', () => {
    expect(isRight(id, gapAnswer(gaps[id]!, tiles('ai')))).toBe(true);
    expect(isRight(id, gapAnswer(gaps[id]!, tiles('ia')))).toBe(false);
    expect(isRight(id, gapAnswer(gaps[id]!, tiles('au')))).toBe(false);
  });
  it('waits for every letter, and shows the words the question shows', () => {
    expect(gapAnswer(gaps[id]!, tiles('a'))).toBeNull();
    const { before, after } = gaps[id]!;
    expect(bankItem(id).prompt).toContain(`${before}___${after}`);
  });
});

describe('placing amounts on one scale', () => {
  const id = 'gcse-cs-ocr-1-2-3-a-0103';
  it('makes the amount placed furthest along the answer', () => {
    expect(isRight(id, placeAnswer([5, 4, 6, 2]))).toBe(true);
    expect(isRight(id, placeAnswer([5, 4, 0, 10]))).toBe(false);
  });
  it('waits until all are placed, with one furthest along', () => {
    expect(placeAnswer([5, 4, 6, null])).toBeNull();
    expect(placeAnswer([5, 4, 5, 2])).toBeNull();
    expect(places[id]!.unit).toBe('MB');
    expect(options(id)).toHaveLength(4);
  });
});

describe('building a description from choices', () => {
  const id = 'gcse-chemistry-1-1-1-0101';
  it('reaches each option by exactly one pair of choices, and only the item’s is right', () => {
    const reached: (number | null)[] = [];
    for (const charge of [0, 1])
      for (const mass of [0, 1])
        reached.push(buildAnswer(builds[id]!, [charge, mass], options(id)));
    expect([...reached].sort()).toEqual([0, 1, 2, 3]);
    expect(reached.filter((a) => isRight(id, a))).toHaveLength(1);
    expect(isRight(id, buildAnswer(builds[id]!, [0, 0], options(id)))).toBe(true);
  });
  it('waits for every choice', () => {
    expect(buildAnswer(builds[id]!, [0, null], options(id))).toBeNull();
  });
});
