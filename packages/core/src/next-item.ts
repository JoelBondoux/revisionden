/**
 * Next-item selection (see docs/PRODUCT_RULES.md "Parent focus").
 *
 * 1. Shares. Each topic's weight is (100 - mastery) + 5, so weaker topics get more and mastered
 *    topics still come up now and then. A subject's share is the sum of its topics' weights, so
 *    the weakest topic overall gets the most picks.
 * 2. Parent focus. The nudge's points (light +10, medium +22, strong +38) are added to the focus
 *    subject's (or topic's) share before normalising back to 100.
 * 3. Draw. Topics for each slot are drawn by share with seeded randomness.
 * 4. Order. Weak spots (mastery below 60) come first, weakest first; then the rest, weakest
 *    first. Parent focus changes how many picks a topic gets, never this order.
 * 5. Variety. Never more than 3 items in a row from one topic, counting the items served just
 *    before this batch. If that cannot be kept (for example only one topic has items) the batch
 *    is cut short instead.
 * 6. Within a topic, due flashcards come before questions; flashcards not yet due are skipped.
 * 7. Look-alikes (F42). Items in one `group` (one template or learning point) are look-alikes: a
 *    topic gets one slot per kind before a second of any kind while other topics can fill the
 *    batch, and within a topic each kind comes once before any repeat, never back to back
 *    while another kind is left (`spreadLookAlikes`). Rule 5 always wins over this, and to keep
 *    two look-alike cards apart a question may go between them (otherwise rule 6 holds).
 */
import { arrangeApart, arrangeApartInRounds, spreadLookAlikes } from './look-alikes';
import { isWeakSpot } from './mastery';
import { weightedPick, type Rng } from './rng';

export type Nudge = 'light' | 'medium' | 'strong';

export const FOCUS_POINTS: Record<Nudge, number> = { light: 10, medium: 22, strong: 38 };
export const MAX_IN_A_ROW = 3;

/**
 * F44 (review of #799): the topic run rule as an `arrangeApart` `fits`, so reordering a picked
 * lesson by family never puts more than MAX_IN_A_ROW from one topic in a row.
 */
export function withinTopicRun<T>(topicOf: (item: T) => string) {
  return (item: T, placed: readonly T[]): boolean => {
    const topic = topicOf(item);
    let run = 1;
    for (let i = placed.length - 1; i >= 0 && topicOf(placed[i]!) === topic; i--) run++;
    return run <= MAX_IN_A_ROW;
  };
}
const MIN_TOPIC_WEIGHT = 5;

export interface TopicState {
  topicId: string;
  subjectId: string;
  /** 0 to 100. */
  mastery: number;
}

export interface ParentFocus {
  kind: 'subject' | 'topic';
  id: string;
  nudge: Nudge;
}

export interface Candidate {
  itemId: string;
  topicId: string;
  kind: 'question' | 'flashcard';
  /** For flashcards: whether the card is due now. */
  due?: boolean;
  /** F42: its look-alike group (`lookAlikeGroup`); missing means it looks like nothing else. */
  group?: string;
  /** F44: its look-alike family (`lookAlikeFamily`), for order only; missing means its group. */
  family?: string;
}

const groupOf = (c: Candidate) => c.group ?? `item:${c.itemId}`;
const familyOf = (c: Candidate) => c.family ?? groupOf(c);

export interface SelectNextItemsInput {
  topics: readonly TopicState[];
  candidates: readonly Candidate[];
  count: number;
  rng: Rng;
  focus?: ParentFocus;
  /** Topics of the items served just before, oldest first, so variety carries across batches. */
  recentTopicIds?: readonly string[];
  /** F45: look-alike families already in the run (warm-ups), avoided while others exist. */
  usedFamilies?: readonly string[];
}

/** Adds `points` to one key's percentage share, then scales everything back to 100. */
function boost<K>(shares: Map<K, number>, key: K, points: number): Map<K, number> {
  const current = shares.get(key);
  if (current === undefined) return shares;
  const scale = 100 / (100 + points);
  const result = new Map<K, number>();
  for (const [k, share] of shares) result.set(k, (k === key ? share + points : share) * scale);
  return result;
}

