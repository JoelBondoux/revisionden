# AP16 · Outcome grid (P7)

AP16 builds the outcome grid shown to the owner as a still picture in [AP15](../ap15/README.md).
The built web app ran in headless Chromium against a stubbed lesson response (the three items' own
hints, no student data), with reduced motion and Doodle Diary. Captures are 1× at 390 × 844 unless
stated, indexed to 128 colours.

- **0101** (two dice added, a total of 7), **0105** (a coin and a dice, heads and an even number)
  and **0106** (two spinners multiplied, a product of 4). Each outcome shows its total, its product
  or both results ("H2"), worked out from its row and column.
- The pupil taps outcomes to mark them and taps again to unmark. A marked outcome has a thick
  border, an underline and a tick, not just a colour. Pip only counts the marks before Check. After
  a miss the marks stay and Pip gives the item's hint.
- Solved shows the item's own explanation, which ends with the probability.
- By keyboard the grid is one tab stop, moved with the arrow keys, Home and End.
- Outcomes are at least 44 × 44 px at 390 px. At 320 px six columns cannot be 44 px wide: they stay
  44 px tall and about 36 px wide. When text is too large for the grid's corner, the words saying
  which way each side runs move to a line above it.

| Puzzle                    | Light                                                               | Dark                                |
| ------------------------- | ------------------------------------------------------------------- | ----------------------------------- |
| 0101                      | [Marking](p7-light-1-marking.png) · [Solved](p7-light-1-solved.png) |                                     |
| 0105                      | [Start](p7-light-2-start.png)                                       | [Solved](p7-dark-2-solved.png)      |
| 0106                      | [Solved](p7-light-3-solved.png)                                     | [After a miss](p7-dark-3-wrong.png) |
| 0101 at 320 px, 200% text | [Marking](p7-light-320-200.png)                                     |                                     |
