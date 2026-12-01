import { describe, expect, it } from 'vitest';
import { createRng } from './rng';
import { DAY_MS } from './spaced-repetition';
import {
  allowedForTier,
  levelBand,
  rankTopicItems,
  RECENT_CORRECT_DAYS,
  type LastAnswer,
  type RankableItem,
  type StudentTier,
} from './topic-ranking';

const NOW = 1_800_000_000_000;
const ago = (days: number) => NOW - days * DAY_MS;

function rank(
  items: RankableItem[],
  opts: {
    mastery?: number;
    tier?: StudentTier;
    history?: Record<string, LastAnswer>;
    seed?: number;
  } = {},
) {
  return rankTopicItems({
    items,
    mastery: opts.mastery ?? 0,
    studentTier: opts.tier ?? 'none',
    history: new Map(Object.entries(opts.history ?? {})),
    now: NOW,
    rng: createRng(opts.seed ?? 1),
  }).map((i) => i.itemId);
}

describe('level band from topic mastery', () => {
  it('serves levels 1 to 2 below 40%, including a topic never practised', () => {
    expect(levelBand(0)).toEqual({ min: 1, max: 2 });
    expect(levelBand(39)).toEqual({ min: 1, max: 2 });
  });

  it('serves levels 2 to 3 from 40% to 70%, both boundaries included', () => {
    expect(levelBand(40)).toEqual({ min: 2, max: 3 });
    expect(levelBand(70)).toEqual({ min: 2, max: 3 });
  });

  it('serves levels 3 to 5 above 70%', () => {
    expect(levelBand(71)).toEqual({ min: 3, max: 5 });
    expect(levelBand(100)).toEqual({ min: 3, max: 5 });
  });
});

describe('tier filter', () => {
  it('keeps Higher-only items from a Foundation pupil and allows everything else', () => {
    expect(allowedForTier(true, 'foundation')).toBe(false);
    expect(allowedForTier(false, 'foundation')).toBe(true);
    expect(allowedForTier(true, 'higher')).toBe(true);
    expect(allowedForTier(true, 'none')).toBe(true);
  });

  it('treats a pupil whose tier is Not sure like Higher, so no content is hidden', () => {
    expect(allowedForTier(true, 'not_sure')).toBe(true);
  });

  it('never returns a Higher-only item to a Foundation pupil, whatever group it would fall in', () => {
    const items: RankableItem[] = [
      { itemId: 'h-unseen-in-band', level: 1, higherOnly: true },
      { itemId: 'h-seen-wrong', level: 1, higherOnly: true },
      { itemId: 'h-unseen-out-of-band', level: 5, higherOnly: true },
      { itemId: 'h-recent-correct', level: 1, higherOnly: true },
      { itemId: 'f-recent-correct', level: 1 },
    ];
    const history = {
      'h-seen-wrong': { answeredAt: ago(1), correct: false },
      'h-recent-correct': { answeredAt: ago(1), correct: true },
      'f-recent-correct': { answeredAt: ago(1), correct: true },
    };
    for (const mastery of [0, 50, 90]) {
      for (let seed = 1; seed <= 20; seed++) {
        expect(rank(items, { tier: 'foundation', mastery, history, seed })).toEqual([
          'f-recent-correct',
        ]);
      }
    }
  });

  it('returns nothing when every item in the topic is Higher-only for a Foundation pupil', () => {
    expect(rank([{ itemId: 'h', level: 1, higherOnly: true }], { tier: 'foundation' })).toEqual([]);
  });
});

