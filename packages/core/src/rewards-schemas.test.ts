import { describe, expect, it } from 'vitest';
import {
  CreateParentRewardRequestSchema,
  RewardsOverviewSchema,
  parentRewardProgress,
  parentTargetLabel,
  UpdateParentRewardRequestSchema,
} from './rewards-schemas';
import { REWARD_STAT_KEYS, rewardsOverview } from './rewards';

describe('CreateParentRewardRequestSchema', () => {
  it('accepts a reward tied to a catalogue reward or to a stat target', () => {
    expect(
      CreateParentRewardRequestSchema.parse({
        title: '  Cinema trip ',
        target: { kind: 'reward', rewardId: 'streak-100' },
      }),
    ).toEqual({ title: 'Cinema trip', target: { kind: 'reward', rewardId: 'streak-100' } });
    expect(
      CreateParentRewardRequestSchema.safeParse({
        title: 'New game',
        target: { kind: 'stat', stat: 'level', atLeast: 20 },
      }).success,
    ).toBe(true);
  });

  it('rejects unknown rewards, unknown stats, unreachable targets, and long or empty titles', () => {
    const bad = [
      { title: 'x', target: { kind: 'reward', rewardId: 'made-up' } },
      { title: 'x', target: { kind: 'stat', stat: 'minutesSpent', atLeast: 10 } },
      { title: 'x', target: { kind: 'stat', stat: 'level', atLeast: 101 } },
      { title: 'x', target: { kind: 'stat', stat: 'level', atLeast: 0 } },
      { title: ' ', target: { kind: 'reward', rewardId: 'streak-7' } },
      { title: 'a'.repeat(61), target: { kind: 'reward', rewardId: 'streak-7' } },
      { title: 'x', target: { kind: 'reward', rewardId: 'streak-7' }, extra: 1 },
    ];
    for (const body of bad)
      expect(CreateParentRewardRequestSchema.safeParse(body).success).toBe(false);
  });
});

describe('parentRewardProgress', () => {
  it('is reached when the catalogue reward is earned', () => {
    const target = { kind: 'reward', rewardId: 'streak-30' } as const;
    expect(parentRewardProgress(target, { bestStreak: 12 }, [])).toEqual({
      reached: false,
      current: 12,
      target: 30,
    });
    expect(parentRewardProgress(target, {}, ['streak-30'])).toMatchObject({ reached: true });
  });

  it('is reached when the stat gets to the number', () => {
    const target = { kind: 'stat', stat: 'level', atLeast: 20 } as const;
    expect(parentRewardProgress(target, { level: 21 }, [])).toEqual({
      reached: true,
      current: 20,
      target: 20,
    });
    expect(parentRewardProgress(target, {}, [])).toEqual({
      reached: false,
      current: 0,
      target: 20,
    });
  });

  it('treats a reward that left the catalogue as not reached', () => {
    expect(parentRewardProgress({ kind: 'reward', rewardId: 'gone' }, {}, [])).toEqual({
      reached: false,
      current: 0,
      target: 1,
    });
  });
});

describe('RewardsOverviewSchema', () => {
  it('matches what rewardsOverview returns', () => {
    const view = rewardsOverview({
      stats: { level: 2 },
      earnedIds: ['level-2'],
      totalRewardXp: 400,
      yearGroup: 11,
      now: new Date('2026-11-24T12:00:00Z'),
    });
    expect(RewardsOverviewSchema.parse(view)).toEqual(view);
  });
});

