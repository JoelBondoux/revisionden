import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { and, eq } from 'drizzle-orm';
import { TargetGradesSchema } from '@revisionden/core';
import { enrolments, familyEvents } from '@revisionden/db';
import { runFamilyEventNotifications } from './family-events';
import { createTestContext, jsonRequest, type TestContext } from './test/helpers';

/**
 * F36 (owner approved 2026-12-08; docs/PRODUCT_RULES.md "Interest subjects"): a pupil may add any
 * offered subject just for interest. It never counts in any grading; rewards accrue as normal.
 * Only a parent sets or changes the kind; a pupil can add and remove interest subjects only.
 */
let t: TestContext;
type H = Record<string, string>;

beforeAll(async () => {
  t = await createTestContext();
});
afterAll(async () => {
  await t.close();
});

/** A Year 11 child taking Maths (Edexcel, higher) as a study subject. */
async function child(nickname: string) {
  const kid = await t.familyStudent(nickname);
  const res = await t.app.request(
    `/v1/students/${kid.studentId}/subjects`,
    jsonRequest(
      'POST',
      { subjectId: 'gcse-maths', board: 'Edexcel', tier: 'higher' },
      kid.parent.headers,
    ),
  );
  expect(res.status).toBe(201);
  return kid;
}

const pupilAdd = (headers: H, body: unknown) =>
  t.app.request('/v1/student/subjects', jsonRequest('POST', body, headers));
const pupilRemove = (headers: H, subjectId: string) =>
  t.app.request(`/v1/student/subjects/${subjectId}`, { method: 'DELETE', headers });
const parentPatch = (studentId: string, subjectId: string, body: unknown, headers: H) =>
  t.app.request(
    `/v1/students/${studentId}/enrolments/${subjectId}`,
    jsonRequest('PATCH', body, headers),
  );
const kindOf = async (studentId: string, subjectId: string) =>
  (
    await t.db
      .select()
      .from(enrolments)
      .where(and(eq(enrolments.studentId, studentId), eq(enrolments.subjectId, subjectId)))
  )[0];
const eventsOf = async (studentId: string) =>
  (await t.db.select().from(familyEvents).where(eq(familyEvents.studentId, studentId))).map(
    (e) => e.kind,
  );

describe('a pupil adds a subject just for interest', () => {
  it('always as an interest subject, at any level whatever the school year', async () => {
    const kid = await child('int_add_kid');
    // A Year 11 pupil trying A-Level Physics for fun.
    const res = await pupilAdd(kid.headers, {
      subjectId: 'alevel-physics',
      board: 'AQA',
      tier: 'none',
    });
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ subjectId: 'alevel-physics', kind: 'interest' });
    expect((await kindOf(kid.studentId, 'alevel-physics'))!.kind).toBe('interest');
    const list = (await (
      await t.app.request('/v1/student/subjects', { headers: kid.headers })
    ).json()) as {
      enrolments: { subjectId: string; kind: string }[];
    };
    expect(list.enrolments.map((e) => [e.subjectId, e.kind])).toEqual([
      ['alevel-physics', 'interest'],
      ['gcse-maths', 'study'],
    ]);
  });

  it('can never add a study subject, and cannot add a subject already taken', async () => {
    const kid = await child('int_study_kid');
    const study = await pupilAdd(kid.headers, {
      subjectId: 'gcse-history',
      board: 'AQA',
      tier: 'none',
      kind: 'study',
    });
    expect(study.status).toBe(400);
    const again = await pupilAdd(kid.headers, {
      subjectId: 'gcse-maths',
      board: 'AQA',
      tier: 'higher',
    });
    expect(again.status).toBe(409);
    expect((await kindOf(kid.studentId, 'gcse-maths'))!.kind).toBe('study');
  });

  it('still needs a board offered for the subject and the right tier', async () => {
    const kid = await child('int_bad_kid');
    const res = await pupilAdd(kid.headers, {
      subjectId: 'gcse-history',
      board: 'AQA',
      tier: 'higher',
    });
    expect(res.status).toBe(400);
    expect(await kindOf(kid.studentId, 'gcse-history')).toBeUndefined();
  });

  it('tells the parents in the activity log and the new-since-last-visit notice, with no push', async () => {
    const kid = await child('int_tell_kid');
    await pupilAdd(kid.headers, { subjectId: 'gcse-history', board: 'AQA', tier: 'none' });
    await pupilRemove(kid.headers, 'gcse-history');
    const rows = await t.db
      .select()
      .from(familyEvents)
      .where(eq(familyEvents.studentId, kid.studentId));
    const pupilRows = rows.filter((r) => r.kind.endsWith('_by_student'));
    expect(pupilRows.map((r) => [r.kind, r.important, r.actorPosition])).toEqual([
      ['subject_added_by_student', true, null],
      ['subject_removed_by_student', true, null],
    ]);
    let pushes = 0;
    await runFamilyEventNotifications({
      db: t.db,
      now: t.clock.now(),
      sender: { send: async () => ((pushes += 1), 'sent') },
    });
    const after = await t.db
      .select()
      .from(familyEvents)
      .where(eq(familyEvents.studentId, kid.studentId));
    expect(
      after.filter((r) => r.kind.endsWith('_by_student')).every((r) => r.pushedAt === null),
    ).toBe(true);
  });
});

