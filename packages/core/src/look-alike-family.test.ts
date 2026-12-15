import { describe, expect, it } from 'vitest';
import { createRng } from './rng';
import { pickStartingTest, type StartingTestCandidate } from './learning';
import {
  LESSON_LENGTH,
  lessonNeedsRepeat,
  lookAlikeFamily,
  stemOpening,
  warmUpsThenLesson,
} from './look-alikes';
import { MAX_IN_A_ROW, selectNextItems, withinTopicRun, type Candidate } from './next-item';

/**
 * F44 (owner bug report via the lead, 2026-12-10): the A-Level Computer Science starting test put
 * two near-identical questions side by side: different topics and learning points, same opening.
 * A look-alike family is content's `look_alike`, else the question's opening with its numbers
 * masked, else the learning point. Families decide the ORDER only, never which items are picked.
 */
describe('look-alike families', () => {
  it("prefers content's look_alike, then the opening, then the learning point, then the item", () => {
    const base = { id: 'i1', learningPoint: 'lp-1', prompt: 'What does this program print?' };
    expect(lookAlikeFamily({ ...base, lookAlike: 'cs-program-print' })).toBe('cs-program-print');
    expect(lookAlikeFamily(base)).toBe('stem:what does this program print?');
    expect(lookAlikeFamily({ id: 'i1', learningPoint: 'lp-1' })).toBe('lp-1');
    expect(lookAlikeFamily({ id: 'i1' })).toBe('item:i1');
  });

  it('masks numbers, binary and hexadecimal so seeds of one stem share a family', () => {
    expect(
      stemOpening('In this floating point format the mantissa is 01101 and the exponent 0011.'),
    ).toBe(
      stemOpening('In this floating point format the mantissa is 10010 and the exponent 0101.'),
    );
    expect(stemOpening('Convert 2F to denary.')).toBe(stemOpening('Convert 9A to denary.'));
    // Stand-in review of #799 (P2): lower-case hex is masked too, but ordinary words made of the
    // letters a to f are not.
    expect(stemOpening('Convert 2f to denary.')).toBe(stemOpening('Convert 3a to denary.'));
    expect(stemOpening('Convert 2f to denary.')).toBe(stemOpening('Convert 9A to denary.'));
    expect(stemOpening('A bad face was added')).toBe('a bad face was added');
    expect(stemOpening('Processes A, B, C and D arrive at 0, 2, 4, 6')).toBe(
      'processes a, b, c and d',
    );
  });
});

describe('the starting test never puts two of a family side by side (F44)', () => {
  const q = (itemId: string, topicId: string, family: string): StartingTestCandidate => ({
    itemId,
    topicId,
    difficulty: 3,
    type: 'short_answer',
    group: `lp-${topicId}`,
    family,
  });
  // Ten topics: two pairs of twins on different topics, as on dev content.
  const candidates = [
    q('print-a', '2-2-1-a', 'stem:what does this program print?'),
    q('print-b', '2-2-1-b', 'stem:what does this program print?'),
    q('float-g', '1-4-1-g', 'stem:in this floating point format the'),
    q('float-h', '1-4-1-h', 'stem:in this floating point format the'),
    ...['t1', 't2', 't3', 't4', 't5', 't6'].map((t) => q(`x-${t}`, t, `stem:${t}`)),
  ];

  it('keeps the program-print and floating-point twins apart for every seed', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const ids = pickStartingTest(candidates, { rng: createRng(seed) });
      const fam = ids.map((id) => candidates.find((c) => c.itemId === id)!.family);
      for (let i = 1; i < fam.length; i++) expect(fam[i], `seed ${seed}`).not.toBe(fam[i - 1]);
      expect([...ids].sort()).toEqual(candidates.map((c) => c.itemId).sort());
    }
  });
});