describe('parentTargetLabel', () => {
  it('names a catalogue reward or a stat target in words', () => {
    expect(parentTargetLabel({ kind: 'reward', rewardId: 'streak-100' })).toBe('100-day streak');
    expect(parentTargetLabel({ kind: 'reward', rewardId: 'gone' })).toBe('gone');
    expect(parentTargetLabel({ kind: 'stat', stat: 'level', atLeast: 20 })).toBe('Level 20');
    expect(parentTargetLabel({ kind: 'stat', stat: 'bestStreak', atLeast: 50 })).toBe(
      '50-day streak',
    );
    expect(parentTargetLabel({ kind: 'stat', stat: 'chapter2Xp', atLeast: 400 })).toBe(
      '400 XP in the Building Up chapter',
    );
  });

  // PL5: "1 right answers", "1 kinds of practice tried" and "12000 XP" were on students' screens.
  it('reads as plain English for one and for many', () => {
    const words = (stat: (typeof REWARD_STAT_KEYS)[number], atLeast: number) =>
      parentTargetLabel({ kind: 'stat', stat, atLeast });
    expect(words('correctAnswers', 1)).toBe('Your first right answer');
    expect(words('correctAnswers', 2500)).toBe('2,500 right answers');
    expect(words('practiceKindsTried', 1)).toBe('Trying 1 kind of practice');
    expect(words('practiceKindsTried', 4)).toBe('Trying 4 kinds of practice');
    expect(words('topicsMastered', 1)).toBe('1 topic mastered');
    expect(words('flashcardsReviewed', 1)).toBe('1 flashcard reviewed');
    expect(words('chapter3Xp', 12_000)).toBe('12,000 XP in the Exam Year chapter');
  });

  it('never says one of something as if it were many, nor leaves a big number bare', () => {
    for (const stat of REWARD_STAT_KEYS) {
      expect(parentTargetLabel({ kind: 'stat', stat, atLeast: 1 })).not.toMatch(
        /\b1 (?:[a-z-]+ )*?(?:answers|topics|spots|days|friends|flashcards|subjects|types|kinds)\b/,
      );
      expect(parentTargetLabel({ kind: 'stat', stat, atLeast: 12_000 })).not.toMatch(/\d{4}/);
    }
  });

  it('has words for every stat', () => {
    for (const stat of REWARD_STAT_KEYS) {
      expect(parentTargetLabel({ kind: 'stat', stat, atLeast: 1 })).not.toContain(stat);
    }
  });
});

describe('parent rewards from the newer spec', () => {
  it('takes an optional note of up to 200 characters', () => {
    const base = { title: 'Cinema trip', target: { kind: 'reward', rewardId: 'streak-7' } };
    expect(CreateParentRewardRequestSchema.parse({ ...base, note: ' Pick the film ' }).note).toBe(
      'Pick the film',
    );
    expect(
      CreateParentRewardRequestSchema.safeParse({ ...base, note: 'a'.repeat(201) }).success,
    ).toBe(false);
  });

  it('takes a custom date as a target, reached on that UK date', () => {
    const target = { kind: 'date', on: '2027-02-14' } as const;
    expect(CreateParentRewardRequestSchema.safeParse({ title: 'Day out', target }).success).toBe(
      true,
    );
    expect(
      CreateParentRewardRequestSchema.safeParse({
        title: 'x',
        target: { kind: 'date', on: '14/02/2027' },
      }).success,
    ).toBe(false);
    expect(
      CreateParentRewardRequestSchema.safeParse({
        title: 'x',
        target: { kind: 'date', on: '2027-02-31' },
      }).success,
    ).toBe(false);
    expect(parentRewardProgress(target, {}, [], '2027-02-13')).toMatchObject({ reached: false });
    expect(parentRewardProgress(target, {}, [], '2027-02-14')).toEqual({
      reached: true,
      current: 1,
      target: 1,
    });
    expect(parentRewardProgress(target, {}, [])).toMatchObject({ reached: false });
    expect(parentTargetLabel(target)).toBe('On 14 February 2027');
  });

  it('lets a parent change the title, note or target, one at a time', () => {
    expect(UpdateParentRewardRequestSchema.parse({ note: null })).toEqual({ note: null });
    expect(UpdateParentRewardRequestSchema.safeParse({ title: 'New title' }).success).toBe(true);
    expect(UpdateParentRewardRequestSchema.safeParse({}).success).toBe(false);
    expect(UpdateParentRewardRequestSchema.safeParse({ givenAt: 'now' }).success).toBe(false);
  });
});
