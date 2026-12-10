/**
 * Target grades (workstream K8, docs/PRODUCT_RULES.md "Statistics dashboards", Target grades).
 * Each enrolled subject has two targets: one set by either parent and the child's own. Both must
 * be on that qualification's grade scale. Grade scales are regulated facts, so each one carries
 * its official Ofqual citation (docs/VERIFICATION.md) and a subject, board and tier with no cited
 * scale has none: no target can be set for it yet.
 */
import { z } from 'zod';

/** A citation record as in docs/VERIFICATION.md section 2. */
export interface ScaleCitation {
  source_type: 'ofqual';
  publisher: string;
  title: string;
  document_ref: string;
  url: string;
  location: string;
  quote: string;
  supports: string[];
  retrieved_at: string;
  sha256: string;
}

type Tier = 'foundation' | 'higher' | 'none' | 'not_sure';

export interface GradeScale {
  subjectId: string;
  board: string;
  /** Grades by tier, best first; `all` is used when the tier is not chosen or has no tiers. */
  grades: { foundation: readonly string[]; higher: readonly string[]; all: readonly string[] };
  citations: readonly ScaleCitation[];
}

/**
 * Ofqual's rules for every GCSE (9 to 1), on gov.uk under the Open Government Licence v3.0. Owner
 * ruling (Q8, 2026-12-01; decision 0013): no exam board text is quoted or stored here, so the scale is cited from
 * the regulator, not from a board's specification.
 */
const OFQUAL_GCSE_QUALIFICATION_LEVEL = {
  source_type: 'ofqual',
  publisher: 'Ofqual',
  title: 'GCSE (9 to 1) Qualification Level Conditions and Requirements',
  document_ref: 'gov.uk publication, updated 14 July 2026',
  url: 'https://www.gov.uk/government/publications/gcse-9-to-1-qualification-level-conditions/gcse-9-to-1-qualification-level-conditions-and-requirements',
  location:
    'Requirements in relation to the specified levels of attainment to be used for GCSE Qualifications (Condition GCSE3.1), Specified levels of attainment for GCSE Qualifications other than double award qualifications',
  retrieved_at: '2026-12-01',
  /** Of the page body HTML as served by the gov.uk content API. */
  sha256: 'b74be8d62c50efa1534bac264f8f71157cbc03f2c056ebef1307ede8f763b67c',
} as const;

const OFQUAL_GCSE_MATHS_SUBJECT_LEVEL = {
  source_type: 'ofqual',
  publisher: 'Ofqual',
  title: 'GCSE (9 to 1) Subject Level Conditions and Requirements for Mathematics',
  document_ref: 'Ofqual/17/6160 (February 2017)',
  url: 'https://assets.publishing.service.gov.uk/media/5a80549de5274a2e8ab4f874/GCSE_Subject_Level_Conditions_for_Mathematics_Feb_17.pdf',
  location:
    'Tiering requirements, Grades available at each tier, paragraphs 4 and 5 (page 14; PDF page 15)',
  retrieved_at: '2026-12-01',
  sha256: 'ea7f34e22be32aaeecce301fcf190f84202648990cacb8d16738ae09fbc6a53c',
} as const;

