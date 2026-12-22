# AP3 · Factorising quadratics

The built web app ran in headless Chromium against the stubbed lesson response in
`e2e/tests/factor-grid.spec.ts` (synthetic items, no student data), with reduced motion and
Doodle Diary. Captures are 1× at 390 × 844 unless stated, indexed to 128 colours. Tap a product
to see the row and column that make it. **Combine** shows how the two x terms add. The target
stays above the grid throughout. Each hint is the source item's own hint.

| Puzzle                      | Start (light)              | Solved (dark)               |
| --------------------------- | -------------------------- | --------------------------- |
| 1 · Find the pair · 0105    | [Start](light-1-start.png) | [Solved](dark-1-solved.png) |
| 2 · Swap the numbers · 0107 | [Start](light-2-start.png) | [Solved](dark-2-solved.png) |
| 3 · Choose the signs · 0106 | [Start](light-3-start.png) | [Solved](dark-3-solved.png) |
| 320 px at 200% text         | [Light](light-320-200.png) |                             |

## Regenerate

```sh
pnpm --filter @revisionden/web build
pnpm --filter @revisionden/e2e exec playwright test factor-grid.spec.ts --project phone
```

For new captures use the same stub and `vite preview`, a 390 × 844 viewport with device scale
factor 1, `colorScheme` light or dark, and `page.screenshot({ scale: 'css' })`. For `320-200` use
a 320 × 844 viewport with `document.documentElement.style.fontSize = '200%'` and `fullPage: true`.
Export to a temporary directory and keep only this subset, as an indexed 128-colour PNG. The
earlier 22 captures can be recovered from commit `ac5e58cf` under `docs/design/j18/ap3/`.
