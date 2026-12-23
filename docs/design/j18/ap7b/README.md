# AP7b · Bar model: ratio notation (R4), with a two-bar grouping view

AP7b adds R4 to the AP4 bar model. The built web app ran in headless Chromium against a stubbed
lesson response (the three items' own hints, no student data), with reduced motion and Doodle
Diary. Captures are 1× at 390 × 844 unless stated, indexed to 128 colours.

- **0110** (how many parts in 2 : 7): split the bar; the split is the answer, so only nine parts
  is right, and the item's explanation follows.
- **0101** (12 : 18 in simplest form) and **0111** (3 : 12 as 1 : n): two bars of blocks, one per
  share, with the same block size on both. The pupil grows or shrinks the group size. Pip's line
  works out what the groups make ("Groups of 3: 12 is 4 groups and 18 is 6 groups, so 12 : 18 =
  4 : 6.") or which bar leaves blocks over. Only the grouping the question asks for is right:
  4 : 6 is an equal ratio but not the simplest form, so it gets the item's own hint.
- Groups are outlined and spaced; left-over blocks are dashed and hatched. The shares keep AP4's
  hatched and dotted patterns and labels, so nothing relies on colour alone.

| Puzzle                    | Light                                                                                                          | Dark                                           |
| ------------------------- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------- |
| 0110                      | [Solved](r4-light-1-parts-solved.png)                                                                          |                                                |
| 0101                      | [Start](r4-light-2-start.png) · [Blocks left over](r4-light-2-left-over.png) · [Solved](r4-light-2-solved.png) | [Not the simplest](r4-dark-2-not-simplest.png) |
| 0111                      |                                                                                                                | [Solved](r4-dark-3-solved.png)                 |
| 0101 at 320 px, 200% text | [Light](r4-light-320-200.png)                                                                                  |                                                |

## Regenerate

```sh
pnpm --filter @revisionden/web build
pnpm --filter @revisionden/e2e exec playwright test bar-model.spec.ts --project phone
```

Capture with the same stub and `vite preview`, device scale factor 1, `colorScheme` light or dark
and `page.screenshot({ scale: 'css' })`; for `320-200` use a 320 × 844 viewport with
`document.documentElement.style.fontSize = '200%'` and `fullPage: true`. Keep only this subset, as
indexed 128-colour PNGs.
