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

/**
 * Pip's message box keeps the height it has when a drag or slider starts, for the rest of the
 * puzzle: a message that shrinks mid-drag would shorten a page scrolled to the bottom and move
 * what is being dragged out from under the finger. Put `ref`, `onPointerDownCapture` and
 * `onTouchStartCapture` on the puzzle's section. The height is set on the box itself: a value
 * inherited from the section can be applied too late, after a slider has already changed. A new
 * puzzle (`reset`) lets go.
 */
export function useHeldStatus(reset: unknown) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    for (const status of Array.from(ref.current?.querySelectorAll<HTMLElement>(STATUS) ?? []))
      status.style.removeProperty('min-height');
  }, [reset]);
  function hold() {
    const status = ref.current?.querySelector<HTMLElement>(STATUS);
    if (!status) return;
    const now = parseFloat(status.style.minHeight) || 0;
    status.style.minHeight = Math.max(now, status.getBoundingClientRect().height) + 'px';
  }
  // A slider can change on the touch itself, so either event starts the hold.
  return { ref, onPointerDownCapture: hold, onTouchStartCapture: hold };
}
const STATUS = '[role="status"]';
