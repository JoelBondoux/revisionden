import type { WhatsNewVersion } from '../about/whatsNew';

export interface UpdateLine {
  /** The release day, YYYY-MM-DD; none for this build's unreleased changes. */
  date?: string;
  line: string;
}

/**
 * App updates for "What's new for you" (W10): this build's lines, newest first (the changelog's
 * order, unreleased first), at most `limit`. About keeps the full list.
 */
export function recentUpdates(versions: readonly WhatsNewVersion[], limit = 5): UpdateLine[] {
  return versions
    .flatMap((v) => v.lines.map((line) => (v.date ? { date: v.date, line } : { line })))
    .slice(0, limit);
}

/**
 * The Me dot (W10): new topics, or an app update released after the day the student last opened
 * the page. Releases carry a day only, so one on the same day as the last look counts as seen.
 */
export function hasSomethingNew(
  state: { seenAt: string | null; topics: number },
  versions: readonly WhatsNewVersion[],
): boolean {
  if (state.topics > 0) return true;
  // Unreleased lines have no day to compare with, so only released ones light the dot.
  const newest = versions.find((v) => v.date !== undefined)?.date;
  if (!newest) return false;
  return state.seenAt === null || newest > state.seenAt.slice(0, 10);
}
