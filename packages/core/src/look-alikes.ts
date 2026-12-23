/**
 * Look-alike items (F42, owner bug report, lead 2026-12-09). Items made from one template, such
 * as seven Little Man Computer programs that differ only in their numbers, are look-alikes, as
 * are items on one learning point. A lesson, a daily set or a starting test gives one of each
 * kind before any repeat, and never two of a kind back to back, while anything else is left. A
 * repeat comes only when nothing else is, so no item is dropped.
 */

/** How many items the first-ten count covers: lessons serve the first ten of the list. */
export const LOOK_ALIKE_PREFIX = 10;

/**
 * Reorders `items` so that:
 * 1. each look-alike kind appears once before any kind repeats, kinds in `recentGroups` (just
 *    served) after the others, each in the order its first item is given;
 * 2. within that, there are as few pairs of one kind side by side as possible: first among the
 *    first `prefix` items (lessons serve ten), then in the whole list;
 * 3. within that, the given order (easier first) is kept as far as it can be, and each kind's own
 *    items stay in their given order.
 * Pure and deterministic. A pair is left only when the rules leave nothing else to go there.
 */
export function spreadLookAlikes<T>(
  items: readonly T[],
  groupOf: (item: T) => string,
  recentGroups: readonly string[] = [],
  { prefix = LOOK_ALIKE_PREFIX }: { prefix?: number } = {},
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
  const best = cheapest(prefix);

  // Round one: the closing kind is free to choose within its section (it sets what may follow).
  const section = stale.length > 0 ? stale : fresh;
  const roundFor = (closer: string) =>
    stale.length > 0
      ? [...fresh, ...stale.filter((g) => g !== closer), closer]
      : [...fresh.filter((g) => g !== closer), closer];
  // Fewest pairs in the first places, then in all; on a tie, no pair right at the start (a
  // caller carrying on from kinds just served may use only the first few).
  const costOf = (round: string[]) => {
    const clash = round[0] === before ? 1 : 0;
    const [p, t] = best(left, round.at(-1)!, kinds);
    return [p + (clash && prefix > 0 ? 1 : 0), t + clash, clash] as const;
  };
  // Closers are tried from the last kind in the given order backwards, and only a strictly better
  // one wins: on a tie the round moves the latest kind it can, so easier questions stay first.
  const closers = [...section].reverse();
  let round = roundFor(closers[0]!);
  let cost = costOf(round);
  for (const closer of closers.slice(1)) {
    const c = costOf(roundFor(closer));
    if (
      c[0] < cost[0] ||
      (c[0] === cost[0] && (c[1] < cost[1] || (c[1] === cost[1] && c[2] < cost[2])))
    ) {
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
    // Kinds with items left: any other kind before the one just placed, so a pair the counts
    // allow is left as late as possible (a caller may serve fewer than ten), then the one whose
    // next item comes first in the given order.
    const options = [...counts]
      .filter(([, n]) => n > 0)
      .map(([g]) => g)
      .sort(
        (a, b) =>
          Number(a === last) - Number(b === last) ||
          index.get(queues.get(a)![taken.get(a)!]!)! - index.get(queues.get(b)![taken.get(b)!]!)!,
      );
    const target = best(counts, last, pos);
    const pick =
      options.find((g) => {
        const pair = g === last ? 1 : 0;
        counts.set(g, counts.get(g)! - 1);
        const [p, t] = best(counts, g, pos + 1);
        counts.set(g, counts.get(g)! + 1);
        return p + (pair && pos < prefix ? 1 : 0) === target[0] && t + pair === target[1];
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

/**
 * The fewest pairs (within the first `prefix` places, then in all) for placing what `counts` has
 * left after `last`, from position `pos`. Within the first places it searches (kinds other than
 * `last` are interchangeable, so the answer depends only on their sorted counts, `last`'s own
 * count and the position); after them the closed form above answers at once.
 */
function cheapest(prefix: number) {
  const memo = new Map<string, readonly [number, number]>();
  const solve = (others: number[], own: number, pos: number): readonly [number, number] => {
    if (own === 0 && others.length === 0) return [0, 0];
    // Past the first places, only the whole count is left to keep low, and that has a closed
    // form: the largest kind's surplus over everything else that can go between its items.
    if (pos >= prefix) return [0, fewestPairs(others, own)];
    const at = Math.min(pos, prefix);
    const key = others.join(',') + '|' + own + '|' + at;
    const known = memo.get(key);
    if (known) return known;
    let best: readonly [number, number] | undefined;
    const consider = (value: readonly [number, number]) => {
      if (!best || value[0] < best[0] || (value[0] === best[0] && value[1] < best[1])) best = value;
    };
    // The same kind again: a pair.
    if (own > 0) {
      const [p, t] = solve(others, own - 1, pos + 1);
      consider([p + (pos < prefix ? 1 : 0), t + 1]);
    }
    // Another kind (each distinct count once): it becomes the last, and `last` joins the others.
    for (const c of new Set(others)) {
      const rest = [...others];
      rest.splice(rest.indexOf(c), 1);
      if (own > 0) rest.push(own);
      consider(
        solve(
          rest.sort((a, b) => a - b),
          c - 1,
          pos + 1,
        ),
      );
    }
    memo.set(key, best!);
    return best!;
  };
  return (counts: ReadonlyMap<string, number>, last: string, pos: number) =>
    solve(
      [...counts]
        .filter(([g, n]) => g !== last && n > 0)
        .map(([, n]) => n)
        .sort((a, b) => a - b),
      counts.get(last) ?? 0,
      pos,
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
