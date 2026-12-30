import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { StudentRewardsResponseSchema } from '@revisionden/core';
import { enrolments, items, mastery, rewards, topics } from '@revisionden/db';
import { createTestContext, type TestContext } from './test/helpers';

/*
 * PL2: "Subject master" (and half, and three quarters) was worked out over the topics a student
 * had tried, so mastering the first topic of a course gave the badge for the whole subject.
 */
let t: TestContext;

beforeAll(async () => {
  t = await createTestContext();
  const topic = (id: string, parentTopicId: string | null, extra = {}) => ({
    id,
    subjectId: 'gcse-maths',
    board: 'aqa',
    title: id,
    parentTopicId,
    ...extra,
  });
  await t.db.insert(topics).values([topic('cm-unit', null)]);
  await t.db.insert(topics).values([
    topic('cm-a', 'cm-unit'),
    topic('cm-b', 'cm-unit'),
    topic('cm-c', 'cm-unit'),
    topic('cm-d', 'cm-unit'),
    topic('cm-higher', 'cm-unit'),
    topic('cm-combined', 'cm-unit', { combinedOnly: true }),
    // Higher only in the topic tree, with no questions written yet.
    topic('cm-higher-empty', 'cm-unit', { higherOnly: true }),
  ]);
  await t.db.insert(items).values([
    { topicId: 'cm-a', type: 'multiple_choice', body: {}, answer: {} },
    { topicId: 'cm-higher', type: 'multiple_choice', body: {}, answer: {}, higherOnly: true },
  ]);
});

afterAll(async () => {
  await t.close();
});

async function pupil(name: string, tier: 'higher' | 'foundation', mastered: string[]) {
  const { studentId, headers } = await t.familyStudent(name);
  await t.db.insert(enrolments).values({ studentId, subjectId: 'gcse-maths', board: 'aqa', tier });
  if (mastered.length > 0) {
    await t.db
      .insert(mastery)
      .values(mastered.map((topicId) => ({ studentId, topicId, value: 0.9 })));
  }
  return { studentId, headers };
}

async function newRewards(headers: Record<string, string>) {
  const res = await t.app.request('/v1/student/rewards', { headers });
  expect(res.status).toBe(200);
  return StudentRewardsResponseSchema.parse(await res.json()).newlyEarned.map((r) => r.id);
}

const SHARES = ['subject-mastery-50', 'subject-mastery-75', 'subject-master'];
const shares = (ids: string[]) => ids.filter((id) => SHARES.includes(id));

describe('how much of a subject is mastered (PL2)', () => {
  it('gives no subject badge for mastering the only topic tried', async () => {
    const { headers } = await pupil('cm_first', 'higher', ['cm-a']);
    expect(shares(await newRewards(headers))).toEqual([]);
  });

  it('counts every topic of the course, tried or not', async () => {
    const { headers } = await pupil('cm_half', 'higher', ['cm-a', 'cm-b', 'cm-c']);
    // 3 of 6: the unit itself and the Combined Science only topic are not topics of this course.
    expect(shares(await newRewards(headers))).toEqual(['subject-mastery-50']);
  });

  it('gives Subject master once every topic is mastered', async () => {
    const all = ['cm-a', 'cm-b', 'cm-c', 'cm-d', 'cm-higher', 'cm-higher-empty'];
    const { headers } = await pupil('cm_all', 'higher', all);
    expect(shares(await newRewards(headers))).toEqual(SHARES);
  });

  it('leaves out a Higher topic for a Foundation pupil, who is never asked about it', async () => {
    const { headers } = await pupil('cm_found', 'foundation', ['cm-a', 'cm-b', 'cm-c', 'cm-d']);
    expect(shares(await newRewards(headers))).toEqual(SHARES);
  });

  it('leaves out what was tried on another tier, so a change of tier never holds a badge back', async () => {
    const { studentId, headers } = await pupil('cm_moved', 'foundation', [
      'cm-a',
      'cm-b',
      'cm-c',
      'cm-d',
    ]);
    await t.db.insert(mastery).values({ studentId, topicId: 'cm-higher', value: 0.4 });
    expect(shares(await newRewards(headers))).toEqual(SHARES);
  });

  it('keeps a badge that was already given', async () => {
    const { studentId, headers } = await pupil('cm_kept', 'higher', ['cm-a']);
    await t.db.insert(rewards).values({ studentId, rewardId: 'subject-master' });
    expect(await newRewards(headers)).not.toContain('subject-master');
    const stored = await t.db.select().from(rewards);
    expect(
      stored.filter((r) => r.studentId === studentId && r.rewardId === 'subject-master'),
    ).toHaveLength(1);
  });
});
