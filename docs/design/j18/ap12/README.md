# AP12 · Place-value slider: multiplying decimals (N2)

AP12 adds a place-value slider to the number-line family. The built web app ran in headless
Chromium against a stubbed lesson response (the three items' own hints, no student data), with
reduced motion and Doodle Diary. Captures are 1× at 390 × 844 unless stated, indexed to 128
colours.

- Seven fixed columns (Th H T O t h th; full names for screen readers), the point always after
  the ones. The item's whole-number calculation shows above the columns.
- **0013** (0.3 × 0.2, from 3 × 2 = 6): the 6 slides two columns right; the ones and tenths
  show placed zeros, dashed and lighter than the product's own digits.
- **0009** (3.7 × 0.64, told 37 × 64 = 2368) and **0010** (0.23 × 4.5, told 23 × 45 = 1035):
  the product slides three columns right and stops at the last column, so no digit is dropped.
- Pip shows only the number made ("Your number: 10.35"). Solved: "You moved the digits 3 places
  right: 2.368." then the item's explanation after "Another way:".

| Puzzle                    | Light                                                                | Dark                           |
| ------------------------- | -------------------------------------------------------------------- | ------------------------------ |
| 0013                      | [Start](n2-light-1-start.png) · [Placed zeros](n2-light-1-zeros.png) |                                |
| 0009                      | [Start](n2-light-2-start.png)                                        | [Solved](n2-dark-2-solved.png) |
| 0010                      | [Two columns along](n2-light-3-two.png)                              | [Solved](n2-dark-3-solved.png) |
| 0013 at 320 px, 200% text | [Light](n2-light-320-200.png)                                        |                                |

## Regenerate

```sh
pnpm --filter @revisionden/web build
pnpm --filter @revisionden/e2e exec playwright test number-line.spec.ts --project phone
```

Capture with the same stub and `vite preview`, device scale factor 1, `colorScheme` light or dark
and `page.screenshot({ scale: 'css' })`; for `320-200` use a 320 × 844 viewport with
`document.documentElement.style.fontSize = '200%'` and `fullPage: true`. Keep only this subset, as
indexed 128-colour PNGs.
