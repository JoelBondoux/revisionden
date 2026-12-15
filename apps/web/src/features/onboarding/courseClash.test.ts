import { clashLine, clashingChoices, reportedClash } from './courseClash';

const VIEWS = [
  {
    subjectId: 'gcse-combined-science',
    drawsOn: ['gcse-biology', 'gcse-chemistry', 'gcse-physics'],
  },
  { subjectId: 'gcse-maths', drawsOn: [] },
];

describe('Combined Science clashes (W36)', () => {
  it('greys out the separate sciences once Combined Science is chosen', () => {
    expect([...clashingChoices(VIEWS, ['gcse-combined-science'])].sort()).toEqual([
      'gcse-biology',
      'gcse-chemistry',
      'gcse-physics',
    ]);
  });

  it('greys out Combined Science once any separate science is chosen', () => {
    expect([...clashingChoices(VIEWS, ['gcse-physics', 'gcse-maths'])]).toEqual([
      'gcse-combined-science',
    ]);
  });

  it('greys out nothing when nothing clashes, or the views are not known yet', () => {
    expect(clashingChoices(VIEWS, ['gcse-maths']).size).toBe(0);
    expect(clashingChoices([], ['gcse-combined-science']).size).toBe(0);
  });

  it('says why in one plain line, built from the subjects it draws on', () => {
    expect(clashLine(VIEWS[0]!)).toBe(
      'Combined Science already covers Biology, Chemistry and Physics. Pick it, or pick the separate sciences.',
    );
  });

  describe('which subject in a reported clash is the course (W38)', () => {
    const biology = { subjectId: 'gcse-biology', clashesWith: ['gcse-combined-science'] };
    const combined = { subjectId: 'gcse-combined-science', clashesWith: ['gcse-biology'] };
    const course = { course: 'gcse-combined-science', subjects: ['gcse-biology'] };

    it('picks the course the subject list marks, when the separate science is listed first', () => {
      expect(reportedClash([biology, combined], VIEWS)).toEqual(course);
    });

    it('picks the course the subject list marks, when the course is listed first', () => {
      expect(reportedClash([combined, biology], VIEWS)).toEqual(course);
    });

    it('gives the same answer in either order before the subject list has loaded', () => {
      expect(reportedClash([biology, combined], [])).toEqual(
        reportedClash([combined, biology], []),
      );
    });

    it('reports nothing when nothing clashes', () => {
      expect(reportedClash([{ subjectId: 'gcse-maths' }], VIEWS)).toBeNull();
    });
  });
});
