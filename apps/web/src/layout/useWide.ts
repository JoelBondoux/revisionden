import { useSyncExternalStore } from 'react';

/** The width the big-monitor layouts start at (PL12); layout.css and home.css use the same. */
const WIDE = '(min-width: 1600px)';
const query = () => (typeof window.matchMedia === 'function' ? window.matchMedia(WIDE) : null);

function listenTo(changed: () => void) {
  const list = query();
  list?.addEventListener?.('change', changed);
  return () => list?.removeEventListener?.('change', changed);
}

/** True on a big monitor, for screens that show something more there (never something less). */
export const useWide = (): boolean =>
  useSyncExternalStore(listenTo, () => query()?.matches ?? false);
