/**
 * Effect styles as rewards (J10b, docs/GAME_FEEL.md "Effect styles"). Each style comes with a
 * reward that already exists, tied to learning progress (levels and topics mastered): never
 * bought, never random, never tied to a streak. Children who already earned one have its style
 * straight away.
 */
import type { Reward } from './types';

/**
 * The owner's ladder. Doodle Diary is everyone's free default and is not listed. PL9 (owner
 * decision 2026-12-30) shortened it: the first right answer brings two looks to choose between,
 * and the last levels came down from 20 and 40.
 */
export const EFFECT_STYLE_UNLOCKS: readonly { style: string; rewardId: string }[] = [
  { style: 'sticker-book', rewardId: 'secret-first-light' },
  { style: 'pop-burst', rewardId: 'secret-first-light' },
  { style: 'garden-grow', rewardId: 'subject-topics-5' },
  { style: 'starlight', rewardId: 'topics-mastered-10' },
  { style: 'comic-pop', rewardId: 'level-6' },
  { style: 'pixel-arcade', rewardId: 'level-10' },
  // J16 (U7, owner-approved 2026-11-26): unlocked together by finishing the starting test.
  { style: 'petal-glow', rewardId: 'starting-test' },
  { style: 'turbo-drive', rewardId: 'starting-test' },
  { style: 'rainbow-parade', rewardId: 'starting-test' },
];

/** Where these looks were earned before PL9. They still count, so no child loses one. */
const EARLIER_UNLOCKS: Readonly<Record<string, string>> = {
  'sticker-book': 'level-3',
  'pop-burst': 'level-5',
  'comic-pop': 'level-20',
  'pixel-arcade': 'level-40',
};

/** Adds each effect style to the reward that unlocks it. */
export function withEffectStyles(rewards: readonly Reward[]): Reward[] {
  return rewards.map((r) => {
    const styles = EFFECT_STYLE_UNLOCKS.filter((u) => u.rewardId === r.id);
    if (styles.length === 0) return r;
    return {
      ...r,
      items: [...r.items, ...styles.map((u) => ({ kind: 'effectStyle' as const, id: u.style }))],
    };
  });
}

/** The effect styles unlocked by these earned reward ids. */
export function effectStylesFor(earnedIds: readonly string[]): string[] {
  const earned = new Set(earnedIds);
  return EFFECT_STYLE_UNLOCKS.filter(
    (u) => earned.has(u.rewardId) || earned.has(EARLIER_UNLOCKS[u.style] ?? ''),
  ).map((u) => u.style);
}
