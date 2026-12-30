/**
 * The Map tab's data for a signed-in student device (workstream F2), under /v1/student:
 * GET /map?subjectId=… (default: the first enrolled subject with questions, else the first
 * enrolled subject; each subject says when it was last practised, UX-1) and GET /cards/due. A subject with no questions yet answers with
 * `status: "coming_soon"`, never an error; 404 only when the student has no subject at all.
 * Topics count only items a lesson would serve (verified, plus drafts with the dev flag on; typed
 * working only with the maths engine; never interactive pilot steps alone), so an open topic
 * never opens an empty lesson (UX-3).
 */
import { Hono } from 'hono';
import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import {
  buildTopicMap,
  localDate,
  welcomeBack,
  type CardsDue,
  type TopicMap,
} from '@revisionden/core';
import { attempts, items, mastery, topics } from '@revisionden/db';
import type { AppEnv } from '../context';
import { ApiError } from '../errors';
import { todaysCards } from '../learning/card-limit';
import { flashcardStore } from '../learning/flashcard-store';
import { lessonReadyItem, servableItem } from '../learning/items';
import { getProgress } from '../learning/progress';
import { startingTestDone } from '../learning/starting-test-done';
import type { LearnDeps } from './learn';
import { pickableFor } from '../learning/tier-filter';
import { courseAllowedTopic, studentCourse } from '../learning/course-view';

const noSubject = () =>
  new ApiError(404, 'no_subject', 'Choose a subject first: the student has none yet');

export function studentMapRoutes({ db, clock, config, mathsEngine }: LearnDeps) {
  const app = new Hono<AppEnv>();
  const servable = servableItem(config.serveDraftContent);
  // UX-3: a topic is open on the map only when a lesson on it would find a question.
  const ready = lessonReadyItem(config.serveDraftContent, mathsEngine !== undefined);
  const cards = flashcardStore(db, servable);

  app.get('/map', async (c) => {
    const studentId = c.var.student.studentId;
    // Tier filter (F30): a Higher-only topic never opens for a Foundation pupil.
    const pickable = await pickableFor(db, studentId, ready);
    // F40: a Combined pupil's sciences are each a subject here (three rows, owner 2026-12-09).
    const course = await studentCourse(db, studentId);
    const enrolled = course.subjectIds.map((subjectId) => ({
      subjectId,
      tier: course.tierOf(subjectId),
    }));
    // Servable items per enrolled subject: the map opens on the first subject with questions,
    // and the subject switcher marks the others "coming soon" (owner bug RD-MBXKTC).
    const counts =
      enrolled.length === 0
        ? []
        : await db
            .select({ subjectId: topics.subjectId, n: sql<number>`count(${items.id})::int` })
            .from(topics)
            .innerJoin(items, and(eq(items.topicId, topics.id), pickable))
            .where(
              inArray(
                topics.subjectId,
                enrolled.map((e) => e.subjectId),
              ),
            )
            .groupBy(topics.subjectId);
    const withContent = new Set(counts.filter((r) => r.n > 0).map((r) => r.subjectId));
    // UX-1: the last answer in each subject, so the picker can list recent subjects first.
    const practised =
      enrolled.length === 0
        ? []
        : await db
            .select({
              subjectId: topics.subjectId,
              last: sql<Date | string>`max(${attempts.createdAt})`,
            })
            .from(attempts)
            .innerJoin(items, eq(items.id, attempts.itemId))
            .innerJoin(topics, eq(topics.id, items.topicId))
            .where(
              and(
                eq(attempts.studentId, studentId),
                inArray(
                  topics.subjectId,
                  enrolled.map((e) => e.subjectId),
                ),
              ),
            )
            .groupBy(topics.subjectId);
    const lastPractised = new Map(
      practised.map((r) => [r.subjectId, new Date(r.last).toISOString()]),
    );
    const subjects = enrolled.map((e) => ({
      subjectId: e.subjectId,
      hasContent: withContent.has(e.subjectId),
      lastPractisedAt: lastPractised.get(e.subjectId) ?? null,
      // F40: a science reached through Combined Science names it, so the web can group them.
      ...(course.courseOf(e.subjectId) ? { course: course.courseOf(e.subjectId) } : {}),
    }));
    const subjectId =
      c.req.query('subjectId') ??
      subjects.find((s) => s.hasContent)?.subjectId ??
      enrolled[0]?.subjectId;
    if (!subjectId) throw noSubject();

    const treeTopics = await db
      .select({
        id: topics.id,
        title: topics.title,
        parentTopicId: topics.parentTopicId,
        position: topics.position,
        servableItems: sql<number>`count(${items.id})::int`,
      })
      .from(topics)
      .leftJoin(items, and(eq(items.topicId, topics.id), pickable))
      // F40: a topic outside the pupil's course (separate only, for a Combined pupil) is hidden.
      .where(and(eq(topics.subjectId, subjectId), courseAllowedTopic(course.routes)))
      .groupBy(topics.id);
    // An unknown subject (no topics and not one the student takes) is still "choose a subject".
    if (treeTopics.length === 0 && !subjects.some((s) => s.subjectId === subjectId)) {
      throw noSubject();
    }

    const levels = await db.select().from(mastery).where(eq(mastery.studentId, studentId));
    // PL3: the topic just practised today. The next mission moves on from it until tomorrow.
    const [latest] = await db
      .select({ topicId: items.topicId, at: attempts.createdAt })
      .from(attempts)
      .innerJoin(items, eq(items.id, attempts.itemId))
      .where(eq(attempts.studentId, studentId))
      .orderBy(desc(attempts.createdAt))
      .limit(1);
    const today = localDate(clock.now());
    const progress = await getProgress(db, studentId, clock.now());
    const body: TopicMap = buildTopicMap({
      subjectId,
      tier: enrolled.find((e) => e.subjectId === subjectId)?.tier ?? 'none',
      topics: treeTopics,
      subjects,
      ...(latest && localDate(latest.at) === today ? { justPractised: latest.topicId } : {}),
      mastery: new Map(levels.map((m) => [m.topicId, Math.round(m.value * 100)])),
      progress: {
        xpToday: progress.xpToday,
        dailyGoalXp: progress.dailyGoalXp,
        streakDays: progress.streak.current,
      },
    });
    const back = welcomeBack({
      lastDay: latest ? localDate(latest.at) : null,
      today,
      topics: body.units.flatMap((u) => u.topics),
      bestStreak: progress.streak.best,
    });
    return c.json({
      ...body,
      ...(back ? { welcomeBack: back } : {}),
      startingTestDone: await startingTestDone(db, studentId, subjectId),
    } satisfies TopicMap);
  });

  app.get('/cards/due', async (c) => {
    const studentId = c.var.student.studentId;
    const now = clock.now();
    await cards.addNewDeckCards(studentId, now);
    const loaded = await cards.loadCards(studentId);
    // The badge shows today's remaining cards under the daily limit (F11), never the backlog.
    const { due } = await todaysCards(db, studentId, loaded, now);
    const body: CardsDue = {
      due: due.length,
      fresh: due.filter((l) => !l.card.lastReviewedAt).length,
    };
    return c.json(body);
  });

  return app;
}