describe('every picker orders by family, picks by learning point (F44)', () => {
  it('keeps twins on different learning points apart in a lesson when another kind exists', () => {
    const c = (itemId: string, topicId: string, group: string, family: string): Candidate => ({
      itemId,
      topicId,
      kind: 'question',
      group,
      family,
    });
    for (let seed = 1; seed <= 50; seed++) {
      const picked = selectNextItems({
        topics: [{ topicId: 'sched', subjectId: 'cs', mastery: 20 }],
        candidates: [
          c('fcfs', 'sched', 'lp-fcfs', 'cs-scheduling'),
          c('sjf', 'sched', 'lp-sjf', 'cs-scheduling'),
          c('def', 'sched', 'lp-define', 'cs-define'),
        ],
        count: 3,
        rng: createRng(seed),
      });
      expect(picked.map((p) => p.family)).toEqual(['cs-scheduling', 'cs-define', 'cs-scheduling']);
    }
  });

  it('picks one per learning point before a repeat, even when a learning point has two families (review of #799)', () => {
    const c = (itemId: string, group: string, family: string): Candidate => ({
      itemId,
      topicId: 't',
      kind: 'question',
      group,
      family,
    });
    for (let seed = 1; seed <= 50; seed++) {
      const picked = selectNextItems({
        topics: [{ topicId: 't', subjectId: 's', mastery: 20 }],
        candidates: [c('a1', 'A', 'X'), c('a2', 'A', 'Y'), c('b', 'B', 'X'), c('c', 'C', 'X')],
        count: 3,
        rng: createRng(seed),
      });
      expect(new Set(picked.map((p) => p.group))).toEqual(new Set(['A', 'B', 'C']));
    }
  });

  it('keeps the topic run rule when warm-ups are added, even with no warm-ups (review of #799)', () => {
    const x = (id: string, topic: string, family: string) => ({ id, topic, family });
    const lesson = [
      x('1', 'A', 'Y'),
      x('2', 'A', 'X'),
      x('3', 'A', 'Y'),
      x('4', 'B', 'Y'),
      x('5', 'A', 'X'),
    ];
    const out = warmUpsThenLesson(
      [],
      lesson,
      (i) => i.family,
      withinTopicRun((i) => i.topic),
    );
    const topics = out.map((i) => i.topic).join('');
    expect(topics).not.toContain('A'.repeat(MAX_IN_A_ROW + 1));
    expect(out).toHaveLength(5);
  });

  it('warm-ups come first, but never next to a lesson item of their family when another can go between', () => {
    const it_ = (id: string, family: string) => ({ id, family });
    const out = warmUpsThenLesson(
      [it_('w1', 'F1')],
      [it_('l1', 'F1'), it_('l2', 'F2'), it_('l3', 'F3')],
      (x) => x.family,
    );
    expect(out.map((x) => x.id)).toEqual(['w1', 'l2', 'l1', 'l3']);
    const plain = warmUpsThenLesson([it_('w1', 'F1')], [it_('l2', 'F2')], (x) => x.family);
    expect(plain.map((x) => x.id)).toEqual(['w1', 'l2']);
  });

  it('never moves a warm-up off the front, even when the rest would arrange better without it', () => {
    const x = (id: string, family: string) => ({ id, family });
    const out = warmUpsThenLesson(
      [x('w1', 'F1')],
      [x('l1', 'F1'), x('l2', 'F1'), x('l3', 'F2')],
      (i) => i.family,
    );
    expect(out[0]!.id).toBe('w1');
    expect(out.map((i) => i.id)).toEqual(['w1', 'l3', 'l1', 'l2']);
    // Two lesson questions of one family: putting the warm-up between them would keep them
    // apart, but warm-ups come first (F5), so they stay together after it.
    const kept = warmUpsThenLesson([x('w', 'A')], [x('b1', 'B'), x('b2', 'B')], (i) => i.family);
    expect(kept.map((i) => i.id)).toEqual(['w', 'b1', 'b2']);
  });
});

/**
 * Owner decision (2026-12-10): a topic with too few kinds stays as it is until expanded, but a
 * check (S4, content side) must catch a topic marked complete that would still repeat. This is
 * the app's own answer, with the same family rule, so the check and the app agree.
 */
describe('would a standard lesson need a repeat?', () => {
  const item = (id: string, learningPoint: string, prompt: string) => ({
    id,
    learningPoint,
    prompt,
  });
  it('a standard lesson is 10 questions', () => {
    expect(LESSON_LENGTH).toBe(10);
  });

  it('yes when the topic has fewer families than a lesson needs', () => {
    const seeds = Array.from({ length: 7 }, (_, n) =>
      item(`h${n}`, 'lp-hex', `Convert ${n + 10} to hexadecimal.`),
    );
    expect(lessonNeedsRepeat(seeds)).toBe(true);
  });

  it('no when every question in the lesson can be a different family', () => {
    const many = Array.from({ length: 12 }, (_, n) =>
      item(`q${n}`, `lp-${n}`, `Kind ${'abcdefghijkl'[n]} question`),
    );
    expect(lessonNeedsRepeat(many)).toBe(false);
  });

  it("counts twins on different learning points as one family, and content's look_alike first", () => {
    const twins = [
      item('a', 'lp-1', 'What does this program print when n is 3?'),
      item('b', 'lp-2', 'What does this program print when n is 4?'),
    ];
    expect(lessonNeedsRepeat(twins, 2)).toBe(true);
    expect(
      lessonNeedsRepeat(
        [
          { ...twins[0]!, lookAlike: 'x' },
          { ...twins[1]!, lookAlike: 'y' },
        ],
        2,
      ),
    ).toBe(false);
  });

  it('a short topic that fits in fewer questions than a lesson needs no repeat', () => {
    expect(
      lessonNeedsRepeat([item('a', 'lp-1', 'One kind'), item('b', 'lp-2', 'Another kind')]),
    ).toBe(false);
  });
});