export const GRADE_SCALES: readonly GradeScale[] = [
  {
    subjectId: 'gcse-maths',
    board: 'Edexcel',
    grades: {
      foundation: ['5', '4', '3', '2', '1', 'U'],
      higher: ['9', '8', '7', '6', '5', '4', '3', 'U'],
      all: ['9', '8', '7', '6', '5', '4', '3', '2', '1', 'U'],
    },
    citations: [
      {
        ...OFQUAL_GCSE_QUALIFICATION_LEVEL,
        quote:
          'an awarding organisation must ensure that the specified levels of attainment take the form of a nine-point scale from 9 to 1, where 9 represents the highest level of attainment.',
        supports: ['grade scale 9 to 1'],
      },
      {
        ...OFQUAL_GCSE_QUALIFICATION_LEVEL,
        quote:
          'A Learner who does not meet the criteria to be awarded a specified level of attainment on the nine-point scale must be issued with a result of ‘unclassified’.',
        supports: ['grade U'],
      },
      {
        ...OFQUAL_GCSE_MATHS_SUBJECT_LEVEL,
        quote:
          'A Learner who takes foundation tier assessments must be awarded a grade within the range of 1 to 5, or be unclassified.',
        supports: ['foundation tier grades'],
      },
      {
        ...OFQUAL_GCSE_MATHS_SUBJECT_LEVEL,
        quote:
          'A Learner who takes higher tier assessments must be awarded a grade within the range of 4 to 9, or be unclassified. However, if the mark achieved by such a Learner is a small number of marks below the 4/3 grade boundary, that Learner may be awarded a grade 3.',
        supports: ['higher tier grades'],
      },
    ],
  },
];

/**
 * A content subject's award (content/subjects `award`, synced to `subject_views`). Only a double
 * award (GCSE Combined Science) changes the scale; a single award uses the subject's own.
 */
export type SubjectAward = 'double';

/** A grade scale fixed by the award, the same for every subject and board with that award. */
export interface AwardGradeScale {
  award: SubjectAward;
  grades: GradeScale['grades'];
  citations: readonly ScaleCitation[];
}

/**
 * Ofqual's rules for GCSE Combined Science (Ofqual's subject-level conditions; publication page
 * updated 13 July 2015). Read fresh from gov.uk on 2026-12-09 (lead ruling, F40).
 */
const OFQUAL_GCSE_COMBINED_SCIENCE_SUBJECT_LEVEL = {
  source_type: 'ofqual',
  publisher: 'Ofqual',
  title: 'GCSE Subject Level Conditions and Requirements for Combined Science',
  document_ref: 'gov.uk publication, July 2015',
  url: 'https://assets.publishing.service.gov.uk/media/5d35b71aed915d0d083f29b7/gcse-subject-level-conditions-and-requirements-for-combined-science.pdf',
  location:
    'Tiering requirements, Awarding of grades in each tier, paragraphs 6 and 7 (page 18; PDF page 19)',
  retrieved_at: '2026-12-09',
  sha256: 'ff58cd4e87e3501baf741f8467caa345993d01d0afc2a219c96c0ced105880bd',
} as const;

/** The 17 paired grades, best first, as Ofqual lists them. */
const DOUBLE_AWARD_GRADES = [
  '9-9',
  '9-8',
  '8-8',
  '8-7',
  '7-7',
  '7-6',
  '6-6',
  '6-5',
  '5-5',
  '5-4',
  '4-4',
  '4-3',
  '3-3',
  '3-2',
  '2-2',
  '2-1',
  '1-1',
] as const;
const pairedRange = (best: string, worst: string) =>
  DOUBLE_AWARD_GRADES.slice(
    DOUBLE_AWARD_GRADES.indexOf(best as never),
    DOUBLE_AWARD_GRADES.indexOf(worst as never) + 1,
  );

