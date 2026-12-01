### What's new

- The arrows for the next and previous unit on the topic map are clearer, and on the parent friends page the Remove and Block buttons no longer run into each other on narrow phones.

### Fixed

- J17x part 4 (W21b painted list): the map's unit arrows were a thin "‹" / "›" letter (about 1.2:1 measured on what is painted, too little ink); they are drawn chevron icons (new `ForwardIcon` beside `BackIcon` in `components/icons.tsx`, 26px, 3px stroke). On the parent friends list a squeezed "Remove" button's word spilled onto the red Block button in the wide-font looks (2.2 to 2.8:1): every `.btn` now keeps its words' width and stays within its row (`flex-shrink: 0`, `max-width: 100%`, `components/components.css`), and the friends rows wrap (`features/league/league.css`). `e2e/tests/contrast-known.json` tier 2 goes from 302 rows to 202 (100 removed, none added).
