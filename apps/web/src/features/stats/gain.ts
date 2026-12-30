import { kindChange, type StudentStats } from '@revisionden/core';

/**
 * One thing that got better, to open My stats with (PL10). Learning first: the subject that rose
 * most, then more answers right. Never time, XP or number of questions, which would only praise
 * doing more, and never a drop. Null when nothing rose.
 */
export function bestGain({ mastery, tiles, period }: StudentStats): string | null {
  const best = [...mastery].sort((a, b) => b.change - a.change)[0];
  if (best && best.change > 0)
    return `${best.name} is up ${best.change} ${best.change === 1 ? 'point' : 'points'} this ${period}.`;
  const { value, previous } = tiles.accuracy;
  if (kindChange(value, previous).trend === 'up')
    return `You got more right: ${value}%, up from ${previous}% last ${period}.`;
  return null;
}
