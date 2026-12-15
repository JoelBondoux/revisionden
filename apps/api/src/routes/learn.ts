/**
 * Learning loop routes for a signed-in student device, under /v1/student/learn. The student
 * session check runs first (see `studentSessionRoutes`). Every item served or accepted passes
 * the content gate: verified only, unless the development flag also serves drafts.
 */
import { Hono } from 'hono';
import { and, asc, desc, eq, inArray, isNotNull, ne, sql, type SQL } from 'drizzle-orm';
import { z } from 'zod';
import {
  LearnAttemptRequestSchema,
  RECALL_MODE,
  STARTING_TEST_SECONDS,
  StartingTestRequestSchema,
  comboBefore,
  comboBonusForSequence,
  comboBonusXp,
  INTERACTIVE_PILOT_TAG,
  arrangeInteractivePilot,
  createRng,
  helpedMasteryScore,
  helpedXp,
  RETRY_WEIGHT,
  showsInteractivePilot,
  isShaky,
  pickStartingTest,
  selectNextItems,
  lookAlikeGroup,
  spreadLookAlikes,
  arrangeApart,
  withinTopicRun,
  warmUpsThenLesson,
  shortLessonLength,
  SHORT_LESSONS,
  LESSON_LENGTH,
  topicMastery,
  xpForAnswer,
  type Candidate,
  type ItemType,
  type LearnAttemptResponse,
  type LearnItem,
  type TopicMastery,
} from '@revisionden/core';
import {
  attempts,
  flashcards,
  items,
  mastery,
  startingTests,
  topics,
  type Database,
} from '@revisionden/db';
import type { AppConfig } from '../env';
import { saveNewRewards } from './rewards';
import type { AppEnv } from '../context';
import { ApiError, notFound } from '../errors';
import { readJson } from '../http';
import type { Clock } from '../rate-limit';
import { isId } from '../validation';
import {
  correctAnswerText,
  explanationOf,
  helpSteps,
  markItem,
  lessonReadyItem,
  selectableItem,
  servableItem,
  toLearnItem,
  type ItemRow,
} from '../learning/items';
import type { MathsEngine } from '../learning/maths-engine';
import { familyOfItem } from '../learning/items';
import { awardXp, getProgress } from '../learning/progress';
import { creditableXp } from '../daily-limit/state';
import { topicAndDescendants } from '../learning/topic-tree';
import { pickableFor } from '../learning/tier-filter';
import {
  findConfidence,
  findEasier,
  findSimilar,
  recordReview,
  warmUps,
} from '../learning/mistakes';

/** How many recent answers to look back through for a combo (more is never needed in practice). */
const COMBO_HISTORY = 100;

export interface LearnDeps {
  db: Database;
  clock: Clock;
  config: AppConfig;
  mathsEngine?: MathsEngine;
}

export const COMMAND_WORD_TAG = 'command-word';
const MASTERY_WINDOW = 30;

const LessonQuerySchema = z
  .object({
    subjectId: z.string().min(1).optional(),
    topicId: z.string().min(1).optional(),
    count: z.coerce.number().int().min(1).max(20).default(LESSON_LENGTH),
  })
  .refine((q) => q.subjectId || q.topicId, 'Give a subjectId or a topicId');

const noContent = () =>
  new ApiError(404, 'no_content', 'No questions are ready for this subject yet');

function lessonResponse(list: LearnItem[]) {
  return { items: list, draftContent: list.some((i) => i.draft) };
}

/** Mastery (0–100) recomputed from the student's latest attempts in a topic. */
async function updateMastery(db: Database, studentId: string, topicId: string, now: Date) {
  const recent = await db
    .select({
      score: attempts.score,
      correct: attempts.correct,
      at: attempts.createdAt,
      retry: attempts.retry,
      helped: attempts.helped,
    })
    .from(attempts)
    .innerJoin(items, eq(items.id, attempts.itemId))
    .where(
      and(
        eq(attempts.studentId, studentId),
        eq(items.topicId, topicId),
        ne(items.type, 'flashcard'),
      ),
    )
    .orderBy(desc(attempts.createdAt))
    .limit(MASTERY_WINDOW);
  const value = topicMastery(
    recent.map((r) => ({
      // A helped answer (F10) counts as wrong for mastery.
      score: r.helped ? helpedMasteryScore() : (r.score ?? (r.correct ? 1 : 0)),
      at: r.at.getTime(),
      // A retry in the lesson counts at half weight (F5): it comes just after seeing the answer.
      ...(r.retry ? { weight: RETRY_WEIGHT } : {}),
    })),
    now.getTime(),
  );
  await db
    .insert(mastery)
    .values({ studentId, topicId, value: value / 100, updatedAt: now })
    .onConflictDoUpdate({
      target: [mastery.studentId, mastery.topicId],
      set: { value: value / 100, updatedAt: now },
    });
}

