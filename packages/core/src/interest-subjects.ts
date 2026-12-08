/**
 * Interest subjects (F36, owner approved 2026-12-08; rules in docs/PRODUCT_RULES.md, "Interest
 * subjects"). A pupil may take any offered subject just for interest. It never counts in any
 * grading (no target or predicted grade, no grade-based feedback level, not in study effort
 * figures) but earns XP, streaks, rewards and unlocks as normal. Study subjects always come first.
 */
import { validateSubjectChoices, type SubjectChoice, type SubjectProblem } from './onboarding';
import type { EnrolmentKind } from './schemas';

/** An enrolment's kind: missing (from an older API) means study. */
export function enrolmentKind(enrolment: { kind?: EnrolmentKind }): EnrolmentKind {
  return enrolment.kind ?? 'study';
}

/**
 * Checks an interest subject: any subject in the list, at either level, whatever the school year.
 * Its board and tier follow the same rules as a study subject's.
 */
export function validateInterestChoice(choice: SubjectChoice): SubjectProblem | undefined {
  // The subject's own level as the school year, so the year never refuses it.
  for (const year of [11, 13]) {
    const [problem] = validateSubjectChoices(year, [choice]);
    if (!problem) return undefined;
    if (problem.problem !== 'wrong_level') return problem.problem;
  }
  return 'wrong_level';
}

/**
 * Study subjects first, then interest ones, keeping the order within each. A subject with no
 * known kind counts as study. Never changes the list passed in.
 */
export function studyFirst<T>(
  items: readonly T[],
  kindOf: (item: T) => EnrolmentKind | undefined,
): T[] {
  const isInterest = (item: T) => kindOf(item) === 'interest';
  return [...items.filter((i) => !isInterest(i)), ...items.filter(isInterest)];
}
