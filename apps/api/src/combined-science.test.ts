import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { SUBJECTS } from '@revisionden/core';
import { attempts, enrolments, flashcards, items } from '@revisionden/db';
import { syncContent, type ContentItem, type ContentTopicTree } from './learning/content-sync';
import { AVATAR, createTestContext, jsonRequest, type TestContext } from './test/helpers';

/**
 * F40 (Combined Science; owner 2026-12-08 and 2026-12-09, lead rulings; rules in
 * docs/PRODUCT_RULES.md "Combined Science"): a Combined pupil uses the drawn-on sciences' topics
 * and items on every path, never a separate-only one, with one tier from the Combined
 * enrolment, and sees each science as its own subject (three rows). Made-up test content.
 */
const COMBINED = 'gcse-combined-science';
const citations = [
  {
    source_type: 'specification',
    publisher: 'Test board',
    title: 'Test specification',
    document_ref: 'TEST-F40',
    url: 'https://example.com/test-spec',
    location: 'Test reference',
    supports: ['question'],
  },
];
const tree = (subject: string, prefix: string): ContentTopicTree => ({
  id: `${prefix}-tree`,
  subject,
  board: 'test-board',
  topics: [
    {
      id: `${prefix}-unit`,
      title: `${prefix} unit`,
      children: [
        { id: `${prefix}-shared`, title: `${prefix} shared`, citations },
        { id: `${prefix}-sep`, title: `${prefix} separate only`, citations, separate_only: true },
        { id: `${prefix}-comb`, title: `${prefix} combined only`, citations, combined_only: true },
      ],
    },
  ],
});
const q = (id: string, topic: string, extra: Partial<ContentItem> = {}): ContentItem => ({
  id,
  topic,
  type: 'short_answer',
  difficulty: 2,
  prompt: `Test question ${id}`,
  answer: { accepted: ['right'] },
  marks: 1,
  source_ref: 'Test reference',
  checked_by: ['author'],
  citations,
  verification: { status: 'verified', version: 1, checks: [] },
  ...extra,
});
const card = (id: string, topic: string) =>
  q(id, topic, { type: 'flashcard', front: 'Front', back: 'Back' });

let t: TestContext;
const idOf = new Map<string, string>();
type H = Record<string, string>;

beforeAll(async () => {
  t = await createTestContext();
  await syncContent(t.db, {
    topicTrees: [tree('gcse-physics', 'f40p'), tree('gcse-biology', 'f40b')],
    items: [
      q('f40p-q1', 'f40p-shared'),
      q('f40p-q2', 'f40p-shared'),
      q('f40p-higher', 'f40p-shared', { tier: 'higher' }),
      q('f40p-sep-q', 'f40p-sep'),
      q('f40p-comb-q', 'f40p-comb'),
      q('f40b-q1', 'f40b-shared'),
      card('f40p-card', 'f40p-shared'),
      card('f40p-sep-card', 'f40p-sep'),
    ],
    subjects: [{ id: COMBINED, draws_on: ['gcse-biology', 'gcse-physics'], award: 'double' }],
  });
  for (const r of await t.db.select().from(items)) if (r.contentId) idOf.set(r.contentId, r.id);
});
afterAll(async () => {
  await t.close();
});

/** A pupil enrolled directly (no school-year check needed for the readers). */
async function pupil(nickname: string, subjects: [string, string][]) {
  const kid = await t.familyStudent(nickname);
  for (const [subjectId, tier] of subjects)
    await t.db
      .insert(enrolments)
      .values({ studentId: kid.studentId, subjectId, board: 'not_sure', tier });
  return kid;
}
const get = async (path: string, headers: H) => {
  const res = await t.app.request(path, { headers });
  expect(res.status, path).toBe(200);
  return res.json() as Promise<Record<string, unknown>>;
};
const lessonIds = async (headers: H, query: string) =>
  (
    (await get(`/v1/student/learn/lesson?${query}&count=20`, headers)).items as { id: string }[]
  ).map((i) => i.id);
const contentIdsOf = (ids: string[]) =>
  [...idOf]
    .filter(([, id]) => ids.includes(id))
    .map(([c]) => c)
    .sort();
async function answered(studentId: string, contentId: string) {
  await t.db.insert(attempts).values({
    studentId,
    itemId: idOf.get(contentId)!,
    correct: false,
    score: 0,
    timeMs: 1000,
    mode: 'learn',
    createdAt: new Date(t.clock.now().getTime() - 2 * 86_400_000),
  });
}

