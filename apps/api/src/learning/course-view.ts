/**
 * Course views on the server (F39, F40: Combined Science). A subject with `draws_on` (stored by
 * content sync in subject_views) has no topics of its own: its pupils use the drawn-on subjects'
 * topics, without the separate-only ones. The rules are `courseRoutes` and `itemShownInCourse`
 * in core; this is their database form. Every path that reads a pupil's subjects goes through
 * `studentCourse` (F40), so a Combined pupil sees each science as its own subject.
 */
import { and, eq, inArray, sql, type SQL } from 'drizzle-orm';
import {
  courseClashes,
  courseRoutes,
  TierSchema,
  type CourseRoute,
  type EnrolmentKind,
  type StudentTier,
  type SubjectAward,
  type SubjectViews,
} from '@revisionden/core';
import { enrolments, items, subjectViews, topics, type Database } from '@revisionden/db';
import { ApiError } from '../errors';

/** Every combined subject and the subjects it draws on, in display order. */
export async function loadSubjectViews(db: Database): Promise<SubjectViews> {
  const rows = await db.select().from(subjectViews);
  return new Map(rows.map((r) => [r.subjectId, r.drawsOn]));
}

/** F40: each subject's award from content (only `double` is stored), for its grade scale. */
export async function loadSubjectAwards(db: Database): Promise<Map<string, SubjectAward>> {
  const rows = await db.select().from(subjectViews);
  return new Map(
    rows.flatMap((r) => (r.award === 'double' ? [[r.subjectId, 'double' as const]] : [])),
  );
}

/** A pupil's course: the content subjects they take, how each is reached, and its tier and kind. */
export interface StudentCourse {
  routes: Map<string, CourseRoute>;
  /** Content subjects, in enrolment order (a combined subject's in its display order). */
  subjectIds: string[];
  /** The tier for a content subject: its own enrolment's, else the combined enrolment's. */
  tierOf(subjectId: string): StudentTier;
  /** Study when any enrolment leading here is a study one (F36), else interest. */
  kindOf(subjectId: string): EnrolmentKind;
  /**
   * The combined subject a content subject is reached through, when it is reached only that way
   * (F40: the web labels or groups it). Undefined for a separate (or both-ways) subject.
   */
  courseOf(subjectId: string): string | undefined;
  /** The pupil's combined enrolments, each with the subjects it draws on, in display order. */
  combined: { subjectId: string; drawsOn: string[]; kind: EnrolmentKind }[];
}

export async function studentCourse(db: Database, studentId: string): Promise<StudentCourse> {
  const enrolled = await db
    .select({ subjectId: enrolments.subjectId, tier: enrolments.tier, kind: enrolments.kind })
    .from(enrolments)
    .where(eq(enrolments.studentId, studentId))
    .orderBy(enrolments.createdAt, enrolments.subjectId);
  const views = await loadSubjectViews(db);
  const routes = courseRoutes(enrolled, views);
  const bySubject = new Map(enrolled.map((e) => [e.subjectId, e]));
  return {
    routes,
    subjectIds: [...routes.keys()],
    tierOf(subjectId) {
      const route = routes.get(subjectId);
      // A direct enrolment's own tier first (the separate course), then the combined one's.
      const via = bySubject.get(subjectId) ?? (route ? bySubject.get(route.via[0]!) : undefined);
      return TierSchema.parse(via?.tier ?? 'not_sure');
    },
    kindOf(subjectId) {
      const via = routes.get(subjectId)?.via ?? [];
      return via.some((s) => bySubject.get(s)?.kind === 'study') ? 'study' : 'interest';
    },
    courseOf(subjectId) {
      const route = routes.get(subjectId);
      if (!route?.combined || route.separate) return undefined;
      return route.via.find((v) => views.has(v));
    },
    combined: enrolled
      .filter((e) => views.has(e.subjectId))
      .map((e) => ({
        subjectId: e.subjectId,
        drawsOn: [...views.get(e.subjectId)!],
        kind: e.kind,
      })),
  };
}

/** The content subjects a pupil's enrolments cover, each with how it is reached. */
export async function courseRoutesFor(
  db: Database,
  studentId: string,
): Promise<Map<string, CourseRoute>> {
  return (await studentCourse(db, studentId)).routes;
}

