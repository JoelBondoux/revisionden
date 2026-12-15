import { Hono } from 'hono';
import { and, asc, count, eq, inArray } from 'drizzle-orm';
import {
  examSeasonFor,
  isAllowedTarget,
  levelForYear,
  OnboardChildRequestSchema,
  REWARDS,
  toCheckLaterCount,
  UpdateAvatarRequestSchema,
  UpdateSubjectChoiceRequestSchema,
  AddSubjectRequestSchema,
  ParentUpdateSubjectRequestSchema,
  StudentAddSubjectRequestSchema,
  validateAvatar,
  enrolmentKind,
  validateInterestChoice,
  validateSubjectChoices,
  type Enrolment,
  type EnrolmentKind,
  type ParentUpdateSubjectRequest,
  type SubjectChoice,
  type OnboardedChild,
  type SubjectProblem,
} from '@revisionden/core';
import {
  devices,
  enrolments,
  items,
  rewards,
  students,
  topics,
  type Database,
} from '@revisionden/db';
import {
  loadSubjectAwards,
  refuseClashingChoices,
  refuseStudyClash,
  studyClashes,
} from '../learning/course-view';
import { servableItem } from '../learning/items';
import type { AppEnv } from '../context';
import { ApiError, notFound } from '../errors';
import { requireFamilyStudent } from '../families';
import { isUniqueViolation, readJson } from '../http';
import type { Clock } from '../rate-limit';
import { recordFamilyEvent } from '../family-events';
import { toStudent } from './students';

type StudentRow = typeof students.$inferSelect;
type EnrolmentRow = typeof enrolments.$inferSelect;

const SUBJECT_PROBLEMS: Record<SubjectProblem, string> = {
  unknown_subject: 'not a subject we offer yet',
  wrong_level: 'not a subject for this school year',
  board_not_offered: 'that exam board does not offer this subject',
  tier_needed: 'pick Foundation, Higher or Not sure',
  not_tiered: 'this subject has no tiers',
  duplicate: 'chosen twice',
};

const rewardName = (id: string) => REWARDS.find((r) => r.id === id)?.name ?? id;

/** Rejects locked items the student has not earned. */
function checkAvatar(code: string, earned: readonly string[]) {
  const result = validateAvatar(code, earned);
  if (result.ok) return;
  const details = result.problems.map((p) =>
    p.reason === 'locked'
      ? `${p.layer}: needs the ${rewardName(p.requires)} reward`
      : `${p.layer}: not a known item`,
  );
  throw new ApiError(400, 'avatar_locked', 'That avatar uses items not unlocked yet', details);
}

const toEnrolment = (e: EnrolmentRow): Enrolment => ({
  studentId: e.studentId,
  subjectId: e.subjectId,
  board: e.board as Enrolment['board'],
  tier: e.tier as Enrolment['tier'],
  kind: e.kind,
});

/**
 * F36: a study subject must fit the school year; an interest subject may be any offered subject
 * at either level. Board and tier rules are the same for both. Throws 400 `invalid_subjects`.
 */
function checkChoice(yearGroup: number, choice: SubjectChoice, kind: EnrolmentKind) {
  const problem =
    kind === 'interest'
      ? validateInterestChoice(choice)
      : validateSubjectChoices(yearGroup, [choice])[0]?.problem;
  if (problem) {
    throw new ApiError(400, 'invalid_subjects', 'That subject does not fit', [
      `${choice.subjectId}: ${SUBJECT_PROBLEMS[problem]}`,
    ]);
  }
}

function toOnboardedChild(
  s: StudentRow,
  rows: EnrolmentRow[],
  linkedDevices: number,
  today: Date,
): OnboardedChild {
  const list = rows.map(toEnrolment);
  return {
    student: toStudent(s),
    enrolments: list,
    // Onboarding only creates Years 9 to 13; older profiles fall back to GCSE timing.
    level: levelForYear(s.yearGroup) ?? 'gcse',
    examSeason: examSeasonFor(s.yearGroup, today) ?? examSeasonFor(11, today)!,
    toCheckLater: toCheckLaterCount(list),
    linkedDevices,
  };
}

