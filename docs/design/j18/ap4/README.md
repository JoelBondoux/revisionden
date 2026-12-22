# AP4 · Bar model: sharing in a ratio (R5)

The built web app ran in headless Chromium against a stubbed lesson response (the three R5
items' own hints, no student data), with reduced motion and Doodle Diary. Captures are 1× at
390 × 844 unless stated, indexed to 128 colours.

Each puzzle has three stages: split the bar into parts, choose what one part is worth (the bar
works out what the parts come to, for example "5 × 3 = 15"), then tap the share the question
asks for. The first share is hatched and the second dotted, each with a label, so neither is
shown by colour alone. A solved puzzle shows the item's own explanation.

| Puzzle                        | Light                                                      | Dark                                                       |
| ----------------------------- | ---------------------------------------------------------- | ---------------------------------------------------------- |
| 1 · 0111 (20 in 1 : 4)        | [Start](light-1-start.png) · [One part](light-1-value.png) | [Split](dark-1-split.png)                                  |
| 2 · 0112 (30 in 1 : 2)        | [Pick the share](light-2-pick.png)                         |                                                            |
| 3 · 0101 (£60 in 2 : 3)       |                                                            | [One part](dark-3-value.png) · [Solved](dark-3-solved.png) |
| 320 px at 200% text (stage 2) | [Light](light-320-200.png)                                 |                                                            |

## Regenerate

```sh
pnpm --filter @revisionden/web build
pnpm --filter @revisionden/e2e exec playwright test bar-model.spec.ts --project phone
```

Capture with the same stub and `vite preview`, device scale factor 1, `colorScheme` light or
dark and `page.screenshot({ scale: 'css' })`; for `320-200` use a 320 × 844 viewport with
`document.documentElement.style.fontSize = '200%'` and `fullPage: true`. Export to a temporary
directory and keep only this subset as indexed 128-colour PNGs.
