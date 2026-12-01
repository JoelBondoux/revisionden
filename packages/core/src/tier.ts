/**
 * Tier filter (F30): a Foundation pupil is never served a Higher-only item.
 *
 * - An item is Higher-only when the item itself, its learning point, or its topic (or any topic
 *   above it) is marked Higher (S4, content `tier` and `higher_only`).
 * - The pupil's tier is stored per subject on the enrolment: foundation, higher, none (a subject
 *   with no tiers) or not_sure. Not sure counts as Foundation until a tier is chosen
 *   (`NOT_SURE_SEES_HIGHER`, one line to change if the owner prefers Higher).
 * - The filter is applied before any other choice, on every path that picks an item for a pupil.
 */
import type { z } from 'zod';
import type { TierSchema } from './schemas';

export type StudentTier = z.infer<typeof TierSchema>;

/** Whether a pupil whose tier is Not sure may be served Higher-only items. */
export const NOT_SURE_SEES_HIGHER = false;

/** Whether pupils on this tier are kept from Higher-only items. */
export function hidesHigherOnly(studentTier: StudentTier): boolean {
  if (studentTier === 'foundation') return true;
  if (studentTier === 'not_sure') return !NOT_SURE_SEES_HIGHER;
  return false;
}

/** Whether a pupil on this tier may be served the item at all. */
export function allowedForTier(higherOnly: boolean, studentTier: StudentTier): boolean {
  return !higherOnly || !hidesHigherOnly(studentTier);
}

export interface TierMarks {
  /** The item's own `tier` (content items may only narrow to "higher"). */
  itemTier?: string;
  /** Its learning point's `tier`. */
  learningPointTier?: string;
  /** Whether its topic, or any topic above it, is `higher_only`. */
  topicHigherOnly?: boolean;
}

export function itemIsHigherOnly(marks: TierMarks): boolean {
  return (
    marks.itemTier === 'higher' ||
    marks.learningPointTier === 'higher' ||
    marks.topicHigherOnly === true
  );
}
