# AP2 review · GCSE Maths Higher

The built app ran with a stubbed lesson response and real (draft) source items, at 390 × 844
with reduced motion and Doodle Diary, 1× and indexed to 128 colours. Each topic keeps its first
puzzle's light starting view and its third puzzle's dark solved view.

| Topic | Sources          | Start (light)                                   | Solved (dark)                                 |
| ----- | ---------------- | ----------------------------------------------- | --------------------------------------------- |
| N1    | 0009, 0010, 0011 | [Start](n1-390-1-start-light-doodle-diary.png)  | [Solved](n1-390-3-win-dark-doodle-diary.png)  |
| P3    | 0110, 0109, 0102 | [Start](p3-390-1-start-light-doodle-diary.png)  | [Solved](p3-390-3-win-dark-doodle-diary.png)  |
| A22   | 0110, 0101, 0102 | [Start](a22-390-1-start-light-doodle-diary.png) | [Solved](a22-390-3-win-dark-doodle-diary.png) |

[A22 puzzle 1 after a move, at 320 px with 200% text](a22-320-1-moved-light-doodle-diary.png).

## Regenerate

```sh
pnpm --filter @revisionden/web build
pnpm --filter @revisionden/e2e exec playwright test number-line.spec.ts --project phone
```

Capture with the same stub and `vite preview`, device scale factor 1 and
`page.screenshot({ scale: 'css' })`, in a temporary directory, and keep only this subset. The
earlier 45 captures (hints, wrong answers, the motion examples and Pixel Arcade) can be
recovered from commit `f8580627` under `docs/design/j18/ap2/`.
