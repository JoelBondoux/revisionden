# AP6 · Number line: bounds (N16) and error intervals (N15)

AP6 reuses the AP2 number line. The built web app ran in headless Chromium against a stubbed
lesson response (each topic's three items' own hints, no student data), with reduced motion and
Doodle Diary. Captures are 1× at 390 × 844 unless stated, indexed to 128 colours.

- **N16 bounds** (0007, 0008, 0009): the rounded value is marked, and the pupil slides the
  marker to the bound the item asks for. Hundredths get their own scale.
- **N15 error intervals** (0004, 0006, 0005): a two-ended answer. The pupil sets the lower and
  upper ends with labelled sliders and chooses ≤ or < for each end; the line draws a filled or
  hollow dot at each end and the span between, and the line under it reads the interval in the
  item's own notation (for example "8.35 ≤ l < 8.45"). No text explains the dots. The ends
  cannot cross, and at 320 px with 200% text each slider moves onto its own row.

A solved puzzle shows the item's own explanation; every hint is the item's own hint.

| Topic                    | Light                                                                              | Dark                                                                                |
| ------------------------ | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| N16                      | [Puzzle 1 start](n16-light-1-start.png)                                            | [Puzzle 3 solved](n16-dark-3-solved.png)                                            |
| N15                      | [Puzzle 1 start](n15-light-1-start.png) · [Wrong symbols](n15-light-1-symbols.png) | [Puzzle 2 solved](n15-dark-2-solved.png) · [Puzzle 3 solved](n15-dark-3-solved.png) |
| N15 at 320 px, 200% text | [Light](n15-light-320-200.png)                                                     |                                                                                     |

## Regenerate

```sh
pnpm --filter @revisionden/web build
pnpm --filter @revisionden/e2e exec playwright test number-line.spec.ts --project phone
```

Capture with the same stub and `vite preview`, device scale factor 1, `colorScheme` light or
dark and `page.screenshot({ scale: 'css' })`; for `320-200` use a 320 × 844 viewport with
`document.documentElement.style.fontSize = '200%'` and `fullPage: true`. Keep only this subset,
as indexed 128-colour PNGs.