/** Parent routes under /v1/onboarding: add a child in one step, and the family overview. */
export function onboardingRoutes({ db, clock }: { db: Database; clock: Clock }) {
  const app = new Hono<AppEnv>();

  app.post('/children', async (c) => {
    const input = await readJson(c, OnboardChildRequestSchema);
    checkAvatar(input.avatarCode, []);
    const problems = validateSubjectChoices(input.yearGroup, input.subjects);
    if (problems.length > 0) {
      throw new ApiError(
        400,
        'invalid_subjects',
        'Some subjects do not fit this school year',
        problems.map((p) => `${p.subjectId}: ${SUBJECT_PROBLEMS[p.problem]}`),
      );
    }
    // Every add-a-child choice is a study subject (the schema has no kind), so all are checked.
    await refuseClashingChoices(
      db,
      input.subjects.map((s) => s.subjectId),
    );

    let student: StudentRow;
    try {
      [student] = (await db
        .insert(students)
        .values({
          familyId: c.var.parent.familyId,
          nickname: input.nickname,
          avatarCode: input.avatarCode,
          yearGroup: input.yearGroup,
        })
        .returning()) as [StudentRow];
    } catch (err) {
      if (isUniqueViolation(err, 'students_family_nickname_unique')) {
        throw new ApiError(
          409,
          'nickname_taken',
          'Another student in the family has that nickname',
        );
      }
      throw err;
    }

    let rows: EnrolmentRow[] = [];
    if (input.subjects.length > 0) {
      try {
        rows = await db
          .insert(enrolments)
          .values(input.subjects.map((s) => ({ ...s, studentId: student.id })))
          .returning();
      } catch (err) {
        // No transactions on the Neon HTTP driver: undo the student so nothing is half-saved.
        await db.delete(students).where(eq(students.id, student.id));
        throw err;
      }
    }
    return c.json(toOnboardedChild(student, rows, 0, clock.now()), 201);
  });

  app.get('/family', async (c) => {
    const kids = await db
      .select()
      .from(students)
      .where(eq(students.familyId, c.var.parent.familyId))
      .orderBy(asc(students.createdAt), asc(students.nickname));
    const ids = kids.map((k) => k.id);
    const allEnrolments = ids.length
      ? await db
          .select()
          .from(enrolments)
          .where(inArray(enrolments.studentId, ids))
          .orderBy(asc(enrolments.subjectId))
      : [];
    const deviceCounts = ids.length
      ? await db
          .select({ studentId: devices.studentId, n: count() })
          .from(devices)
          .where(inArray(devices.studentId, ids))
          .groupBy(devices.studentId)
      : [];
    const today = clock.now();
    return c.json({
      children: kids.map((k) =>
        toOnboardedChild(
          k,
          allEnrolments.filter((e) => e.studentId === k.id),
          deviceCounts.find((d) => d.studentId === k.id)?.n ?? 0,
          today,
        ),
      ),
    });
  });

  return app;
}

/** Parent routes under /v1/students/:id/avatar: read and change the avatar code. */
export function avatarRoutes({ db }: { db: Database }) {
  const app = new Hono<AppEnv>();

  app.get('/:id/avatar', async (c) => {
    const student = await requireFamilyStudent(db, c.var.parent.familyId, c.req.param('id'));
    return c.json({
      avatarCode: student.avatarCode,
      earnedRewardIds: await earnedRewardIds(db, student.id),
    });
  });

  app.put('/:id/avatar', async (c) => {
    const student = await requireFamilyStudent(db, c.var.parent.familyId, c.req.param('id'));
    const { avatarCode } = await readJson(c, UpdateAvatarRequestSchema);
    checkAvatar(avatarCode, await earnedRewardIds(db, student.id));
    const [row] = await db
      .update(students)
      .set({ avatarCode, updatedAt: new Date() })
      .where(eq(students.id, student.id))
      .returning();
    return c.json(toStudent(row!));
  });

  return app;
}

async function earnedRewardIds(db: Database, studentId: string): Promise<string[]> {
  const rows = await db
    .select({ rewardId: rewards.rewardId })
    .from(rewards)
    .where(eq(rewards.studentId, studentId))
    .orderBy(asc(rewards.rewardId));
  return rows.map((r) => r.rewardId);
}

async function findEnrolment(db: Database, studentId: string, subjectId: string) {
  const [row] = await db
    .select()
    .from(enrolments)
    .where(and(eq(enrolments.studentId, studentId), eq(enrolments.subjectId, subjectId)));
  if (!row) throw notFound('Subject not found');
  return row;
}

/**
 * Applies a board, tier or (parent only, F36) kind change after checking it fits the subject and,
 * for a study subject, the school year.
 */
