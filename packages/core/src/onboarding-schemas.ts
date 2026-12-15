/**
 * Shared Zod schemas for the onboarding API (/v1/onboarding) and the avatar endpoints. The web
 * app and the API both use them, so they cannot drift apart.
 */
import { z } from 'zod';
import { ONBOARDING_YEARS } from './onboarding';
import {
  AvatarCodeSchema,
  BoardSchema,
  EnrolmentKindSchema,
  EnrolmentSchema,
  NicknameSchema,
  StudentSchema,
  TierSchema,
} from './schemas';

const onboardingYearMessage = 'School year must be from 9 to 13';
export const OnboardingYearSchema = z
  .number()
  .int(onboardingYearMessage)
  .min(ONBOARDING_YEARS[0], onboardingYearMessage)
  .max(ONBOARDING_YEARS[ONBOARDING_YEARS.length - 1]!, onboardingYearMessage);

export const SubjectChoiceSchema = z
  .object({ subjectId: z.string().min(1), board: BoardSchema, tier: TierSchema })
  .strict();

export const OnboardChildRequestSchema = z
  .object({
    nickname: NicknameSchema,
    avatarCode: AvatarCodeSchema,
    yearGroup: OnboardingYearSchema,
    subjects: z.array(SubjectChoiceSchema).max(20),
  })
  .strict();
export type OnboardChildRequest = z.infer<typeof OnboardChildRequestSchema>;

export const LevelSchema = z.enum(['gcse', 'a_level']);
export const ExamSeasonSchema = z.object({
  season: z.literal('summer'),
  year: z.number().int(),
});

export const OnboardedChildSchema = z.object({
  student: StudentSchema,
  enrolments: z.array(EnrolmentSchema),
  level: LevelSchema,
  examSeason: ExamSeasonSchema,
  /** Boards and tiers left as "not sure". */
  toCheckLater: z.number().int().min(0),
  linkedDevices: z.number().int().min(0),
});
export type OnboardedChild = z.infer<typeof OnboardedChildSchema>;

export const OnboardingFamilySchema = z.object({ children: z.array(OnboardedChildSchema) });
export type OnboardingFamily = z.infer<typeof OnboardingFamilySchema>;

export const StudentAvatarSchema = z.object({
  avatarCode: AvatarCodeSchema,
  earnedRewardIds: z.array(z.string()),
});
export type StudentAvatar = z.infer<typeof StudentAvatarSchema>;

export const UpdateAvatarRequestSchema = z.object({ avatarCode: AvatarCodeSchema }).strict();

/** Returned by POST /v1/students/:id/link-tokens (one-time QR code for a device). */
export const LinkKindSchema = z.enum(['qr', 'share']);
export type LinkKind = z.infer<typeof LinkKindSchema>;

/** POST /v1/students/:id/link-tokens: a QR code (10 minutes) or a shared link (24 hours). */
export const CreateLinkTokenRequestSchema = z
  .object({ kind: LinkKindSchema.default('qr') })
  .strict();

export const LinkTokenSchema = z.object({
  tokenId: z.string(),
  kind: LinkKindSchema,
  token: z.string(),
  familyId: z.string(),
  studentId: z.string(),
  expiresAt: z.string().datetime(),
  linkUrl: z.string().url(),
  /** Short code the child can type at /link instead, shown as "ABCD-EFGH". */
  code: z.string(),
});
export type LinkToken = z.infer<typeof LinkTokenSchema>;

/** GET /v1/students/:id/link-tokens/:tokenId: has the child's device used the link yet? */
export const LinkStatusSchema = z.object({
  status: z.enum(['waiting', 'linked', 'expired', 'cancelled']),
});
export type LinkStatus = z.infer<typeof LinkStatusSchema>['status'];

export const DeviceTypeSchema = z.enum(['phone', 'tablet', 'computer']);
export type DeviceType = z.infer<typeof DeviceTypeSchema>;

/** GET /v1/students/:id/devices: the child's linked devices, for the parent area. */
export const DeviceListSchema = z.object({
  devices: z.array(
    z.object({
      id: z.string(),
      deviceType: DeviceTypeSchema.nullable(),
      linkedAt: z.string().datetime(),
      lastUsedAt: z.string().datetime().nullable(),
    }),
  ),
});
export type LinkedDevice = z.infer<typeof DeviceListSchema>['devices'][number];
/** PATCH a subject's board or tier (parent: any valid value; student: only from Not sure). */
export const UpdateSubjectChoiceRequestSchema = z
  .object({ board: BoardSchema.optional(), tier: TierSchema.optional() })
  .strict()
  .refine((v) => v.board !== undefined || v.tier !== undefined, 'Send a board or a tier');
export type UpdateSubjectChoiceRequest = z.infer<typeof UpdateSubjectChoiceRequestSchema>;

/** PATCH /v1/students/:id/enrolments/:subjectId: a parent may also change the kind (F36). */
export const ParentUpdateSubjectRequestSchema = z
  .object({
    board: BoardSchema.optional(),
    tier: TierSchema.optional(),
    kind: EnrolmentKindSchema.optional(),
  })
  .strict()
  .refine(
    (v) => v.board !== undefined || v.tier !== undefined || v.kind !== undefined,
    'Send a board, a tier or a kind',
  );
export type ParentUpdateSubjectRequest = z.infer<typeof ParentUpdateSubjectRequestSchema>;

/** POST /v1/student/subjects: a pupil adds a subject, always as an interest subject (F36). */
export const StudentAddSubjectRequestSchema = SubjectChoiceSchema;
export type StudentAddSubjectRequest = z.infer<typeof StudentAddSubjectRequestSchema>;

/** GET /v1/student/subjects: the student's own subjects and how many are left to check. */
export const StudentSubjectsSchema = z.object({
  enrolments: z.array(EnrolmentSchema),
  toCheckLater: z.number().int().min(0),
});
export type StudentSubjects = z.infer<typeof StudentSubjectsSchema>;

/**
 * POST /v1/students/:id/subjects: a parent adds a subject after onboarding (E5), as a study
 * subject (the default) or an interest subject (F36).
 */
export const AddSubjectRequestSchema = SubjectChoiceSchema.extend({
  /** Missing means study. */
  kind: EnrolmentKindSchema.optional(),
});
export type AddSubjectRequest = z.infer<typeof AddSubjectRequestSchema>;

/**
 * GET /v1/students/:id/subjects: the child's subjects for the parent's Subjects page, each saying
 * whether any questions are ready yet ("questions coming soon" when not).
 */
export const ParentSubjectsSchema = z.object({
  subjects: z.array(
    EnrolmentSchema.extend({
      hasQuestions: z.boolean(),
      /**
       * F40: other study subjects this one clashes with (Combined Science and a separate science
       * it draws on). Only an existing pair has one; the parent is asked to pick one. Missing
       * means none.
       */
      clashesWith: z.array(z.string()).optional(),
    }),
  ),
});
export type ParentSubjects = z.infer<typeof ParentSubjectsSchema>;

/**
 * GET /v1/subjects (F40): every onboarding subject with the subjects it draws on (`[]` for an
 * ordinary subject). Two subjects clash as study subjects when one draws on the other.
 */
export const SubjectCatalogueSchema = z.object({
  subjects: z.array(z.object({ subjectId: z.string(), drawsOn: z.array(z.string()) })),
});
export type SubjectCatalogue = z.infer<typeof SubjectCatalogueSchema>;
export type ParentSubject = ParentSubjects['subjects'][number];
