/**
 * Loading a student's flashcards, shared by the flashcard routes and the Cards tab badge (F2).
 * Only cards whose content may be served are returned (own cards have no item).
 */
import { and, asc, eq, inArray, isNull, or, type SQL } from 'drizzle-orm';
import type { Card } from '@revisionden/core';
import { flashcards, items, topics, type Database } from '@revisionden/db';
import type { ItemRow } from './items';
import { pickableFor } from './tier-filter';
import { studentCourse } from './course-view';

type CardRow = typeof flashcards.$inferSelect;
type TopicRow = typeof topics.$inferSelect;
export interface Loaded {
  card: CardRow;
  item: ItemRow | null;
  topic: TopicRow;
}

export const toCard = (row: CardRow): Card => ({
  id: row.id,
  repetitions: row.repetitions,
  intervalDays: row.intervalDays,
  ease: row.ease,
  dueAt: row.dueAt.getTime(),
});

export function flashcardStore(db: Database, servable: SQL) {
  /**
   * The student's cards whose content may be served (own cards have no item). Cards from items
   * the pupil's tier excludes are hidden, not deleted (F30), so they come back if the tier changes.
   */
  async function loadCards(studentId: string, where?: SQL): Promise<Loaded[]> {
    const pickable = await pickableFor(db, studentId, servable);
    return db
      .select({ card: flashcards, item: items, topic: topics })
      .from(flashcards)
      .innerJoin(topics, eq(topics.id, flashcards.topicId))
      .leftJoin(items, eq(items.id, flashcards.itemId))
      .where(
        and(eq(flashcards.studentId, studentId), or(isNull(flashcards.itemId), pickable), where),
      )
      .orderBy(asc(flashcards.dueAt), asc(flashcards.createdAt));
  }

  /**
   * Makes a row for each servable deck card in the student's subjects not yet seen. Deck cards
   * the pupil's tier excludes are never added (F30); cards they already hold are kept.
   */
  async function addNewDeckCards(studentId: string, now: Date) {
    // F40: the content subjects the pupil takes (a Combined pupil's sciences).
    const subjects = (await studentCourse(db, studentId)).subjectIds.map((subjectId) => ({
      subjectId,
    }));
    if (subjects.length === 0) return;
    const deck = await db
      .select({ itemId: items.id, topicId: items.topicId })
      .from(items)
      .innerJoin(topics, eq(topics.id, items.topicId))
      .where(
        and(
          await pickableFor(db, studentId, servable),
          eq(items.type, 'flashcard'),
          inArray(
            topics.subjectId,
            subjects.map((s) => s.subjectId),
          ),
        ),
      );
    if (deck.length === 0) return;
    await db
      .insert(flashcards)
      .values(deck.map((d) => ({ studentId, ...d, origin: 'deck' as const, dueAt: now })))
      .onConflictDoNothing();
  }
  return { loadCards, addNewDeckCards };
}