async function saveChoice(
  db: Database,
  yearGroup: number,
  row: EnrolmentRow,
  change: ParentUpdateSubjectRequest,
) {
  const next = {
    subjectId: row.subjectId,
    board: change.board ?? row.board,
    tier: change.tier ?? row.tier,
  } as SubjectChoice;
  const kind = change.kind ?? row.kind;
  try {
    checkChoice(yearGroup, next, kind);
  } catch (e) {
    if (!(e instanceof ApiError)) throw e;
    throw new ApiError(400, 'invalid_subjects', 'That board, tier or kind does not fit', e.details);
  }
  if (row.kind !== 'study' && kind === 'study') {
    await refuseStudyClash(db, row.studentId, row.subjectId);
  }
  // Only the fields sent are written, so two quick picks (board, then tier) cannot undo each
  // other. Each is valid on its own: a board depends only on the subject, and so does a tier.
  const where = and(
    eq(enrolments.studentId, row.studentId),
    eq(enrolments.subjectId, row.subjectId),
  );
  const [updated] = await db
    .update(enrolments)
    .set({
      ...(change.board ? { board: change.board } : {}),
      ...(change.tier ? { tier: change.tier } : {}),
      ...(change.kind ? { kind: change.kind } : {}),
      // F36: an interest subject never has a target grade, so becoming one clears both. Becoming
      // a study subject again starts with none (they were cleared on the way in).
      ...(change.kind === 'interest' ? { parentTargetGrade: null, studentTargetGrade: null } : {}),
    })
    .where(where)
    .returning();
  // A target grade that is not on the saved board and tier's scale is cleared (K8). Targets are
  // only ever set to null, and only while the row still has the board, tier and target checked
  // here, so a request that lost a race cannot bring back a target another one cleared.
  const saved = { ...updated! };
  const award = (await loadSubjectAwards(db)).get(row.subjectId);
  for (const column of ['parentTargetGrade', 'studentTargetGrade'] as const) {
    const grade = updated![column];
    if (grade === null || isAllowedTarget(updated!, grade, award)) continue;
    await db
      .update(enrolments)
      .set({ [column]: null })
      .where(
        and(
          where,
          eq(enrolments.board, updated!.board),
          eq(enrolments.tier, updated!.tier),
          eq(enrolments[column], grade),
        ),
      );
    saved[column] = null;
  }
  return toEnrolment(saved);
}

/** The subjects among these that have at least one question a student can be served. */
async function subjectsWithQuestions(db: Database, subjectIds: string[], serveDrafts: boolean) {
  if (subjectIds.length === 0) return new Set<string>();
  const rows = await db
    .selectDistinct({ subjectId: topics.subjectId })
    .from(items)
    .innerJoin(topics, eq(topics.id, items.topicId))
    .where(and(inArray(topics.subjectId, subjectIds), servableItem(serveDrafts)));
  return new Set(rows.map((r) => r.subjectId));
}

/**
 * Parent routes under /v1/students for a child's subjects after onboarding (E5): list them (with
 * "questions coming soon" when none are ready), add one from the catalogue, remove one, and set
 * a board or tier. Removing a subject keeps the child's answers and mastery, so progress comes
 * back if it is added again. Changes are logged as important family events (family-events.ts).
 */
export function parentSubjectRoutes({
  db,
  config,
}: {
  db: Database;
  config: { serveDraftContent: boolean };
}) {
  const app = new Hono<AppEnv>();

  app.get('/:id/subjects', async (c) => {
    const student = await requireFamilyStudent(db, c.var.parent.familyId, c.req.param('id'));
    const rows = await db
      .select()
      .from(enrolments)
      .where(eq(enrolments.studentId, student.id))
      .orderBy(asc(enrolments.subjectId));
    const ready = await subjectsWithQuestions(
      db,
      rows.map((r) => r.subjectId),
      config.serveDraftContent,
    );
    const clashes = await studyClashes(db, rows);
    return c.json({
      subjects: rows.map((r) => ({
        ...toEnrolment(r),
        hasQuestions: ready.has(r.subjectId),
        ...(clashes.has(r.subjectId) ? { clashesWith: clashes.get(r.subjectId) } : {}),
      })),
    });
  });

  app.post('/:id/subjects', async (c) => {
    const student = await requireFamilyStudent(db, c.var.parent.familyId, c.req.param('id'));
    const choice = await readJson(c, AddSubjectRequestSchema);
    const kind = enrolmentKind(choice);
    checkChoice(student.yearGroup, choice, kind);
    if (kind === 'study') await refuseStudyClash(db, student.id, choice.subjectId);
    const [row] = await db
      .insert(enrolments)
      .values({ studentId: student.id, ...choice, kind })
      .onConflictDoNothing()
      .returning();
    if (!row) throw new ApiError(409, 'already_added', 'This subject is already on the list');
    return c.json(toEnrolment(row), 201);
  });

  app.delete('/:id/subjects/:subjectId', async (c) => {
    const student = await requireFamilyStudent(db, c.var.parent.familyId, c.req.param('id'));
    // Only the enrolment goes: answers and mastery stay, so progress returns if it is re-added.
    const [gone] = await db
      .delete(enrolments)
      .where(
        and(
          eq(enrolments.studentId, student.id),
          eq(enrolments.subjectId, c.req.param('subjectId')),
        ),
      )
      .returning({ subjectId: enrolments.subjectId });
    if (!gone) throw notFound('Subject not found');
    return c.body(null, 204);
  });

  app.patch('/:id/enrolments/:subjectId', async (c) => {
    const student = await requireFamilyStudent(db, c.var.parent.familyId, c.req.param('id'));
    const change = await readJson(c, ParentUpdateSubjectRequestSchema);
    const row = await findEnrolment(db, student.id, c.req.param('subjectId'));
    return c.json(await saveChoice(db, student.yearGroup, row, change));
  });
  return app;
}

