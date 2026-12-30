import { MATCH_UP_SIZE, type LearnItem, type MatchUp } from '@revisionden/core';
import type { ItemAnswer, ItemBody } from './content-sync';
import { correctAnswerText, markItem, type ItemRow } from './items';

/**
 * PL8: a match-up made from a lesson's own questions. It adds no content: the questions, the
 * answers and the marking are the items' own. The set of answers is shown, never which is whose.
 */

/** Longest question and answer that still fit three to a phone screen. */
const MAX_PROMPT = 130;
const MAX_ANSWER = 22;
/** A lesson keeps at least two ordinary questions, so a shorter one than this has no match-up. */
export const MIN_LESSON = MATCH_UP_SIZE + 2;

interface Candidate {
  item: LearnItem;
  row: ItemRow;
  text: string;
  value: string;
  /** Only like answers go together: a word among numbers would give itself away. */
  kind: string;
}

async function candidate(item: LearnItem, row: ItemRow | undefined): Promise<Candidate | null> {
  if (!row || (item.type !== 'numeric' && item.type !== 'short_answer')) return null;
  // A warm-up is a check on memory, and a picture or program needs the whole screen.
  if (item.warmUp || item.puzzle || item.diagram || item.code) return null;
  const key = (row.answer as ItemAnswer).key ?? {};
  const value =
    item.type === 'numeric'
      ? String(key.value ?? '')
      : ((key.accepted as string[] | undefined)?.[0] ?? '');
  const text = correctAnswerText(row);
  if (!value || text.length > MAX_ANSWER || item.prompt.length > MAX_PROMPT) return null;
  if (!(await accepts(row, value))) return null;
  const words = item.type === 'short_answer' && !/\d/.test(value);
  const kind =
    item.type === 'numeric' ? 'number' : words ? `${value.split(' ').length} words` : 'text';
  return { item, row, text, value, kind };
}

async function accepts(row: ItemRow, value: string): Promise<boolean> {
  const marked = await markItem(row, value, undefined);
  return marked !== null && 'correct' in marked && marked.correct;
}

/** Whether each answer is right for its own question only. */
async function fair(set: readonly Candidate[], next: Candidate): Promise<boolean> {
  for (const other of set) {
    if (other.kind !== next.kind || other.value === next.value) return false;
    if (await accepts(other.row, next.value)) return false;
    if (await accepts(next.row, other.value)) return false;
  }
  return true;
}

const unitOf = (row: ItemRow) => (row.body as ItemBody).unit ?? '';

const inOrder = (a: Candidate, b: Candidate) =>
  a.value.localeCompare(b.value, 'en', { numeric: true });

/** The first three questions in the list (the lesson's own come first) that match up fairly. */
export async function matchUpFrom(
  list: readonly LearnItem[],
  rows: readonly ItemRow[],
): Promise<MatchUp | null> {
  if (list.length < MIN_LESSON) return null;
  const byId = new Map(rows.map((r) => [r.id, r]));
  const found = await Promise.all(list.map((i) => candidate(i, byId.get(i.id))));
  const candidates = found.filter((c) => c !== null);
  for (const [at, first] of candidates.entries()) {
    const set = [first];
    for (const next of candidates.slice(at + 1)) {
      if (set.length < MATCH_UP_SIZE && (await fair(set, next))) set.push(next);
    }
    if (set.length === MATCH_UP_SIZE) {
      // Different units would give the pairs away, so then only the numbers are shown.
      const oneUnit = new Set(set.map((c) => unitOf(c.row))).size === 1;
      return {
        items: set.map((c) => c.item),
        // By size or alphabet, so the order says nothing about which answer is whose.
        answers: [...set].sort(inOrder).map(({ text, value }) => ({
          text: oneUnit ? text : value,
          value,
        })),
      };
    }
  }
  return null;
}
