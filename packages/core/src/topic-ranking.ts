/**
 * Which questions in a topic to serve first (F29; rule proposed for owner approval, not yet
 * used by the API).
 *
 * 1. Tier. A Foundation pupil never gets a Higher-only item. This is a hard filter applied before
 *    anything else, so no group below can return one. Not sure counts as Higher (nothing hidden)
 *    until the owner decides otherwise (`NOT_SURE_SEES_HIGHER`); untiered subjects have no filter.
 * 2. Level band from the topic's mastery: below 40% levels 1 to 2; 40% to 70% levels 2 to 3;
 *    above 70% levels 3 to 5. An item with no level counts as 3.
 * 3. Order, best first:
 *    a. not yet answered, in the band;
 *    b. answered, but the latest answer is not a right one from the last 7 days, in the band;
 *    c. not yet answered, outside the band, nearest level first (the easier one wins a tie);
 *    d. as b, outside the band, nearest level first;
 *    e. latest answer right and in the last 7 days, the one answered longest ago first. This is
 *       the last resort, so a lesson is never short while the topic has items.
 *    Inside each group (and each level, for c and d) the order is shuffled with the injected
 *    randomness, so pupils do not all get the same first item.
 *
 * The API passes the latest answer per item: a helped answer counts as wrong, and unreadable
 * input is never saved, so the item stays "not yet answered".
 */
import type { Rng } from './rng';
import { DAY_MS } from './spaced-repetition';

export const RECENT_CORRECT_DAYS = 7;
export const DEFAULT_LEVEL = 3;
/** Owner decision pending: whether a pupil whose tier is Not sure sees Higher-only items. */
export const NOT_SURE_SEES_HIGHER = true;

export type StudentTier = 'foundation' | 'higher' | 'none' | 'not_sure';

export interface RankableItem {
  itemId: string;
  /** Difficulty 1 to 5; missing counts as 3. */
  level?: number | null;
  /** True when the item, its learning point or its topic is for the Higher tier only. */
  higherOnly?: boolean;
}

/** The pupil's latest answer to an item. */
export interface LastAnswer {
  /** Milliseconds since the epoch. */
  answeredAt: number;
  correct: boolean;
}

export interface RankTopicItemsInput<T extends RankableItem> {
  items: readonly T[];
  /** The topic's mastery, 0 to 100 (0 when never practised). */
  mastery: number;
  studentTier: StudentTier;
  history: ReadonlyMap<string, LastAnswer>;
  now: number;
  rng: Rng;
}

export interface LevelBand {
  min: number;
  max: number;
}

export function levelBand(mastery: number): LevelBand {
  if (mastery < 40) return { min: 1, max: 2 };
  if (mastery <= 70) return { min: 2, max: 3 };
  return { min: 3, max: 5 };
}

/** Whether a pupil on this tier may be served the item at all. */
export function allowedForTier(higherOnly: boolean, studentTier: StudentTier): boolean {
  if (!higherOnly) return true;
  if (studentTier === 'foundation') return false;
  if (studentTier === 'not_sure') return NOT_SURE_SEES_HIGHER;
  return true;
}

function shuffled<T>(list: readonly T[], rng: Rng): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

export function rankTopicItems<T extends RankableItem>(input: RankTopicItemsInput<T>): T[] {
  const { history, now, rng } = input;
  const band = levelBand(input.mastery);
  const levelOf = (item: T) => item.level ?? DEFAULT_LEVEL;
  const distance = (item: T) => Math.max(0, band.min - levelOf(item), levelOf(item) - band.max);
  const recentlyRight = (item: T) => {
    const last = history.get(item.itemId);
    return (
      last !== undefined && last.correct && now - last.answeredAt < RECENT_CORRECT_DAYS * DAY_MS
    );
  };

  const groups: T[][] = [[], [], [], [], []];
  const allowed = input.items.filter((item) =>
    allowedForTier(item.higherOnly === true, input.studentTier),
  );
  // Shuffle once, then sort stably, so ties keep a random order.
  for (const item of shuffled(allowed, rng)) {
    const seen = history.has(item.itemId);
    const inBand = distance(item) === 0;
    if (recentlyRight(item)) groups[4]!.push(item);
    else if (inBand) groups[seen ? 1 : 0]!.push(item);
    else groups[seen ? 3 : 2]!.push(item);
  }
  const byNearestLevel = (a: T, b: T) => distance(a) - distance(b) || levelOf(a) - levelOf(b);
  groups[2]!.sort(byNearestLevel);
  groups[3]!.sort(byNearestLevel);
  groups[4]!.sort((a, b) => history.get(a.itemId)!.answeredAt - history.get(b.itemId)!.answeredAt);
  return groups.flat();
}