describe('a Combined pupil sees each drawn-on science as its own subject', () => {
  it('lists the sciences on the map, and hides separate-only topics there and in the topic list', async () => {
    const kid = await pupil('f40_map', [[COMBINED, 'higher']]);
    const map = await get('/v1/student/map', kid.headers);
    expect((map.subjects as { subjectId: string }[]).map((s) => s.subjectId)).toEqual([
      'gcse-biology',
      'gcse-physics',
    ]);
    const physics = JSON.stringify(
      await get('/v1/student/map?subjectId=gcse-physics', kid.headers),
    );
    expect(physics).toContain('f40p-shared');
    expect(physics).toContain('f40p-comb');
    expect(physics).not.toContain('f40p-sep');
    const list = JSON.stringify(
      await get('/v1/student/learn/subjects/gcse-physics/topics', kid.headers),
    );
    expect(list).not.toContain('f40p-sep');
  });

  it('never serves a separate-only item in a lesson or a starting test, and serves combined-only ones', async () => {
    const kid = await pupil('f40_lesson', [[COMBINED, 'higher']]);
    expect(contentIdsOf(await lessonIds(kid.headers, 'subjectId=gcse-physics'))).toEqual([
      'f40p-card',
      'f40p-comb-q',
      'f40p-higher',
      'f40p-q1',
      'f40p-q2',
    ]);
    expect(await lessonIds(kid.headers, 'topicId=f40p-sep')).toEqual([]);
    const test = await t.app.request(
      '/v1/student/learn/starting-tests',
      jsonRequest('POST', { subjectId: 'gcse-physics' }, kid.headers),
    );
    const text = JSON.stringify(await test.json());
    expect(text).not.toContain(idOf.get('f40p-sep-q'));
  });

  it("applies the Combined enrolment's tier to every science", async () => {
    const kid = await pupil('f40_tier', [[COMBINED, 'foundation']]);
    const ids = contentIdsOf(await lessonIds(kid.headers, 'subjectId=gcse-physics'));
    expect(ids).not.toContain('f40p-higher');
    expect(ids).toContain('f40p-q1');
  });

  it('uses the sciences for recall, the 5-a-day and the deck, never a separate-only item', async () => {
    const kid = await pupil('f40_rest', [[COMBINED, 'higher']]);
    await answered(kid.studentId, 'f40p-q1');
    const recall = JSON.stringify(await get('/v1/student/recall?topicId=f40p-shared', kid.headers));
    expect(recall).toContain(idOf.get('f40p-q1'));
    const daily = JSON.stringify(await get('/v1/student/daily', kid.headers));
    expect(daily).toContain('f40p-shared');
    expect(daily).not.toContain(idOf.get('f40p-sep-q'));
    await get('/v1/student/flashcards', kid.headers);
    const deck = await t.db
      .select()
      .from(flashcards)
      .where(eq(flashcards.studentId, kid.studentId));
    expect(contentIdsOf(deck.map((c) => c.itemId!))).toEqual(['f40p-card']);
  });

  it("keeps every science's answers in the stats, as its own row", async () => {
    const kid = await pupil('f40_stats', [[COMBINED, 'higher']]);
    await answered(kid.studentId, 'f40p-q1');
    await answered(kid.studentId, 'f40b-q1');
    const stats = await get('/v1/student/stats?period=year', kid.headers);
    expect((stats.mastery as { subjectId: string }[]).map((m) => m.subjectId).sort()).toEqual([
      'gcse-biology',
      'gcse-physics',
    ]);
    expect((stats.tiles as { answered: { value: number } }).answered.value).toBe(2);
  });
});

