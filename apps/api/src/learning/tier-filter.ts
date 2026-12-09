/**
 * Tier filter on the server (F30): items a pupil may be picked, given their tier in each subject,
 * and leaving out items their family has an open report on (F34).
 * A Foundation pupil (and a Not sure one, see `NOT_SURE_SEES_HIGHER` in core) is never served an
 * item marked `higher_only` in that subject. Every route that picks items for a pupil adds this
 * condition to its own; answering an item already on screen is not affected.
 */
import { and, inArray, sql, type SQL } from 'drizzle-orm';
import { hidesHigherOnly } from '@revisionden/core';
import { itemReports, items, students, topics, type Database } from '@revisionden/db';
import { courseAllowedItem, studentCourse } from './course-view';

/**
 * The pupil's content subjects in which Higher-only items are hidden. A science taken through
 * Combined Science uses the Combined enrolment's one tier (F40).
 */
export async function subjectsHidingHigher(db: Database, studentId: string): Promise<string[]> {
  const course = await studentCourse(db, studentId);
  return course.subjectIds.filter((s) => hidesHigherOnly(course.tierOf(s)));
}

/** An item condition: not Higher-only, or outside the subjects that hide them. */
export function tierAllowedItem(hiddenSubjectIds: readonly string[]): SQL | undefined {
  if (hiddenSubjectIds.length === 0) return undefined;
  return sql`(not ${items.higherOnly} or ${items.topicId} not in (select ${topics.id} from ${topics} where ${inArray(topics.subjectId, [...hiddenSubjectIds])}))`;
}

/**
 * F34: not an item the pupil's family has an open report on. A report over the family's daily
 * cap hides the item only for that family (until triage decides or a newer version arrives).
 */
export function notReportedByFamilyOf(studentId: string): SQL {
  // Only a report of this version or later hides it: a newer version lifts the family's own
  // hide, as a newer version lifts a confirmed-error quarantine.
  return sql`not exists (select 1 from ${itemReports} join ${students} on ${students.familyId} = ${itemReports.familyId} where ${students.id} = ${studentId} and ${itemReports.status} = 'open' and ${itemReports.itemId} = ${items.contentId} and ${itemReports.itemVersion} >= ${items.version})`;
}

/**
 * `base` narrowed to the items this pupil may be picked: their tier (F30), their course (F40: a
 * Combined pupil never gets a separate-only item) and their family's reports (F34).
 */
export async function pickableFor(db: Database, studentId: string, base: SQL): Promise<SQL> {
  const course = await studentCourse(db, studentId);
  return and(
    base,
    tierAllowedItem(course.subjectIds.filter((s) => hidesHigherOnly(course.tierOf(s)))),
    courseAllowedItem(course.routes),
    notReportedByFamilyOf(studentId),
  )!;
}
