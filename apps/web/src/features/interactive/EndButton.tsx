import type { ReactNode } from 'react';

/**
 * A step button that can reach an end (fewest parts, leftmost column and so on). At the end it
 * stays focusable, so keyboard focus never drops to the page, is announced as unavailable
 * (aria-disabled), looks it (each stylesheet greys `[aria-disabled='true']`), and a press does
 * nothing.
 */
export function EndButton({
  end,
  onPress,
  children,
}: {
  end: boolean;
  onPress: () => void;
  children: ReactNode;
}) {
  return (
    <button type="button" aria-disabled={end} onClick={() => !end && onPress()}>
      {children}
    </button>
  );
}