describe('what the web needs to show Combined Science (shapes in #721)', () => {
  it('lists every subject with what it draws on, without a sign-in', async () => {
    const res = await t.app.request('/v1/subjects');
    expect(res.status).toBe(200);
    const { subjects } = (await res.json()) as {
      subjects: { subjectId: string; drawsOn: string[] }[];
    };
    expect(subjects.map((s) => s.subjectId)).toEqual(SUBJECTS.map((s) => s.id));
    expect(subjects.find((s) => s.subjectId === COMBINED)).toEqual({
      subjectId: COMBINED,
      drawsOn: ['gcse-biology', 'gcse-physics'],
    });
    expect(subjects.find((s) => s.subjectId === 'gcse-maths')).toEqual({
      subjectId: 'gcse-maths',
      drawsOn: [],
    });
  });

  it('marks each map subject reached through Combined Science with its course', async () => {
    const kid = await pupil('f40_course', [[COMBINED, 'higher']]);
    const map = await get('/v1/student/map', kid.headers);
    expect((map.subjects as { course?: string }[]).map((s) => s.course)).toEqual([
      COMBINED,
      COMBINED,
    ]);
    const sep = await pupil('f40_course_sep', [['gcse-physics', 'higher']]);
    const sepMap = await get('/v1/student/map', sep.headers);
    expect((sepMap.subjects as { course?: string }[])[0]).not.toHaveProperty('course');
  });

  it('shows three science rows on the dashboard and the paired grade once', async () => {
    const kid = await pupil('f40_dash', [[COMBINED, 'higher']]);
    await answered(kid.studentId, 'f40p-q1');
    await answered(kid.studentId, 'f40b-q1');
    const dash = await get(`/v1/students/${kid.studentId}/dashboard`, kid.parent.headers);
    const rows = dash.subjects as {
      subjectId: string;
      course?: string;
      predictedGrade: string | null;
      targetGrade: string | null;
    }[];
    expect(rows.map((r) => [r.subjectId, r.course, r.targetGrade]).sort()).toEqual([
      ['gcse-biology', COMBINED, null],
      ['gcse-physics', COMBINED, null],
    ]);
    expect(dash.pairedGrades).toEqual([
      {
        subjectId: COMBINED,
        name: 'Combined Science',
        drawsOn: ['gcse-biology', 'gcse-physics'],
        predictedGrade: null,
        targetGrade: null,
      },
    ]);
    const sep = await pupil('f40_dash_sep', [['gcse-physics', 'higher']]);
    const sepDash = await get(`/v1/students/${sep.studentId}/dashboard`, sep.parent.headers);
    expect(sepDash.pairedGrades).toEqual([]);
  });
});

describe('Combined Science target grades use the double-award scale (lead ruling)', () => {
  const target = (studentId: string, grade: string | null, headers: H) =>
    t.app.request(
      `/v1/students/${studentId}/target-grades/${COMBINED}`,
      jsonRequest('PUT', { targetGrade: grade }, headers),
    );

  it('offers the paired grades, takes one, and shows it once on the dashboard', async () => {
    const kid = await pupil('f40_target', [[COMBINED, 'higher']]);
    const list = await get(`/v1/students/${kid.studentId}/target-grades`, kid.parent.headers);
    const combined = (list.subjects as { subjectId: string; grades: string[] | null }[]).find(
      (s) => s.subjectId === COMBINED,
    );
    expect(combined?.grades?.slice(0, 3)).toEqual(['9-9', '9-8', '8-8']);
    expect(combined?.grades).toContain('4-3');
    expect(combined?.grades).not.toContain('3-3');

    expect((await target(kid.studentId, '7', kid.parent.headers)).status).toBe(422);
    expect((await target(kid.studentId, '7-6', kid.parent.headers)).status).toBe(200);
    await answered(kid.studentId, 'f40p-q1');
    const dash = await get(`/v1/students/${kid.studentId}/dashboard`, kid.parent.headers);
    expect((dash.pairedGrades as { targetGrade: string | null }[])[0]?.targetGrade).toBe('7-6');
  });

  it('clears a target that a tier change takes off the scale', async () => {
    const kid = await pupil('f40_target_tier', [[COMBINED, 'higher']]);
    expect((await target(kid.studentId, '7-6', kid.parent.headers)).status).toBe(200);
    const res = await t.app.request(
      `/v1/students/${kid.studentId}/enrolments/${COMBINED}`,
      jsonRequest('PATCH', { tier: 'foundation' }, kid.parent.headers),
    );
    expect(res.status).toBe(200);
    const [row] = await t.db
      .select()
      .from(enrolments)
      .where(eq(enrolments.studentId, kid.studentId));
    expect(row?.parentTargetGrade).toBeNull();
  });
});

describe('a separate-science pupil', () => {
  it('gets separate-only items and never a combined-only one', async () => {
    const kid = await pupil('f40_sep', [['gcse-physics', 'higher']]);
    expect(contentIdsOf(await lessonIds(kid.headers, 'subjectId=gcse-physics'))).toEqual([
      'f40p-card',
      'f40p-higher',
      'f40p-q1',
      'f40p-q2',
      'f40p-sep-card',
      'f40p-sep-q',
    ]);
  });
});

