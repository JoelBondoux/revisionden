# J18: interactive-first lessons (mockups only)

The lead's brief: when a pupil opens a topic on the map, they get 2 or 3 short puzzle steps that
teach the idea by doing, then the normal practice questions. There is no separate Games tab. The W8
area-model pilot (A4) is the existing example, and these mockups build on it. This is design only:
no app code has changed.

Open [index.html](index.html) in a browser to click through. Each page also takes `?s=<state>` to
jump to a state, and `&theme=dark` for the dark look.

## How they were made

- Plain HTML, CSS and a little script in this folder. Doodle Diary look (the default skin), with
  the self-hosted Patrick Hand font (SIL OFL, licence in `fonts/OFL.txt`). Pip is the existing fox,
  unchanged. All art is original; no other product's layout, characters, art or wording is used.
- Playwright, Chromium. "390" is 390 × 844. "320" is 320 × 568 (the smallest phone we support).
  "200%" is text at 200%. Images are at 1× and reduced to 128 colours.
- Every state was checked for: page height, sideways scroll, and buttons, links or inputs smaller
  than 44 × 44 px.

## 1. One full lesson: Linear equations (A17)

[lesson.html](lesson.html). A17 is a live GCSE Higher Algebra topic. The puzzle type is a balance
scale (cubes for numbers, bags for x).

| State      | What the pupil sees                                                                                 | Screenshot                     |
| ---------- | --------------------------------------------------------------------------------------------------- | ------------------------------ |
| `intro`    | Pip, a level scale and one line: an equation is a balance. Three short puzzles, then the questions. | `lesson-intro-390.png`         |
| `p1`       | 3x = 18 on the scale. Two moves to choose from.                                                     | `lesson-p1-390.png`            |
| `p1-wrong` | Wrong move: cubes off one side only. The scale tips, a note says why, the move undoes itself.       | `lesson-p1-wrong-390.png`      |
| `p2`       | 4x + 7 = 31. A slider takes cubes off both sides, then split into 4 groups.                         | `lesson-p2-390.png`            |
| `p2-hint`  | Hint: undo the + 7 first, then divide by the number multiplying x.                                  | `lesson-p2-hint-390.png`       |
| `p2-wrong` | Wrong move in the dark look: the 7 taken off the left only, the scale tips right.                   | `lesson-p2-wrong-390-dark.png` |
| `p3`       | 7x − 4 = 3x + 20. Move cards; out-of-order moves get a gentle "first, ..." note.                    | `lesson-p3-390.png`            |
| `click`    | "It clicks!": x = 6, checked on both sides (7 × 6 − 4 = 38 and 3 × 6 + 20 = 38).                    | `lesson-click-390.png`         |
| `handoff`  | Normal question, typed answer: Solve 2 − 3x = 11. Wrong answer gets the item's hint.                | `lesson-handoff-390.png`       |
| `end`      | Lesson done, stars, XP, "Hands-on start done: balancing equations."                                 | `lesson-end-390.png`           |

Also `lesson-p2-320-2-light.png` (320 at 200% text).

**Results.** Every state at 390 × 844 is exactly one screen (scroll height 844), with the main
task and the primary button in view. Nothing scrolls sideways at 390, at 320, or at 320 with 200%
text; at the smaller sizes the page grows downwards only. No target is under 44 px.

### Where the maths comes from

Every equation and answer is from an existing A17 item in the question bank:

| Step     | Item | Question         | Answer |
| -------- | ---- | ---------------- | ------ |
| Puzzle 1 | 0110 | 3x = 18          | x = 6  |
| Puzzle 2 | 0101 | 4x + 7 = 31      | x = 6  |
| Puzzle 3 | 0103 | 7x − 4 = 3x + 20 | x = 6  |
| Hand-off | 0105 | 2 − 3x = 11      | x = −3 |

The check on the "click" screen (7 × 6 − 4 = 38, 3 × 6 + 20 = 38) is plain arithmetic from item
0103's answer. The step-by-step moves are the standard inverse-operation steps for these items.

**Status of these items.** Like every GCSE Maths item today, they are `draft`: they pass every
automated check (schema, maths engine, blind answer, adversarial review, grounded writing, quote
check) but are not yet signed off by the owner. They are served on dev and staging as drafts. A
real build would use only owner-verified items.

**Placeholders.** "+25 XP" and "5 of 5 right" on the end screen are made-up numbers for the
mockup, not a decided XP rule.

## 2. How the map shows a hands-on start

[map.html](map.html), screenshots `map-390.png`, `map-390-dark.png`, `map-320-2-light.png`.

- A puzzle-piece badge on the node's shoulder, plus a "hands-on start" line under the topic name.
  It is a shape and a word, not a colour, so it works in every look and for colour-blind pupils.
- A one-line legend at the top: "starts with a hands-on puzzle".
- The node's accessible name ends "starts with a hands-on puzzle".
- Linear equations links to the lesson. The badge on Quadratic equations is illustrative only; it
  shows how a second topic would look. Mastery numbers on the map are made up.

The map fits one screen at 390 × 844 and does not scroll sideways at 320 with 200% text.

## 3. "Puzzle of the day" tile on Home

Screenshots `home-potd-390-100-light.png`, `home-potd-390-100-dark.png`,
`home-potd-320-100-light.png`, `home-potd-390-200-light.png`.

These were taken on the real app (dev build, mock API, made-up demo pupil), with a 56 px tile added
under the Up next card by a throwaway script. The tile reads "Puzzle of the day: Balance 4x + 7 = 31
· about 2 min" (item 0101; the time is a guess). It would open one puzzle step from a topic the
pupil has started.

| Size           | Without tile          | With tile             | One screen?                                  |
| -------------- | --------------------- | --------------------- | -------------------------------------------- |
| 390 × 844      | content ends at 671px | content ends at 739px | Yes. Tab bar starts at 778px, 39px to spare. |
| 320 × 568      | 816px tall            | 900px tall            | No (it did not before either); down only.    |
| 390, 200% text | 1197px tall           | 1377px tall           | No (it did not before either); down only.    |

Nothing scrolls sideways at any size. At 390 × 844 the tile fits, but it uses most of the spare
room; anything else added to Home after it would push Home past one screen.

## 4. Reusable puzzle types

[PUZZLE-TYPES.md](PUZZLE-TYPES.md): six puzzle types (balance scale, number line slider, area
model, bar model, line plotter, angle turner), the GCSE Maths topics each fits, and the rules every
puzzle follows.

## Accessibility and privacy

- **Keyboard and screen reader.** Every move is a real button or a native range slider. The scale
  has a text description that updates after each move (for example "Level: 3 bags balance 18
  cubes."), and the result of each move is announced through a status message.
- **Targets** are at least 44 × 44 px. **Focus** shows the standard two-ring outline.
- **Reduced motion.** With reduced motion on, the scale changes position without the tilt
  animation.
- **No colour-only signals.** Wrong, hint and correct notes say which they are in words, and the
  scale's tilt is also said in words ("It tipped.").
- **No tracking of puzzle moves.** Only the lesson's normal question answers count towards
  mastery, the same as today. Puzzle moves are not stored or sent anywhere.

## Open questions for the owner

1. Is a balance scale the right first puzzle type, and A17 the right first topic?
2. Should the hands-on start be skippable for pupils who already know the topic?
3. Is a Puzzle of the day on Home worth the last bit of spare room?
