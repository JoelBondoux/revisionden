import { clashLine, clashingChoices, studyClashes } from './courseClash';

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

  it('finds a pair a child already holds, naming the course and the subjects it covers', () => {
    expect(studyClashes(VIEWS, ['gcse-maths', 'gcse-biology', 'gcse-combined-science'])).toEqual([
      { course: 'gcse-combined-science', subjects: ['gcse-biology'] },
    ]);
    expect(studyClashes(VIEWS, ['gcse-biology', 'gcse-physics'])).toEqual([]);
  });

  it('says why in one plain line, built from the subjects it draws on', () => {
    expect(clashLine(VIEWS[0]!)).toBe(
      'Combined Science already covers Biology, Chemistry and Physics. Pick it, or pick the separate sciences.',
    );
  });
});
