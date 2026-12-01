import { describe, expect, it } from 'vitest';
import {
  GRADE_SCALES,
  gradeScaleFor,
  isAllowedTarget,
  TargetGradeRequestSchema,
  TargetGradesSchema,
} from './target-grades';

const maths = (tier: 'foundation' | 'higher' | 'none' | 'not_sure', board = 'Edexcel') => ({
  subjectId: 'gcse-maths',
  board,
  tier,
});

describe('grade scales', () => {
  it('gives the Edexcel GCSE Maths higher tier grades 9 to 3 and U, best first', () => {
    expect(gradeScaleFor(maths('higher'))).toEqual(['9', '8', '7', '6', '5', '4', '3', 'U']);
  });

  it('gives the foundation tier grades 5 to 1 and U', () => {
    expect(gradeScaleFor(maths('foundation'))).toEqual(['5', '4', '3', '2', '1', 'U']);
  });

  it('gives the whole 9 to 1 scale while the tier is not chosen', () => {
    expect(gradeScaleFor(maths('not_sure'))).toEqual([
      '9',
      '8',
      '7',
      '6',
      '5',
      '4',
      '3',
      '2',
      '1',
      'U',
    ]);
  });

  it('has no scale where no official citation is stored yet', () => {
    expect(gradeScaleFor(maths('higher', 'AQA'))).toBeNull();
    expect(gradeScaleFor(maths('higher', 'not_sure'))).toBeNull();
    expect(gradeScaleFor({ subjectId: 'alevel-maths', board: 'Edexcel', tier: 'none' })).toBeNull();
  });

  it('cites Ofqual on gov.uk (Open Government Licence) for every scale', () => {
    for (const scale of GRADE_SCALES) {
      expect(scale.citations.length).toBeGreaterThan(0);
      for (const c of scale.citations) {
        expect(c.source_type).toBe('ofqual');
        expect(c.publisher).toBe('Ofqual');
        expect(c.url).toMatch(/^https:\/\/(www\.gov\.uk|assets\.publishing\.service\.gov\.uk)\//);
        expect(c.quote.split(/\s+/).length).toBeLessThanOrEqual(50);
      }
    }
  });

  it('stores no exam board text: no board-owned quote, publisher or link (owner ruling)', () => {
    const boardHosts = /pearson\.com|aqa\.org\.uk|ocr\.org\.uk|eduqas\.co\.uk|wjec\.co\.uk/i;
    for (const scale of GRADE_SCALES) {
      for (const c of scale.citations) {
        expect(c.publisher).not.toMatch(/pearson|edexcel|aqa|ocr|eduqas|wjec/i);
        expect(c.url).not.toMatch(boardHosts);
        expect(c.quote).not.toMatch(/pearson|edexcel/i);
      }
    }
  });

  it('cites the 9 to 1 scale, unclassified, and each maths tier', () => {
    const supports = GRADE_SCALES.flatMap((s) => s.citations.flatMap((c) => c.supports));
    expect(supports).toEqual(
      expect.arrayContaining([
        'grade scale 9 to 1',
        'grade U',
        'foundation tier grades',
        'higher tier grades',
      ]),
    );
  });
});

describe('allowed targets', () => {
  it('accepts a grade on the scale and refuses one off it', () => {
    expect(isAllowedTarget(maths('higher'), '7')).toBe(true);
    expect(isAllowedTarget(maths('higher'), '2')).toBe(false);
    expect(isAllowedTarget(maths('foundation'), '6')).toBe(false);
    expect(isAllowedTarget(maths('higher'), 'A*')).toBe(false);
  });

  it('refuses every grade where there is no scale', () => {
    expect(isAllowedTarget(maths('higher', 'AQA'), '7')).toBe(false);
  });
});

describe('target grade schemas', () => {
  it('takes a grade or null to clear it', () => {
    expect(TargetGradeRequestSchema.parse({ targetGrade: '7' })).toEqual({ targetGrade: '7' });
    expect(TargetGradeRequestSchema.parse({ targetGrade: null })).toEqual({ targetGrade: null });
    expect(() => TargetGradeRequestSchema.parse({})).toThrow();
    expect(() => TargetGradeRequestSchema.parse({ targetGrade: '' })).toThrow();
  });

  it('describes both targets per enrolled subject: the parent’s and the child’s own', () => {
    expect(
      TargetGradesSchema.parse({
        subjects: [
          {
            subjectId: 'gcse-maths',
            name: 'Maths',
            parentTarget: '7',
            studentTarget: '8',
            grades: ['9', 'U'],
          },
          {
            subjectId: 'gcse-history',
            name: 'History',
            parentTarget: null,
            studentTarget: null,
            grades: null,
          },
        ],
      }).subjects,
    ).toHaveLength(2);
    expect(() =>
      TargetGradesSchema.parse({
        subjects: [{ subjectId: 'x', name: 'X', targetGrade: '7', grades: null }],
      }),
    ).toThrow();
  });
});
