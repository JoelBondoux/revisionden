# AP9 · Line plotter: straight lines (A9) and lines from equations (A10)

AP9 adds straight lines to the AP5 line plotter. The built web app ran in headless Chromium
against a stubbed lesson response (each topic's three items' own hints, no student data), with
reduced motion and Doodle Diary. Captures are 1× at 390 × 844 unless stated, indexed to 128
colours.

- **A9** (0104 gradient −3 through (2, 1); 0109 parallel to y = 5x + 2 through (0, −3); 0111 the
  y-intercept of y = 7x − 4): the pupil places one point beside the given one, or two points, and
  the line through them is drawn. Pip says where the point is and the step between the points
  ("Across 1, up 4."), never right or wrong before Check. 0109 also draws the item's own line,
  dashed.
- **A10** (0101 2y = 6x + 8; 0103 4y − 2x = 12; 0110 x + 2y = 10): two points, each put into the
  item's own equation as it moves ("Second point (0, 3): 2 × 3 = 6 and 6 × 0 + 8 = 8, so it does
  not fit.").
- Any two different grid points on the item's line are right. Solved: the pupil's two points and
  step, then the item's explanation after "Another way:".
- The point being moved has the heavier ring and its button is pressed; the pupil's line is solid,
  a given line dashed. At 320 px with 200% text the buttons wrap onto whole words.

| Topic                    | Light                                                                       | Dark                                 |
| ------------------------ | --------------------------------------------------------------------------- | ------------------------------------ |
| A9                       | [0104 step](a9-light-1-step.png) · [0109 given line](a9-light-2-given.png)  | [0111 solved](a9-dark-3-solved.png)  |
| A10                      | [0101 fits](a10-light-1-fits.png) · [0101 not yet](a10-light-1-not-yet.png) | [0110 solved](a10-dark-3-solved.png) |
| A10 at 320 px, 200% text | [Light](a10-light-320-200.png)                                              |                                      |

## Regenerate

```sh
pnpm --filter @revisionden/web build
pnpm --filter @revisionden/e2e exec playwright test line-plotter.spec.ts --project phone
```

Capture with the same stub and `vite preview`, device scale factor 1, `colorScheme` light or dark
and `page.screenshot({ scale: 'css' })`; for `320-200` use a 320 × 844 viewport with
`document.documentElement.style.fontSize = '200%'` and `fullPage: true`. Keep only this subset, as
indexed 128-colour PNGs.
