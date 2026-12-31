import { helpedMasteryScore } from './help';
import type { MasteryAttempt } from './mastery';
import { RETRY_WEIGHT } from './mistakes';

/** An answer as it was saved. */
export interface SavedAnswer {
  at: Date;
  score: number | null;
  correct: boolean;
  retry: boolean;
  helped: boolean;
}

/**
 * How a saved answer counts towards mastery: the one rule for updating it after an answer and for
 * replaying it later (Pip's den, Comeback Kid), so the two always agree.
 */
export function masteryAttempt(answer: SavedAnswer): MasteryAttempt {
  return {
    // A helped answer (F10) counts as wrong for mastery.
    score: answer.helped ? helpedMasteryScore() : (answer.score ?? (answer.correct ? 1 : 0)),
    at: answer.at.getTime(),
    // A retry (F5) or a matched answer (PL8) counts at half weight.
    ...(answer.retry ? { weight: RETRY_WEIGHT } : {}),
  };
}