export const AWARD_GRADE_SCALES: readonly AwardGradeScale[] = [
  {
    award: 'double',
    grades: {
      foundation: [...pairedRange('5-5', '1-1'), 'U'],
      // 4-4 to 9-9, plus the 4-3 Ofqual allows just below the 4-4 boundary.
      higher: [...pairedRange('9-9', '4-3'), 'U'],
      all: [...DOUBLE_AWARD_GRADES, 'U'],
    },
    citations: [
      {
        ...OFQUAL_GCSE_QUALIFICATION_LEVEL,
        location: 'Specified levels of attainment for GCSE double award qualifications',
        retrieved_at: '2026-12-09',
        quote:
          'An awarding organisation must ensure that the specified levels of attainment for a GCSE double award qualification which it makes available take the form of a 17-point scale in the following format, with 9-9 representing the highest level of attainment –',
        supports: ['double award grade scale 9-9 to 1-1'],
      },
      {
        ...OFQUAL_GCSE_QUALIFICATION_LEVEL,
        location: 'Specified levels of attainment for GCSE double award qualifications',
        retrieved_at: '2026-12-09',
        quote:
          '9-9, 9-8, 8-8, 8-7, 7-7, 7-6, 6-6, 6-5, 5-5, 5-4, 4-4, 4-3, 3-3, 3-2, 2-2, 2-1, 1-1',
        supports: ['double award grade scale 9-9 to 1-1'],
      },
      {
        ...OFQUAL_GCSE_QUALIFICATION_LEVEL,
        location: 'Specified levels of attainment for GCSE double award qualifications',
        retrieved_at: '2026-12-09',
        quote:
          'A Learner who does not meet the criteria to be awarded a specified level of attainment on the above scale must be issued with a result of ‘unclassified’.',
        supports: ['grade U'],
      },
      {
        ...OFQUAL_GCSE_COMBINED_SCIENCE_SUBJECT_LEVEL,
        quote:
          'A Learner who takes foundation tier assessments must be awarded a grade within the range of 1-1 to 5-5, or be unclassified.',
        supports: ['foundation tier grades'],
      },
      {
        ...OFQUAL_GCSE_COMBINED_SCIENCE_SUBJECT_LEVEL,
        quote:
          'A Learner who takes higher tier assessments must be awarded a grade within the range of 4-4 to 9-9, or be unclassified.',
        supports: ['higher tier grades'],
      },
      {
        ...OFQUAL_GCSE_COMBINED_SCIENCE_SUBJECT_LEVEL,
        quote:
          'However, if the mark achieved by such a Learner is a small number of marks below the lower 4-4 grade boundary, that Learner may be awarded a grade 4-3.',
        supports: ['higher tier grade 4-3'],
      },
    ],
  },
];

/**
 * The grades a target can take for this enrolment, best first, or null when none is cited. A
 * double-award subject (from content, never a subject id) takes the paired scale on any board.
 */
export function gradeScaleFor(
  enrolment: {
    subjectId: string;
    board: string;
    tier: string;
  },
  award?: SubjectAward | null,
): readonly string[] | null {
  const scale = award
    ? AWARD_GRADE_SCALES.find((s) => s.award === award)
    : GRADE_SCALES.find((s) => s.subjectId === enrolment.subjectId && s.board === enrolment.board);
  if (!scale) return null;
  const tier = enrolment.tier as Tier;
  if (tier === 'foundation') return scale.grades.foundation;
  if (tier === 'higher') return scale.grades.higher;
  return scale.grades.all;
}

export function isAllowedTarget(
  enrolment: { subjectId: string; board: string; tier: string },
  grade: string,
  award?: SubjectAward | null,
): boolean {
  return gradeScaleFor(enrolment, award)?.includes(grade) ?? false;
}

/** PUT /v1/students/:id/target-grades/:subjectId: a grade, or null to clear it. */
export const TargetGradeRequestSchema = z
  .object({ targetGrade: z.string().min(1).max(3).nullable() })
  .strict();
export type TargetGradeRequest = z.infer<typeof TargetGradeRequestSchema>;

export const SubjectTargetSchema = z
  .object({
    subjectId: z.string(),
    name: z.string(),
    /** Set by either parent. */
    parentTarget: z.string().nullable(),
    /** The child's own target, set by the child on My stats. */
    studentTarget: z.string().nullable(),
    /** The grades either target may take, best first; null when no cited scale exists yet. */
    grades: z.array(z.string()).nullable(),
  })
  .strict();
export type SubjectTarget = z.infer<typeof SubjectTargetSchema>;

/**
 * Both targets for each enrolled subject: GET /v1/students/:id/target-grades (parent) and the
 * `targets` on the student's own stats.
 */
export const TargetGradesSchema = z.object({ subjects: z.array(SubjectTargetSchema) }).strict();
export type TargetGrades = z.infer<typeof TargetGradesSchema>;
