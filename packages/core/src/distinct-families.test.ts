import { describe, expect, it } from 'vitest';
import { createRng } from './rng';
import { pickStartingTest, type StartingTestCandidate } from './learning';
import { selectNextItems, type Candidate } from './next-item';
import { selectDailySet } from './daily';

/**
 * F45 (owner, 2026-12-10: "For the final product I would not want kind twice at all on any
 * subject", "...Or even in a 6 question run..."): when the questions a run can draw on hold at
 * least as many look-alike families as the run has questions, it picks different families.
 * With fewer, repeats stay allowed (owner decision the same day) and are kept apart.
 */
const repeats = (families: (string | undefined)[]) => families.length - new Set(families).size;

describe('the starting test picks different families when there are enough (F45)', () => {
  const q = (itemId: string, topicId: string, family: string): StartingTestCandidate => ({
    itemId,
    topicId,
    difficulty: 3,
    type: 'short_answer',
    group: `lp-${itemId}`,
    family,
  });
  // 12 topics but 10 families: program-print twins across 3 topics, floating point across 2.
  const candidates = [
    q('print-a', 'a', 'print'),
    q('print-b', 'b', 'print'),
    q('print-d', 'd', 'print'),
    q('float-g', 'g', 'float'),
    q('float-h', 'h', 'float'),
    ...['t1', 't2', 't3', 't4', 't5', 't6', 't7', 't8'].map((t) => q(`x-${t}`, t, t)),
  ];
  const familyOf = new Map(candidates.map((c) => [c.itemId, c.family]));

  it('never repeats a family in 1,000 seeded tests while 10 families exist', () => {
    for (let seed = 1; seed <= 1000; seed++) {
      const ids = pickStartingTest(candidates, { rng: createRng(seed) });
      expect(ids).toHaveLength(10);
      expect(repeats(ids.map((id) => familyOf.get(id))), `seed ${seed}`).toBe(0);
    }
  });

  it('with fewer families than questions, still fills and keeps repeats apart', () => {
    const few = [
      q('p1', 'a', 'print'),
      q('p2', 'b', 'print'),
      q('p3', 'c', 'print'),
      q('o1', 'd', 'other'),
      q('o2', 'e', 'other'),
    ];
    const ids = pickStartingTest(few, { count: 5, rng: createRng(4) });
    expect(ids).toHaveLength(5);
    const fam = ids.map((id) => few.find((c) => c.itemId === id)!.family);
    for (let i = 1; i < fam.length; i++) expect(fam[i]).not.toBe(fam[i - 1]);
  });
});

describe('lessons, the 5-a-day and recall pick different families when there are enough (F45)', () => {
  const c = (itemId: string, topicId: string, family: string): Candidate => ({
    itemId,
    topicId,
    kind: 'question',
    group: `lp-${itemId}`,
    family,
  });
  const topics = [
    { topicId: 'a', subjectId: 'cs', mastery: 10 },
    { topicId: 'b', subjectId: 'cs', mastery: 20 },
    { topicId: 'c', subjectId: 'cs', mastery: 30 },
  ];
  // Program-print spans two topics; 6 families in all.
  const candidates = [
    c('a-print', 'a', 'print'),
    c('a-loop', 'a', 'loop'),
    c('b-print', 'b', 'print'),
    c('b-rec', 'b', 'rec'),
    c('c-sql', 'c', 'sql'),
    c('c-join', 'c', 'join'),
    c('c-norm', 'c', 'norm'),
  ];

  it('a 6-question run uses 6 different families, across topics, for every seed', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const picked = selectNextItems({ topics, candidates, count: 6, rng: createRng(seed) });
      expect(picked).toHaveLength(6);
      expect(repeats(picked.map((p) => p.family)), `seed ${seed}`).toBe(0);
    }
  });

  it('counts families already used (warm-ups) and avoids them when it can', () => {
    for (let seed = 1; seed <= 100; seed++) {
      const picked = selectNextItems({
        topics,
        candidates,
        count: 4,
        rng: createRng(seed),
        usedFamilies: ['print', 'sql'],
      });
      expect(picked.map((p) => p.family)).not.toContain('print');
      expect(picked.map((p) => p.family)).not.toContain('sql');
    }
  });

  it('with fewer families than questions, still fills the run (no cap)', () => {
    const one = [1, 2, 3].map((n) => c(`h${n}`, 'a', 'hex'));
    const picked = selectNextItems({
      topics: [topics[0]!],
      candidates: one,
      count: 3,
      rng: createRng(1),
    });
    expect(picked).toHaveLength(3);
  });

  it('the 5-a-day top-up takes a family not yet in the set when it can', () => {
    const now = Date.UTC(2026, 11, 10, 9);
    const daily = selectDailySet({
      topics: [{ topicId: 'a', subjectId: 'cs', mastery: 40, lastPractisedAt: now - 86_400_000 }],
      candidates: [
        c('p1', 'a', 'print'),
        c('l1', 'a', 'loop'),
        c('p2', 'a', 'print'),
        c('p3', 'a', 'print'),
        c('r1', 'a', 'rec'),
        c('s1', 'a', 'sql'),
      ],
      now,
      rng: createRng(3),
    });
    expect(daily).toHaveLength(5);
    expect(repeats(daily.map((d) => d.family))).toBe(1);
  });
});

describe('due flashcards never crowd out another kind (catch-up review of #768)', () => {
  it('two due cards of one kind and a question of another: picks one card and the question', () => {
    const card = (itemId: string): Candidate => ({
      itemId,
      topicId: 't',
      kind: 'flashcard',
      due: true,
      group: 'G1',
    });
    for (let seed = 1; seed <= 20; seed++) {
      const picked = selectNextItems({
        topics: [{ topicId: 't', subjectId: 's', mastery: 30 }],
        candidates: [
          card('c1'),
          card('c2'),
          { itemId: 'q1', topicId: 't', kind: 'question', group: 'G2' },
        ],
        count: 2,
        rng: createRng(seed),
      });
      expect(picked.map((p) => p.itemId).sort()).toEqual(['c1', 'q1']);
    }
  });
});