export function learnRoutes({ db, clock, config, mathsEngine }: LearnDeps) {
  const app = new Hono<AppEnv>();
  const servable = servableItem(config.serveDraftContent);
  // What is picked for students: without the maths engine, no typed working (F12).
  const selectable = selectableItem(config.serveDraftContent, mathsEngine !== undefined);
  const lessonReady = lessonReadyItem(config.serveDraftContent, mathsEngine !== undefined);

  /** Items this student may be picked (tier filter, F30), with topic titles, in a stable order. */
  async function loadItems(studentId: string, where: SQL, limit?: number) {
    const query = db
      .select({ item: items, topicTitle: topics.title, subjectId: topics.subjectId })
      .from(items)
      .innerJoin(topics, eq(topics.id, items.topicId))
      .where(and(await pickableFor(db, studentId, selectable), where))
      .orderBy(asc(items.difficulty), asc(items.contentId));
    return limit === undefined ? query : query.limit(limit);
  }

  /** An interactive pilot step (W8): only shown in a one-topic lesson for a weak spot. */
  const isPilotStep = (r: { item: { tags: string[] | null } }) =>
    (r.item.tags ?? []).includes(INTERACTIVE_PILOT_TAG);

  async function masteryByTopic(studentId: string): Promise<Map<string, number>> {
    const rows = await db.select().from(mastery).where(eq(mastery.studentId, studentId));
    return new Map(rows.map((r) => [r.topicId, Math.round(r.value * 100)]));
  }

  async function subjectLesson(
    studentId: string,
    subjectId: string,
    count: number,
    usedFamilies: readonly string[] = [],
  ) {
    const rows = (await loadItems(studentId, eq(topics.subjectId, subjectId))).filter(
      (r) => !isPilotStep(r),
    );
    const levels = await masteryByTopic(studentId);
    const dueCards = await db
      .select({ itemId: flashcards.itemId, dueAt: flashcards.dueAt })
      .from(flashcards)
      .where(and(eq(flashcards.studentId, studentId), isNotNull(flashcards.itemId)));
    const dueAt = new Map(dueCards.map((c) => [c.itemId, c.dueAt.getTime()]));
    const now = clock.now().getTime();
    const candidates: Candidate[] = rows.map(({ item }) =>
      item.type === 'flashcard'
        ? {
            itemId: item.id,
            topicId: item.topicId,
            kind: 'flashcard',
            due: (dueAt.get(item.id) ?? now) <= now,
            group: lookAlikeGroup(item),
            family: familyOfItem(item),
          }
        : {
            itemId: item.id,
            topicId: item.topicId,
            kind: 'question',
            group: lookAlikeGroup(item),
            family: familyOfItem(item),
          },
    );
    const topicIds = [...new Set(rows.map((r) => r.item.topicId))];
    const picked = selectNextItems({
      topics: topicIds.map((topicId) => ({
        topicId,
        subjectId,
        mastery: levels.get(topicId) ?? 0,
      })),
      candidates,
      count,
      rng: createRng(now),
      // F45: families already in the warm-ups are avoided while others exist.
      usedFamilies,
    });
    const byId = new Map(rows.map((r) => [r.item.id, r]));
    return picked.map((c) => byId.get(c.itemId)!).map((r) => toLearnItem(r.item, r.topicTitle));
  }

  /** Warm-ups for a lesson: due learning points from the same subject (F5), up to 2. */
  async function warmFor(studentId: string, subjectId: string | undefined) {
    if (!subjectId) return [];
    const pickable = await pickableFor(db, studentId, selectable);
    return warmUps(db, pickable, studentId, [subjectId], clock.now());
  }

  /** F44/F45: each item's look-alike family and topic, from the stored item (look_alike included). */
  async function familiesOf(
    ids: readonly string[],
  ): Promise<Map<string, { family: string; topicId: string }>> {
    if (ids.length === 0) return new Map();
    const rows = await db
      .select({
        id: items.id,
        topicId: items.topicId,
        learningPoint: items.learningPoint,
        body: items.body,
      })
      .from(items)
      .where(inArray(items.id, [...ids]));
    return new Map(rows.map((r) => [r.id, { family: familyOfItem(r), topicId: r.topicId }]));
  }

  /**
   * The lesson with its warm-ups first (F5). A warm-up already in the lesson moves to the front
   * instead of showing twice; F44: never next to a lesson question of its family where another
   * can go between them. A subject lesson keeps its topic run rule (review of #799).
   */
  async function withWarmUps(
    warm: LearnItem[],
    list: LearnItem[],
    { topicRuns = false }: { topicRuns?: boolean } = {},
  ) {
    const warmIds = new Set(warm.map((i) => i.id));
    const rest = list.filter((i) => !warmIds.has(i.id));
    const stored = await familiesOf([...warm, ...rest].map((i) => i.id));
    const fits = topicRuns
      ? withinTopicRun<LearnItem>((i) => stored.get(i.id)?.topicId ?? i.id)
      : undefined;
    return warmUpsThenLesson(warm, rest, (i) => stored.get(i.id)?.family ?? `item:${i.id}`, fits);
  }

  app.get('/lesson', async (c) => {
    const query = LessonQuerySchema.parse(c.req.query());
    const studentId = c.var.student.studentId;
    if (query.topicId) {
      // A unit's id gives its challenge: items from every topic in the unit.
      const topicIds = await topicAndDescendants(db, query.topicId);
      const all = await loadItems(studentId, inArray(items.topicId, topicIds));
      const warm = await warmFor(studentId, all[0]?.subjectId);
      const warmFamilies = [...(await familiesOf(warm.map((i) => i.id))).values()].map(
        (v) => v.family,
      );
      // The interactive pilot (W8) leads a weak-spot topic's lesson and is otherwise left out.
      const show =
        all.some(isPilotStep) &&
        showsInteractivePilot({
          mastery: (await masteryByTopic(studentId)).get(query.topicId),
          topicCount: topicIds.length,
        });
      // F42: look-alikes (one template or learning point) spread out, never back to back.
      // F45: then one of each family before any repeat, families already in the warm-ups last,
      // so the lesson picks different families while there are enough. F44: kept apart.
      // Spread only what the lesson shows: pilot steps are set aside first, so a hidden one never
      // stood between two look-alikes (catch-up review of #768).
      const byFamily = (r: (typeof all)[number]) => familyOfItem(r.item);
      const questions = all.filter((r) => !isPilotStep(r));
      const loaded = arrangeApart(
        spreadLookAlikes(
          spreadLookAlikes(questions, (r) => lookAlikeGroup(r.item)),
          byFamily,
          warmFamilies,
        ),
        byFamily,
      );
      // Owner decision (2026-12-10): a listed narrow topic has its approved shorter lesson,
      // once it has that many families (`SHORT_LESSONS` in core); never automatic.
      const short =
        topicIds.length === 1
          ? shortLessonLength(query.topicId, new Set(all.map(byFamily)).size, SHORT_LESSONS)
          : undefined;
      const length = short === undefined ? query.count : Math.min(query.count, short);
      const pilots = show ? all.filter(isPilotStep) : [];
      const rows = arrangeInteractivePilot([...pilots, ...loaded], isPilotStep, show).slice(
        0,
        length,
      );
      const list = rows.map((r) => toLearnItem(r.item, r.topicTitle));
      return c.json(lessonResponse(await withWarmUps(warm, list)));
    }
    const warm = await warmFor(studentId, query.subjectId);
    const warmFamilies = [...(await familiesOf(warm.map((i) => i.id))).values()].map(
      (v) => v.family,
    );
    const list = await subjectLesson(studentId, query.subjectId!, query.count, warmFamilies);
    return c.json(lessonResponse(await withWarmUps(warm, list, { topicRuns: true })));
  });

  app.get('/command-words', async (c) => {
    const rows = await loadItems(
      c.var.student.studentId,
      sql`${items.tags} @> ${JSON.stringify([COMMAND_WORD_TAG])}::jsonb`,
    );
    return c.json(lessonResponse(rows.map((r) => toLearnItem(r.item, r.topicTitle))));
  });

  /** "Help me understand" (F10): the verified steps of a servable item, ending on the answer. */
  app.get('/items/:id/help', async (c) => {
    const id = c.req.param('id');
    if (!isId(id)) throw notFound();
    const [row] = await db
      .select()
      .from(items)
      .where(and(servable, eq(items.id, id)));
    const steps = row ? helpSteps(row) : [];
    if (steps.length === 0) throw notFound();
    return c.json({ steps });
  });

  app.get('/progress', async (c) => {
    return c.json(await getProgress(db, c.var.student.studentId, clock.now()));
  });

  app.get('/subjects/:subjectId/topics', async (c) => {
    const subjectId = c.req.param('subjectId');
    const studentId = c.var.student.studentId;
    const counts = await db
      .select({ topicId: topics.id, title: topics.title, items: sql<number>`count(*)::int` })
      .from(items)
      .innerJoin(topics, eq(topics.id, items.topicId))
      .where(and(await pickableFor(db, studentId, lessonReady), eq(topics.subjectId, subjectId)))
      .groupBy(topics.id, topics.title)
      .orderBy(asc(topics.id));
    const levels = await masteryByTopic(studentId);
    const [done] = await db
      .select({ id: startingTests.id })
      .from(startingTests)
      .where(
        and(
          eq(startingTests.studentId, studentId),
          eq(startingTests.subjectId, subjectId),
          isNotNull(startingTests.finishedAt),
        ),
      )
      .limit(1);
    return c.json({
      subjectId,
      startingTestDone: done !== undefined,
      topics: counts.map((t) => ({ ...t, mastery: levels.get(t.topicId) ?? 0 })),
    });
  });

  // Starting test --------------------------------------------------------------------------

  app.post('/starting-tests', async (c) => {
    const { subjectId } = await readJson(c, StartingTestRequestSchema);
    const rows = await loadItems(c.var.student.studentId, eq(topics.subjectId, subjectId));
    const now = clock.now();
    const picked = pickStartingTest(
      rows.map(({ item }) => ({
        itemId: item.id,
        topicId: item.topicId,
        difficulty: item.difficulty ?? 3,
        type: item.type as ItemType,
        group: lookAlikeGroup(item),
        family: familyOfItem(item),
      })),
      { rng: createRng(now.getTime()) },
    );
    if (picked.length === 0) throw noContent();
    const [test] = await db
      .insert(startingTests)
      .values({ studentId: c.var.student.studentId, subjectId, itemIds: picked, startedAt: now })
      .returning({ id: startingTests.id });
    const byId = new Map(rows.map((r) => [r.item.id, r]));
    const list = picked.map((id) => toLearnItem(byId.get(id)!.item, byId.get(id)!.topicTitle));
    return c.json(
      { id: test!.id, subjectId, timeLimitSeconds: STARTING_TEST_SECONDS, ...lessonResponse(list) },
      201,
    );
  });

  async function ownTest(studentId: string, id: string) {
    if (!isId(id)) throw notFound();
    const [test] = await db
      .select()
      .from(startingTests)
      .where(and(eq(startingTests.id, id), eq(startingTests.studentId, studentId)));
    if (!test) throw notFound();
    return test;
  }

  /**
   * Test mode combos (docs/GAME_FEEL.md): at the reveal, each answer's combo bonus is added to
   * that answer's XP, so levels and rewards count it like any XP from answers.
   */
  async function awardTestCombo(
    studentId: string,
    answered: { id: string; xpEarned: number }[],
    bonuses: number[],
    now: Date,
  ) {
    let total = 0;
    for (const [i, row] of answered.entries()) {
      const bonus = bonuses[i] ?? 0;
      if (bonus === 0) continue;
      total += bonus;
      await db
        .update(attempts)
        .set({ xpEarned: row.xpEarned + bonus })
        .where(eq(attempts.id, row.id));
    }
    await awardXp(db, studentId, total, now);
  }

  app.post('/starting-tests/:id/finish', async (c) => {
    const studentId = c.var.student.studentId;
    const test = await ownTest(studentId, c.req.param('id'));
    const now = clock.now();
    const firstFinish = test.finishedAt === null;
    await db.update(startingTests).set({ finishedAt: now }).where(eq(startingTests.id, test.id));
    const answered = await db
      .select({ id: attempts.id, correct: attempts.correct, xpEarned: attempts.xpEarned })
      .from(attempts)
      .where(eq(attempts.startingTestId, test.id))
      .orderBy(asc(attempts.createdAt));
    const combo = comboBonusForSequence(answered.map((a) => a.correct));
    const comboAllowed = (await creditableXp(db, studentId, combo.bonusXp, now)) > 0;
    if (firstFinish && combo.bonusXp > 0 && comboAllowed) {
      await awardTestCombo(studentId, answered, combo.bonuses, now);
    }
    const testTopics = await db
      .selectDistinct({ topicId: topics.id, title: topics.title })
      .from(items)
      .innerJoin(topics, eq(topics.id, items.topicId))
      .where(inArray(items.id, test.itemIds))
      .orderBy(asc(topics.id));
    const levels = await masteryByTopic(studentId);
    const result: TopicMastery[] = testTopics.map((t) => ({
      ...t,
      mastery: levels.get(t.topicId) ?? 0,
    }));
    return c.json({
      id: test.id,
      correct: answered.filter((a) => a.correct).length,
      answered: answered.length,
      total: test.itemIds.length,
      topics: result,
      bestCombo: combo.bestCombo,
      comboBonusXp: combo.bonusXp,
    });
  });

  // Attempts -------------------------------------------------------------------------------

  /** Right Learn mode answers in a row just before now (see `comboBefore`). */
  async function recentCombo(studentId: string, now: Date): Promise<number> {
    const history = await db
      .select({
        correct: attempts.correct,
        mode: attempts.mode,
        at: attempts.createdAt,
        helped: attempts.helped,
      })
      .from(attempts)
      .where(eq(attempts.studentId, studentId))
      .orderBy(desc(attempts.createdAt))
      .limit(COMBO_HISTORY);
    return comboBefore(history, now);
  }

  app.post('/attempts', async (c) => {
    const input = await readJson(c, LearnAttemptRequestSchema);
    const studentId = c.var.student.studentId;
    const now = clock.now();
    const [row] = await db
      .select()
      .from(items)
      .where(and(servable, eq(items.id, input.itemId)));
    if (!row) throw notFound();

    if (input.recall && input.mode !== 'learn') {
      throw new ApiError(400, 'invalid_request', 'Recall checks use learn mode');
    }
    if (input.startingTestId) {
      if (input.mode !== 'test') {
        throw new ApiError(400, 'invalid_request', 'Starting test answers use test mode');
      }
      const test = await ownTest(studentId, input.startingTestId);
      if (!test.itemIds.includes(row.id)) {
        throw new ApiError(400, 'invalid_request', 'That question is not in this test');
      }
    }

    if (input.helped && input.mode !== 'learn') {
      throw new ApiError(400, 'invalid_request', 'Help is for Learn mode only');
    }

    const marked = await markItem(row, input.answer, mathsEngine);
    // F12: it can't be marked now. Nothing is saved, so no XP, streak or mastery change.
    if (!marked) return c.json({ unmarked: true as const, itemId: row.id });
    // F27: a line the engine could not read is not a wrong answer. Nothing is saved (no score,
    // XP, streak, mastery or helped flag); the student is asked to retype that line.
    if ('unreadableLine' in marked) {
      return c.json({ unreadable: true as const, itemId: row.id, line: marked.unreadableLine });
    }
    const learning = input.mode === 'learn';
    // F10: answered after "Help me understand" (only for items that have help steps).
    const helped = learning && input.helped === true && helpSteps(row).length > 0;
    // Learn mode combos come from the student's own recent answers (never from the device); a
    // helped answer is never part of one.
    const combo =
      learning && marked.correct && !helped ? (await recentCombo(studentId, now)) + 1 : 0;
    const comboBonus = comboBonusXp(combo);
    const answerXp = xpForAnswer({ type: row.type as ItemType, score: marked.score });
    // No XP, rewards or streak credit past the daily limit (workstream K7).
    const xpEarned = await creditableXp(
      db,
      studentId,
      (helped ? helpedXp(answerXp) : answerXp) + comboBonus,
      now,
    );
    const [saved] = await db
      .insert(attempts)
      .values({
        studentId,
        itemId: row.id,
        correct: marked.correct,
        score: marked.score,
        timeMs: input.timeMs,
        itemVersion: row.version,
        // A recall check is saved as 'recall' so it never breaks a combo (see comboBefore).
        mode: input.recall ? RECALL_MODE : input.mode,
        xpEarned,
        startingTestId: input.startingTestId ?? null,
        retry: learning && input.retry === true,
        helped,
        createdAt: now,
      })
      .returning({ id: attempts.id, createdAt: attempts.createdAt });
    // A flashcard is a self-rating: it never changes mastery (or the predicted grade).
    if (row.type !== 'flashcard') await updateMastery(db, studentId, row.topicId, now);

    // Learning from mistakes (F5): slow right answers are shaky; wrong and shaky answers put the
    // learning point on the review ladder; a wrong answer offers a similar question.
    const timed = learning && row.type !== 'flashcard' && row.type !== 'extended_answer';
    const shaky =
      timed &&
      isShaky({
        type: row.type as ItemType,
        correct: marked.correct,
        timeMs: input.timeMs,
        expectedSeconds: row.expectedSeconds,
      });
    if (timed) {
      await recordReview(
        db,
        studentId,
        row,
        // A helped answer is practised like a miss (F10).
        marked.correct && !helped ? (shaky ? 'shaky' : 'right') : 'wrong',
        now,
      );
    }
    // Help after a miss: a similar question (unless this was the retry), an easier one for a
    // step down after a second miss, and a confidence question the student got right before.
    const missed = timed && (!marked.correct || helped);
    const pickable = missed ? await pickableFor(db, studentId, selectable) : selectable;
    const help = missed
      ? {
          similar: input.retry ? null : await findSimilar(db, pickable, studentId, row, now),
          easier: await findEasier(db, pickable, studentId, row, now),
          confidence: await findConfidence(db, pickable, studentId, row),
        }
      : { similar: null };

    const flashcardAdded =
      learning && (!marked.correct || helped) && row.type !== 'flashcard'
        ? await addWrongAnswerCard(db, studentId, row, now)
        : false;
    const progress = await awardXp(db, studentId, xpEarned, now);
    const explanation = explanationOf(row);
    const response: LearnAttemptResponse = {
      id: saved!.id,
      itemId: row.id,
      correct: marked.correct,
      score: marked.score,
      xpEarned,
      createdAt: saved!.createdAt.toISOString(),
      ...(helped ? { helped } : {}),
      feedback: learning
        ? {
            correctAnswer: correctAnswerText(row),
            ...(explanation ? { explanation } : {}),
            // F53: an also-accepted answer's note, in Learn mode only (Test mode shows nothing).
            ...(marked.note ? { note: marked.note } : {}),
            ...(marked.firstWrongLine !== undefined
              ? { firstWrongLine: marked.firstWrongLine }
              : {}),
          }
        : null,
      progress,
      flashcardAdded,
      combo,
      comboBonusXp: comboBonus,
      ...(timed ? { shaky, ...help } : {}),
      newlyEarned: await saveNewRewards(db, studentId, now, { betaEndsAt: config.betaEndsAt }),
    };
    return c.json(response);
  });

  return app;
}

/** A missed question becomes a flashcard due now. Returns false if it already was one. */
async function addWrongAnswerCard(db: Database, studentId: string, row: ItemRow, now: Date) {
  const inserted = await db
    .insert(flashcards)
    .values({ studentId, itemId: row.id, topicId: row.topicId, origin: 'wrong_answer', dueAt: now })
    .onConflictDoNothing()
    .returning({ id: flashcards.id });
  return inserted.length > 0;
}
