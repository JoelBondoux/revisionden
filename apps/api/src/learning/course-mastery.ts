/**
 * PL2: a student's mastery across the whole of each course they have started, for the "half a
 * subject", "three quarters" and "Subject master" rewards. Topics not tried yet count as 0, so one
 * mastered topic is never a mastered subject.
 */
import { and, eq, inArray, sql } from 'drizzle-orm';
import { hidesHigherOnly } from '@revisionden/core';
import { items, mastery, topics, type Database } from '@revisionden/db';
import { courseAllowedItem, courseAllowedTopic, studentCourse } from './course-view';
import { tierAllowedItem } from './tier-filter';

export async function courseMastery(
  db: Database,
  studentId: string,
): Promise<{ subjectId: string; masteryPercent: number }[]> {
  const tried = await db
    .select({ topicId: topics.id, subjectId: topics.subjectId, value: mastery.value })
    .from(mastery)
    .innerJoin(topics, eq(topics.id, mastery.topicId))
    .where(eq(mastery.studentId, studentId));
  if (tried.length === 0) return [];

  const course = await studentCourse(db, studentId);
  const theirs = and(
    tierAllowedItem(course.subjectIds.filter((s) => hidesHigherOnly(course.tierOf(s)))),
    courseAllowedItem(course.routes),
  );
  const levels = new Map(tried.map((r) => [r.topicId, r.value]));
  const inCourse = await db
    .select({ topicId: topics.id, subjectId: topics.subjectId })
    .from(topics)
    .where(
      and(
        inArray(topics.subjectId, [...new Set(tried.map((r) => r.subjectId))]),
        courseAllowedTopic(course.routes),
        // Topics only, not the units they sit in (the map's own rule).
        sql`${topics.id} not in (select parent_topic_id from topics where parent_topic_id is not null)`,
        // A topic whose questions are all kept from this student (Higher only) is not theirs to
        // master. One with no questions yet still counts: the course is not finished without it.
        sql`(not exists (select 1 from ${items} where ${items.topicId} = ${topics.id}) or exists (select 1 from ${items} where ${items.topicId} = ${topics.id} and ${theirs}))`,
      ),
    );
  const counted = new Set(inCourse.map((r) => r.topicId));
  return [
    ...inCourse.map((r) => ({ ...r, value: levels.get(r.topicId) ?? 0 })),
    // Anything else they have mastery in (a course they have since changed) still counts.
    ...tried.filter((r) => !counted.has(r.topicId)),
  ].map((r) => ({ subjectId: r.subjectId, masteryPercent: r.value * 100 }));
}
