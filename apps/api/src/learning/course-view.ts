/**
 * Course views on the server (F39, Combined Science). A subject with `draws_on` (stored by
 * content sync in subject_views) has no topics of its own: its pupils use the drawn-on subjects'
 * topics, without the separate-only ones. The rules are `courseRoutes` and `itemShownInCourse`
 * in core; this is their database form.
 */
import { eq, inArray, sql, type SQL } from 'drizzle-orm';
import { courseRoutes, type CourseRoute, type SubjectViews } from '@revisionden/core';
import { enrolments, items, subjectViews, topics, type Database } from '@revisionden/db';

/** Every combined subject and the subjects it draws on, in display order. */
export async function loadSubjectViews(db: Database): Promise<SubjectViews> {
  const rows = await db.select().from(subjectViews);
  return new Map(rows.map((r) => [r.subjectId, r.drawsOn]));
}

/** The content subjects a pupil's enrolments cover, each with how it is reached. */
export async function courseRoutesFor(
  db: Database,
  studentId: string,
): Promise<Map<string, CourseRoute>> {
  const enrolled = await db
    .select({ subjectId: enrolments.subjectId })
    .from(enrolments)
    .where(eq(enrolments.studentId, studentId))
    .orderBy(enrolments.createdAt, enrolments.subjectId);
  return courseRoutes(enrolled, await loadSubjectViews(db));
}

/** Items whose topic is in one of these subjects. */
const inSubjects = (subjectIds: readonly string[]) =>
  sql`${items.topicId} in (select ${topics.id} from ${topics} where ${inArray(topics.subjectId, [...subjectIds])})`;

/**
 * An item condition matching `itemShownInCourse`: a subject reached through a combined subject
 * hides separate-only items, and one reached only that way loses the separate view, which hides
 * combined-only items everywhere else.
 */
export function courseAllowedItem(routes: ReadonlyMap<string, CourseRoute>): SQL {
  const combined = [...routes].filter(([, r]) => r.combined).map(([s]) => s);
  const separate = [...routes].filter(([, r]) => r.separate).map(([s]) => s);
  if (combined.length === 0) return sql`not ${items.combinedOnly}`;
  const separateView =
    separate.length > 0
      ? sql`(${inSubjects(separate)} or not ${inSubjects(combined)})`
      : sql`not ${inSubjects(combined)}`;
  return sql`((${separateView} and not ${items.combinedOnly}) or (${inSubjects(combined)} and not ${items.separateOnly}))`;
}
