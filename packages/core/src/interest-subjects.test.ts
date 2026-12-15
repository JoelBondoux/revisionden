import { describe, expect, it } from 'vitest';
import {
  AddSubjectRequestSchema,
  ParentUpdateSubjectRequestSchema,
  StudentAddSubjectRequestSchema,
  UpdateSubjectChoiceRequestSchema,
} from './onboarding-schemas';
import { EnrolmentKindSchema, EnrolmentSchema } from './schemas';
import { enrolmentKind, studyFirst, validateInterestChoice } from './interest-subjects';

/** F36 (owner approved 2026-12-08): interest subjects are never graded; rewards accrue as normal. */
describe('enrolment kind', () => {
  it('is study or interest, and an enrolment without one is a study subject', () => {
    expect(EnrolmentKindSchema.options).toEqual(['study', 'interest']);
    const parsed = EnrolmentSchema.parse({
      studentId: '00000000-0000-4000-8000-000000000001',
      subjectId: 'gcse-maths',
      board: 'AQA',
      tier: 'higher',
    });
    expect(enrolmentKind(parsed)).toBe('study');
    expect(enrolmentKind({ kind: 'interest' })).toBe('interest');
  });
});

describe('who may set the kind', () => {
  const choice = { subjectId: 'gcse-maths', board: 'AQA', tier: 'higher' } as const;

  it('lets a parent add a subject as study (the default) or interest', () => {
    expect(enrolmentKind(AddSubjectRequestSchema.parse(choice))).toBe('study');
    expect(AddSubjectRequestSchema.parse({ ...choice, kind: 'interest' }).kind).toBe('interest');
  });

  it('never lets a pupil choose the kind: what they add is always an interest subject', () => {
    expect(StudentAddSubjectRequestSchema.safeParse(choice).success).toBe(true);
    expect(StudentAddSubjectRequestSchema.safeParse({ ...choice, kind: 'study' }).success).toBe(
      false,
    );
    expect(UpdateSubjectChoiceRequestSchema.safeParse({ kind: 'study' }).success).toBe(false);
  });

  it('lets a parent change the kind on its own, or with a board or tier', () => {
    expect(ParentUpdateSubjectRequestSchema.parse({ kind: 'interest' })).toEqual({
      kind: 'interest',
    });
    expect(ParentUpdateSubjectRequestSchema.safeParse({ tier: 'higher' }).success).toBe(true);
    expect(ParentUpdateSubjectRequestSchema.safeParse({}).success).toBe(false);
    expect(ParentUpdateSubjectRequestSchema.safeParse({ kind: 'fun' }).success).toBe(false);
  });
});

describe('an interest subject can be any offered subject, whatever the school year', () => {
  it('accepts a GCSE or an A-Level subject, with its own boards and tier rules', () => {
    expect(
      validateInterestChoice({ subjectId: 'alevel-physics', board: 'AQA', tier: 'none' }),
    ).toBe(undefined);
    expect(
      validateInterestChoice({ subjectId: 'gcse-maths', board: 'not_sure', tier: 'not_sure' }),
    ).toBe(undefined);
  });

  it('still refuses an unknown subject, a board not offered and a wrong tier', () => {
    expect(
      validateInterestChoice({ subjectId: 'gcse-astrology', board: 'AQA', tier: 'none' }),
    ).toBe('unknown_subject');
    expect(
      validateInterestChoice({ subjectId: 'gcse-film-studies', board: 'AQA', tier: 'none' }),
    ).toBe('board_not_offered');
    expect(validateInterestChoice({ subjectId: 'gcse-maths', board: 'AQA', tier: 'none' })).toBe(
      'tier_needed',
    );
    expect(
      validateInterestChoice({ subjectId: 'gcse-history', board: 'AQA', tier: 'higher' }),
    ).toBe('not_tiered');
  });
});

describe('study subjects come first', () => {
  const kinds = new Map([
    ['gcse-history', 'interest'],
    ['gcse-maths', 'study'],
    ['alevel-physics', 'interest'],
    ['gcse-biology', 'study'],
  ] as const);

  it('puts study subjects before interest ones, keeping the order within each', () => {
    const items = ['gcse-history', 'gcse-maths', 'alevel-physics', 'gcse-biology'].map((s) => ({
      subjectId: s,
    }));
    expect(
      studyFirst(items, (i) => kinds.get(i.subjectId as never)).map((i) => i.subjectId),
    ).toEqual(['gcse-maths', 'gcse-biology', 'gcse-history', 'alevel-physics']);
  });

  it('treats an unknown subject as study, and leaves the list passed in unchanged', () => {
    const items = [{ subjectId: 'gcse-history' }, { subjectId: 'not-enrolled' }];
    const copy = items.map((i) => ({ ...i }));
    expect(
      studyFirst(items, (i) => kinds.get(i.subjectId as never)).map((i) => i.subjectId),
    ).toEqual(['not-enrolled', 'gcse-history']);
    expect(items).toEqual(copy);
  });
});
