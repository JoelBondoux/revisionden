import { useEffect, useRef, type PointerEvent } from 'react';

/**
 * One pointer at a time, for every drag puzzle: only the main mouse button (or a touch or pen)
 * picks something up, and once it has, every other pointer's down, move, up and cancel is
 * ignored, so a second finger never moves, releases or takes over what is held.
 */
export function useOnePointer() {
  const held = useRef<number | null>(null);
  return {
    /** True if this pointer now holds the drag; it captures the pointer to the element. */
    start(event: PointerEvent<Element>) {
      if (event.button !== 0 || held.current !== null) return false;
      held.current = event.pointerId;
      event.currentTarget.setPointerCapture?.(event.pointerId);
      return true;
    },
    owns: (event: PointerEvent<Element>) => held.current === event.pointerId,
    end(event: PointerEvent<Element>) {
      if (held.current === event.pointerId) held.current = null;
    },
  };
}

/** What a press can drag: the drawings and every slider. */
const SURFACES =
  'input[type="range"], .plot-grid, .curve-graph, .turn-drawing, .pv-row, .balance .scene';
const STATUS = '[role="status"]';

/**
 * While a press on a drawing or slider lasts, Pip's message box keeps the height it had when the
 * press began: a message that shrinks mid-drag would otherwise shorten the page and move what is
 * being dragged out from under the finger. The height is set on the box itself (a value inherited
 * from the section can be applied too late for a slider). It is let go when the press ends, on a
 * resize or rotation, at the next puzzle (`reset`) and when the puzzle closes, so no gap is left
 * behind. Only the pointer that started the hold ends it: a second finger's tap does not. Put `ref` and
 * `onPointerDownCapture` on the puzzle's section.
 */
export function useHeldStatus<T extends HTMLElement = HTMLElement>(reset: unknown) {
  const ref = useRef<T>(null);
  // The pointer whose press started the hold: only its up or cancel lets go.
  const holder = useRef<number | null>(null);
  useEffect(() => {
    const release = () => {
      holder.current = null;
      for (const status of Array.from(ref.current?.querySelectorAll<HTMLElement>(STATUS) ?? []))
        status.style.removeProperty('min-height');
      document.documentElement.style.removeProperty('overflow-anchor');
    };
    const ended = (event: globalThis.PointerEvent) => {
      if (event.pointerId === holder.current) release();
    };
    release();
    window.addEventListener('pointerup', ended);
    window.addEventListener('pointercancel', ended);
    window.addEventListener('resize', release);
    return () => {
      window.removeEventListener('pointerup', ended);
      window.removeEventListener('pointercancel', ended);
      window.removeEventListener('resize', release);
      release();
    };
  }, [reset]);
  function onPointerDownCapture(event: PointerEvent<HTMLElement>) {
    // A second press while one is held neither takes over nor measures again.
    if (holder.current !== null) return;
    if (!(event.target instanceof Element) || !event.target.closest(SURFACES)) return;
    const status = ref.current?.querySelector<HTMLElement>(STATUS);
    if (!status) return;
    holder.current = event.pointerId;
    status.style.minHeight = status.getBoundingClientRect().height + 'px';
    // A message that grows below the drawing must not make the browser scroll to follow it.
    document.documentElement.style.overflowAnchor = 'none';
  }
  return { ref, onPointerDownCapture };
}
