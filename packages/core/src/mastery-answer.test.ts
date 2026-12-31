import { describe, expect, it } from 'vitest';
import { masteryAttempt } from './mastery-answer';

const at = new Date('2026-11-24T09:00:00Z');
const right = { at, score: 1, correct: true, retry: false, helped: false };

describe('how a saved answer counts towards mastery', () => {
  it('counts an ordinary answer by its marks, in full', () => {
    expect(masteryAttempt({ ...right, score: 0.5 })).toEqual({ score: 0.5, at: at.getTime() });
  });

  it('uses right or wrong when an answer has no marks', () => {
    expect(masteryAttempt({ ...right, score: null }).score).toBe(1);
    expect(masteryAttempt({ ...right, score: null, correct: false }).score).toBe(0);
  });

  it('counts a helped answer as wrong', () => {
    expect(masteryAttempt({ ...right, helped: true }).score).toBe(0);
  });

  it('counts a retry or a matched answer at half weight', () => {
    expect(masteryAttempt({ ...right, retry: true })).toMatchObject({ score: 1, weight: 0.5 });
  });
});
