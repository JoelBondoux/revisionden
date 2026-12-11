/**
 * Turns a student's loaded data into the two dashboard responses, using the pure rules in
 * packages/core (`stats.ts`). Time is passed in.
 */
import {
  activeMsInRange,
  activeStudy,
  addDays,
  answerTotals,
  bestWeekXp,
  DEFAULT_DAILY_CAP_MINUTES,
  DEFAULT_DAILY_GOAL_XP,
  DEFAULT_WEEKLY_GOAL_DAYS,
  findSubject,
  groupActivity,
  localDate,
  longestCorrectRun,
  periodRange,
  previousPeriod,
  quietSessions,
  restDays,
  studySessions,
  subjectMastery,
  totalXp,
  weakSpotTrend,
  xpByBucket,
  zonedDayStart,
  type ParentDashboard,
  type StatsPeriod,
  type StudentStats,
} from '@revisionden/core';
import { isQuietTime, localClock } from '../notifications/schedule';
import type { StatsAdapters } from './adapters';
import type { StudentStatsData } from './load';

const MINUTE_MS = 60_000;
const DAY_MS = 86_400_000;
const WEEKS_SHOWN = 8;
const TREND_DAYS = 28;

const subjectName = (id: string) => findSubject(id)?.name ?? id;
const minutes = (ms: number) => Math.round(ms / MINUTE_MS);

/**
 * F36: study answers count in grades and effort figures; interest answers are shown apart under
 * For fun. XP, streaks and healthy habits (wellbeing) still count everything.
 */
function splitByKind(data: StudentStatsData) {
  const interest = (subjectId: string) => data.interestSubjects?.has(subjectId) ?? false;
  // Only subjects taken for study now count as study, so a removed interest subject's answers
  // never become study results (Codex on #626). Without the list, every non-interest subject does.
  const study = (subjectId: string) =>
    data.studySubjects ? data.studySubjects.has(subjectId) : !interest(subjectId);
  return {
    study: data.answers.filter((a) => study(a.subjectId)),
    fun: data.answers.filter((a) => interest(a.subjectId)),
  };
}

const goalFor = (period: StatsPeriod) =>
  period === 'week'
    ? DEFAULT_DAILY_GOAL_XP
    : period === 'term'
      ? DEFAULT_DAILY_GOAL_XP * DEFAULT_WEEKLY_GOAL_DAYS
      : null;

export async function buildStudentStats(
  studentId: string,
  data: StudentStatsData,
  period: StatsPeriod,
  now: Date,
  adapters: StatsAdapters,
): Promise<StudentStats> {
  const tz = data.settings.timeZone;
  const range = periodRange(period, localDate(now, tz));
  const before = previousPeriod(range);
  const { study, fun } = splitByKind(data);
  const current = answerTotals(study, range, tz);
  const previous = answerTotals(study, before, tz);
  const funTotals = answerTotals(fun, range, tz);
  const since = zonedDayStart(range.start, tz);
  const allXp = data.days.reduce((total, d) => total + d.xp, 0);

  return {
    period,
    range: { start: range.start, end: range.end, label: range.label },
    tiles: {
      xp: { value: totalXp(data.days, range), previous: totalXp(data.days, before) },
      answered: { value: current.answered, correct: current.correct, previous: previous.answered },
      accuracy: { value: current.accuracy, previous: previous.accuracy },
      streak: { current: data.streak.current },
    },
    chart: { buckets: xpByBucket(data.days, range), goal: goalFor(period) },
    mastery: subjectMastery(study, now.getTime(), since).map((m) => ({
      ...m,
      name: subjectName(m.subjectId),
    })),
    personalBests: {
      longestStreak: data.streak.best,
      longestCorrectRun: longestCorrectRun(data.answers),
      bestWeek: bestWeekXp(data.days),
    },
    targets: await adapters.targets(studentId),
    level: await adapters.level(studentId, allXp),
    forFun: {
      subjects: subjectMastery(fun, now.getTime(), since).map((m) => ({
        ...m,
        name: subjectName(m.subjectId),
      })),
      answered: funTotals.answered,
      accuracy: funTotals.accuracy,
    },
  };
}

