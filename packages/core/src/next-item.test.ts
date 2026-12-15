import { describe, expect, it } from 'vitest';
import { createRng } from './rng';
import {
  FOCUS_POINTS,
  selectNextItems,
  subjectShares,
  topicShares,
  type Candidate,
  type TopicState,
} from './next-item';

const topics: TopicState[] = [
  { topicId: 'm-algebra', subjectId: 'maths', mastery: 20 },
  { topicId: 'm-ratio', subjectId: 'maths', mastery: 70 },
  { topicId: 'b-cells', subjectId: 'biology', mastery: 50 },
  { topicId: 'b-ecology', subjectId: 'biology', mastery: 90 },
];

function questions(topicId: string, n = 30): Candidate[] {
  return Array.from({ length: n }, (_, i) => ({
    itemId: `${topicId}-q${i}`,
    topicId,
    kind: 'question' as const,
  }));
}

const pool = topics.flatMap((t) => questions(t.topicId));
const topicOf = new Map(topics.map((t) => [t.topicId, t]));

function maxRun(topicIds: string[]): number {
  let best = 0;
  let run = 0;
  topicIds.forEach((id, i) => {
    run = i > 0 && topicIds[i - 1] === id ? run + 1 : 1;
    best = Math.max(best, run);
  });
  return best;
}

describe('shares', () => {
  it('gives subjects with weaker topics a bigger share without a focus', () => {
    // Topic weight = (100 - mastery) + 5: maths 85 + 35 = 120, biology 55 + 15 = 70.
    const shares = subjectShares(topics);
    expect(shares.maths).toBeCloseTo((120 / 190) * 100, 9);
    expect(shares.biology).toBeCloseTo((70 / 190) * 100, 9);
  });

  it('gives the weakest topic the biggest share overall', () => {
    const shares = [...topicShares(topics).entries()].sort((a, b) => b[1] - a[1]);
    expect(shares[0]![0]).toBe('m-algebra');
  });

  it('gives weaker topics a bigger share within their subject', () => {
    const shares = topicShares(topics);
    expect(shares.get('m-algebra')!).toBeGreaterThan(shares.get('m-ratio')!);
    expect(shares.get('b-cells')!).toBeGreaterThan(shares.get('b-ecology')!);
    const total = [...shares.values()].reduce((a, b) => a + b, 0);
    expect(total).toBeCloseTo(100, 9);
  });

  it('adds the nudge points to the focus subject before normalising', () => {
    expect(FOCUS_POINTS).toEqual({ light: 10, medium: 22, strong: 38 });
    for (const nudge of ['light', 'medium', 'strong'] as const) {
      const shares = subjectShares(topics, { kind: 'subject', id: 'biology', nudge });
      const base = subjectShares(topics).biology!;
      const expected = ((base + FOCUS_POINTS[nudge]) / (100 + FOCUS_POINTS[nudge])) * 100;
      expect(shares.biology).toBeCloseTo(expected, 9);
      expect(shares.maths! + shares.biology!).toBeCloseTo(100, 9);
    }
  });

  it('adds the nudge points to a focus topic before normalising', () => {
    const before = topicShares(topics).get('b-ecology')!;
    const after = topicShares(topics, { kind: 'topic', id: 'b-ecology', nudge: 'medium' });
    expect(after.get('b-ecology')).toBeCloseTo(((before + 22) / 122) * 100, 9);
  });

  it('ignores a focus on a subject the student does not study', () => {
    expect(subjectShares(topics, { kind: 'subject', id: 'latin', nudge: 'strong' })).toEqual(
      subjectShares(topics),
    );
  });
});

