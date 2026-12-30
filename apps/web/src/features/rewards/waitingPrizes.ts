import { useMemo, useSyncExternalStore } from 'react';
import type { RewardCardResponse } from '@revisionden/core';
import { useStudent } from '../../session/StudentContext';

/**
 * Prizes won in a lesson, waiting to be opened (PL11): at its end, or on the next page when the
 * child leaves early. Kept in memory only: they are already saved and on the shelf, so closing
 * the app loses the box, never the prize.
 */
interface Waiting {
  studentId: string | null;
  prizes: readonly RewardCardResponse[];
}
const NONE: Waiting = { studentId: null, prizes: [] };
let waiting = NONE;
const listeners = new Set<() => void>();
function set(next: Waiting) {
  waiting = next;
  listeners.forEach((listen) => listen());
}

export function keepPrizes(studentId: string | null, won: readonly RewardCardResponse[]): void {
  if (won.length === 0) return;
  const before = waiting.studentId === studentId ? waiting.prizes : [];
  const fresh = won.filter((w) => !before.some((b) => b.id === w.id));
  set({ studentId, prizes: [...before, ...fresh] });
}

/** Once their box has been opened. */
export function resetPrizes(): void {
  set(NONE);
}

/** The prizes waiting for the child using this device. */
export function useWaitingPrizes(): readonly RewardCardResponse[] {
  const { studentId } = useStudent();
  const now = useSyncExternalStore(
    (listen) => {
      listeners.add(listen);
      return () => listeners.delete(listen);
    },
    () => waiting,
  );
  return useMemo(() => (now.studentId === studentId ? now.prizes : []), [now, studentId]);
}
