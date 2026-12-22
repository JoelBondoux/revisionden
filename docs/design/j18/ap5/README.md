# AP5 · Line plotter: coordinates (A8)

The built web app ran in headless Chromium against a stubbed lesson response (the three A8
items' own hints, no student data), with reduced motion and Doodle Diary. Captures are 1× at
390 × 844 unless stated, indexed to 128 colours.

A point is dragged or tapped onto a −5 to 5 grid (it snaps to the nearest corner), or moved
one square at a time with the Left, Up, Down and Right buttons or the arrow keys on the grid.
The status line says where it is in words. Grid lines are an opaque mix of the text and card
colours, at least 3:1 against the card in all ten looks, light and dark (checked by
`e2e/tests/line-plotter.spec.ts`), as are the axes and the point. Given points are diamonds labelled as the prompt
gives them. A solved puzzle shows the item's own explanation.

| Puzzle                                     | Light                                                       | Dark                        |
| ------------------------------------------ | ----------------------------------------------------------- | --------------------------- |
| 1 · 0101 (3 left, 2 below)                 | [Start](light-1-start.png) · [Try again](light-1-retry.png) |                             |
| 2 · 0106 (from (−4, −1), 6 right and 5 up) | [Start](light-2-start.png)                                  | [Solved](dark-2-solved.png) |
| 3 · 0103 (fourth corner)                   | [Start](light-3-start.png)                                  | [Solved](dark-3-solved.png) |
| 320 px at 200% text                        | [Light](light-320-200.png)                                  |                             |

## Regenerate

```sh
pnpm --filter @revisionden/web build
pnpm --filter @revisionden/e2e exec playwright test line-plotter.spec.ts --project phone
```

Capture with the same stub and `vite preview`, device scale factor 1, `colorScheme` light or
dark and `page.screenshot({ scale: 'css' })`; for `320-200` use a 320 × 844 viewport with
`document.documentElement.style.fontSize = '200%'` and `fullPage: true`. Export to a temporary
directory and keep only this subset as indexed 128-colour PNGs.