const topicWeight = (t: TopicState) => 100 - t.mastery + MIN_TOPIC_WEIGHT;

function subjectWeights(topics: readonly TopicState[]): Map<string, number> {
  const weights = new Map<string, number>();
  for (const t of topics)
    weights.set(t.subjectId, (weights.get(t.subjectId) ?? 0) + topicWeight(t));
  return weights;
}

/** Percentage of the session for each subject, including any parent focus on a subject. */
export function subjectShares(
  topics: readonly TopicState[],
  focus?: ParentFocus,
): Record<string, number> {
  const weights = subjectWeights(topics);
  let total = 0;
  for (const w of weights.values()) total += w;
  let shares = new Map([...weights].map(([subjectId, w]) => [subjectId, (100 * w) / total]));
  if (focus?.kind === 'subject') shares = boost(shares, focus.id, FOCUS_POINTS[focus.nudge]);
  return Object.fromEntries(shares);
}

/** Percentage of the session for each topic, including any parent focus. */
export function topicShares(
  topics: readonly TopicState[],
  focus?: ParentFocus,
): Map<string, number> {
  const subjects = subjectShares(topics, focus);
  const weights = subjectWeights(topics);
  let shares = new Map(
    topics.map((t) => [
      t.topicId,
      (subjects[t.subjectId]! * topicWeight(t)) / weights.get(t.subjectId)!,
    ]),
  );
  if (focus?.kind === 'topic') shares = boost(shares, focus.id, FOCUS_POINTS[focus.nudge]);
  return shares;
}

interface Run {
  topicId: string | undefined;
  length: number;
}

function trailingRun(topicIds: readonly string[]): Run {
  const last = topicIds.at(-1);
  let length = 0;
  for (let i = topicIds.length - 1; i >= 0 && topicIds[i] === last; i--) length++;
  return { topicId: last, length };
}

/**
 * Whether the slots in `counts` can be put in an order with no more than MAX_IN_A_ROW from one
 * topic in a row, given the run the sequence continues from.
 */
function canArrange(counts: Map<string, number>, run: Run): boolean {
  let total = 0;
  for (const n of counts.values()) total += n;
  for (const [topicId, n] of counts) {
    const others = total - n;
    const alreadyUsed = topicId === run.topicId ? run.length : 0;
    if (n > MAX_IN_A_ROW * (others + 1) - alreadyUsed) return false;
  }
  return true;
}

function withChange(counts: Map<string, number>, topicId: string, delta: number) {
  const next = new Map(counts);
  const n = (next.get(topicId) ?? 0) + delta;
  if (n === 0) next.delete(topicId);
  else next.set(topicId, n);
  return next;
}

function poolsByTopic(topics: readonly TopicState[], candidates: readonly Candidate[]) {
  const pools = new Map<string, Candidate[]>(topics.map((t) => [t.topicId, []]));
  const servable = candidates.filter((c) => c.kind === 'question' || c.due === true);
  const dueFirst = [
    ...servable.filter((c) => c.kind === 'flashcard'),
    ...servable.filter((c) => c.kind === 'question'),
  ];
  for (const c of dueFirst) pools.get(c.topicId)?.push(c);
  // F42: each kind once before any repeat, never back to back while another kind is left.
  for (const [topicId, pool] of pools) {
    const cards = pool.filter((c) => c.kind === 'flashcard');
    const questions = pool.filter((c) => c.kind === 'question');
    // F44: then families apart in the queue too, so twins on different learning points are not
    // taken one after the other while another kind waits; inside each round of learning points,
    // so a learning point never repeats while another is left (review of #799). Order only.
    const spreadCards = arrangeApartInRounds(spreadLookAlikes(cards, groupOf), groupOf, familyOf);
    pools.set(topicId, [
      ...spreadCards,
      ...arrangeApartInRounds(
        spreadLookAlikes(questions, groupOf, spreadCards.map(groupOf)),
        groupOf,
        familyOf,
        { lastGroup: spreadCards.map(familyOf).at(-1), seen: spreadCards.map(groupOf) },
      ),
    ]);
  }
  return pools;
}