describe('order within a topic', () => {
  it('puts unseen items in the band first, then seen ones not recently right, then the rest', () => {
    const items: RankableItem[] = [
      { itemId: 'recent-right', level: 1 },
      { itemId: 'seen-out', level: 4 },
      { itemId: 'unseen-out', level: 4 },
      { itemId: 'seen-in', level: 1 },
      { itemId: 'unseen-in', level: 2 },
    ];
    const history = {
      'recent-right': { answeredAt: ago(1), correct: true },
      'seen-out': { answeredAt: ago(1), correct: false },
      'seen-in': { answeredAt: ago(2), correct: false },
    };
    expect(rank(items, { mastery: 10, history })).toEqual([
      'unseen-in',
      'seen-in',
      'unseen-out',
      'seen-out',
      'recent-right',
    ]);
  });

  it('does not re-serve an item answered right recently while an unseen one remains', () => {
    const items: RankableItem[] = [
      { itemId: 'a', level: 1 },
      { itemId: 'b', level: 1 },
    ];
    const history = { a: { answeredAt: ago(0.5), correct: true } };
    for (let seed = 1; seed <= 20; seed++) {
      expect(rank(items, { history, seed })[0]).toBe('b');
    }
  });

  it('brings back an item answered right more than the recent window ago', () => {
    const items: RankableItem[] = [
      { itemId: 'old-right', level: 1 },
      { itemId: 'recent-right', level: 1 },
    ];
    const history = {
      'old-right': { answeredAt: ago(RECENT_CORRECT_DAYS), correct: true },
      'recent-right': { answeredAt: ago(RECENT_CORRECT_DAYS - 0.01), correct: true },
    };
    expect(rank(items, { history })).toEqual(['old-right', 'recent-right']);
  });

  it('brings back an item whose latest answer was wrong, even if it was right before', () => {
    const items: RankableItem[] = [
      { itemId: 'last-wrong', level: 1 },
      { itemId: 'last-right', level: 1 },
    ];
    const history = {
      'last-wrong': { answeredAt: ago(1), correct: false },
      'last-right': { answeredAt: ago(2), correct: true },
    };
    expect(rank(items, { history })).toEqual(['last-wrong', 'last-right']);
  });

  it('orders items outside the band by nearest level, the easier one winning a tie', () => {
    const items: RankableItem[] = [
      { itemId: 'level-5', level: 5 },
      { itemId: 'level-1', level: 1 },
      { itemId: 'level-4', level: 4 },
    ];
    // Band 2 to 3: levels 1 and 4 are both one away, so the easier comes first.
    expect(rank(items, { mastery: 50 })).toEqual(['level-1', 'level-4', 'level-5']);
  });

  it('repeats the items answered right longest ago first when everything was answered right recently', () => {
    const items: RankableItem[] = [
      { itemId: 'yesterday', level: 1 },
      { itemId: 'last-week', level: 1 },
      { itemId: 'today', level: 1 },
    ];
    const history = {
      yesterday: { answeredAt: ago(1), correct: true },
      'last-week': { answeredAt: ago(6), correct: true },
      today: { answeredAt: ago(0.1), correct: true },
    };
    expect(rank(items, { history })).toEqual(['last-week', 'yesterday', 'today']);
  });

  it('treats an item with no level as level 3', () => {
    const items: RankableItem[] = [
      { itemId: 'no-level', level: null },
      { itemId: 'level-1', level: 1 },
    ];
    // Band 3 to 5 above 70%: the item with no level is in the band, level 1 is not.
    expect(rank(items, { mastery: 90 })).toEqual(['no-level', 'level-1']);
  });

  it('serves unseen hard items first at high mastery, then unseen easier ones, before any repeat', () => {
    const items: RankableItem[] = [
      { itemId: 'seen-hard', level: 5 },
      { itemId: 'unseen-level-2', level: 2 },
      { itemId: 'unseen-hard', level: 4 },
      { itemId: 'unseen-level-1', level: 1 },
    ];
    const history = { 'seen-hard': { answeredAt: ago(1), correct: true } };
    expect(rank(items, { mastery: 85, history })).toEqual([
      'unseen-hard',
      'unseen-level-2',
      'unseen-level-1',
      'seen-hard',
    ]);
  });

  it('never leaves out an item the pupil is allowed, so a lesson is never short', () => {
    const items: RankableItem[] = Array.from({ length: 12 }, (_, i) => ({
      itemId: `i${i}`,
      level: (i % 5) + 1,
    }));
    const history = Object.fromEntries(
      items
        .filter((_, i) => i % 2 === 0)
        .map((it, i) => [it.itemId, { answeredAt: ago(i), correct: i % 3 === 0 }]),
    );
    const ranked = rank(items, { mastery: 55, history });
    expect([...ranked].sort()).toEqual(items.map((i) => i.itemId).sort());
  });
});

describe('randomness', () => {
  const items: RankableItem[] = Array.from({ length: 8 }, (_, i) => ({
    itemId: `same-level-${i}`,
    level: 1,
  }));

  it('shuffles items in the same group, so pupils do not all get the same first item', () => {
    const firsts = new Set(
      Array.from({ length: 20 }, (_, seed) => rank(items, { seed: seed + 1 })[0]),
    );
    expect(firsts.size).toBeGreaterThan(1);
  });

  it('gives the same order for the same seed', () => {
    expect(rank(items, { seed: 7 })).toEqual(rank(items, { seed: 7 }));
  });

  it('does not change the order of the items passed in', () => {
    const copy = items.map((i) => ({ ...i }));
    rank(items, { seed: 3 });
    expect(items).toEqual(copy);
  });
});
