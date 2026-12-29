/**
 * Learning loop rules (workstream F; see docs/PRODUCT_RULES.md "Learning loop").
 *
 * - Content gate: only `verified` items reach students. Drafts are served only when the
 *   development flag is on; quarantined and retired items never are (docs/VERIFICATION.md).
 * - Marking for exact item types (multiple choice, short answer, numeric). Maths working is
 *   checked by the maths engine, not here.
 * - Flashcard buttons (Again, Hard, Good, Easy) map onto SM-2 review quality.
 * - Starting test: about 5 minutes, one item per topic first, middle difficulty preferred.
 * - Daily goal and streak: a day counts once, the first time the goal is met.
 */
import type { Rng } from './rng';
import { DAY_MS, reviewCard, type Card } from './spaced-repetition';
import { recordDay, settleWeek, type StreakState } from './streaks';
import type { ItemType } from './schemas';
import {
  compactSpaces,
  meetsRounding,
  roundingOf,
  indexForm,
  percentAsDecimal,
  inForm,
  standardForm,
  threeFigures,
  withoutSubject,
  withLeadingZero,
  withMinus,
  withoutThousands,
  withoutUnit,
  unitSpellings,
  type AnswerForm,
  type Rounding,
} from './answer-format';
import { sameAnswer } from './answer-normalise';
import { spreadLookAlikes } from './look-alikes';

// ---------------------------------------------------------------------------------------------
// Content gate
// ---------------------------------------------------------------------------------------------

export type VerificationStatus = 'draft' | 'verified' | 'quarantined' | 'retired';

/** Statuses that may be served. Drafts only with the development flag on. */
export function servableStatuses(serveDrafts: boolean): VerificationStatus[] {
  return serveDrafts ? ['verified', 'draft'] : ['verified'];
}

export function isServable(status: string, serveDrafts: boolean): boolean {
  return (servableStatuses(serveDrafts) as string[]).includes(status);
}

// ---------------------------------------------------------------------------------------------
// Marking
// ---------------------------------------------------------------------------------------------

export interface MarkResult {
  correct: boolean;
  /** Fraction of marks, 0 to 1. */
  score: number;
  /** F53: a short note to show with a right answer that matched an also-accepted value. */
  note?: string;
}

const right: MarkResult = { correct: true, score: 1 };
const wrong: MarkResult = { correct: false, score: 0 };
const mark = (ok: boolean) => (ok ? right : wrong);

export const normaliseText = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ');
const squash = (value: string) => value.replace(/\s+/g, '').toLowerCase();

export function markMultipleChoice(key: { option: number }, answer: unknown): MarkResult {
  return mark(answer === key.option);
}

/** A short-answer key as written in content: `any_order` and `units` are optional. */
export interface ShortAnswerKey {
  accepted: readonly string[];
  /** Order does not matter (commuted products and sums, reordered lists). */
  any_order?: boolean;
  /** Units the answer may end with, or leave off. */
  units?: readonly string[];
  /** F24: a hexadecimal answer: case, a 0x prefix and leading zeros are ignored. */
  kind?: 'hex';
}

/**
 * F59: the ways to read a typed answer: as typed, then without one full stop at the end ("260 J."
 * is "260 J"). Dots before it ("3...") mean it does not end a sentence, so they are left alone.
 */
function readings(typed: string): string[] {
  const sentence = /^(.*[^.\s])\s*\.\s*$/s.exec(typed);
  return sentence ? [typed, sentence[1]!] : [typed];
}

/** Marks a typed short answer with the fairer rules in `answer-normalise.ts`. */
export function markShortAnswer(key: ShortAnswerKey, answer: unknown): MarkResult {
  if (typeof answer !== 'string') return wrong;
  const options = {
    anyOrder: key.any_order === true,
    // F25: each unit's spellings, as numeric answers accept them ("60 degrees" for °).
    units: key.units?.flatMap(unitSpellings),
    ...(key.kind === 'hex' ? { kind: 'hex' as const } : {}),
  };
  return mark(
    readings(answer).some((typed) => key.accepted.some((a) => sameAnswer(a, typed, options))),
  );
}

/** A plain decimal or a simple fraction such as `3/4`; anything else is not a number. */
function parseNumber(text: string): number | null {
  // Spaces may sit around a sign or "/"; any other space is kept, so "3  87" is not 387.
  const value = compactSpaces(text);
  // A mixed number: "1 1/3" is 4/3, never 11/3.
  const mixed = /^(-?)(\d+)\s+(\d+)\/(\d+)$/.exec(value);
  if (mixed) {
    const bottom = Number(mixed[4]);
    if (bottom === 0) return null;
    const size = Number(mixed[2]) + Number(mixed[3]) / bottom;
    return mixed[1] ? -size : size;
  }
  if (/^-?\d+(\.\d+)?$/.test(value)) return Number(value);
  const fraction = /^(-?\d+)\/(\d+)$/.exec(value);
  if (fraction && Number(fraction[2]) !== 0) return Number(fraction[1]) / Number(fraction[2]);
  return null;
}