describe('a pupil removes a subject', () => {
  it('may remove an interest subject but never a study subject', async () => {
    const kid = await child('int_rm_kid');
    await pupilAdd(kid.headers, { subjectId: 'gcse-history', board: 'AQA', tier: 'none' });
    expect((await pupilRemove(kid.headers, 'gcse-history')).status).toBe(204);
    expect(await kindOf(kid.studentId, 'gcse-history')).toBeUndefined();
    const study = await pupilRemove(kid.headers, 'gcse-maths');
    expect(study.status).toBe(403);
    expect(await study.json()).toMatchObject({ error: { code: 'study_subject' } });
    expect(await kindOf(kid.studentId, 'gcse-maths')).toBeDefined();
    expect((await pupilRemove(kid.headers, 'gcse-german')).status).toBe(404);
  });

  it('cannot change the kind of a subject', async () => {
    const kid = await child('int_nokind_kid');
    const res = await t.app.request(
      '/v1/student/subjects/gcse-maths',
      jsonRequest('PATCH', { kind: 'interest' }, kid.headers),
    );
    expect(res.status).toBe(400);
    expect((await kindOf(kid.studentId, 'gcse-maths'))!.kind).toBe('study');
  });
});

describe('a parent sets the kind', () => {
  it('adds a subject as study by default, or as interest at any level', async () => {
    const kid = await child('int_padd_kid');
    const res = await t.app.request(
      `/v1/students/${kid.studentId}/subjects`,
      jsonRequest(
        'POST',
        { subjectId: 'alevel-maths', board: 'AQA', tier: 'none', kind: 'interest' },
        kid.parent.headers,
      ),
    );
    expect(res.status).toBe(201);
    expect(await res.json()).toMatchObject({ kind: 'interest' });
    // A study subject must still fit the school year.
    const study = await t.app.request(
      `/v1/students/${kid.studentId}/subjects`,
      jsonRequest(
        'POST',
        { subjectId: 'alevel-physics', board: 'AQA', tier: 'none' },
        kid.parent.headers,
      ),
    );
    expect(study.status).toBe(400);
  });

  it('turning study into interest clears both targets; turning back starts with none', async () => {
    const kid = await child('int_flip_kid');
    await t.app.request(
      `/v1/students/${kid.studentId}/target-grades/gcse-maths`,
      jsonRequest('PUT', { targetGrade: '7' }, kid.parent.headers),
    );
    await t.app.request(
      '/v1/student/target-grades/gcse-maths',
      jsonRequest('PUT', { targetGrade: '8' }, kid.headers),
    );
    const toInterest = await parentPatch(
      kid.studentId,
      'gcse-maths',
      { kind: 'interest' },
      kid.parent.headers,
    );
    expect(toInterest.status).toBe(200);
    expect(await toInterest.json()).toMatchObject({ kind: 'interest' });
    expect(await kindOf(kid.studentId, 'gcse-maths')).toMatchObject({
      kind: 'interest',
      parentTargetGrade: null,
      studentTargetGrade: null,
    });
    await parentPatch(kid.studentId, 'gcse-maths', { kind: 'study' }, kid.parent.headers);
    expect(await kindOf(kid.studentId, 'gcse-maths')).toMatchObject({
      kind: 'study',
      parentTargetGrade: null,
      studentTargetGrade: null,
    });
    expect(await eventsOf(kid.studentId)).toContain('subject_changed');
  });

  it('a study subject outside the school year cannot be made from an interest one', async () => {
    const kid = await child('int_lvl_kid');
    await pupilAdd(kid.headers, { subjectId: 'alevel-physics', board: 'AQA', tier: 'none' });
    const res = await parentPatch(
      kid.studentId,
      'alevel-physics',
      { kind: 'study' },
      kid.parent.headers,
    );
    expect(res.status).toBe(400);
    expect((await kindOf(kid.studentId, 'alevel-physics'))!.kind).toBe('interest');
    // Its board can still be changed, judged by the interest rules.
    const board = await parentPatch(
      kid.studentId,
      'alevel-physics',
      { board: 'OCR' },
      kid.parent.headers,
    );
    expect(board.status).toBe(200);
  });
});

describe('an interest subject never has a target grade', () => {
  it('is left out of the target list, and setting a target for it is refused', async () => {
    const kid = await child('int_tgt_kid');
    await pupilAdd(kid.headers, { subjectId: 'gcse-history', board: 'AQA', tier: 'none' });
    const res = await t.app.request(`/v1/students/${kid.studentId}/target-grades`, {
      headers: kid.parent.headers,
    });
    const subjects = TargetGradesSchema.parse(await res.json()).subjects.map((s) => s.subjectId);
    expect(subjects).toEqual(['gcse-maths']);
    const parent = await t.app.request(
      `/v1/students/${kid.studentId}/target-grades/gcse-history`,
      jsonRequest('PUT', { targetGrade: '7' }, kid.parent.headers),
    );
    expect(parent.status).toBe(422);
    expect(await parent.json()).toMatchObject({ error: { code: 'interest_subject' } });
    const own = await t.app.request(
      '/v1/student/target-grades/gcse-history',
      jsonRequest('PUT', { targetGrade: '7' }, kid.headers),
    );
    expect(own.status).toBe(422);
  });
});
