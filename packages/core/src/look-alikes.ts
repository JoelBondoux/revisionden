/**
 * Look-alike items (F42, owner bug report, lead 2026-12-09). Items made from one template, such
 * as seven Little Man Computer programs that differ only in their numbers, are look-alikes, as
 * are items on one learning point. A lesson, a daily set or a starting test gives one of each
 * kind before any repeat, and never two of a kind back to back, while anything else is left. A
 * repeat comes only when nothing else is, so no item is dropped.
 */

/**
 * Reorders `items` so each look-alike group appears once before any group repeats (in the order
 * given, groups in `recentGroups` last), then moves an item that would follow one of its own kind
 * later when another kind can go there instead. Pure: the same input always gives the same order.
 */
export function spreadLookAlikes<T>(
  items: readonly T[],
  groupOf: (item: T) => string,
  recentGroups: readonly string[] = [],
): T[] {
  const groups = new Map<string, T[]>();
  for (const item of items) {
    const group = groupOf(item);
    groups.set(group, [...(groups.get(group) ?? []), item]);
  }
  const recent = new Set(recentGroups);
  const order = [
    ...[...groups.keys()].filter((g) => !recent.has(g)),
    ...[...groups.keys()].filter((g) => recent.has(g)),
  ];
  // Round by round: the first of each group, then the second of each, and so on.
  const rounds: T[] = [];
  for (let round = 0; rounds.length < items.length; round++) {
    for (const group of order) {
      const next = groups.get(group)![round];
      if (next !== undefined) rounds.push(next);
    }
  }
  return arrangeApart(rounds, groupOf, { lastGroup: recentGroups.at(-1) });
}

/** Whether `items` can still be ordered with no two of a kind together, after `lastGroup`. */
function canStayApart<T>(items: readonly T[], groupOf: (item: T) => string, lastGroup?: string) {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(groupOf(item), (counts.get(groupOf(item)) ?? 0) + 1);
  for (const [group, n] of counts) {
    const others = items.length - n;
    if (n > (group === lastGroup ? others : others + 1)) return false;
  }
  return true;
}

/** Whether `rest`, taken in its order (skipping ahead only when needed), all fits after `placed`. */
function completes<T>(
  placed: readonly T[],
  rest: readonly T[],
  fits: (item: T, placed: readonly T[], rest: readonly T[]) => boolean,
): boolean {
  const done = [...placed];
  const left = [...rest];
  while (left.length > 0) {
    const index = left.findIndex((item, i) =>
      fits(
        item,
        done,
        left.filter((_, j) => j !== i),
      ),
    );
    if (index === -1) return false;
    done.push(...left.splice(index, 1));
  }
  return true;
}

/**
 * Keeps `items` in their order, except that an item which would follow one of its own kind (or
 * leave look-alikes with nothing to go between them later) waits for a later place. `fits` is a
 * caller's own rule (the topic run rule), given the item, what is placed and what would be left;
 * it always wins: kinds are kept apart only where `fits` also holds, and otherwise the next item
 * in the given order that fits goes next, so the caller's rule is never made worse than the
 * given order had it.
 */
export function arrangeApart<T>(
  items: readonly T[],
  groupOf: (item: T) => string,
  {
    lastGroup,
    fits = () => true,
  }: {
    lastGroup?: string;
    fits?: (item: T, placed: readonly T[], rest: readonly T[]) => boolean;
  } = {},
): T[] {
  const result: T[] = [];
  const left = [...items];
  let last = lastGroup;
  while (left.length > 0) {
    const without = (index: number) => left.filter((_, i) => i !== index);
    const ok = (item: T, index: number) => fits(item, result, without(index));
    // Moving an item earlier is allowed only if the rest can still all be placed by `fits`.
    const safe = (item: T, index: number) =>
      ok(item, index) && completes([...result, item], without(index), fits);
    const keepsApart = (item: T, index: number) =>
      groupOf(item) !== last && canStayApart(without(index), groupOf, groupOf(item));
    let index = left.findIndex((item, i) => safe(item, i) && keepsApart(item, i));
    if (index === -1) index = left.findIndex((item, i) => safe(item, i) && groupOf(item) !== last);
    if (index === -1) index = left.findIndex(safe);
    if (index === -1) index = left.findIndex(ok);
    if (index === -1) index = 0;
    const [next] = left.splice(index, 1);
    result.push(next!);
    last = groupOf(next!);
  }
  return result;
}