export interface NumericKey extends Rounding {
  value: string;
  tolerance?: number;
  /** The answer may be written "<subject> = value", for example "t = 4". */
  subject?: string;
  /** The answer's unit ("m", "cm^2", "pounds"): an answer may be typed with it. */
  unit?: string;
  /** The form the question asks for (a fraction, simplest fraction, standard or index form). */
  form?: AnswerForm;
  /**
   * The answer is a bearing in degrees, shown with three figures (owner ruling 2026-12-29). Typed
   * without its leading zeros it is still right, with a note that shows them.
   */
  bearing?: boolean;
  /**
   * F53 (owner ruling): other values also marked right, each with a short note shown with the
   * mark ("the deceleration" stored as 4: −4 is also right). Read like the main value.
   */
  also_accept?: { value: string; note: string }[];
}

/** F51: whether a numeric answer is a proportion, a plain number from 0 to 1 inclusive. */
function isProportion(value: string): boolean {
  const n = parseNumber(value);
  return n !== null && n >= 0 && n <= 1;
}

export function markNumeric(key: NumericKey, raw: unknown): MarkResult {
  if (typeof raw !== 'string' || raw.trim() === '') return wrong;
  const typed = readings(raw);
  if (typed.some((text) => matchesValue(key, key.value, text))) {
    const figures = /\d+/.exec(raw)?.[0].length ?? 0;
    if (!key.bearing || figures >= 3) return right;
    const note = `Bearings are written with three figures, so write ${threeFigures(key.value)}°.`;
    return { ...right, note };
  }
  // F53 (owner ruling): another value the item also accepts, with full marks and its note.
  const also = key.also_accept?.find((entry) =>
    typed.some((text) => matchesValue(key, entry.value, text)),
  );
  return also ? { ...right, note: also.note } : wrong;
}

/** Whether `raw` is `value`, read with the item's unit, form, rounding and tolerance. */
function matchesValue(key: NumericKey, value: string, raw: string): boolean {
  const typed = withLeadingZero(
    withoutThousands(withoutUnit(withoutSubject(withMinus(raw), key.subject), key.unit)),
  );
  // F51: a decimal answer from 0 to 1 with no unit may be typed as a percentage ("80%" for 0.8).
  const asDecimal = !key.unit && !key.form && isProportion(value) && percentAsDecimal(typed);
  const answer = asDecimal || typed;
  if (key.form && !inForm(answer, key.form)) return false;
  if (key.form === 'index_form') {
    const expected = indexForm(value) ?? (/^\d+$/.test(value) ? BigInt(value) : null);
    return expected !== null && indexForm(answer) === expected;
  }
  // An answer in standard form needs proper standard form (1 <= a < 10) back, not 64 × 10^7.
  const shown = standardForm(answer);
  if (standardForm(value) && !shown?.proper) return false;
  const rounding = roundingOf(key);
  if (rounding) return meetsRounding(answer, value, rounding);
  const expected = parseNumber(standardForm(value)?.plain ?? withLeadingZero(value));
  if (expected === null) return squash(answer) === squash(value);
  const given = parseNumber(shown?.plain ?? answer);
  if (given === null) return false;
  // The tiny allowance keeps both ends of a tolerance right: 9.8 - 9.6 comes out just over 0.2.
  return Math.abs(given - expected) <= (key.tolerance ?? 0) + 1e-9;
}

// ---------------------------------------------------------------------------------------------
// Flashcards
// ---------------------------------------------------------------------------------------------

export type FlashcardRating = 'again' | 'hard' | 'good' | 'easy';
export const FLASHCARD_RATINGS: readonly FlashcardRating[] = ['again', 'hard', 'good', 'easy'];

/** SM-2 quality for each button: Again fails the card; Hard, Good and Easy pass it. */
export const RATING_QUALITY: Record<FlashcardRating, number> = {
  again: 1,
  hard: 3,
  good: 4,
  easy: 5,
};

/** Milliseconds until the card comes back for each button, as the scheduler works it out. */
export function previewReviews(card: Card, now: number): Record<FlashcardRating, number> {
  const preview = {} as Record<FlashcardRating, number>;
  for (const rating of FLASHCARD_RATINGS) {
    preview[rating] = reviewCard(card, RATING_QUALITY[rating], now).dueAt - now;
  }
  return preview;
}

const plural = (n: number, unit: string) => `${n} ${unit}${n === 1 ? '' : 's'}`;

