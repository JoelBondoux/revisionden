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

/**
 * Keeps `items` in their order, except that an item which would follow one of its own kind (or
 * leave look-alikes with nothing to go between them later) waits for a later place. `fits` lets
 * a caller add a rule of its own (the topic run rule); it wins over keeping kinds apart.
 */
export function arrangeApart<T>(
  items: readonly T[],
  groupOf: (item: T) => string,
  {
    lastGroup,
    fits = () => true,
  }: { lastGroup?: string; fits?: (item: T, placed: readonly T[]) => boolean } = {},
): T[] {
  const result: T[] = [];
  const left = [...items];
  let last = lastGroup;
  while (left.length > 0) {
    const ok = (item: T) => fits(item, result);
    const keepsApart = (item: T, index: number) =>
      groupOf(item) !== last &&
      canStayApart(
        left.filter((_, i) => i !== index),
        groupOf,
        groupOf(item),
      );
    let index = left.findIndex((item, i) => ok(item) && keepsApart(item, i));
    if (index === -1) index = left.findIndex((item) => ok(item) && groupOf(item) !== last);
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
