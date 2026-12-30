import { describe, expect, it } from 'vitest';
import { bank, bankItem } from './bank.test-helper';
import { starterIds, starterPuzzleOf, startersFirst } from './index';

describe('the starter puzzle list', () => {
  it('has a puzzle for every id, each a real question', () => {
    expect(starterIds).toHaveLength(new Set(starterIds).size);
    for (const id of starterIds) {
      expect(starterPuzzleOf(id), id).toBeDefined();
      expect(bankItem(id).id).toBe(id);
    }
    expect(starterPuzzleOf('gcse-biology-1-1-1-0102')).toBeUndefined();
    expect(starterPuzzleOf(undefined)).toBeUndefined();
    expect(starterPuzzleOf('constructor')).toBeUndefined();
  });

  it('gives a topic at most three', () => {
    const counts = new Map<string, number>();
    for (const id of starterIds) {
      const { topic } = bank.find((i) => i.id === id)!;
      counts.set(topic, (counts.get(topic) ?? 0) + 1);
    }
    expect(Math.max(...counts.values())).toBeLessThanOrEqual(3);
  });

  it('moves a lesson’s starters to the front in their own order, keeping the rest', () => {
    const [a, b] = starterIds as [string, string];
    expect(startersFirst(['x', b, 'y', a], (v) => v)).toEqual([a, b, 'x', 'y']);
    expect(startersFirst([null, 'x'], (v) => v)).toEqual([null, 'x']);
  });
});