/**
 * A condition matching `itemShownInCourse` for rows with a subject and the two course marks: a
 * subject reached through a combined subject hides separate-only rows, and one reached only that
 * way loses the separate view, which hides combined-only rows everywhere else.
 */
function courseAllowed(
  routes: ReadonlyMap<string, CourseRoute>,
  inSubjects: (subjectIds: readonly string[]) => SQL,
  marks: { separateOnly: SQL; combinedOnly: SQL },
): SQL {
  const combined = [...routes].filter(([, r]) => r.combined).map(([s]) => s);
  const separate = [...routes].filter(([, r]) => r.separate).map(([s]) => s);
  if (combined.length === 0) return sql`not ${marks.combinedOnly}`;
  const separateView =
    separate.length > 0
      ? sql`(${inSubjects(separate)} or not ${inSubjects(combined)})`
      : sql`not ${inSubjects(combined)}`;
  return sql`((${separateView} and not ${marks.combinedOnly}) or (${inSubjects(combined)} and not ${marks.separateOnly}))`;
}

/** Items the pupil's course shows. */
export function courseAllowedItem(routes: ReadonlyMap<string, CourseRoute>): SQL {
  return courseAllowed(
    routes,
    (subjectIds) =>
      sql`${items.topicId} in (select ${topics.id} from ${topics} where ${inArray(topics.subjectId, [...subjectIds])})`,
    { separateOnly: sql`${items.separateOnly}`, combinedOnly: sql`${items.combinedOnly}` },
  );
}

/** Topics the pupil's course shows (the map and topic lists). */
export function courseAllowedTopic(routes: ReadonlyMap<string, CourseRoute>): SQL {
  return courseAllowed(routes, (subjectIds) => inArray(topics.subjectId, [...subjectIds]), {
    separateOnly: sql`${topics.separateOnly}`,
    combinedOnly: sql`${topics.combinedOnly}`,
  });
}

/** 409 `combined_clash` naming the subjects in the way (lead ruling, F40). */
function clashError(subjectId: string, clashes: string[]) {
  return new ApiError(
    409,
    'combined_clash',
    'Combined Science and a separate science cannot both be study subjects',
    clashes.map((other) => `${subjectId}: clashes with ${other}`),
  );
}

/**
 * Refuses a NEW study subject that clashes with one of the pupil's study subjects (Combined
 * Science and a separate science it draws on). Interest subjects never clash, and pairs that
 * already exist are left alone (see `studyClashes`). Throws 409 `combined_clash`.
 */
export async function refuseStudyClash(db: Database, studentId: string, subjectId: string) {
  const study = await db
    .select({ subjectId: enrolments.subjectId })
    .from(enrolments)
    .where(and(eq(enrolments.studentId, studentId), eq(enrolments.kind, 'study')));
  const clashes = courseClashes(
    subjectId,
    study.map((r) => r.subjectId),
    await loadSubjectViews(db),
  );
  if (clashes.length > 0) throw clashError(subjectId, clashes);
}

/** The same rule for a list of new study subjects chosen together (the add-a-child form). */
export async function refuseClashingChoices(db: Database, subjectIds: readonly string[]) {
  const views = await loadSubjectViews(db);
  for (const subjectId of subjectIds) {
    const clashes = courseClashes(subjectId, subjectIds, views);
    if (clashes.length > 0) throw clashError(subjectId, clashes);
  }
}

/**
 * For the parent's Subjects page: each study subject's clashing study subjects, so an existing
 * pair (from before the rule) keeps working and the parent is asked to pick one.
 */
export async function studyClashes(
  db: Database,
  rows: readonly { subjectId: string; kind: EnrolmentKind }[],
): Promise<Map<string, string[]>> {
  const study = rows.filter((r) => r.kind === 'study').map((r) => r.subjectId);
  const views = await loadSubjectViews(db);
  const out = new Map<string, string[]>();
  for (const subjectId of study) {
    const clashes = courseClashes(subjectId, study, views);
    if (clashes.length > 0) out.set(subjectId, clashes);
  }
  return out;
}