/**
 * F44 (review of #799): `arrangeApart` by family inside each round of learning points (round one
 * is each group's first item, round two each group's second, and so on), so the family order
 * never brings a group's second item before another group's first. `seen` are groups already
 * served just before, counted as used once. Order only: every item stays.
 */
export function arrangeApartInRounds<T>(
  items: readonly T[],
  groupOf: (item: T) => string,
  familyOf: (item: T) => string,
  { lastGroup, seen = [] }: { lastGroup?: string; seen?: readonly string[] } = {},
): T[] {
  const uses = new Map<string, number>();
  for (const g of seen) uses.set(g, (uses.get(g) ?? 0) + 1);
  const rounds: T[][] = [];
  for (const item of items) {
    const n = uses.get(groupOf(item)) ?? 0;
    uses.set(groupOf(item), n + 1);
    (rounds[n] ??= []).push(item);
  }
  const result: T[] = [];
  for (const round of rounds.filter(Boolean)) {
    const last = result.length > 0 ? familyOf(result.at(-1)!) : lastGroup;
    result.push(...arrangeApart(round, familyOf, { lastGroup: last }));
  }
  return result;
}

/** The look-alike group of an item: its template's learning point, else the item itself. */
export function lookAlikeGroup(item: { id: string; learningPoint?: string | null }): string {
  return item.learningPoint ?? `item:${item.id}`;
}

/**
 * F44: a question's opening (its first six words) with numbers, binary and hexadecimal masked,
 * so every seed of one stem gives the same text ("In this floating point format the …").
 */
export function stemOpening(prompt: string): string {
  return (
    prompt
      .replace(/\b[01]{4,}\b/g, '#')
      // Hexadecimal: upper case, or any case with a digit in it (so "bad" and "face" stay words).
      .replace(/\b(0x)?[0-9A-F]{2,}\b/g, '#')
      .replace(/\b(0x)?(?=[0-9a-f]*\d)[0-9a-f]{2,}\b/gi, '#')
      .replace(/-?\d+(\.\d+)?/g, '#')
      .toLowerCase()
      .trim()
      .split(/\s+/)
      .slice(0, 6)
      .join(' ')
  );
}

/**
 * F44: an item's look-alike family, for ORDER only: content's `look_alike` when set, else its
 * opening (`stemOpening`), else its learning point, else the item itself. Twins on different
 * learning points (CPU scheduling, SQL on one table, "What does this program print?") share a
 * family, so they are kept apart. Which items are picked still follows `lookAlikeGroup`.
 */
export function lookAlikeFamily(item: {
  id: string;
  learningPoint?: string | null;
  lookAlike?: string | null;
  prompt?: string | null;
}): string {
  if (item.lookAlike) return item.lookAlike;
  if (item.prompt?.trim()) return `stem:${stemOpening(item.prompt)}`;
  return lookAlikeGroup(item);
}

/**
 * F44: warm-ups first, then the lesson, never two of a family side by side where another item
 * can go between them (an item waits for a later place; nothing is dropped).
 */
export function warmUpsThenLesson<T>(
  warmUps: readonly T[],
  lesson: readonly T[],
  familyOf: (item: T) => string,
  fits?: (item: T, placed: readonly T[], rest: readonly T[]) => boolean,
): T[] {
  // Warm-ups always open the lesson (F5); only what follows them is reordered, and a caller's
  // rule (`fits`, the topic run rule in a subject lesson) always wins.
  const warm = arrangeApart(warmUps, familyOf);
  return [
    ...warm,
    ...arrangeApart(lesson, familyOf, { lastGroup: warm.map(familyOf).at(-1), fits }),
  ];
}

/** A standard lesson's length: what `GET /v1/student/learn/lesson` serves by default. */
export const LESSON_LENGTH = 10;

/**
 * Owner decision (2026-12-10): whether a standard lesson on these items would have to repeat a
 * look-alike family (`lookAlikeFamily`), because there are fewer families than questions in it.
 * For content checks (S4) to catch a topic marked complete that still repeats; the app itself
 * allows the repeat until the topic is expanded.
 */
export function lessonNeedsRepeat(
  items: readonly Parameters<typeof lookAlikeFamily>[0][],
  size = LESSON_LENGTH,
): boolean {
  const families = new Set(items.map(lookAlikeFamily)).size;
  return Math.min(size, items.length) > families;
}
