import { describe, expect, it } from 'vitest';
import { ParentDashboardSchema, StudentStatsSchema } from '@revisionden/core';
import { DEFAULT_REMINDER_SETTINGS } from '../notifications/schedule';
import { NOT_SET_UP } from './adapters';
import { buildDashboard, buildStudentStats } from './build';
import type { StudentStatsData } from './load';

/**
 * F36 (lead rulings on #622): an interest subject never counts in grading. On both stats pages
 * it sits in a separate For fun group, and effort figures (active minutes, accuracy, study time)
 * count study subjects only. XP, streaks and healthy habits (wellbeing) still count everything.
 */
const now = new Date('2026-11-25T10:00:00Z');
const at = (iso: string) => Date.parse(iso);

// Monday 23 Nov: 20 minutes of Maths (study), all right. Tuesday 24 Nov: 30 minutes of History
// (interest), all wrong. Answers 5 minutes apart make one session.
const answersFor = (subjectId: string, topicId: string, start: string, n: number, score: number) =>
  Array.from({ length: n }, (_, i) => ({
    at: at(start) + i * 5 * 60_000,
    score,
    topicId,
    subjectId,
  }));
const data: StudentStatsData = {
  answers: [
    ...answersFor('gcse-maths', 'maths-topic', '2026-11-23T16:00:00Z', 5, 1),
    ...answersFor('gcse-history', 'history-topic', '2026-11-24T16:00:00Z', 7, 0),
  ],
  activity: [],
  days: [
    { day: '2026-11-23', xp: 10 },
    { day: '2026-11-24', xp: 30 },
  ],
  streak: { current: 2, best: 2 },
  topicTitles: new Map([
    ['maths-topic', 'Maths topic'],
    ['history-topic', 'History topic'],
  ]),
  settings: DEFAULT_REMINDER_SETTINGS,
  interestSubjects: new Set(['gcse-history']),
  studySubjects: new Set(['gcse-maths']),
};
const student = { id: '00000000-0000-4000-8000-000000000009', nickname: 'fun_kid' };
const aiAllowance = { percentUsed: 0, usedUp: false, resetsOn: '2026-12-01' };

describe('the parent dashboard with an interest subject', () => {
  it('keeps it out of the subjects table, weak spots and effort figures, and shows it under For fun', async () => {
    const d = ParentDashboardSchema.parse(
      await buildDashboard(student, data, now, aiAllowance, NOT_SET_UP),
    );
    expect(d.subjects.map((s) => s.subjectId)).toEqual(['gcse-maths']);
    expect(d.weakSpots.map((w) => w.subjectId)).not.toContain('gcse-history');
    expect(d.tiles.accuracy.value).toBe(100);
    expect(d.tiles.activeMinutes.value).toBe(20);
    expect(d.studyTime.weeks.at(-1)!.value).toBe(20);
    expect(d.forFun!.subjects.map((s) => [s.subjectId, s.name])).toEqual([
      ['gcse-history', 'History'],
    ]);
    expect(d.forFun!.subjects[0]).not.toHaveProperty('targetGrade');
    expect(d.forFun!.activeMinutes).toBe(30);
    expect(d.forFun!.accuracy).toBe(0);
    // The streak is app-wide, so interest practice keeps it going.
    expect(d.tiles.streak.current).toBe(2);
  });

  it('shows an empty For fun group when every subject is for study', async () => {
    const d = ParentDashboardSchema.parse(
      await buildDashboard(
        student,
        {
          ...data,
          interestSubjects: new Set(),
          studySubjects: new Set(['gcse-maths', 'gcse-history']),
        },
        now,
        aiAllowance,
        NOT_SET_UP,
      ),
    );
    expect(d.forFun).toEqual({ subjects: [], activeMinutes: 0, accuracy: null });
    expect(d.subjects.map((s) => s.subjectId).sort()).toEqual(['gcse-history', 'gcse-maths']);
  });
});

describe('My stats with an interest subject', () => {
  it('keeps it out of mastery and the answered and accuracy tiles, still counts its XP, and shows it under For fun', async () => {
    const s = StudentStatsSchema.parse(
      await buildStudentStats(student.id, data, 'week', now, NOT_SET_UP),
    );
    expect(s.mastery.map((m) => m.subjectId)).toEqual(['gcse-maths']);
    expect(s.tiles.answered).toMatchObject({ value: 5, correct: 5 });
    expect(s.tiles.accuracy.value).toBe(100);
    expect(s.tiles.xp.value).toBe(40);
    expect(s.forFun!.subjects.map((m) => m.subjectId)).toEqual(['gcse-history']);
    expect(s.forFun).toMatchObject({ answered: 7, accuracy: 0 });
  });
});

describe('a subject no longer taken (Codex on #626)', () => {
  it('never counts in study figures, so a removed interest subject cannot become study results', async () => {
    // History was taken for interest, practised, then removed: it is in neither set now.
    const removed = { ...data, interestSubjects: new Set<string>() };
    const d = ParentDashboardSchema.parse(
      await buildDashboard(student, removed, now, aiAllowance, NOT_SET_UP),
    );
    expect(d.subjects.map((s) => s.subjectId)).toEqual(['gcse-maths']);
    expect(d.tiles.accuracy.value).toBe(100);
    expect(d.tiles.activeMinutes.value).toBe(20);
    expect(d.weakSpots.map((w) => w.subjectId)).not.toContain('gcse-history');
    expect(d.forFun!.subjects).toEqual([]);
    const s = StudentStatsSchema.parse(
      await buildStudentStats(student.id, removed, 'week', now, NOT_SET_UP),
    );
    expect(s.mastery.map((m) => m.subjectId)).toEqual(['gcse-maths']);
    expect(s.tiles.answered).toMatchObject({ value: 5, correct: 5 });
  });
});

describe('older clients', () => {
  it('still accepts a response without the For fun group (no interest subjects)', () => {
    expect(ParentDashboardSchema.shape.forFun.parse(undefined)).toBeUndefined();
    expect(StudentStatsSchema.shape.forFun.parse(undefined)).toBeUndefined();
  });
});
