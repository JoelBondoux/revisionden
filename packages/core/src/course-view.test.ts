import { describe, expect, it } from 'vitest';
import { courseClashes, courseRoutes, itemShownInCourse, type SubjectViews } from './course-view';

/**
 * F39 (Combined Science, design docs/design/combined-science.md; owner "offer combined and
 * separate", 2026-12-08). A subject with `draws_on` has no tree of its own: its pupils use the
 * drawn-on subjects' topics, without the separate-only ones. Code reads `draws_on`, never an id.
 */
const views: SubjectViews = new Map([
  ['gcse-combined-science', ['gcse-biology', 'gcse-chemistry', 'gcse-physics']],
]);

describe('which content subjects an enrolment covers', () => {
  it('a plain subject covers itself, by the separate route', () => {
    expect(courseRoutes([{ subjectId: 'gcse-maths' }], views)).toEqual(
      new Map([['gcse-maths', { separate: true, combined: false, via: ['gcse-maths'] }]]),
    );
  });

  it('a subject that draws on others covers them, by the combined route, in display order', () => {
    const routes = courseRoutes([{ subjectId: 'gcse-combined-science' }], views);
    expect([...routes.keys()]).toEqual(['gcse-biology', 'gcse-chemistry', 'gcse-physics']);
    expect(routes.get('gcse-physics')).toEqual({
      separate: false,
      combined: true,
      via: ['gcse-combined-science'],
    });
  });

  it('a pupil holding both (an older pair, kept working) reaches a science by both routes', () => {
    const routes = courseRoutes(
      [{ subjectId: 'gcse-combined-science' }, { subjectId: 'gcse-physics' }],
      views,
    );
    expect(routes.get('gcse-physics')).toEqual({
      separate: true,
      combined: true,
      via: ['gcse-combined-science', 'gcse-physics'],
    });
    expect(routes.get('gcse-biology')).toMatchObject({ separate: false, combined: true });
  });

  it('with no views known, every subject covers only itself', () => {
    expect([...courseRoutes([{ subjectId: 'gcse-combined-science' }], new Map()).keys()]).toEqual([
      'gcse-combined-science',
    ]);
  });
});

describe('which items a course shows', () => {
  const plain = { separateOnly: false, combinedOnly: false };
  const separateOnly = { separateOnly: true, combinedOnly: false };
  const combinedOnly = { separateOnly: false, combinedOnly: true };
  const bySeparate = { separate: true, combined: false };
  const byCombined = { separate: false, combined: true };
  const byBoth = { separate: true, combined: true };

  it('the combined route hides separate-only items and shows combined-only ones', () => {
    expect(itemShownInCourse(plain, byCombined)).toBe(true);
    expect(itemShownInCourse(separateOnly, byCombined)).toBe(false);
    expect(itemShownInCourse(combinedOnly, byCombined)).toBe(true);
  });

  it('the separate route shows separate-only items and hides combined-only ones', () => {
    expect(itemShownInCourse(plain, bySeparate)).toBe(true);
    expect(itemShownInCourse(separateOnly, bySeparate)).toBe(true);
    expect(itemShownInCourse(combinedOnly, bySeparate)).toBe(false);
  });

  it('both routes show what either shows', () => {
    expect(itemShownInCourse(separateOnly, byBoth)).toBe(true);
    expect(itemShownInCourse(combinedOnly, byBoth)).toBe(true);
  });

  it('a subject the pupil does not reach shows the separate view, as today', () => {
    const none = { separate: false, combined: false };
    expect(itemShownInCourse(plain, none)).toBe(true);
    expect(itemShownInCourse(separateOnly, none)).toBe(true);
    expect(itemShownInCourse(combinedOnly, none)).toBe(false);
  });
});

describe('courseClashes (lead ruling: Combined or separate sciences, never both as study)', () => {
  const views: SubjectViews = new Map([
    ['gcse-combined-science', ['gcse-biology', 'gcse-chemistry', 'gcse-physics']],
  ]);

  it('a separate science clashes with a Combined subject that draws on it', () => {
    expect(courseClashes('gcse-physics', ['gcse-maths', 'gcse-combined-science'], views)).toEqual([
      'gcse-combined-science',
    ]);
  });

  it('a Combined subject clashes with each separate science it draws on, in the order given', () => {
    expect(
      courseClashes('gcse-combined-science', ['gcse-physics', 'gcse-maths', 'gcse-biology'], views),
    ).toEqual(['gcse-physics', 'gcse-biology']);
  });

  it('unrelated subjects, and the subject itself, never clash', () => {
    expect(courseClashes('gcse-maths', ['gcse-physics', 'gcse-combined-science'], views)).toEqual(
      [],
    );
    expect(courseClashes('gcse-physics', ['gcse-physics', 'gcse-biology'], views)).toEqual([]);
  });
});