/** Short label for a review gap, for example "10 min", "1 day" or "2 months". */
export function formatReviewDelay(ms: number): string {
  if (ms < 60_000) return '< 1 min';
  const minutes = Math.round(ms / 60_000);
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.round(ms / 3_600_000);
  if (ms < DAY_MS) return plural(hours, 'hour');
  const days = Math.round(ms / DAY_MS);
  if (days < 31) return plural(days, 'day');
  return plural(Math.round(days / 30), 'month');
}

// ---------------------------------------------------------------------------------------------
// Starting test
// ---------------------------------------------------------------------------------------------

export const STARTING_TEST_ITEM_COUNT = 10;
export const STARTING_TEST_SECONDS = 300;
const MIDDLE_DIFFICULTY = 3;

export interface StartingTestCandidate {
  itemId: string;
  topicId: string;
  difficulty: number;
  type: ItemType;
  /** F42: its look-alike group (`lookAlikeGroup`); missing means it looks like nothing else. */
  group?: string;
}

function shuffle<T>(values: readonly T[], rng: Rng): T[] {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [result[i], result[j]] = [result[j]!, result[i]!];
  }
  return result;
}

/**
 * Picks the starting test: topics in a random order, one item from each (closest to middle
 * difficulty) before a second from any topic. Flashcards and long answers are left out.
 */
export function pickStartingTest(
  candidates: readonly StartingTestCandidate[],
  { count = STARTING_TEST_ITEM_COUNT, rng }: { count?: number; rng: Rng },
): string[] {
  const byTopic = new Map<string, StartingTestCandidate[]>();
  for (const c of candidates) {
    if (c.type === 'flashcard' || c.type === 'extended_answer') continue;
    byTopic.set(c.topicId, [...(byTopic.get(c.topicId) ?? []), c]);
  }
  const queues = shuffle([...byTopic.keys()], rng).map((topicId) =>
    // F42: one of each kind (closest to middle difficulty) before a look-alike.
    spreadLookAlikes(
      shuffle(byTopic.get(topicId)!, rng).sort(
        (a, b) =>
          Math.abs(a.difficulty - MIDDLE_DIFFICULTY) - Math.abs(b.difficulty - MIDDLE_DIFFICULTY),
      ),
      (c) => c.group ?? `item:${c.itemId}`,
    ),
  );
  const picked: string[] = [];
  while (picked.length < count && queues.some((q) => q.length > 0)) {
    for (const queue of queues) {
      const next = queue.shift();
      if (next && picked.length < count) picked.push(next.itemId);
    }
  }
  return picked;
}

// ---------------------------------------------------------------------------------------------
// Daily goal and streak
// ---------------------------------------------------------------------------------------------

/** RevisionDen is for UK students; days follow UK time until per-student time zones exist. */
export const DEFAULT_TIME_ZONE = 'Europe/London';

/** Calendar date (YYYY-MM-DD) of `now` in the given time zone. */
export function localDate(now: Date, timeZone = DEFAULT_TIME_ZONE): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(now);
}

const dayToDate = (date: string) => new Date(`${date}T00:00:00Z`);
const dateOf = (time: number) => new Date(time).toISOString().slice(0, 10);

/** The Monday that starts the week containing `date`. */
export function weekStartOf(date: string): string {
  const d = dayToDate(date);
  const sinceMonday = (d.getUTCDay() + 6) % 7;
  return dateOf(d.getTime() - sinceMonday * DAY_MS);
}

export function previousDay(date: string): string {
  return dateOf(dayToDate(date).getTime() - DAY_MS);
}

/**
 * Records that the daily goal was met on `date`. A day counts once. On the first goal day of a
 * new week, last week is settled (a skip day if its weekly goal was hit).
 */
export function recordGoalMet(
  state: StreakState,
  date: string,
  { daysGoalMetLastWeek }: { daysGoalMetLastWeek?: number } = {},
): StreakState {
  if (state.lastDate === date) return state;
  let next = state;
  if (daysGoalMetLastWeek !== undefined) {
    const lastWeek = weekStartOf(dateOf(dayToDate(weekStartOf(date)).getTime() - DAY_MS));
    next = settleWeek(next, { weekStart: lastWeek, daysGoalMet: daysGoalMetLastWeek });
  }
  return recordDay(next, { date, goalMet: true }).state;
}

/**
 * The streak as it stands on `today`, counting days missed since the last recorded day
 * (skip days used, or the streak broken). Nothing is stored: the same days are recorded for
 * real the next time the goal is met.
 */
export function streakAsOf(state: StreakState, today: string): StreakState {
  const yesterday = previousDay(today);
  if (state.lastDate === null || state.lastDate >= yesterday) return state;
  return recordDay(state, { date: yesterday, goalMet: false }).state;
}
