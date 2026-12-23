# AP7 · Bar model: fractions in a ratio (N11) and fractions of an amount (N12)

AP7 reuses the AP4 bar model. The built web app ran in headless Chromium against a stubbed lesson
response (each topic's three items' own hints, no student data), with reduced motion and Doodle
Diary. Captures are 1× at 390 × 844 unless stated, indexed to 128 colours.

- **N12** (0008 1/4 of 36, 0001 3/8 of 96, 0007 25% of 80): split the bar, value one part, pick
  the share, as in AP4. For 25% the item's own hint says it is a quarter.
- **N11** (0007 1 : 3 and 0001 3 : 5, as fractions of the whole; 0005 3/7 mints with 24
  toffees): fraction questions have no value stage, so the bar shows no part values and no size
  for the whole, and the shares read as fractions of the pupil's own split. In 0005 the whole is
  unknown ("?") and the toffees' share carries its 24.
- Any split the question can use is right (correct maths is always accepted): a whole number of
  the item's parts each, with whole parts. Splitting 1 : 3 into eight gives 2/8, which is
  accepted. This applies to AP4's R5 puzzles too.

| Topic                    | Light                                                                             | Dark                                     |
| ------------------------ | --------------------------------------------------------------------------------- | ---------------------------------------- |
| N12                      | [Puzzle 1 start](n12-light-1-start.png) · [One part](n12-light-2-value.png)       | [Puzzle 3 solved](n12-dark-3-solved.png) |
| N11                      | [Finer split](n11-light-1-finer-split.png) · [Known share](n11-light-3-known.png) | [Puzzle 2 solved](n11-dark-2-solved.png) |
| N11 at 320 px, 200% text | [Light](n11-light-320-200.png)                                                    |                                          |

## Regenerate

```sh
pnpm --filter @revisionden/web build
pnpm --filter @revisionden/e2e exec playwright test bar-model.spec.ts --project phone
```

Capture with the same stub and `vite preview`, device scale factor 1, `colorScheme` light or dark
and `page.screenshot({ scale: 'css' })`; for `320-200` use a 320 × 844 viewport with
`document.documentElement.style.fontSize = '200%'` and `fullPage: true`. Keep only this subset, as
indexed 128-colour PNGs.
