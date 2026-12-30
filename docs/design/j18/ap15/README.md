# AP15 · Expected outcomes on the bar model (P2)

AP15 serves GCSE Maths Higher P2 on the existing bar model, draft serving only. The built web
app ran in headless Chromium against a stubbed lesson response (the three items' own hints, no
student data), with reduced motion and Doodle Diary. Captures are 1× at 390 × 844 unless
stated, indexed to 128 colours.

- The bar is the item's number of trials, split into the item's equally likely parts; the pupil
  splits it, sets one part and picks the outcome the question expects. The title, "What to
  expect", goes no further than the items' own "would you expect".
- **0101** (a fair dice, 120 rolls, how many 6s), **0103** (a fair coin, 90 flips, how many
  heads) and **0104** (3 red and 7 blue counters, 50 draws with replacement, how many reds).
- Any split the question can use is right: 0103 in ten parts of 9 is as right as two of 45. A fair
  split whose parts would not be whole (four parts of 90) is not a miss: Pip says the amount does
  not fit those parts and to try another split.
- The bar shows which parts belong to which share only after the split has passed Check. The last
  step's buttons are facts about the bar ("1 part: 20", "5 parts: 100"); Pip says "Tap how many
  times you would expect." Either coin share is right (both 45), and the one tapped is marked.

| Puzzle                    | Light                                                                                                                            | Dark                                                  |
| ------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| 0101                      | [Start](p2-light-1-start.png) · [One part](p2-light-1-value.png) · [Pick](p2-light-1-pick.png) · [Solved](p2-light-1-solved.png) |                                                       |
| 0103 in ten parts         |                                                                                                                                  | [The second share tapped](p2-dark-2-finer-solved.png) |
| 0104                      |                                                                                                                                  | [Solved](p2-dark-3-solved.png)                        |
| 0104 at 320 px, 200% text | [Light, one part](p2-light-320-200.png)                                                                                          |                                                       |

## Two proposed puzzle types, for the owner to see first

Still pictures only: nothing here is built. (The frequency tree was built later: see
[AP17](../ap17/README.md).) Each is the real app at 390 × 844 (Doodle Diary,
light) with the puzzle card replaced by a static mock-up in the app's own styles, using a real
draft item's own words and numbers.

- **Outcome grid** ([P7 0101](outcome-grid-p7-0101.png)): a grid of the two dice's outcomes; each
  cell shows its total (live arithmetic of its row and column). The pupil taps the outcomes the
  question asks for. A marked cell has a thick border and a tick, not just a colour. Pip counts
  only what is marked ("You have marked 3 of the 36 outcomes."), never whether it is right, before
  Check. It would serve P7, P6 (counting outcomes), P8 (two dice) and N5.
- **Frequency tree** ([P9 0101](frequency-tree-p9-0101.png)): the pupil splits the club into the
  item's groups, then each group, by choosing a box and setting its number with Fewer and More.
  Each split shows its live sum. A second step would ask the pupil to tap the boxes the question
  chooses from (the chess players). It would serve P1 and P9, and later P8's expected-frequency
  items.
