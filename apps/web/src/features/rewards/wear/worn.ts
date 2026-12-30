import { useSyncExternalStore } from 'react';
import { useStudent } from '../../../session/StudentContext';
import { EFFECTS, FRAMES, PIP_OUTFITS, THEMES } from './catalogue';

/**
 * What a student has on (PL10): one frame, colour theme and effect for their avatar, and one outfit
 * for Pip. Kept on this device only, like the effect style: nothing is sent, and friends do not
 * see it.
 */
const LOOKS = { frame: FRAMES, theme: THEMES, effect: EFFECTS, pipOutfit: PIP_OUTFITS } as const;
export type WearKind = keyof typeof LOOKS;
export type Worn = Partial<Record<WearKind, string>>;

const KEY = 'revisionden.worn.';
const NOTHING: Worn = Object.freeze({});
/** This page load's choices, so wearing works even when storage is refused. */
const memory = new Map<string, Worn>();
const listeners = new Set<() => void>();
const subscribe = (listen: () => void) => {
  listeners.add(listen);
  return () => listeners.delete(listen);
};

export const isWearKind = (kind: string): kind is WearKind => Object.hasOwn(LOOKS, kind);

function read(studentId: string): Worn {
  try {
    const saved: unknown = JSON.parse(window.localStorage.getItem(KEY + studentId) ?? '{}');
    if (typeof saved !== 'object' || saved === null) return NOTHING;
    return Object.fromEntries(
      Object.entries(saved).filter(
        ([kind, id]) =>
          isWearKind(kind) && typeof id === 'string' && Object.hasOwn(LOOKS[kind], id),
      ),
    );
  } catch {
    return NOTHING;
  }
}

export function wornBy(studentId: string | null): Worn {
  if (!studentId) return NOTHING;
  let worn = memory.get(studentId);
  if (!worn) memory.set(studentId, (worn = read(studentId)));
  return worn;
}

/** Puts one item on, or takes that kind off with null. */
export function putOn(studentId: string | null, kind: WearKind, id: string | null): void {
  if (!studentId) return;
  const worn: Worn = { ...wornBy(studentId) };
  if (id) worn[kind] = id;
  else delete worn[kind];
  memory.set(studentId, worn);
  try {
    window.localStorage.setItem(KEY + studentId, JSON.stringify(worn));
  } catch {
    // Private windows can refuse storage: it then lasts until the page reloads (memory).
  }
  listeners.forEach((listen) => listen());
}

/** What the student on this device has on. */
export function useWorn(): Worn {
  const { studentId } = useStudent();
  return useSyncExternalStore(subscribe, () => wornBy(studentId));
}

/** Tests only. */
export function resetWorn(): void {
  memory.clear();
  for (const key of Object.keys(window.localStorage))
    if (key.startsWith(KEY)) window.localStorage.removeItem(key);
  listeners.forEach((listen) => listen());
}
