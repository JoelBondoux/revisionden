# AP17 · Frequency tree (P9)

AP17 builds the frequency tree proposed in [AP15](../ap15/README.md), first for GCSE Maths Higher
P9 (conditional probability), draft serving only. The built web app ran in headless Chromium
against a stubbed lesson response (the three items' own hints, no student data), with reduced
motion and Doodle Diary. Captures are 1× at 390 × 844 unless stated, indexed to 128 colours.

- **0101** (a club's chess players), **0116** (adults and children in a survey) and **0117**
  (French and Spanish students, where the pupil works out the boxes the question does not give).
- **Step 1, fill the tree.** The whole group is given; the other boxes start at 0. The pupil taps a
  box and sets its number. Each split shows its live sum, and nothing is judged before Check.
- **Step 2, pick the boxes.** The pupil taps every box the question chooses from. This step was not
  pictured in AP15, so this is a first version for the owner to see. "Children" is as right as both
  of the children's boxes. A picked box has a thick border and a tick.
- Changes from the AP15 picture: a slider sits between Fewer and More (setting 30 one press at a
  time is slow) in place of the box's name, which Pip already says; the button reads Check, as in
  every other puzzle; and each step has its name above the question.

| Puzzle                    | Light                                                                                                                                 | Dark                    |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- | ----------------------- |
| 0101                      | [Start](light-1-start.png) · [A split that does not fit](light-1-check.png) · [Pick](light-1-pick.png) · [Solved](light-1-solved.png) |                         |
| 0116                      | [One box for the group](light-2-pick.png)                                                                                             |                         |
| 0117                      |                                                                                                                                       | [Pick](dark-3-pick.png) |
| 0116 at 320 px, 200% text | [Light, picked](light-320-200.png)                                                                                                    |                         |

## Regenerate

```sh
pnpm --filter @revisionden/web build
pnpm --filter @revisionden/e2e exec playwright test frequency-tree.spec.ts --project phone
```

Capture as in [AP14](../ap14/README.md).
