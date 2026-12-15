/**
 * Loads what the statistics dashboards need for one student. Read-only: no new data is
 * collected. The rules for the numbers live in packages/core (`stats.ts`).
 */
import { asc, eq, isNotNull, and } from 'drizzle-orm';
import type { ActivityEvent, DayXp, StatsAnswer } from '@revisionden/core';
import { attempts, dailyXp, flashcards, items, topics, type Database } from '@revisionden/db';
import { getProgress } from '../learning/progress';
import { studentCourse } from '../learning/course-view';
import { loadReminderSettings } from '../notifications/runner';
import { limitOn, loadLimitContext } from '../daily-limit/state';
import type { ReminderSettings } from '../notifications/schedule';

export interface StudentStatsData {
  answers: StatsAnswer[];
  activity: ActivityEvent[];
  days: DayXp[];
  streak: { current: number; best: number };
  topicTitles: Map<string, string>;
  settings: ReminderSettings;
  /** The student's daily limit in minutes on a local date (workstream K7). */
  limitOn?: (day: string) => number;
  /** F36: subjects taken just for interest, kept out of grades and study effort figures. */
  interestSubjects?: ReadonlySet<string>;
  /** F36: subjects taken for study now; only these count in grades and study effort figures. */
  studySubjects?: ReadonlySet<string>;
  /** F40: the combined subject a science is reached through only (see `StudentCourse`). */
  courseOf?: (subjectId: string) => string | undefined;
  /** F40: the study combined subjects, whose grade the dashboard shows once. */
  pairedCourses?: { subjectId: string; drawsOn: string[] }[];
}

export async function loadStatsData(
  db: Database,
  studentId: string,
  now: Date,
): Promise<StudentStatsData> {
  const rows = await db
    .select({
      at: attempts.createdAt,
      score: attempts.score,
      helped: attempts.helped,
      mode: attempts.mode,
      startingTestId: attempts.startingTestId,
      topicId: topics.id,
      subjectId: topics.subjectId,
      title: topics.title,
    })
    .from(attempts)
    .innerJoin(items, eq(items.id, attempts.itemId))
    .innerJoin(topics, eq(topics.id, items.topicId))
    .where(eq(attempts.studentId, studentId))
    .orderBy(asc(attempts.createdAt));

  const reviews = await db
    .select({ at: flashcards.lastReviewedAt, subjectId: topics.subjectId })
    .from(flashcards)
    .innerJoin(topics, eq(topics.id, flashcards.topicId))
    .where(and(eq(flashcards.studentId, studentId), isNotNull(flashcards.lastReviewedAt)));

  const days = await db
    .select({ day: dailyXp.day, xp: dailyXp.xp })
    .from(dailyXp)
    .where(eq(dailyXp.studentId, studentId));
  // As the student sees it today: a lapsed streak shows as lapsed.
  const { streak } = await getProgress(db, studentId, now);

  const topicTitles = new Map(rows.map((r) => [r.topicId, r.title]));
  const answers = rows.map((r) => ({
    at: r.at.getTime(),
    score: r.score,
    // F10: a helped answer counts as wrong for mastery (masteryAt), not for accuracy.
    helped: r.helped,
    topicId: r.topicId,
    subjectId: r.subjectId,
  }));
  const activity: ActivityEvent[] = [
    ...rows.map((r) => ({
      kind: r.startingTestId
        ? ('starting_test' as const)
        : r.mode === 'test'
          ? ('test' as const)
          : ('lesson' as const),
      at: r.at.getTime(),
      subjectId: r.subjectId,
    })),
    // Only the latest review of each card is stored; reviews show as flashcard practice.
    ...reviews.map((r) => ({
      kind: 'flashcards' as const,
      at: r.at!.getTime(),
      subjectId: r.subjectId,
    })),
  ];

  // F40: answers carry their content subject (a Combined pupil's sciences), so the course's
  // content subjects decide study or interest: no answer is dropped, and each science is a row.
  const course = await studentCourse(db, studentId);
  const ofKind = (kind: 'study' | 'interest') =>
    new Set(course.subjectIds.filter((s) => course.kindOf(s) === kind));

  return {
    answers,
    activity,
    interestSubjects: ofKind('interest'),
    studySubjects: ofKind('study'),
    courseOf: (s) => course.courseOf(s),
    pairedCourses: course.combined
      .filter((c) => c.kind === 'study')
      .map(({ subjectId, drawsOn }) => ({ subjectId, drawsOn })),
    days,
    streak: { current: streak.current, best: streak.best },
    topicTitles,
    settings: await loadReminderSettings(db, studentId),
    limitOn: await loadLimitContext(db, studentId).then(
      (ctx) => (day) => limitOn(ctx, day).minutes,
    ),
  };
}
