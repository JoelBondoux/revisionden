# AP14 · Transformations on the grid (G7, G8)

AP14 adds transformations to the line plotter's point puzzle. The built web app ran in headless
Chromium against a stubbed lesson response (the six items' own hints, no student data), with
reduced motion and Doodle Diary. Captures are 1× at 390 × 844 unless stated, indexed to 128
colours.

- The point the question moves starts on its labelled **Start** mark (a diamond, not a colour),
  under the pupil's round point, and the pupil moves it to the image by drag, buttons or arrow
  keys. Nothing shows the image, a turn or a halfway point.
- **G7** 0101 (reflect (3, 5) in the x-axis), 0104 (rotate (5, 2) 90° clockwise about the origin)
  and 0108 (enlarge (2, 1) by −2, centre (0, 0)). A turn or enlargement about the origin draws the
  **Centre** (a ring with a cross).
- **G8** 0101 (two reflections), 0103 (three translations) and 0105 (reflect in y = x, then a
  half turn): the mirror line y = x is drawn dashed and labelled. Only the final position is
  judged; a point left where the item's explanation says the first move ends is told only where
  it is, then the hint.

| Puzzle                       | Light                                                                   | Dark                           |
| ---------------------------- | ----------------------------------------------------------------------- | ------------------------------ |
| G7 0101, 0104                | [0101 start](g7-light-1-start.png) · [0104 start](g7-light-2-start.png) |                                |
| G7 0108                      |                                                                         | [Solved](g7-dark-3-solved.png) |
| G8 0101 at its middle        | [Your point is at (2, −3)](g8-light-1-middle.png)                       |                                |
| G8 0105                      | [Start, y = x and the centre](g8-light-3-start.png)                     | [Solved](g8-dark-3-solved.png) |
| G7 0104 at 320 px, 200% text | [Light](g7-light-320-200.png)                                           |                                |

## Regenerate

```sh
pnpm --filter @revisionden/web build
pnpm --filter @revisionden/e2e exec playwright test line-plotter.spec.ts --project phone
```

Capture with the same stub and `vite preview`, device scale factor 1, `colorScheme` light or dark
and `page.screenshot({ scale: 'css' })`; for `320-200` use a 320 × 844 viewport with
`document.documentElement.style.fontSize = '200%'` and `fullPage: true`. Keep only this subset, as
indexed 128-colour PNGs.
