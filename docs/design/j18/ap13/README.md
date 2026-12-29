# AP13 · Angle turner: angles (G3)

AP13 adds an angle turner to the line-plotter family. The built web app ran in headless Chromium
against a stubbed lesson response (the three items' own hints, no student data), with reduced
motion and Doodle Diary. Captures are 1× at 390 × 844 unless stated, indexed to 128 colours.

- Each diagram is drawn to scale from the item's numbers. The pupil turns one arm (thick, with a
  round handle) to set x in whole degrees, by drag, Back and On buttons, or arrow and page keys.
  Nothing snaps or changes when the arm meets a line.
- **0101** (128° and x on a straight line) and **0102** (95°, 110°, 70° and x around a point):
  Pip shows x and the total of what is on screen, never a target.
- **0103** (47°, find the vertically opposite angle): Pip shows x only.
- x starts well away from the answer; labels sit off the arms, further out for small angles.

| Puzzle                    | Light                                                     | Dark                           |
| ------------------------- | --------------------------------------------------------- | ------------------------------ |
| 0101                      | [Start](g3-light-1-start.png) · [Set](g3-light-1-set.png) |                                |
| 0103                      | [Start](g3-light-2-start.png)                             | [Solved](g3-dark-2-solved.png) |
| 0102                      | [Start](g3-light-3-start.png)                             | [Solved](g3-dark-3-solved.png) |
| 0101 at 320 px, 200% text | [Light, a small x](g3-light-320-200.png)                  |                                |

## Regenerate

```sh
pnpm --filter @revisionden/web build
pnpm --filter @revisionden/e2e exec playwright test line-plotter.spec.ts --project phone
```

Capture with the same stub and `vite preview`, device scale factor 1, `colorScheme` light or dark
and `page.screenshot({ scale: 'css' })`; for `320-200` use a 320 × 844 viewport with
`document.documentElement.style.fontSize = '200%'` and `fullPage: true`. Keep only this subset, as
indexed 128-colour PNGs.