export function selectNextItems(input: SelectNextItemsInput): Candidate[] {
  const { count, rng, focus } = input;
  const pools = poolsByTopic(input.topics, input.candidates);
  const topics = input.topics.filter((t) => (pools.get(t.topicId)?.length ?? 0) > 0);
  const startRun = trailingRun(input.recentTopicIds ?? []);
  const shares = topicShares(topics, focus);

  // F42/F45: how many fresh families each topic has, so look-alikes come only when nothing else
  // can (families already in the run do not count).
  const already = new Set(input.usedFamilies ?? []);
  const kinds = new Map(
    [...pools].map(([topicId, pool]) => [
      topicId,
      new Set(pool.map(familyOf).filter((f) => !already.has(f))).size,
    ]),
  );
  const optionsUpTo = (limit: (topicId: string) => number, counts: Map<string, number>) =>
    topics
      .filter((t) => (counts.get(t.topicId) ?? 0) < limit(t.topicId))
      .filter((t) => canArrange(withChange(counts, t.topicId, 1), startRun))
      .map((t) => [t.topicId, shares.get(t.topicId)!] as const);

  // Draw how many slots each topic gets.
  let counts = new Map<string, number>();
  for (let slot = 0; slot < count; slot++) {
    const fresh = optionsUpTo((topicId) => kinds.get(topicId)!, counts);
    const options =
      fresh.length > 0 ? fresh : optionsUpTo((topicId) => pools.get(topicId)!.length, counts);
    if (options.length === 0) break;
    counts = withChange(counts, weightedPick(options, rng), 1);
  }

  // Order: weak spots first, weakest first, keeping the variety rule.
  const byPriority = [...topics].sort(
    (a, b) =>
      Number(isWeakSpot(b.mastery)) - Number(isWeakSpot(a.mastery)) || a.mastery - b.mastery,
  );

  // F45: which items fill each topic's slots: a family not yet in the run first.
  const chosen = chooseDistinctFamilies(byPriority, pools, counts, already, startRun);
  counts = chosen.counts;
  const order: string[] = [];
  let run = startRun;
  while (counts.size > 0) {
    const next = byPriority.find((t) => {
      if (!counts.has(t.topicId)) return false;
      const nextRun =
        t.topicId === run.topicId
          ? { topicId: run.topicId, length: run.length + 1 }
          : { topicId: t.topicId, length: 1 };
      return (
        nextRun.length <= MAX_IN_A_ROW && canArrange(withChange(counts, t.topicId, -1), nextRun)
      );
    })!;
    run =
      next.topicId === run.topicId
        ? { topicId: next.topicId, length: run.length + 1 }
        : { topicId: next.topicId, length: 1 };
    counts = withChange(counts, next.topicId, -1);
    order.push(next.topicId);
  }

  const used = new Map<string, number>();
  const picked = order.map((topicId) => {
    const index = used.get(topicId) ?? 0;
    used.set(topicId, index + 1);
    return chosen.byTopic.get(topicId)![index]!;
  });
  return keepLookAlikesApart(picked, startRun);
}

/**
 * F45 (owner, 2026-12-10: no kind twice in any run): fills each topic's slots from its queue,
 * taking a family not yet in the run before a repeat. Then, while a family repeats and an item of
 * an unused family is left (in the same topic, or in another topic if the run rule still holds),
 * swaps it in. Repeats remain only when no unused family is left. Deterministic.
 */
