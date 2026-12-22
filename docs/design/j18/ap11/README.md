# AP11 · Move cards: forming equations (A21) and changing the subject (A5)

Move cards are the balance puzzle's written form (PUZZLE-TYPES.md, type 1: "the lesson moves
from the scale to move cards"), for equations a scale cannot hold: subtraction, fractions and a
letter on both sides. The built web app ran in headless Chromium against a stubbed lesson
response (each topic's three items' own hints, no student data), with reduced motion and Doodle
Diary. Captures are 1× at 390 × 844 unless stated, indexed to 128 colours.

- **A21** (0112, 0101, 0103): first build the left side from the words with cards (the wrong
  cards make the item's own wrong options, such as 5n = 12), then, where the item solves it,
  use cards on the whole line until it reads the item's answer. Each line on the way is one the
  item writes in its steps.
- **A5** (0109, 0110, 0102): cards work on the whole line until it reads x = …, the item's answer.

Each move is described plainly ("Both sides divided by 3."), never what it gives. A solved puzzle
shows the item's explanation (or its steps, where it has no explanation).

| Topic                   | Light                                                                  | Dark                                                              |
| ----------------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------- |
| A21                     | [Wrong form](a21-light-1-wrong.png) · [Formed](a21-light-2-formed.png) | [Puzzle 3 solved](a21-dark-3-solved.png)                          |
| A5                      | [Puzzle 1 start](a5-light-1-start.png)                                 | [Divided](a5-dark-3-divided.png) · [Solved](a5-dark-3-solved.png) |
| A5 at 320 px, 200% text | [Light](a5-light-320-200.png)                                          |                                                                   |

## Regenerate

```sh
pnpm --filter @revisionden/web build
pnpm --filter @revisionden/e2e exec playwright test move-cards.spec.ts --project phone
```

Capture with the same stub and `vite preview`, device scale factor 1, `colorScheme` light or
dark and `page.screenshot({ scale: 'css' })`; for `320-200` use a 320 × 844 viewport with
`document.documentElement.style.fontSize = '200%'` and `fullPage: true`. Keep only this subset,
as indexed 128-colour PNGs.
