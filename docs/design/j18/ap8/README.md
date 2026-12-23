# AP8 · Percentage bar: percentage change (R9)

AP8 adds a percentage bar to the bar-model family. The built web app ran in headless Chromium
against a stubbed lesson response (the three items' own hints, no student data), with reduced
motion and Doodle Diary. Captures are 1× at 390 × 844 unless stated, indexed to 128 colours.

- **0102** (£45 reduced by 20%): split the 100% bar, value one part ("5 × £9 = £45"), shrink the
  bar ("4 parts: 80% = £36").
- **0106** (20 cm to 27 cm): ten parts are fair but cannot show a 7 cm rise, so Pip says so without
  counting a miss. In twenty parts, grow the bar past "Where it started". The live line shows
  amounts only ("27 parts = 27 cm"), never the percentage asked for.
- **0108** (£68 after a 15% reduction): the original is "?", so the pupil first shrinks the bar to
  "17 parts: 85%", then values a part from £68. Nothing gives away £80 before it is built.
- Parts taken away are empty with a dashed outline; parts past the start take the second share's
  colour with a heavy edge;
  "Where it started" marks 100%. Nothing relies on colour alone.

| Puzzle                    | Light                                                                              | Dark                                     |
| ------------------------- | ---------------------------------------------------------------------------------- | ---------------------------------------- |
| 0102                      | [One part](r9-light-1-value.png) · [Solved](r9-light-1-solved.png)                 |                                          |
| 0106                      | [Ten parts: split again](r9-light-2-not-whole.png) · [Grown](r9-light-2-grown.png) | [Solved](r9-dark-2-solved.png)           |
| 0108                      |                                                                                    | [The change first](r9-dark-3-change.png) |
| 0106 at 320 px, 200% text | [Light](r9-light-320-200.png)                                                      |                                          |

## Regenerate

```sh
pnpm --filter @revisionden/web build
pnpm --filter @revisionden/e2e exec playwright test bar-model.spec.ts --project phone
```

Capture with the same stub and `vite preview`, device scale factor 1, `colorScheme` light or dark
and `page.screenshot({ scale: 'css' })`; for `320-200` use a 320 × 844 viewport with
`document.documentElement.style.fontSize = '200%'` and `fullPage: true`. Keep only this subset, as
indexed 128-colour PNGs.
