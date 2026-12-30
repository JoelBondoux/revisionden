/**
 * Puzzles to choose freely (PL17), GET /v1/student/puzzles. Each is a match-up (PL8) made from a
 * topic's own approved questions, the same one every time. Answers go through the normal attempts
 * route, so marking, XP, the daily minutes and mastery at half weight apply as in a lesson.
 */
import { Hono } from 'hono';
import { and, asc, count, desc, eq, gte, inArray, max } from 'drizzle-orm';
import {
  MATCH_UP_SIZE,
  dailySeed,
  localDate,
  subjectNames,
  type MatchUp,
  type Puzzle,
  type Puzzles,
} from '@revisionden/core';
import { attempts, items, topics } from '@revisionden/db';
import type { AppEnv } from '../context';
import { dailyLimitToday } from '../daily-limit/state';
import { notFound } from '../errors';
import { studentCourse } from '../learning/course-view';
import { markableItem, toLearnItem } from '../learning/items';
import { matchUpFrom } from '../learning/match-up';
import { pickableFor } from '../learning/tier-filter';
import type { LearnDeps } from './learn';

/** Enough to choose from without a wall of them. */
const OFFERED = 12;
/** Topics looked at to find them: some have enough questions but no fair three. */
const LOOKED_AT = 24;
/** How far into a topic's questions to look, as in a lesson (PL8). */
const POOL = 40;
/** What `matchUpFrom` needs in its list. */
const MIN_QUESTIONS = MATCH_UP_SIZE + 2;

export function studentPuzzleRoutes({ db, clock, config, mathsEngine }: LearnDeps) {
  const app = new Hono<AppEnv>();
  const markable = markableItem(config.serveDraftContent, mathsEngine !== undefined);

  /** The puzzle in each of these topics that has one, by topic. */
  async function puzzlesIn(studentId: string, topicIds: readonly string[]) {
    if (topicIds.length === 0) return new Map<string, { title: string; matchUp: MatchUp }>();
    const rows = await db
      .select({ item: items, topicTitle: topics.title })
      .from(items)
      .innerJoin(topics, eq(topics.id, items.topicId))
      .where(
        and(
          await pickableFor(db, studentId, markable),
          inArray(items.topicId, [...topicIds]),
          inArray(items.type, ['numeric', 'short_answer']),
        ),
      )
      .orderBy(asc(items.difficulty), asc(items.contentId));
    const found = await Promise.all(
      topicIds.map(async (id) => {
        const own = rows.filter((r) => r.item.topicId === id).slice(0, POOL);
        const matchUp = await matchUpFrom(
          own.map((r) => toLearnItem(r.item, r.topicTitle)),
          own.map((r) => r.item),
        );
        return matchUp ? ([[id, { title: own[0]!.topicTitle, matchUp }]] as const) : [];
      }),
    );
    return new Map(found.flat());
  }

  /** Topics to look in: the student's own, latest first, then each subject's next in turn. */
  async function topicsToTry(studentId: string) {
    const { subjectIds } = await studentCourse(db, studentId);
    if (subjectIds.length === 0) return [];
    const ready = await db
      .select({ id: topics.id, subjectId: topics.subjectId })
      .from(items)
      .innerJoin(topics, eq(topics.id, items.topicId))
      .where(
        and(
          await pickableFor(db, studentId, markable),
          inArray(topics.subjectId, subjectIds),
          inArray(items.type, ['numeric', 'short_answer']),
        ),
      )
      .groupBy(topics.id)
      .having(gte(count(), MIN_QUESTIONS))
      .orderBy(asc(topics.position), asc(topics.id));
    const last = max(attempts.createdAt);
    const practised = await db
      .select({ id: items.topicId })
      .from(attempts)
      .innerJoin(items, eq(items.id, attempts.itemId))
      .where(eq(attempts.studentId, studentId))
      .groupBy(items.topicId)
      .orderBy(desc(last));
    const order = new Map(practised.map((p, i) => [p.id, i]));
    const inSubject = new Map<string, number>();
    return ready
      .map((topic) => {
        const place = inSubject.get(topic.subjectId) ?? 0;
        inSubject.set(topic.subjectId, place + 1);
        return { ...topic, rank: order.get(topic.id) ?? practised.length + place };
      })
      .sort((a, b) => a.rank - b.rank)
      .slice(0, LOOKED_AT);
  }

  app.get('/puzzles', async (c) => {
    const studentId = c.var.student.studentId;
    const now = clock.now();
    const day = localDate(now);
    const tried = await topicsToTry(studentId);
    const made = await puzzlesIn(
      studentId,
      tried.map((topic) => topic.id),
    );
    const offered = tried.filter((topic) => made.has(topic.id)).slice(0, OFFERED);
    const ids = offered.flatMap((topic) => made.get(topic.id)!.matchUp.items.map((i) => i.id));
    const rightOnes =
      ids.length === 0
        ? []
        : await db
            .select({ itemId: attempts.itemId, last: max(attempts.createdAt) })
            .from(attempts)
            .where(
              and(
                eq(attempts.studentId, studentId),
                eq(attempts.correct, true),
                inArray(attempts.itemId, ids),
              ),
            )
            .groupBy(attempts.itemId);
    const right = new Map(rightOnes.map((r) => [r.itemId, r.last && localDate(r.last)]));
    // One is picked for the day. Every other stays open, and it is still here tomorrow.
    const pick = [...offered].sort((a, b) => dailySeed(a.id, day) - dailySeed(b.id, day))[0];
    const body: Puzzles = {
      limitReached: (await dailyLimitToday(db, studentId, now)).reached,
      puzzles: offered.map((topic) => {
        const { title, matchUp } = made.get(topic.id)!;
        const own = matchUp.items.map((i) => right.get(i.id));
        return {
          topicId: topic.id,
          title,
          subject: subjectNames(topic.subjectId, 'none').subject,
          matched: own.filter(Boolean).length,
          doneToday: own.every((last) => last === day),
          ...(topic.id === pick?.id ? { today: true as const } : {}),
        };
      }),
    };
    return c.json(body);
  });

  app.get('/puzzles/:topicId', async (c) => {
    const topicId = c.req.param('topicId');
    const made = (await puzzlesIn(c.var.student.studentId, [topicId])).get(topicId);
    if (!made) throw notFound('No puzzle here');
    return c.json({
      ...made,
      draftContent: made.matchUp.items.some((i) => i.draft),
    } satisfies Puzzle);
  });

  return app;
}
