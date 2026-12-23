# AP10 · Curve reader: graphs (A12)

AP10 adds a curve reader to the line plotter. The built web app ran in headless Chromium against
a stubbed lesson response (the three items' own hints, no student data), with reduced motion and
Doodle Diary. Captures are 1× at 390 × 844 unless stated, indexed to 128 colours.

- **0109** (y = x³ at x = −2): slide the marker to x = −2, then follow the dashed guide across
  and set the reading on the y-axis (the diamond). Pip says only "x = −2" and the reading the
  pupil sets; a screen reader also hears "8 lines below the x-axis", never the value.
- **0104** (which graph passes through (0, 1)): show the four graphs in any order, slide to
  x = 0, and pick one. At x = 0, y = 1/x has no point, and Pip says so plainly.
- **0106** (y = sin x at 270°): degrees on x, y from −1.5 to 1.5 so the peak and trough show.
  Solved with the pupil's reading alone; the item has no explanation.
- Gridlines on every whole number (every 0.5 for sine), every second one numbered; numbers sit
  outside the plotting area. Stopping at the wrong x is not a miss.

| Puzzle                    | Light                                                               | Dark                            |
| ------------------------- | ------------------------------------------------------------------- | ------------------------------- |
| 0109                      | [Slide](a12-light-1-slide.png) · [Reading](a12-light-1-reading.png) |                                 |
| 0104                      | [1/x at 0](a12-light-2-no-point.png)                                | [Solved](a12-dark-2-solved.png) |
| 0106                      | [At 270°](a12-light-3-sine.png)                                     | [Solved](a12-dark-3-solved.png) |
| 0109 at 320 px, 200% text | [Light](a12-light-320-200.png)                                      |                                 |

## Regenerate

```sh
pnpm --filter @revisionden/web build
pnpm --filter @revisionden/e2e exec playwright test line-plotter.spec.ts --project phone
```

Capture with the same stub and `vite preview`, device scale factor 1, `colorScheme` light or dark
and `page.screenshot({ scale: 'css' })`; for `320-200` use a 320 × 844 viewport with
`document.documentElement.style.fontSize = '200%'` and `fullPage: true`. Keep only this subset, as
indexed 128-colour PNGs.
