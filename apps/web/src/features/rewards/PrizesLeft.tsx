import { PrizeBox } from '../juice/prize';
import { resetPrizes, useWaitingPrizes } from './waitingPrizes';

/** Prizes from a lesson the child left early, or did not open: shown on the page they go to. */
export function PrizesLeft() {
  const waiting = useWaitingPrizes();
  if (waiting.length === 0) return null;
  return <PrizeBox rewards={waiting} onClose={resetPrizes} />;
}
