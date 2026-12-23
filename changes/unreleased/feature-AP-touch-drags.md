### What's new

- On a phone, dragging in a puzzle stays under your finger: a second finger no longer moves things, and the page no longer jumps while you drag.

### Fixed

- AP-touch (follow-up to AP13, real touch via CDP at 360 × 740 and 320 × 640, scrolled down): Pip's message shrinking mid-drag no longer shortens the page and moves the grid, curve reader, place-value row or a bar-model or percentage-bar slider under the finger (they moved 11 to 43 px); the height is held on the box itself from the first pointer or touch event.
- A second finger no longer moves, drops or takes over what is held, and a right-button drag no longer moves anything, in the grid, curve reader, place value and balance scales (one shared `useOnePointer` in `drag.ts`; the balance scene has the same rule).
- Step buttons at an end in the bar model, percentage bar, curve reader, place value and angle turner keep keyboard focus: one shared `EndButton` is aria-disabled instead of disabled, and a press at the end does nothing.
