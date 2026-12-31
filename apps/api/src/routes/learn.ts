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
  balance,
  numberLine,
  frequencyTree,
  barModel,
  linePlotter,
  outcomeGrid,
  moveCards,
  arrangeInteractivePilot,
  factorGrid,
  createRng,
  puzzleSources,
  helpedXp,
  showsInteractivePilot,
  starter,
  isShaky,
  pickStartingTest,
  selectNextItems,
  lookAlikeGroup,
  spreadLookAlikes,
  masteryAttempt,
  topicMastery,
  xpForAnswer,
  type Candidate,
  type ItemType,
  MASTERED_TOPIC_PERCENT,
  MATCH_UP_SIZE,
  type LearnAttemptResponse,
  type LessonResponse,
  type TopicNow,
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
  markableItem,
  selectableItem,
  servableItem,
  toLearnItem,
  type ItemRow,
} from '../learning/items';
import type { MathsEngine } from '../learning/maths-engine';
import { awardXp, getProgress } from '../learning/progress';
import { creditableXp } from '../daily-limit/state';
import { topicAndDescendants } from '../learning/topic-tree';
import { MIN_LESSON, matchUpFrom } from '../learning/match-up';
import { puzzleFinder } from '../learning/puzzles';
import { startingTestDone } from '../learning/starting-test-done';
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
    count: z.coerce.number().int().min(1).max(20).default(10),
  })
  .refine((q) => q.subjectId || q.topicId, 'Give a subjectId or a topicId');

const noContent = () =>
  new ApiError(404, 'no_content', 'No questions are ready for this subject yet');

/** How far into a topic's questions to look for a match-up (PL8). */
const MATCH_UP_POOL = 40;

function lessonResponse(list: LearnItem[]) {
  return { items: list, draftContent: list.some((i) => i.draft) };
}

/** Mastery (0–100) recomputed from the student's latest attempts in a topic. */
/** Saves the topic's mastery after an answer; returns it before and after, 0 to 100. */
async function updateMastery(db: Database, studentId: string, topicId: string, now: Date) {
  const [old] = await db
    .select({ value: mastery.value })
    .from(mastery)
    .where(and(eq(mastery.studentId, studentId), eq(mastery.topicId, topicId)));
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
  const value = topicMastery(recent.map(masteryAttempt), now.getTime());
  await db
    .insert(mastery)
    .values({ studentId, topicId, value: value / 100, updatedAt: now })
    .onConflictDoUpdate({
      target: [mastery.studentId, mastery.topicId],
      set: { value: value / 100, updatedAt: now },
    });
  return { before: Math.round((old?.value ?? 0) * 100), after: value };
}

/** How the topic stands, in words the app can show (PL6). */
async function topicNow(
  db: Database,
  topicId: string,
  { before, after }: { before: number; after: number },
): Promise<TopicNow> {
  const [topic] = await db
    .select({ title: topics.title })
    .from(topics)
    .where(eq(topics.id, topicId));
  const mastered = after >= MASTERED_TOPIC_PERCENT;
  return {
    topicId,
    title: topic!.title,
    masteryPercent: after,
    mastered,
    justMastered: mastered && before < MASTERED_TOPIC_PERCENT,
  };
}

