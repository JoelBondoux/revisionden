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

/** The grades a target can take for this enrolment, best first, or null when none is cited. */
export function gradeScaleFor(enrolment: {
  subjectId: string;
  board: string;
  tier: string;
}): readonly string[] | null {
  const scale = GRADE_SCALES.find(
    (s) => s.subjectId === enrolment.subjectId && s.board === enrolment.board,
  );
  if (!scale) return null;
  const tier = enrolment.tier as Tier;
  if (tier === 'foundation') return scale.grades.foundation;
  if (tier === 'higher') return scale.grades.higher;
  return scale.grades.all;
}

export function isAllowedTarget(
  enrolment: { subjectId: string; board: string; tier: string },
  grade: string,
): boolean {
  return gradeScaleFor(enrolment)?.includes(grade) ?? false;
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
