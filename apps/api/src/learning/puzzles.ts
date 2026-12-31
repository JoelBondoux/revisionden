/**
 * The puzzle a topic makes (PL17), and whether it is resting: all right today, so back tomorrow.
 */
import { and, asc, eq, inArray, max } from 'drizzle-orm';
import { localDate, type MatchUp } from '@revisionden/core';
import { attempts, items, topics, type Database } from '@revisionden/db';
import type { AppConfig } from '../env';
import { markableItem, toLearnItem, type ItemRow } from './items';
import { matchUpFrom } from './match-up';
import type { MathsEngine } from './maths-engine';
import { pickableFor } from './tier-filter';

/** How far into a topic's questions to look, as in a lesson (PL8). */
const POOL = 40;

interface PuzzleDeps {
  db: Database;
  config: AppConfig;
  mathsEngine?: MathsEngine;
}

export function puzzleFinder({ db, config, mathsEngine }: PuzzleDeps) {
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

  /** This question belongs to its topic's puzzle, and that puzzle is resting. */
  async function isResting(studentId: string, item: ItemRow, now: Date): Promise<boolean> {
    const matchUp = (await puzzlesIn(studentId, [item.topicId])).get(item.topicId)?.matchUp;
    if (!matchUp?.items.some((i) => i.id === item.id)) return false;
    return rightToday(db, studentId, matchUp, now);
  }

  return { puzzlesIn, isResting };
}

/** Every question of the puzzle has been answered right today. */
export async function rightToday(
  db: Database,
  studentId: string,
  matchUp: MatchUp,
  now: Date,
): Promise<boolean> {
  const ids = matchUp.items.map((i) => i.id);
  const right = await db
    .select({ last: max(attempts.createdAt) })
    .from(attempts)
    .where(
      and(
        eq(attempts.studentId, studentId),
        eq(attempts.correct, true),
        inArray(attempts.itemId, ids),
      ),
    )
    .groupBy(attempts.itemId);
  const today = localDate(now);
  return (
    right.length === ids.length &&
    right.every((r) => r.last !== null && localDate(r.last) === today)
  );
}
