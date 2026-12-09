/**
 * Course views (F39, Combined Science; design docs/design/combined-science.md, schema
 * docs/design/combined-science-schema.md). A subject with `draws_on` in content/subjects has no
 * topic tree of its own: its pupils use the drawn-on subjects' topics and items, without those
 * marked separate only, and with those marked combined only. Code reads `draws_on`, never an id.
 */

/** Subject id to the subjects it draws on, in display order (from content/subjects `draws_on`). */
export type SubjectViews = ReadonlyMap<string, readonly string[]>;

/** How a pupil reaches one content subject: directly (separate), through a combined subject, or both. */
export interface CourseRoute {
  separate: boolean;
  combined: boolean;
  /** The enrolled subjects that lead here, in enrolment order. */
  via: string[];
}

/**
 * The content subjects a pupil's enrolments cover, each with how it is reached. A combined
 * subject covers the subjects it draws on (in display order); any other subject covers itself.
 */
export function courseRoutes(
  enrolled: readonly { subjectId: string }[],
  views: SubjectViews,
): Map<string, CourseRoute> {
  const routes = new Map<string, CourseRoute>();
  const reach = (subjectId: string, via: string, by: 'separate' | 'combined') => {
    const route = routes.get(subjectId) ?? { separate: false, combined: false, via: [] };
    route[by] = true;
    if (!route.via.includes(via)) route.via.push(via);
    routes.set(subjectId, route);
  };
  for (const { subjectId } of enrolled) {
    const drawsOn = views.get(subjectId);
    if (drawsOn) for (const drawn of drawsOn) reach(drawn, subjectId, 'combined');
    else reach(subjectId, subjectId, 'separate');
  }
  return routes;
}

/** An item's course marks, from its topic (and the topics above it) and its learning point. */
export interface CourseMarks {
  separateOnly: boolean;
  combinedOnly: boolean;
}

/**
 * Whether a course shows an item. The combined route hides separate-only items; the separate
 * route hides combined-only ones; a pupil reaching the subject both ways sees what either shows.
 * A subject the pupil does not reach at all shows the separate view, as before Combined Science.
 */
export function itemShownInCourse(
  item: CourseMarks,
  route: Pick<CourseRoute, 'separate' | 'combined'>,
): boolean {
  const separateView = route.separate || !route.combined;
  const shownSeparately = separateView && !item.combinedOnly;
  const shownCombined = route.combined && !item.separateOnly;
  return shownSeparately || shownCombined;
}

/**
 * Lead ruling (F40): a pupil takes Combined Science or the separate sciences, never both as study
 * subjects. Returns the subjects in `others` that clash with `subjectId`: a combined subject and
 * any subject it draws on clash, either way round. Callers pass study subjects only; interest is
 * unaffected.
 */
export function courseClashes(
  subjectId: string,
  others: readonly string[],
  views: SubjectViews,
): string[] {
  return others.filter(
    (other) =>
      other !== subjectId &&
      (views.get(subjectId)?.includes(other) || views.get(other)?.includes(subjectId)),
  );
}