describe('Combined Science or separate sciences, never both as study subjects (lead ruling)', () => {
  /** A Year 11 child taking Combined Science, added by the parent. */
  async function combinedChild(nickname: string) {
    const kid = await t.familyStudent(nickname);
    const res = await t.app.request(
      `/v1/students/${kid.studentId}/subjects`,
      jsonRequest(
        'POST',
        { subjectId: COMBINED, board: 'AQA', tier: 'higher' },
        kid.parent.headers,
      ),
    );
    expect(res.status).toBe(201);
    return kid;
  }

  it('refuses a new study separate science alongside Combined, and the other way round', async () => {
    const kid = await combinedChild('f40_clash');
    const res = await t.app.request(
      `/v1/students/${kid.studentId}/subjects`,
      jsonRequest(
        'POST',
        { subjectId: 'gcse-physics', board: 'AQA', tier: 'higher' },
        kid.parent.headers,
      ),
    );
    expect(res.status).toBe(409);
    expect(await res.json()).toMatchObject({ error: { code: 'combined_clash' } });

    const other = await t.familyStudent('f40_clash_b');
    await t.app.request(
      `/v1/students/${other.studentId}/subjects`,
      jsonRequest(
        'POST',
        { subjectId: 'gcse-biology', board: 'AQA', tier: 'higher' },
        other.parent.headers,
      ),
    );
    const combined = await t.app.request(
      `/v1/students/${other.studentId}/subjects`,
      jsonRequest(
        'POST',
        { subjectId: COMBINED, board: 'AQA', tier: 'higher' },
        other.parent.headers,
      ),
    );
    expect(combined.status).toBe(409);
  });

  it('refuses both in one new-child form, and a switch from interest to study', async () => {
    const parent = await t.signInParent();
    const form = await t.app.request(
      '/v1/onboarding/children',
      jsonRequest(
        'POST',
        {
          nickname: 'f40_form',
          avatarCode: AVATAR,
          yearGroup: 11,
          subjects: [
            { subjectId: COMBINED, board: 'AQA', tier: 'higher' },
            { subjectId: 'gcse-physics', board: 'AQA', tier: 'higher' },
          ],
        },
        parent.headers,
      ),
    );
    expect(form.status).toBe(409);
    expect(await form.json()).toMatchObject({ error: { code: 'combined_clash' } });

    const kid = await combinedChild('f40_switch');
    const asInterest = await t.app.request(
      `/v1/students/${kid.studentId}/subjects`,
      jsonRequest(
        'POST',
        { subjectId: 'gcse-physics', board: 'AQA', tier: 'higher', kind: 'interest' },
        kid.parent.headers,
      ),
    );
    expect(asInterest.status).toBe(201);
    const toStudy = await t.app.request(
      `/v1/students/${kid.studentId}/enrolments/gcse-physics`,
      jsonRequest('PATCH', { kind: 'study' }, kid.parent.headers),
    );
    expect(toStudy.status).toBe(409);
  });

  it('refuses a new clashing enrolment on the older enrolments route', async () => {
    const kid = await combinedChild('f40_legacy');
    const res = await t.app.request(
      `/v1/students/${kid.studentId}/enrolments`,
      jsonRequest(
        'POST',
        { subjectId: 'gcse-physics', board: 'AQA', tier: 'higher' },
        kid.parent.headers,
      ),
    );
    expect(res.status).toBe(409);
  });

  it('lets a separate science be added just for interest', async () => {
    const kid = await combinedChild('f40_interest');
    const pupilAdd = await t.app.request(
      '/v1/student/subjects',
      jsonRequest('POST', { subjectId: 'gcse-physics', board: 'AQA', tier: 'higher' }, kid.headers),
    );
    expect(pupilAdd.status).toBe(201);
  });

  it('keeps an existing pair working and flags it to the parent to pick one', async () => {
    const kid = await combinedChild('f40_pair');
    await t.db.insert(enrolments).values({
      studentId: kid.studentId,
      subjectId: 'gcse-physics',
      board: 'AQA',
      tier: 'higher',
    });
    const list = (await (
      await t.app.request(`/v1/students/${kid.studentId}/subjects`, { headers: kid.parent.headers })
    ).json()) as { subjects: { subjectId: string; clashesWith?: string[] }[] };
    const bySubject = Object.fromEntries(list.subjects.map((s) => [s.subjectId, s.clashesWith]));
    expect(bySubject[COMBINED]).toEqual(['gcse-physics']);
    expect(bySubject['gcse-physics']).toEqual([COMBINED]);
    // Still working: both courses' items are served.
    const ids = contentIdsOf(await lessonIds(kid.headers, 'subjectId=gcse-physics'));
    expect(ids).toEqual(expect.arrayContaining(['f40p-sep-q', 'f40p-comb-q']));
  });
});
