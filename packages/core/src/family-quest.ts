/**
 * The family picture (PL18): one weekly goal the children of a family share. Every day a child
 * practises adds to it, at most once a day each, so more time never helps. It shows only how full
 * the picture is, up to the end of yesterday: never who added what, nor that someone is practising
 * now. A week that ends unfinished is never mentioned.
 */
import { z } from 'zod';
import { weekStartOf } from './learning';

/** Practice days that finish a picture, for any number of children. */
export const QUEST_DAYS = 6;
export const QUEST_PARTS = 4;

/** What a child sees. The same for every child in the family. */
export const FamilyQuestSchema = z.union([
  z.object({ on: z.literal(false) }),
  z.object({
    on: z.literal(true),
    /** Parts of this week's picture filled in. */
    parts: z.number().int().min(0).max(QUEST_PARTS),
    /** Pictures finished since it was turned on, this week's included. */
    finished: z.number().int().min(0),
    /** Which picture this is: they come in a fixed order. */
    picture: z.number().int().min(0),
  }),
]);
export type FamilyQuest = z.infer<typeof FamilyQuestSchema>;

/** What a parent sees: whether it is on, and whether there are enough children for it. */
export const ParentQuestSchema = z.object({
  on: z.boolean(),
  children: z.number().int().min(0),
});
export type ParentQuest = z.infer<typeof ParentQuestSchema>;

export const UpdateQuestRequestSchema = z.object({ on: z.boolean() }).strict();

interface QuestInput {
  /** The local date it was first turned on; that whole week counts. */
  since: string;
  /** Today's local date. Today itself is left out. */
  today: string;
  /** The days each child practised (local dates; repeats are ignored). */
  days: readonly { child: string; date: string }[];
}

export function familyQuest({ since, today, days }: QuestInput): FamilyQuest & { on: true } {
  const from = weekStartOf(since);
  const perWeek = new Map<string, Set<string>>();
  for (const { child, date } of days) {
    if (date < from || date >= today) continue;
    const week = weekStartOf(date);
    perWeek.set(week, (perWeek.get(week) ?? new Set()).add(`${child}|${date}`));
  }
  const thisWeek = perWeek.get(weekStartOf(today))?.size ?? 0;
  const parts = Math.min(QUEST_PARTS, Math.floor((thisWeek * QUEST_PARTS) / QUEST_DAYS));
  const finished = [...perWeek.values()].filter((d) => d.size >= QUEST_DAYS).length;
  return { on: true, parts, finished, picture: finished - (parts === QUEST_PARTS ? 1 : 0) };
}