describe('selectNextItems', () => {
  it('returns the requested number of different items', () => {
    const items = selectNextItems({ topics, candidates: pool, count: 10, rng: createRng(1) });
    expect(items).toHaveLength(10);
    expect(new Set(items.map((i) => i.itemId)).size).toBe(10);
  });

  it('is repeatable with the same seed', () => {
    const a = selectNextItems({ topics, candidates: pool, count: 10, rng: createRng(9) });
    const b = selectNextItems({ topics, candidates: pool, count: 10, rng: createRng(9) });
    expect(a).toEqual(b);
  });

  it('chooses the weakest topic most often', () => {
    const rng = createRng(11);
    const counts = new Map<string, number>();
    for (let s = 0; s < 300; s++) {
      for (const item of selectNextItems({ topics, candidates: pool, count: 10, rng })) {
        counts.set(item.topicId, (counts.get(item.topicId) ?? 0) + 1);
      }
    }
    const ranked = [...counts.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
    expect(ranked[0]).toBe('m-algebra');
  });

  it('raises the focus subject share by the expected amount', () => {
    const share = (focus?: Parameters<typeof selectNextItems>[0]['focus']) => {
      const rng = createRng(21);
      let biology = 0;
      let total = 0;
      for (let s = 0; s < 400; s++) {
        for (const item of selectNextItems({ topics, candidates: pool, count: 10, rng, focus })) {
          total++;
          if (topicOf.get(item.topicId)!.subjectId === 'biology') biology++;
        }
      }
      return (biology / total) * 100;
    };
    const base = subjectShares(topics).biology!;
    expect(Math.abs(share() - base)).toBeLessThan(3);
    const strong = share({ kind: 'subject', id: 'biology', nudge: 'strong' });
    expect(Math.abs(strong - ((base + 38) / 138) * 100)).toBeLessThan(3);
  });

  it('never serves more than 3 items in a row from one topic, counting what came just before', () => {
    const rng = createRng(5);
    for (let s = 0; s < 300; s++) {
      const recentTopicIds = ['m-algebra', 'm-algebra'];
      const items = selectNextItems({ topics, candidates: pool, count: 20, rng, recentTopicIds });
      expect(maxRun([...recentTopicIds, ...items.map((i) => i.topicId)])).toBeLessThanOrEqual(3);
    }
  });

  it('keeps the variety rule for any mix of topics, pool sizes and recent history', () => {
    const rng = createRng(99);
    for (let s = 0; s < 500; s++) {
      const n = 1 + Math.floor(rng() * 5);
      const mixed: TopicState[] = Array.from({ length: n }, (_, i) => ({
        topicId: `t${i}`,
        subjectId: `s${i % 2}`,
        mastery: Math.floor(rng() * 101),
      }));
      const candidates = mixed.flatMap((t) => questions(t.topicId, Math.floor(rng() * 12)));
      const recentTopicIds = Array.from({ length: Math.floor(rng() * 4) }, () => 't0');
      const items = selectNextItems({ topics: mixed, candidates, count: 15, rng, recentTopicIds });
      expect(items.length).toBeLessThanOrEqual(15);
      expect(maxRun([...recentTopicIds, ...items.map((i) => i.topicId)])).toBeLessThanOrEqual(3);
    }
  });

  it('puts weak-spot picks first, weakest first, whenever the variety rule allows', () => {
    const rng = createRng(8);
    let checked = 0;
    for (let s = 0; s < 200; s++) {
      const ids = selectNextItems({ topics, candidates: pool, count: 6, rng }).map(
        (i) => i.topicId,
      );
      const counts = new Map<string, number>();
      ids.forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1));
      // With no topic picked more than 3 times, nothing forces a different order.
      if (Math.max(...counts.values()) > 3) continue;
      checked++;
      const masteries = ids.map((id) => topicOf.get(id)!.mastery);
      expect(masteries).toEqual([...masteries].sort((a, b) => a - b));
    }
    expect(checked).toBeGreaterThan(100);
  });

  it('orders weak spots weakest first when nothing else gets in the way', () => {
    const two: TopicState[] = [topics[0]!, topics[2]!];
    const candidates = [...questions('b-cells', 1), ...questions('m-algebra', 1)];
    const items = selectNextItems({ topics: two, candidates, count: 2, rng: createRng(2) });
    expect(items.map((i) => i.topicId)).toEqual(['m-algebra', 'b-cells']);
  });

  it('keeps weak spots first even with a strong parent focus elsewhere', () => {
    const rng = createRng(13);
    const focus = { kind: 'topic' as const, id: 'b-ecology', nudge: 'strong' as const };
    const items = selectNextItems({ topics, candidates: pool, count: 10, rng, focus });
    expect(topicOf.get(items[0]!.topicId)!.mastery).toBeLessThan(60);
  });

  it('serves due flashcards before questions from the same topic, and never cards not yet due', () => {
    const cards: Candidate[] = [
      { itemId: 'card-due', topicId: 'm-algebra', kind: 'flashcard', due: true },
      { itemId: 'card-later', topicId: 'm-algebra', kind: 'flashcard', due: false },
    ];
    const one: TopicState[] = [{ topicId: 'm-algebra', subjectId: 'maths', mastery: 10 }];
    const items = selectNextItems({
      topics: one,
      candidates: [...questions('m-algebra', 2), ...cards],
      count: 3,
      rng: createRng(1),
    });
    expect(items.map((i) => i.itemId)).toEqual(['card-due', 'm-algebra-q0', 'm-algebra-q1']);
  });

  it('stops early rather than break the variety rule or run out of items', () => {
    const one: TopicState[] = [{ topicId: 'm-algebra', subjectId: 'maths', mastery: 10 }];
    const many = questions('m-algebra', 10);
    expect(
      selectNextItems({ topics: one, candidates: many, count: 10, rng: createRng(1) }),
    ).toHaveLength(3);
    const few = [...questions('m-algebra', 1), ...questions('m-ratio', 1)];
    expect(selectNextItems({ topics, candidates: few, count: 10, rng: createRng(1) })).toHaveLength(
      2,
    );
  });

  it('ignores candidates from topics it knows nothing about', () => {
    const stray = questions('unknown-topic', 5);
    expect(selectNextItems({ topics, candidates: stray, count: 5, rng: createRng(1) })).toEqual([]);
  });
});

