/**
 * Stats for the hidden tracks added in R7b (see docs/REWARDS.md "More hidden tracks"). Pure:
 * the API loads records and passes them in. All learning-based; none measure time spent.
 */
import { MASTERY_WINDOW, topicMastery, WEAK_SPOT_THRESHOLD, type MasteryAttempt } from './mastery';

/** A topic is "strong" from this mastery (the Comeback Kid line). */
export const STRONG_TOPIC_MASTERY = 80;
/** Answers needed in a topic before a low mastery counts as a real weak spot. */
export const WEAK_SPOT_MIN_ANSWERS = 3;

/** An answer as mastery counts it (`masteryAttempt`), with its topic. */
export interface TopicAnswer extends MasteryAttempt {
  topicId: string;
}

/** Topics that were a weak spot (below 60, after 3+ answers) and later reached 80+ mastery. */
export function weakSpotsTurnedStrong(answers: readonly TopicAnswer[]): number {
  const byTopic = new Map<string, TopicAnswer[]>();
  for (const a of answers) {
    const list = byTopic.get(a.topicId);
    if (list) list.push(a);
    else byTopic.set(a.topicId, [a]);
  }
  let count = 0;
  for (const list of byTopic.values()) {
    const sorted = [...list].sort((a, b) => a.at - b.at);
    let wasWeak = false;
    for (let i = 0; i < sorted.length; i++) {
      // Mastery only uses the latest MASTERY_WINDOW answers, so replay just that window.
      const mastery = topicMastery(
        sorted.slice(Math.max(0, i + 1 - MASTERY_WINDOW), i + 1),
        sorted[i]!.at,
      );
      if (i + 1 >= WEAK_SPOT_MIN_ANSWERS && mastery < WEAK_SPOT_THRESHOLD) wasWeak = true;
      if (wasWeak && mastery >= STRONG_TOPIC_MASTERY) {
        count += 1;
        break;
      }
    }
  }
  return count;
}

/** The kinds of practice the Explorer track counts (first use of each). */
export const PRACTICE_KINDS = [
  'lesson',
  'flashcardSession',
  'startingTest',
  'timedPaper',
  'workedMaths',
  'homeworkMarking',
  'planEdit',
] as const;
export type PracticeKind = (typeof PRACTICE_KINDS)[number];

export function practiceKindsTried(used: Partial<Record<PracticeKind, boolean>>): number {
  return PRACTICE_KINDS.filter((kind) => used[kind]).length;
}

/**
 * Topics in the order they first reached mastery (PL16, Pip's den). Once in, always in: a later
 * drop in mastery never takes one out.
 */
export function topicsEverMastered(answers: readonly TopicAnswer[]): string[] {
  const seen = new Map<string, TopicAnswer[]>();
  const mastered: string[] = [];
  for (const answer of [...answers].sort((a, b) => a.at - b.at)) {
    if (mastered.includes(answer.topicId)) continue;
    const latest = [...(seen.get(answer.topicId) ?? []), answer].slice(-MASTERY_WINDOW);
    seen.set(answer.topicId, latest);
    if (topicMastery(latest, answer.at) >= STRONG_TOPIC_MASTERY) mastered.push(answer.topicId);
  }
  return mastered;
}
