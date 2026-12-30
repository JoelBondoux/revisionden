import type { StudentStats } from '@revisionden/core';
import { bestGain } from './gain';

const stats = (over: object) =>
  ({
    period: 'week',
    tiles: {
      xp: { value: 90, previous: 20 },
      answered: { value: 30, correct: 20, previous: 30 },
      accuracy: { value: 70, previous: 70 },
      streak: { current: 1 },
    },
    mastery: [],
    ...over,
  }) as unknown as StudentStats;

/** PL10: My stats opens with one thing that got better. */
describe('one thing that got better', () => {
  it('is the subject that rose most, before anything about how much was done', () => {
    expect(
      bestGain(
        stats({
          mastery: [
            { subjectId: 'a', name: 'Physics', mastery: 40, change: 3 },
            { subjectId: 'b', name: 'French', mastery: 30, change: 8 },
          ],
        }),
      ),
    ).toBe('French is up 8 points this week.');
  });

  it('is accuracy when no subject rose, and nothing at all when nothing did', () => {
    const tiles = stats({}).tiles;
    expect(bestGain(stats({ tiles: { ...tiles, accuracy: { value: 75, previous: 70 } } }))).toBe(
      'You got more right: 75%, up from 70% last week.',
    );
    // Never a drop, and never more time or more XP as the thing to be proud of.
    expect(
      bestGain(stats({ mastery: [{ subjectId: 'a', name: 'Physics', mastery: 4, change: -3 }] })),
    ).toBeNull();
  });
});