describe('look-alike items (F42, owner bug report)', () => {
  const q = (itemId: string, topicId: string, group: string): Candidate => ({
    itemId,
    topicId,
    kind: 'question',
    group,
  });
  const lmc = [1, 2, 3, 4].map((n) => q(`lmc${n}`, 'cs-lmc', 'lp-lmc'));

  it('never serves two look-alikes back to back while another kind is left in the topic', () => {
    const picked = selectNextItems({
      topics: [{ topicId: 'cs-lmc', subjectId: 'cs', mastery: 30 }],
      candidates: [...lmc, q('trace1', 'cs-lmc', 'lp-trace')],
      count: 3,
      rng: createRng(1),
    });
    expect(picked.map((c) => c.itemId)).toEqual(['lmc1', 'trace1', 'lmc2']);
  });

  it('takes at most one of a kind while other kinds can fill the lesson', () => {
    const picked = selectNextItems({
      topics: [
        { topicId: 'cs-lmc', subjectId: 'cs', mastery: 10 },
        { topicId: 'cs-bin', subjectId: 'cs', mastery: 90 },
      ],
      candidates: [...lmc, q('bin1', 'cs-bin', 'lp-bin'), q('hex1', 'cs-bin', 'lp-hex')],
      count: 3,
      rng: createRng(7),
    });
    const groups = picked.map((c) => c.group);
    expect(groups.filter((g) => g === 'lp-lmc')).toHaveLength(1);
    expect(picked).toHaveLength(3);
  });

  it('falls back to look-alikes when nothing else is left', () => {
    const picked = selectNextItems({
      topics: [{ topicId: 'cs-lmc', subjectId: 'cs', mastery: 30 }],
      candidates: lmc,
      count: 3,
      rng: createRng(2),
    });
    expect(picked.map((c) => c.itemId)).toEqual(['lmc1', 'lmc2', 'lmc3']);
  });

  it('after one of each kind, still keeps repeats apart when another kind can go between', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const picked = selectNextItems({
        topics: [
          { topicId: 'a', subjectId: 'cs', mastery: 40 },
          { topicId: 'b', subjectId: 'cs', mastery: 40 },
          { topicId: 'c', subjectId: 'cs', mastery: 10 },
        ],
        candidates: [
          ...[1, 2, 3, 4, 5].map((n) => q(`lmc${n}`, 'a', 'lp-lmc')),
          ...[1, 2].map((n) => q(`trace${n}`, 'a', 'lp-trace')),
          q('bin1', 'b', 'lp-bin'),
          ...[1, 2, 3, 4].map((n) => q(`only${n}`, 'c', 'lp-only')),
        ],
        count: 6,
        rng: createRng(seed),
      });
      const groups = picked.map((c) => c.group);
      for (let i = 1; i < groups.length; i++)
        expect(groups[i], `seed ${seed}`).not.toBe(groups[i - 1]);
    }
  });

  it('keeps two look-alike cards apart by putting a question between them, else cards come first', () => {
    const card = (itemId: string, group: string): Candidate => ({
      itemId,
      topicId: 'cs',
      kind: 'flashcard',
      due: true,
      group,
    });
    const topicsCs = [{ topicId: 'cs', subjectId: 'cs', mastery: 30 }];
    const apart = selectNextItems({
      topics: topicsCs,
      candidates: [card('c1', 'G1'), card('c2', 'G1'), q('q1', 'cs', 'G2')],
      count: 3,
      rng: createRng(1),
    });
    expect(apart.map((c) => c.itemId)).toEqual(['c1', 'q1', 'c2']);
    const cardsFirst = selectNextItems({
      topics: topicsCs,
      candidates: [card('c1', 'G1'), card('c2', 'G2'), q('q1', 'cs', 'G3')],
      count: 3,
      rng: createRng(1),
    });
    expect(cardsFirst.map((c) => c.itemId)).toEqual(['c1', 'c2', 'q1']);
  });

  it('a kind already given as a card waits behind a new kind of question (re-review of #768)', () => {
    const card = (itemId: string, group: string): Candidate => ({
      itemId,
      topicId: 'cs',
      kind: 'flashcard',
      due: true,
      group,
    });
    const picked = selectNextItems({
      topics: [{ topicId: 'cs', subjectId: 'cs', mastery: 30 }],
      candidates: [card('cA', 'A'), card('cB', 'B'), q('qA', 'cs', 'A'), q('qC', 'cs', 'C')],
      count: 3,
      rng: createRng(1),
    });
    expect(picked.map((c) => c.itemId)).toEqual(['cA', 'cB', 'qC']);
  });
});