function chooseDistinctFamilies(
  byPriority: readonly TopicState[],
  pools: Map<string, Candidate[]>,
  startCounts: Map<string, number>,
  already: ReadonlySet<string>,
  startRun: Run,
): { byTopic: Map<string, Candidate[]>; counts: Map<string, number> } {
  let counts = new Map(startCounts);
  const used = new Set(already);
  const byTopic = new Map<string, Candidate[]>();
  const left = new Map([...pools].map(([t, pool]) => [t, [...pool]]));
  const take = (topicId: string, index: number) => left.get(topicId)!.splice(index, 1)[0]!;
  for (const { topicId } of byPriority) {
    const list: Candidate[] = [];
    for (let n = counts.get(topicId) ?? 0; n > 0; n--) {
      const rest = left.get(topicId)!;
      const fresh = rest.findIndex((c) => !used.has(familyOf(c)));
      const next = take(topicId, fresh === -1 ? 0 : fresh);
      used.add(familyOf(next));
      list.push(next);
    }
    byTopic.set(topicId, list);
  }
  // Repair: swap a repeat for an unused family where one is left.
  const seen = new Set(already);
  for (const { topicId } of byPriority) {
    const list = byTopic.get(topicId)!;
    for (let i = 0; i < list.length; i++) {
      const family = familyOf(list[i]!);
      if (!seen.has(family)) {
        seen.add(family);
        continue;
      }
      const sameTopic = left.get(topicId)!.findIndex((c) => !used.has(familyOf(c)));
      if (sameTopic !== -1) {
        left.get(topicId)!.push(list[i]!);
        list[i] = take(topicId, sameTopic);
        used.add(familyOf(list[i]!));
        seen.add(familyOf(list[i]!));
        continue;
      }
      const other = byPriority.find(
        (t) =>
          t.topicId !== topicId &&
          left.get(t.topicId)!.some((c) => !used.has(familyOf(c))) &&
          canArrange(withChange(withChange(counts, topicId, -1), t.topicId, 1), startRun),
      );
      if (!other) continue;
      const index = left.get(other.topicId)!.findIndex((c) => !used.has(familyOf(c)));
      const moved = take(other.topicId, index);
      left.get(topicId)!.push(list.splice(i, 1)[0]!);
      i--;
      byTopic.get(other.topicId)!.push(moved);
      counts = withChange(withChange(counts, topicId, -1), other.topicId, 1);
      used.add(familyOf(moved));
      seen.add(familyOf(moved));
    }
  }
  // Then learning points (F42, review of #799): swap a repeated learning point for an unused one
  // left in the same topic, where that keeps as many different families.
  const familyCount = () =>
    new Set([...already, ...[...byTopic.values()].flat().map(familyOf)]).size;
  for (const { topicId } of byPriority) {
    const list = byTopic.get(topicId)!;
    for (let i = 0; i < list.length; i++) {
      const groups = list.map(groupOf);
      if (groups.filter((g) => g === groups[i]).length < 2) continue;
      const before = familyCount();
      const index = left.get(topicId)!.findIndex((c) => {
        if (groups.includes(groupOf(c))) return false;
        const old = list[i]!;
        list[i] = c;
        const keeps = familyCount() >= before;
        list[i] = old;
        return keeps;
      });
      if (index === -1) continue;
      left.get(topicId)!.push(list[i]!);
      list[i] = take(topicId, index);
    }
  }
  return { byTopic, counts };
}

/**
 * F42: moves an item that would follow one of its own kind later, when another item can go there
 * without breaking the run rule (never more than MAX_IN_A_ROW from one topic). Otherwise the
 * order is kept.
 */
function keepLookAlikesApart(picked: readonly Candidate[], startRun: Run): Candidate[] {
  const runAfter = (placed: readonly Candidate[], c: Candidate): Run => {
    const before = trailingRun([
      ...(startRun.topicId ? Array<string>(startRun.length).fill(startRun.topicId) : []),
      ...placed.map((p) => p.topicId),
    ]);
    return c.topicId === before.topicId
      ? { topicId: c.topicId, length: before.length + 1 }
      : { topicId: c.topicId, length: 1 };
  };
  const topicCounts = (list: readonly Candidate[]) => {
    const counts = new Map<string, number>();
    for (const c of list) counts.set(c.topicId, (counts.get(c.topicId) ?? 0) + 1);
    return counts;
  };
  // The topic run rule wins: an item goes next only if the rest can still keep it.
  return arrangeApart(picked, familyOf, {
    fits: (c, placed, rest) => {
      const run = runAfter(placed, c);
      return run.length <= MAX_IN_A_ROW && canArrange(topicCounts(rest), run);
    },
  });
}