/**
 * Student routes under /v1/student: their own subjects, where they may only turn a Not sure
 * board or tier into a real one, and their own avatar.
 */
export function studentOnboardingRoutes({ db, clock }: { db: Database; clock: Clock }) {
  const app = new Hono<AppEnv>();
  const me = async (studentId: string) => {
    const [row] = await db.select().from(students).where(eq(students.id, studentId));
    return row!;
  };

  app.get('/subjects', async (c) => {
    const rows = await db
      .select()
      .from(enrolments)
      .where(eq(enrolments.studentId, c.var.student.studentId))
      .orderBy(asc(enrolments.subjectId));
    const list = rows.map(toEnrolment);
    return c.json({ enrolments: list, toCheckLater: toCheckLaterCount(list) });
  });

  /** F36: a pupil adds a subject, always just for interest. The parents are told (no push). */
  app.post('/subjects', async (c) => {
    const student = await me(c.var.student.studentId);
    const choice = await readJson(c, StudentAddSubjectRequestSchema);
    checkChoice(student.yearGroup, choice, 'interest');
    const [row] = await db
      .insert(enrolments)
      .values({ studentId: student.id, ...choice, kind: 'interest' })
      .onConflictDoNothing()
      .returning();
    if (!row) throw new ApiError(409, 'already_added', 'This subject is already on the list');
    await recordFamilyEvent(db, {
      familyId: student.familyId,
      actorPosition: null,
      kind: 'subject_added_by_student',
      studentId: student.id,
      now: clock.now(),
    });
    return c.json(toEnrolment(row), 201);
  });

  /** F36: a pupil may remove an interest subject, never a study one. The parents are told. */
  app.delete('/subjects/:subjectId', async (c) => {
    const student = await me(c.var.student.studentId);
    const row = await findEnrolment(db, student.id, c.req.param('subjectId'));
    if (row.kind !== 'interest') {
      throw new ApiError(403, 'study_subject', 'Ask a parent to remove this subject.');
    }
    // Only an interest enrolment is removed, so a parent's change in between is never undone.
    const [gone] = await db
      .delete(enrolments)
      .where(
        and(
          eq(enrolments.studentId, student.id),
          eq(enrolments.subjectId, row.subjectId),
          eq(enrolments.kind, 'interest'),
        ),
      )
      .returning({ subjectId: enrolments.subjectId });
    if (!gone) throw new ApiError(403, 'study_subject', 'Ask a parent to remove this subject.');
    await recordFamilyEvent(db, {
      familyId: student.familyId,
      actorPosition: null,
      kind: 'subject_removed_by_student',
      studentId: student.id,
      now: clock.now(),
    });
    return c.body(null, 204);
  });

  app.patch('/subjects/:subjectId', async (c) => {
    const student = await me(c.var.student.studentId);
    const change = await readJson(c, UpdateSubjectChoiceRequestSchema);
    const row = await findEnrolment(db, student.id, c.req.param('subjectId'));
    const lockedField =
      (change.board !== undefined && row.board !== 'not_sure') ||
      (change.tier !== undefined && row.tier !== 'not_sure');
    if (lockedField) {
      throw new ApiError(
        403,
        'already_set',
        'This has already been set. Ask a parent if it needs changing.',
      );
    }
    if (change.board === 'not_sure' || change.tier === 'not_sure') {
      throw new ApiError(400, 'choose_a_value', 'Pick a board or tier, not Not sure');
    }
    return c.json(await saveChoice(db, student.yearGroup, row, change));
  });

  app.get('/avatar', async (c) => {
    const student = await me(c.var.student.studentId);
    return c.json({
      avatarCode: student.avatarCode,
      earnedRewardIds: await earnedRewardIds(db, student.id),
    });
  });

  app.put('/avatar', async (c) => {
    const student = await me(c.var.student.studentId);
    const { avatarCode } = await readJson(c, UpdateAvatarRequestSchema);
    checkAvatar(avatarCode, await earnedRewardIds(db, student.id));
    const [row] = await db
      .update(students)
      .set({ avatarCode, updatedAt: new Date() })
      .where(eq(students.id, student.id))
      .returning();
    return c.json(toStudent(row!));
  });

  return app;
}
