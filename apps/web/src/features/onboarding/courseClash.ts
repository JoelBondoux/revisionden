/**
 * Combined Science and the separate sciences (W36; design docs/design/combined-science.md, lead
 * rulings 2026-12-09). A course that draws on other subjects (`drawsOn`, from GET /v1/subjects)
 * covers them, so a child takes it or them for study, never both. Interest subjects are exempt:
 * callers pass study choices only. Reads the relation from the data, never a subject id.
 */
import { findSubject } from '@revisionden/core';

export interface SubjectView {
  subjectId: string;
  drawsOn: readonly string[];
}

const courses = (views: readonly SubjectView[]) => views.filter((v) => v.drawsOn.length > 0);

/** The choices to grey out, given the study subjects already chosen. */
export function clashingChoices(
  views: readonly SubjectView[],
  chosen: readonly string[],
): Set<string> {
  const out = new Set<string>();
  for (const course of courses(views)) {
    if (chosen.includes(course.subjectId)) course.drawsOn.forEach((s) => out.add(s));
    if (course.drawsOn.some((s) => chosen.includes(s))) out.add(course.subjectId);
  }
  for (const s of chosen) out.delete(s);
  return out;
}

const nameOf = (id: string) => findSubject(id)?.name ?? id;

const list = (names: string[]) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;

/** "Combined Science already covers Biology, Chemistry and Physics. Pick it, or pick …" */
export function clashLine(course: SubjectView): string {
  return `${nameOf(course.subjectId)} already covers ${list(course.drawsOn.map(nameOf))}. Pick it, or pick the separate sciences.`;
}

/** The server refused a clashing study subject (409 `combined_clash`, F's #721). */
export const COMBINED_CLASH = 'combined_clash';

/** The reason to show for a refusal: from the course when known, else the design's own line. */
export function refusalLine(views: readonly SubjectView[]): string {
  const course = courses(views)[0];
  return course
    ? clashLine(course)
    : 'Combined Science already covers Biology, Chemistry and Physics. Pick it, or pick the separate sciences.';
}

/**
 * An existing pair the server reports (`clashesWith` on GET /v1/students/:id/subjects, F40): the
 * course first (the subject with the most clashes), then the subjects it clashes with. Null when
 * nothing clashes. The rule itself lives on the server.
 */
export function reportedClash(
  subjects: readonly { subjectId: string; clashesWith?: readonly string[] }[],
): { course: string; subjects: readonly string[] } | null {
  const course = [...subjects]
    .filter((s) => (s.clashesWith ?? []).length > 0)
    .sort((a, b) => (b.clashesWith?.length ?? 0) - (a.clashesWith?.length ?? 0))[0];
  return course ? { course: course.subjectId, subjects: course.clashesWith ?? [] } : null;
}

/** "Combined Science, Biology and Physics" from subject ids. */
export const listNames = (ids: readonly string[]) => list(ids.map(nameOf));
