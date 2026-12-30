import { describe, expect, it } from 'vitest';
import { QUEST_DAYS, familyQuest } from './family-quest';

/** PL18. Weeks start on Monday: 2026-11-16, 2026-11-23, 2026-11-30. */
const days = (...list: [string, string][]) => list.map(([child, date]) => ({ child, date }));
const week = (child: string, monday: number, n: number) =>
  Array.from({ length: n }, (_, i) => ({ child, date: `2026-11-${monday + i}` }));

describe('the family quest (PL18)', () => {
  it('fills a picture in four parts from the days anyone practised', () => {
    const at = (n: number) =>
      familyQuest({ since: '2026-11-23', today: '2026-11-29', days: week('a', 23, n) }).parts;
    expect([0, 1, 2, 3, 4, 5, 6].map(at)).toEqual([0, 0, 1, 2, 2, 3, 4]);
    expect(QUEST_DAYS).toBe(6);
  });

  it('counts each child once a day, however much they do, and any mix of children', () => {
    const one = days(['a', '2026-11-23'], ['a', '2026-11-23'], ['a', '2026-11-23']);
    expect(familyQuest({ since: '2026-11-23', today: '2026-11-25', days: one }).parts).toBe(0);
    const mix = [...week('a', 23, 2), ...week('b', 23, 2), ...week('c', 23, 2)];
    expect(familyQuest({ since: '2026-11-23', today: '2026-11-25', days: mix }).parts).toBe(4);
  });

  it('leaves today out, so the picture never shows that someone has just practised', () => {
    const quest = familyQuest({ since: '2026-11-23', today: '2026-11-28', days: week('a', 23, 6) });
    expect(quest.parts).toBe(3);
  });

  it('keeps finished pictures, starts a fresh one on Monday and never mentions an unfinished one', () => {
    const input = { since: '2026-11-18', days: [...week('a', 16, 6), ...week('b', 23, 2)] };
    expect(familyQuest({ ...input, today: '2026-11-25' })).toEqual({
      on: true,
      parts: 1,
      finished: 1,
      picture: 1,
    });
    expect(familyQuest({ ...input, today: '2026-11-30' })).toEqual({
      on: true,
      parts: 0,
      finished: 1,
      picture: 1,
    });
  });

  it('shows this week’s picture until the week ends, once it is finished', () => {
    expect(
      familyQuest({ since: '2026-11-23', today: '2026-11-29', days: week('a', 23, 6) }),
    ).toEqual({ on: true, parts: 4, finished: 1, picture: 0 });
  });

  it('ignores practice from before the week it was turned on', () => {
    expect(
      familyQuest({ since: '2026-11-25', today: '2026-11-25', days: week('a', 16, 6) }).finished,
    ).toBe(0);
  });
});
