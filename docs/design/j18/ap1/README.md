# AP1 review

The web app ran in headless Chromium against a stubbed lesson response with reduced motion.
The API selection and source checks run separately. AP1b keeps the two contact sheets, the enlarged
text pair, and each puzzle's light starting view and dark solved view. They are 1× captures
(390 × 844 except where stated), indexed to at most 128 colours.

| View                   | Start (light)                 | Solved (dark)                |
| ---------------------- | ----------------------------- | ---------------------------- |
| Puzzle 1: split        | [Start](light-01-start.png)   | [Solved](dark-05-solved.png) |
| Puzzle 2: remove/split | [Start](light-06-start.png)   | [Solved](dark-11-solved.png) |
| Puzzle 3: written      | [Start](light-12-written.png) | [Solved](dark-17-divide.png) |
| 320 px at 200% text    | [Light](light-320-200.png)    | [Dark](dark-320-200.png)     |
| Puzzle 2 in ten looks  | [Light](light-contact.png)    | [Dark](dark-contact.png)     |

## Regenerate the full set

Build the web app and run the keyboard, drag and motion browser checks from
`e2e/tests/balance-lesson.spec.ts` (synthetic lesson items, no real student/account data):

```sh
pnpm --filter @revisionden/web build --mode development
pnpm --filter @revisionden/e2e exec playwright test balance-lesson.spec.ts --project phone
```

For new captures, use the same stubbed lesson response and local preview as that spec. In
Chromium use a 390 × 844 viewport, device scale factor 1, Doodle Diary and reduced motion.
Repeat in light and dark. Capture each state in this order with `page.screenshot({ scale: 'css' })`:

- `00-intro`, `01-start`, `02-hint`, `03-tip` (wrong lift), `04-groups`, `05-solved`.
- `06-start`, `07-hint`, `08-lean` (drag one cube), restore, `08-tip` (wrong sweep), restore,
  `09-slider-1` to `09-slider-7`, `10-groups`, `11-solved`.
- `12-written`, `13-guide` (premature add), `14-subtract`, `15-guide` (premature divide),
  `16-add`, `17-divide`, `18-check`, `19-open`, `20-handoff`.
- For `320-200`, use a 320 × 844 viewport and `document.documentElement.style.fontSize = '200%'`;
  capture puzzle 2 with `fullPage: true`.
- For `contact`, set each of the ten look IDs from `EFFECT_STYLE_IDS` on
  `document.documentElement.dataset.effectStyle` while on puzzle 2, then capture each look.
  Tile the ten images in five columns and two rows, with their names.

Export the captures to a temporary directory, not the repository. Use an indexed PNG export
with 128 colours (for example Pillow: `Image.open(path).convert('RGB').quantize(colors=128).save(path)`),
keeping the original pixel dimensions. Only the review subset above belongs in the repository.

The untouched original 60 captures can also be recovered from the merged AP1 commit
`330b517c511e1d0b5f9f625b02e71c81d10aa2fe` under `docs/design/j18/ap1/` without rerunning a browser.