export function learnRoutes({ db, clock, config, mathsEngine }: LearnDeps) {
  const app = new Hono<AppEnv>();
  const puzzles = puzzleFinder({ db, config, mathsEngine });
  const servable = servableItem(config.serveDraftContent);
  // What is picked for students: without the maths engine, no typed working (F12).
  const selectable = selectableItem(config.serveDraftContent, mathsEngine !== undefined);
  const lessonReady = lessonReadyItem(config.serveDraftContent, mathsEngine !== undefined);
  // What may be a marked question: no puzzle's item while puzzles are served (one shared filter).
  const markable = markableItem(config.serveDraftContent, mathsEngine !== undefined);
  // A topic's lesson loads its puzzle's items too, then leaves every puzzle source out of its
  // marked questions with the same list.
  const shownByPuzzles = new Set(config.serveDraftContent ? puzzleSources() : []);
  const isPuzzleSource = (r: { item: { contentId: string | null } }) =>
    shownByPuzzles.has(r.item.contentId ?? '');

  /**
   * Items this student may be picked (tier filter, F30), with topic titles, in a stable order:
   * marked questions only, unless `base` lets a puzzle's own items in.
   */
  async function loadItems(studentId: string, where: SQL, limit?: number, base: SQL = markable) {
    const query = db
      .select({ item: items, topicTitle: topics.title, subjectId: topics.subjectId })
      .from(items)
      .innerJoin(topics, eq(topics.id, items.topicId))
      .where(and(await pickableFor(db, studentId, base), where))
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

  async function subjectLesson(studentId: string, subjectId: string, count: number) {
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
          }
        : { itemId: item.id, topicId: item.topicId, kind: 'question', group: lookAlikeGroup(item) },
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
    });
    const byId = new Map(rows.map((r) => [r.item.id, r]));
    return picked.map((c) => byId.get(c.itemId)!).map((r) => toLearnItem(r.item, r.topicTitle));
  }

  /** The lesson with up to 2 warm-ups first: due learning points from the same subject (F5). */
  async function withWarmUps(studentId: string, subjectId: string | undefined, list: LearnItem[]) {
    if (!subjectId) return list;
    // A warm-up already in the lesson moves to the front instead of showing twice.
    const pickable = await pickableFor(db, studentId, markable);
    const warm = await warmUps(db, pickable, studentId, [subjectId], clock.now());
    const warmIds = new Set(warm.map((i) => i.id));
    return [...warm, ...list.filter((i) => !warmIds.has(i.id))];
  }

  app.get('/lesson', async (c) => {
    const query = LessonQuerySchema.parse(c.req.query());
    const studentId = c.var.student.studentId;
    if (query.topicId) {
      // A unit's id gives its challenge: items from every topic in the unit.
      const topicIds = await topicAndDescendants(db, query.topicId);
      // F42: look-alikes (one template or learning point) spread out (see `spreadLookAlikes`).
      // Every item, puzzles' own included: puzzle branches look their sources up here.
      const loaded = await loadItems(
        studentId,
        inArray(items.topicId, topicIds),
        undefined,
        selectable,
      );
      // The lesson's unmarked prelude (W8 pilot steps, A17 balance steps), in their own order.
      const prelude = loaded.filter((r) => isPilotStep(r) || r.item.type === 'balance');
      // The marked questions: every puzzle's sources and the prelude taken out first, then
      // look-alikes spread (F42), so removing a source never leaves two of a kind side by side.
      const marked = spreadLookAlikes(
        loaded.filter((r) => !isPuzzleSource(r) && !prelude.includes(r)),
        (r) => lookAlikeGroup(r.item),
      );
      // AP3 uses existing A4 items as local demonstrations. Preserve W8 as the fallback.
      if (
        config.serveDraftContent &&
        query.topicId === factorGrid.TOPIC &&
        showsInteractivePilot({
          mastery: (await masteryByTopic(studentId)).get(query.topicId),
          topicCount: topicIds.length,
        })
      ) {
        const sources = factorGrid.challenges.map((task) =>
          loaded.find((r) => r.item.contentId === task.id),
        );
        const rest = marked;
        if (sources.every(Boolean) && rest.length) {
          const list = rest.slice(0, query.count).map((r) => toLearnItem(r.item, r.topicTitle));
          const warm = await withWarmUps(studentId, rest[0]!.subjectId, list);
          return c.json({
            items: warm.filter((i) => !sources.some((r) => r?.item.id === i.id)),
            draftContent: true,
            factorGrid: true,
          });
        }
      }
      // AP4: a draft bar model opens a weak topic's lesson, using its source items directly.
      const barTopic = config.serveDraftContent ? barModel.barTopicOf(query.topicId) : undefined;
      if (
        barTopic &&
        showsInteractivePilot({
          mastery: (await masteryByTopic(studentId)).get(query.topicId),
          topicCount: topicIds.length,
        })
      ) {
        const steps = barModel.lessons[barTopic];
        const sources = steps.map((step) => loaded.find((r) => r.item.contentId === step.source));
        const hints = sources.map((r) => r && toLearnItem(r.item, r.topicTitle).hint);
        const rest = marked;
        if (hints.every(Boolean) && rest.length) {
          const list = rest.slice(0, query.count).map((r) => toLearnItem(r.item, r.topicTitle));
          const warm = await withWarmUps(studentId, rest[0]!.subjectId, list);
          return c.json({
            items: warm.filter((i) => !steps.some((step) => step.source === i.contentId)),
            draftContent: true,
            barModel: { topic: barTopic, hints: hints as [string, string, string] },
          });
        }
      }
      // AP5: a draft line plotter opens a weak topic's lesson, using its source items directly.
      const plotTopic = config.serveDraftContent
        ? linePlotter.plotTopicOf(query.topicId)
        : undefined;
      if (
        plotTopic &&
        showsInteractivePilot({
          mastery: (await masteryByTopic(studentId)).get(query.topicId),
          topicCount: topicIds.length,
        })
      ) {
        const steps = linePlotter.lessons[plotTopic];
        const sources = steps.map((step) => loaded.find((r) => r.item.contentId === step.source));
        const hints = sources.map((r) => r && toLearnItem(r.item, r.topicTitle).hint);
        const rest = marked;
        if (hints.every(Boolean) && rest.length) {
          const list = rest.slice(0, query.count).map((r) => toLearnItem(r.item, r.topicTitle));
          const warm = await withWarmUps(studentId, rest[0]!.subjectId, list);
          return c.json({
            items: warm.filter((i) => !steps.some((step) => step.source === i.contentId)),
            draftContent: true,
            linePlotter: { topic: plotTopic, hints: hints as [string, string, string] },
          });
        }
      }
      // AP16: a draft outcome grid opens a weak topic's lesson, using its source items directly.
      const gridTopic = config.serveDraftContent
        ? outcomeGrid.gridTopicOf(query.topicId)
        : undefined;
      if (
        gridTopic &&
        showsInteractivePilot({
          mastery: (await masteryByTopic(studentId)).get(query.topicId),
          topicCount: topicIds.length,
        })
      ) {
        const steps = outcomeGrid.lessons[gridTopic];
        const sources = steps.map((step) => loaded.find((r) => r.item.contentId === step.source));
        const hints = sources.map((r) => r && toLearnItem(r.item, r.topicTitle).hint);
        const rest = marked;
        if (hints.every(Boolean) && rest.length) {
          const list = rest.slice(0, query.count).map((r) => toLearnItem(r.item, r.topicTitle));
          const warm = await withWarmUps(studentId, rest[0]!.subjectId, list);
          return c.json({
            items: warm.filter((i) => !steps.some((step) => step.source === i.contentId)),
            draftContent: true,
            outcomeGrid: { topic: gridTopic, hints: hints as [string, string, string] },
          });
        }
      }
      // AP11: draft move cards open a weak topic's lesson, using its source items directly.
      const cardsTopic = config.serveDraftContent
        ? moveCards.cardsTopicOf(query.topicId)
        : undefined;
      if (
        cardsTopic &&
        showsInteractivePilot({
          mastery: (await masteryByTopic(studentId)).get(query.topicId),
          topicCount: topicIds.length,
        })
      ) {
        const steps = moveCards.lessons[cardsTopic];
        const sources = steps.map((step) => loaded.find((r) => r.item.contentId === step.source));
        const hints = sources.map((r) => r && toLearnItem(r.item, r.topicTitle).hint);
        const rest = marked;
        if (hints.every(Boolean) && rest.length) {
          const list = rest.slice(0, query.count).map((r) => toLearnItem(r.item, r.topicTitle));
          const warm = await withWarmUps(studentId, rest[0]!.subjectId, list);
          return c.json({
            items: warm.filter((i) => !steps.some((step) => step.source === i.contentId)),
            draftContent: true,
            moveCards: { topic: cardsTopic, hints: hints as [string, string, string] },
          });
        }
      }
      // The interactive pilot (W8) leads a weak-spot topic's lesson and is otherwise left out.
      const lineTopic = config.serveDraftContent
        ? numberLine.lineTopicOf(query.topicId)
        : undefined;
      const level = (await masteryByTopic(studentId)).get(query.topicId);
      const show =
        ((lineTopic !== undefined || loaded.some(isPilotStep)) &&
          showsInteractivePilot({ mastery: level, topicCount: topicIds.length })) ||
        // AP18: GCSE Maths's starters are its number-line puzzles, so a new pupil gets them too.
        (config.starterPuzzles === true && lineTopic === 'n1' && level === undefined);
      // AP2 uses the source bank directly. A missing or held source disables the preview.
      if (show && lineTopic) {
        const steps = numberLine.lessons[lineTopic];
        const sources = steps.map((step) => loaded.find((r) => r.item.contentId === step.source));
        const hints = sources.map((r) => r && toLearnItem(r.item, r.topicTitle).hint);
        const rest = marked;
        if (hints.every(Boolean) && rest.length) {
          const list = rest.slice(0, query.count).map((r) => toLearnItem(r.item, r.topicTitle));
          const warm = await withWarmUps(studentId, rest[0]!.subjectId, list);
          return c.json({
            items: warm.filter((i) => !steps.some((step) => step.source === i.contentId)),
            draftContent: true,
            numberLine: { topic: lineTopic, hints },
          });
        }
      }
      // AP17: draft frequency trees open a weak topic's lesson, using its source items directly.
      const treeTopic = config.serveDraftContent
        ? frequencyTree.treeTopicOf(query.topicId)
        : undefined;
      if (
        treeTopic &&
        showsInteractivePilot({
          mastery: (await masteryByTopic(studentId)).get(query.topicId),
          topicCount: topicIds.length,
        })
      ) {
        const steps = frequencyTree.lessons[treeTopic];
        const sources = steps.map((step) => loaded.find((r) => r.item.contentId === step.source));
        const hints = sources.map((r) => r && toLearnItem(r.item, r.topicTitle).hint);
        const rest = marked;
        if (hints.every(Boolean) && rest.length) {
          const list = rest.slice(0, query.count).map((r) => toLearnItem(r.item, r.topicTitle));
          const warm = await withWarmUps(studentId, rest[0]!.subjectId, list);
          return c.json({
            items: warm.filter((i) => !steps.some((step) => step.source === i.contentId)),
            draftContent: true,
            frequencyTree: { topic: treeTopic, hints: hints as [string, string, string] },
          });
        }
      }
      const arranged = arrangeInteractivePilot([...prelude, ...marked], isPilotStep, show);
      // AP1 is an unmarked prelude. It must not consume the ordinary question budget.
      const steps = arranged
        .filter((r) => r.item.type === 'balance')
        .map((r) => toLearnItem(r.item, r.topicTitle));
      const puzzles = balance.BALANCE_SOURCES.flatMap((source) =>
        steps.filter((i) => i.type === 'balance' && i.source === source).slice(0, 1),
      );
      const questions = arranged.filter((r) => r.item.type !== 'balance');
      const first = questions.find((r) => r.item.contentId === balance.BALANCE_HANDOFF);
      if (
        first &&
        balance.hasCompleteBalancePrelude([...puzzles, toLearnItem(first.item, first.topicTitle)])
      ) {
        const tail = questions.filter((r) => r !== first).slice(0, query.count - 1);
        const warm = await withWarmUps(
          studentId,
          first.subjectId,
          tail.map((r) => toLearnItem(r.item, r.topicTitle)),
        );
        return c.json(
          lessonResponse([
            ...puzzles,
            toLearnItem(first.item, first.topicTitle),
            ...warm.filter((i) => i.id !== first.item.id),
          ]),
        );
      }
      // AP18: in a one-topic lesson, questions that have a starter puzzle are answered with it.
      const starters = config.starterPuzzles === true && topicIds.length === 1;
      const rows = questions.slice(0, query.count);
      const list = rows.map((r) => toLearnItem(r.item, r.topicTitle));
      const warm = await withWarmUps(studentId, rows[0]?.subjectId, list);
      const served = starters
        ? warm.map((i) =>
            !i.warmUp && starter.starterPuzzleOf(i.contentId) ? { ...i, puzzle: true as const } : i,
          )
        : warm;
      // PL8: an ordinary one-topic lesson opens with a match-up of its own questions, unless it
      // already opens with a puzzle.
      const matchUp =
        topicIds.length === 1 &&
        // The lesson's own length, not the pool's: a lesson of three would have nothing left.
        rows.length >= MIN_LESSON &&
        !served.some((i) => i.type === 'balance' || i.type === 'area_model')
          ? await matchUpFrom(
              // The lesson's own questions first, then the topic's others.
              [
                ...served,
                ...questions
                  .slice(query.count, MATCH_UP_POOL)
                  .map((r) => toLearnItem(r.item, r.topicTitle)),
              ],
              questions.map((r) => r.item),
            )
          : null;
      if (!matchUp) return c.json(lessonResponse(served));
      const taken = new Set(matchUp.items.map((i) => i.id));
      return c.json({
        items: served.filter((i) => !taken.has(i.id)).slice(0, served.length - MATCH_UP_SIZE),
        draftContent: served.some((i) => i.draft),
        matchUp,
      } satisfies LessonResponse);
    }
    const list = await subjectLesson(studentId, query.subjectId!, query.count);
    return c.json(lessonResponse(await withWarmUps(studentId, query.subjectId, list)));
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
    return c.json({
      subjectId,
      startingTestDone: await startingTestDone(db, studentId, subjectId),
      topics: counts.map((t) => ({
        ...t,
        mastery: levels.get(t.topicId) ?? 0,
        practised: levels.has(t.topicId),
      })),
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
    // PL17: a puzzle all right today is resting. A page left open can still send it, so the answer
    // is marked, but nothing is saved: no XP, mastery, review or flashcard change.
    if (learning && input.matched && (await puzzles.isResting(studentId, row, now))) {
      const why = explanationOf(row);
      return c.json({
        id: crypto.randomUUID(),
        itemId: row.id,
        correct: marked.correct,
        score: marked.score,
        xpEarned: 0,
        createdAt: now.toISOString(),
        feedback: { correctAnswer: correctAnswerText(row), ...(why ? { explanation: why } : {}) },
        progress: await getProgress(db, studentId, now),
        flashcardAdded: false,
        combo: 0,
        newlyEarned: [],
      } satisfies LearnAttemptResponse);
    }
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
        // A matched answer (PL8) is easier than recalling it, so it takes the retry's half weight.
        retry: learning && (input.retry === true || input.matched === true),
        helped,
        createdAt: now,
      })
      .returning({ id: attempts.id, createdAt: attempts.createdAt });
    // A flashcard is a self-rating: it never changes mastery (or the predicted grade).
    const topicChange =
      row.type === 'flashcard' ? null : await updateMastery(db, studentId, row.topicId, now);

    // Learning from mistakes (F5): slow right answers are shaky; wrong and shaky answers put the
    // learning point on the review ladder; a wrong answer offers a similar question.
    const timed = learning && row.type !== 'flashcard' && row.type !== 'extended_answer';
    const shaky =
      timed &&
      // Three matched questions share one clock (PL8), so their time says nothing.
      input.matched !== true &&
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
    // Help after a miss is picked like any marked question: no puzzle's item (one shared filter).
    const pickable = missed ? await pickableFor(db, studentId, markable) : selectable;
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
    const settled = await saveNewRewards(db, studentId, now, { betaEndsAt: config.betaEndsAt });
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
      newlyEarned: settled.newlyEarned,
      // PL6: for the end of a lesson. Test mode stays quiet until its results.
      ...(learning ? { level: settled.level } : {}),
      ...(learning && topicChange ? { topic: await topicNow(db, row.topicId, topicChange) } : {}),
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
