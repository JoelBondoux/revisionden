### What's new

- On a phone, dragging in a puzzle stays under your finger: a second finger no longer moves things, and the page no longer jumps while you drag.

### Fixed

- AP-touch (follow-up to AP13, real touch via CDP at 360 × 740 and 320 × 640, at the bottom of the page and 60 px above it): Pip's message changing mid-drag no longer moves the grid, curve reader, place-value row, the number-line, A22 "Draw it", bar-model, percentage-bar or balance (puzzle 2) sliders under the finger (they moved 11 to 43 px). While a press on a drawing or slider lasts, Pip's box keeps its height (set on the box itself) and scroll anchoring is off; both let go only when the press that began them ends (a second finger's tap no longer lets go mid-drag, which had moved the drawing 22 to 43 px), on a resize, at the next puzzle and when the puzzle closes.
- A second finger no longer moves, drops or takes over what is held, and a right-button drag no longer moves anything, in the grid, curve reader, place value and balance scales (one shared `useOnePointer` in `drag.ts`; the balance scene has the same rule).
- Step buttons at an end in the bar model, percentage bar, curve reader, place value and angle turner keep keyboard focus: one shared `EndButton` is aria-disabled instead of disabled, and a press at the end does nothing. It is marked by a dashed border and softer text rather than 0.55 opacity, which had faded its focus ring below 3:1 in 7 of 20 looks.
