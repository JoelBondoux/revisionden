/**
 * Owner-approved short lessons (owner decision 2026-12-10: "shorten lessons on those four
 * topics", the narrow A-Level Computer Science topics 1.4.1 (e), 1.4.1 (h), 2.2.1 (c) and
 * 1.3.4 (c) that cannot reach 10 look-alike families). A single-topic lesson on a listed topic
 * has `lessonLength` questions instead of `LESSON_LENGTH`, no family twice. Rows are added only
 * when the owner confirms a final length; until then this list is empty and every topic keeps
 * the standard lesson. S4's topic-variety check imports this list too.
 */
export interface ShortLesson {
  /** The topic id, as in content. */
  topic: string;
  /** Questions in a lesson on this topic: fewer than `LESSON_LENGTH`. */
  lessonLength: number;
  approvedBy: 'owner';
  /** When the owner approved it (YYYY-MM-DD). */
  date: string;
}

export const SHORT_LESSONS: readonly ShortLesson[] = [];

/**
 * The approved short length for a topic, or undefined for the standard lesson. It applies only
 * when the topic is listed AND already has at least that many look-alike families, so a lesson
 * never needs a repeat to reach it; otherwise the earlier ruling stands (standard length, kept
 * apart). Never shortens a topic on its own.
 */
export function shortLessonLength(
  topicId: string,
  families: number,
  list: readonly ShortLesson[] = SHORT_LESSONS,
): number | undefined {
  const row = list.find((r) => r.topic === topicId);
  return row && families >= row.lessonLength ? row.lessonLength : undefined;
}
