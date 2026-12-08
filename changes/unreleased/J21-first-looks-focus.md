### What's new

- In Doodle Diary and Sticker Book, the answer you move to with the keyboard now shows a clear ring, so you can always see which answer you are on.

### Fixed

- J21 (lead: the looks a new pupil meets first, cleared in order of exposure): in Doodle Diary and Sticker Book the answer buttons' own drop shadow outranked the arena's focus ring (also a box-shadow), so a keyboard user saw no focus on the answer choices (W21b painted sweep, every variant, light and dark, on topic, daily, practice and command-word questions). The arena's focus ring now wins in every look (`design/arena.css`), and a test fails if a look gives a plain answer an `!important` shadow of its own (`stylesheets.test.ts`). 96 parked rows leave `e2e/tests/contrast-known.json` (202 to 106).
