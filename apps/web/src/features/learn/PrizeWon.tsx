import type { RewardCardResponse } from '@revisionden/core';

/** Says at once what an answer won. The box itself is opened at the end of the lesson (PL11). */
export function PrizeWon({ rewards }: { rewards: readonly RewardCardResponse[] }) {
  if (rewards.length === 0) return null;
  const names = rewards.map((r) => r.name).join(' and ');
  return (
    <p role="status" aria-label="New rewards" className="feedback prize-won">
      You won {names}. Open {rewards.length === 1 ? 'it' : 'them'} at the end.
    </p>
  );
}