export async function buildDashboard(
  student: { id: string; nickname: string },
  data: StudentStatsData,
  now: Date,
  aiAllowance: ParentDashboard['aiAllowance'],
  adapters: StatsAdapters,
): Promise<ParentDashboard> {
  const tz = data.settings.timeZone;
  const today = localDate(now, tz);
  const week = periodRange('week', today);
  const lastWeek = previousPeriod(week);
  // Healthy habits are about wellbeing, so they count all practice (F36); effort figures count
  // study subjects only, and interest practice is shown under For fun.
  const times = data.answers.map((a) => a.at);
  const { study: studyAnswers, fun } = splitByKind(data);
  const limit = data.limitOn ?? (() => DEFAULT_DAILY_CAP_MINUTES);
  const allDays = activeStudy(times, tz, limit).days;
  const study = activeStudy(
    studyAnswers.map((a) => a.at),
    tz,
    limit,
  ).days;
  const funDays = activeStudy(
    fun.map((a) => a.at),
    tz,
    limit,
  ).days;
  const thisWeek = answerTotals(studyAnswers, week, tz);
  const priorWeek = answerTotals(studyAnswers, lastWeek, tz);
  const funWeek = answerTotals(fun, week, tz);
  const plan = await adapters.plan(student.id, week.start);

  const weeks = Array.from({ length: WEEKS_SHOWN }, (_, i) => {
    const start = addDays(week.start, -7 * (WEEKS_SHOWN - 1 - i));
    const range = periodRange('week', start);
    return { start, label: range.label.replace('Week of ', ''), value: 0, range };
  }).map(({ range, ...w }) => ({ ...w, value: minutes(activeMsInRange(study, range)) }));

  const sessions = studySessions(times).filter((s) => {
    const day = localDate(new Date(s.start), tz);
    return day >= week.start && day < week.end;
  });
  const isQuiet = (at: number) => isQuietTime(localClock(new Date(at), tz), data.settings);
  // Any practice counts as study: answers and flashcard reviews (which make no attempt).
  const activeDays = new Set(data.activity.map((a) => localDate(new Date(a.at), tz)));

  const trendSince = now.getTime() - TREND_DAYS * DAY_MS;
  const subjects = await Promise.all(
    subjectMastery(studyAnswers, now.getTime(), trendSince).map(async (m) => {
      const course = data.courseOf?.(m.subjectId);
      // F40: a science reached through Combined Science has no grade of its own.
      if (course) {
        return {
          ...m,
          name: subjectName(m.subjectId),
          predictedGrade: null,
          targetGrade: null,
          course,
        };
      }
      return {
        ...m,
        name: subjectName(m.subjectId),
        ...(await adapters.grades(student.id, m.subjectId)),
      };
    }),
  );
  const pairedGrades = await Promise.all(
    (data.pairedCourses ?? []).map(async (c) => ({
      subjectId: c.subjectId,
      name: subjectName(c.subjectId),
      drawsOn: c.drawsOn,
      ...(await adapters.grades(student.id, c.subjectId)),
    })),
  );

  return {
    student,
    week: { start: week.start, end: week.end, label: week.label },
    timeZone: tz,
    tiles: {
      activeMinutes: {
        value: minutes(activeMsInRange(study, week)),
        previous: minutes(activeMsInRange(study, lastWeek)),
      },
      planKept: plan?.kept ?? null,
      accuracy: { value: thisWeek.accuracy, previous: priorWeek.accuracy },
      streak: data.streak,
    },
    studyTime: { weeks, planMinutes: plan?.minutes ?? null },
    subjects,
    pairedGrades,
    weakSpots: weakSpotTrend(studyAnswers, now.getTime(), trendSince).map((w) => ({
      ...w,
      title: data.topicTitles.get(w.topicId) ?? w.topicId,
    })),
    effortScores: await adapters.effortScores(student.id),
    rewards: await adapters.rewards(student.id),
    healthyHabits: {
      quietHourSessions: quietSessions(sessions, isQuiet),
      daysOverCap: allDays.filter((d) => d.overCap && d.day >= week.start && d.day < week.end)
        .length,
      restDays: restDays(activeDays, week, today),
      dailyCapMinutes: limit(today),
    },
    aiAllowance,
    recentActivity: groupActivity(data.activity).map((e) => ({
      ...e,
      at: new Date(e.at).toISOString(),
    })),
    forFun: {
      subjects: subjectMastery(fun, now.getTime(), trendSince).map((m) => ({
        ...m,
        name: subjectName(m.subjectId),
      })),
      activeMinutes: minutes(activeMsInRange(funDays, week)),
      accuracy: funWeek.accuracy,
    },
  };
}
