import { useEffect, useSyncExternalStore } from 'react';

/**
 * PL13: how a page asks the one Pip on screen (the Home button) to hold a pose, such as looking
 * about while it loads. It never draws another Pip. In memory only.
 */
export type PipMood = 'search' | 'puzzled' | 'nap';

let moods: { mood: PipMood }[] = [];
let shown = 0;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listen) => listen());
const listenTo = (listen: () => void) => {
  listeners.add(listen);
  return () => listeners.delete(listen);
};

/** Pip holds this pose while the page that asks is on screen. The latest page wins. */
export function useSetPipMood(mood: PipMood | null): void {
  useEffect(() => {
    if (!mood) return;
    const mine = { mood };
    moods = [...moods, mine];
    notify();
    return () => {
      moods = moods.filter((m) => m !== mine);
      notify();
    };
  }, [mood]);
}

export const usePipMood = (): PipMood | null =>
  useSyncExternalStore(listenTo, () => moods.at(-1)?.mood ?? null);

/** Called by the Pip on the page, so others know he is there to speak. */
export function useIsPip(): void {
  useEffect(() => {
    shown += 1;
    notify();
    return () => {
      shown -= 1;
      notify();
    };
  }, []);
}

/** True on a page with Pip (never the parents' calm pages). */
export const usePipIsHere = (): boolean => useSyncExternalStore(listenTo, () => shown > 0);
