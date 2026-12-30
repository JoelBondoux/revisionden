import { useState } from 'react';
import type { RewardCardResponse } from '@revisionden/core';
import { Button } from '../../components/Button';
import { NewRewards } from '../learn/NewRewards';
import { resetPrizes, useWaitingPrizes } from './waitingPrizes';

/** At the end of a lesson: the prizes won in it, opened when the child chooses (PL11). */
export function PrizesToOpen() {
  const waiting = useWaitingPrizes();
  const [opened, setOpened] = useState<readonly RewardCardResponse[]>([]);
  if (opened.length > 0) return <NewRewards rewards={opened} />;
  if (waiting.length === 0) return null;
  return (
    <Button
      block
      className="prizes-to-open"
      onClick={() => {
        setOpened(waiting);
        resetPrizes();
      }}
    >
      {waiting.length === 1 ? 'Open your prize' : `Open your ${waiting.length} prizes`}
    </Button>
  );
}
