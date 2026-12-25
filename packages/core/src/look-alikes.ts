/**
 * Look-alike items (F42, owner bug report, lead 2026-12-09). Items made from one template, such
 * as seven Little Man Computer programs that differ only in their numbers, are look-alikes, as
 * are items on one learning point. A lesson, a daily set or a starting test gives one of each
 * kind before any repeat, then as few pairs of one kind side by side as that allows, each pair
 * that has to stay as late as it can come. No item is dropped.
 */

/**
 * Reorders `items` so that:
 * 1. each look-alike kind appears once before any kind repeats, kinds in `recentGroups` (just
 *    served) after the others;
 * 2. within that, as few pairs of one kind side by side as possible, and each pair that has to
 *    stay as late as it can come, so the first ten (all a lesson serves) or the first few (a
 *    5-a-day top-up) hold as few as any order could;
 * 3. within that, the given order (easier first) is kept as far as it can be, and each kind's own
 *    items stay in their given order.
 * Pure and deterministic. Checked in tests against the best possible order for first-ten counts
 * of every length, on lists of up to 13.
 */
export function spreadLookAlikes<T>(
  items: readonly T[],
  groupOf: (item: T) => string,
  recentGroups: readonly string[] = [],
): T[] {
  if (items.length === 0) return [];
  const queues = new Map<string, T[]>();
  for (const item of items) {
    const group = groupOf(item);
    queues.set(group, [...(queues.get(group) ?? []), item]);
  }
  const recent = new Set(recentGroups);
  const fresh = [...queues.keys()].filter((g) => !recent.has(g));
  const stale = [...queues.keys()].filter((g) => recent.has(g));
  const before = recentGroups.at(-1);
  const kinds = fresh.length + stale.length;
  const left = new Map([...queues].map(([g, list]) => [g, list.length - 1]));

  // Round one: the closing kind is free to choose within its section (it sets what may follow).
  const section = stale.length > 0 ? stale : fresh;
  const roundFor = (closer: string) => {
    const round =
      stale.length > 0
        ? [...fresh, ...stale.filter((g) => g !== closer), closer]
        : [...fresh.filter((g) => g !== closer), closer];
    // Only the round's first kind can pair (with the kind just served): if it would, open with the
    // next kind instead. The middle of the round is free under the rules (a recent kind still
    // comes after the fresh ones, as this only happens when every kind is recent).
    if (round[0] === before && round.length > 2) [round[0], round[1]] = [round[1]!, round[0]!];
    return round;
  };
  // Fewest pairs in all; on a tie, no pair right at the start (a caller carrying on from kinds
  // just served may use only the first few).
  const costOf = (round: string[]) => {
    const clash = round[0] === before ? 1 : 0;
    return [fewestAfter(left, round.at(-1)!) + clash, clash] as const;
  };
  // Closers are tried from the last kind in the given order backwards, and only a strictly better
  // one wins: on a tie the round moves the latest kind it can, so easier questions stay first.
  const closers = [...section].reverse();
  let round = roundFor(closers[0]!);
  let cost = costOf(round);
  for (const closer of closers.slice(1)) {
    const c = costOf(roundFor(closer));
    if (c[0] < cost[0] || (c[0] === cost[0] && c[1] < cost[1])) {
      round = roundFor(closer);
      cost = c;
    }
  }

  const taken = new Map([...queues.keys()].map((g) => [g, 1]));
  const out: T[] = round.map((g) => queues.get(g)![0]!);
  const index = new Map(items.map((item, k) => [item, k]));
  let last = round.at(-1)!;
  const counts = new Map(left);
  for (let pos = kinds; pos < items.length; pos++) {
    // Kinds with items left: any other kind before the one just placed, so a pair that has to
    // stay comes as late as possible, then the one whose next item comes first in the given order.
    const options = [...counts]
      .filter(([, n]) => n > 0)
      .map(([g]) => g)
      .sort(
        (a, b) =>
          Number(a === last) - Number(b === last) ||
          index.get(queues.get(a)![taken.get(a)!]!)! - index.get(queues.get(b)![taken.get(b)!]!)!,
      );
    // A kind fits if taking it still leaves the fewest pairs possible overall.
    const target = fewestAfter(counts, last);
    const pick =
      options.find((g) => {
        const pair = g === last ? 1 : 0;
        counts.set(g, counts.get(g)! - 1);
        const after = fewestAfter(counts, g);
        counts.set(g, counts.get(g)! + 1);
        return after + pair === target;
      }) ?? options[0]!;
    out.push(queues.get(pick)![taken.get(pick)!]!);
    taken.set(pick, taken.get(pick)! + 1);
    counts.set(pick, counts.get(pick)! - 1);
    last = pick;
  }
  return out;
}

/**
 * The fewest pairs of one kind side by side in placing `others` (counts of the other kinds) and
 * `own` more of the kind just placed: the largest kind's items need one of something else between
 * each two, and the kind just placed also needs one before its first.
 */
function fewestPairs(others: readonly number[], own: number): number {
  const total = others.reduce((a, b) => a + b, 0) + own;
  const surplus = (count: number, isLast: boolean) =>
    count - (total - count) - 1 + (isLast ? 1 : 0);
  return Math.max(0, surplus(own, true), ...others.map((c) => surplus(c, false)));
}

/** The fewest pairs in placing what `counts` has left after `last` (the closed form above). */
function fewestAfter(counts: ReadonlyMap<string, number>, last: string): number {
  return fewestPairs(
    [...counts].filter(([g, n]) => g !== last && n > 0).map(([, n]) => n),
    counts.get(last) ?? 0,
  );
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

/** The look-alike group of an item: its template's learning point, else the item itself. */
export function lookAlikeGroup(item: { id: string; learningPoint?: string | null }): string {
  return item.learningPoint ?? `item:${item.id}`;
}
