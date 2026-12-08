### What's new

- Before you pick an answer, the Check button now shows its word clearly in every look, instead of a blank bar.
- On the topic map, the tick or star on a finished topic now stands out in every look, light and dark.

### Fixed

- J22 (new-pupil walk-through, lead): the disabled Check under a question used the page's line colour as its fill, which read 1.0 to 3.9:1 against its own text across the looks (1.0:1, invisible, in Doodle Diary dark). In the arena a disabled button is now the raised card with secondary text and a dashed edge (`design/arena.css`), and a new e2e holds the label to 4.5:1 in every look, light and dark, standard and colour-blind (`e2e/tests/lesson.spec.ts`).
- J22: a done topic's mark on the map stood out less than 3:1 from its node in Sticker Book and Pop Burst (stars), Comic Pop (white tick on blue) and Rainbow Parade dark (the tick in the node's own colour). The stars and Comic Pop's tick now carry a dark outline (`map/nodeArt.tsx`) and Rainbow Parade dark's tick takes the dark ink (`map/wiggly-styles.css`). A new e2e checks the mark against its node at 3:1 in every look, light and dark, standard and colour-blind (`e2e/tests/map.spec.ts`), so done and not done never rest on colour alone.
