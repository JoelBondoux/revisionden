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

## 1. One full lesson: Linear equations (A17), v2

[lesson.html](lesson.html). A17 is a live GCSE Higher Algebra topic. The puzzle is a balance scale:
cubes are numbers, and a sack with an "x" tag hides x cubes.

**v2, after the owner's notes** ("sterile in both language and interest; animation and graphics
need significant work"). The maths and the four items are the same. What changed:

- **A real object.** The scale stands on a workbench in front of a pegboard wall, with Pip on a
  shelf and an "x = ?" note pinned up. The beam is brass, with a needle and a dial. The pans hang on
  strings. Cubes are shaded blocks; bags are tied sacks with a luggage tag. Everything is drawn here,
  in the doodle style.
- **Weight and physics.** A small spring simulation drives the beam. It swings, overshoots a
  little and settles. The pans sway on their strings. The tilt follows the real weights: a bag weighs
  6 cubes, because x = 6 in all three puzzle items.
- **Every move is visible.** Cubes lift off and arc onto the table. "Split into groups" moves the
  cubes into groups, with dashed lines between them. "Keep one group" sends the other groups off in
  pairs, so the scale stays level. A wrong move makes the scale lurch with a "clonk!", and the cubes
  hop. Then it puts itself back.
- **Pip reacts** (same Pip, only the eyes change): he tilts his head to follow the beam, winces at a
  tip and cheers, with a little hop, when it settles level.
- **Drag it yourself.** Cubes and bags can be dragged off a pan, onto the table or onto the other
  pan. The scale answers each drop. Take a cube off one side and it leans; take one off the other and
  it settles. The buttons and the slider are still there, for keyboard and screen-reader users.
- **The "it clicks" moment.** On the check screen the pupil opens the bag. The tag flips to 6, the
  sack opens, and six cubes tumble out onto the pan. The scale stays level, an "It clicks!" stamp
  lands and stars burst.
- **Language.** Pip talks in a speech bubble, like a tutor, with a little tension and payoff: "Can
  you get one bag on its own, and keep the scale level?", "Clonk! Lighter on the right, so the bags
  win.", "Exactly 6. Told you." UK English for ages 14 to 18. Wrong moves get a kind joke, never a
  telling-off. The equation above the scale updates with every move, and shows ≠ when the scale tips.

`lesson-animations.gif` is a recording of the key moves: the wrong move, splitting into groups,
keeping one group, dragging cubes, and opening the bag. `lesson-frames.png` shows six frames from
it.

| State           | What the pupil sees                                                                    | Screenshot                     |
| --------------- | -------------------------------------------------------------------------------------- | ------------------------------ |
| `intro`         | "What's in the bag?" The scale is level; poke it and it swings.                        | `lesson-intro-390.png`         |
| `p1`            | 3 bags and 18 cubes. "Can you get one bag on its own, and keep the scale level?"       | `lesson-p1-390.png`            |
| `p1-wrong`      | 3 cubes lifted off the right only: lurch, "clonk!", Pip winces, 3x ≠ 15.               | `lesson-p1-wrong-390.png`      |
| `p1-groups`     | Both sides split into 3 groups, with dashed lines between them.                        | `lesson-p1-groups-390.png`     |
| `p1-done`       | One bag balances 6 cubes. Stars, Pip cheers. "Check: 3 × 6 = 18."                      | `lesson-p1-done-390.png`       |
| `p2`            | 4x + 7 = 31. A slider takes cubes off both sides, or drag them.                        | `lesson-p2-390.png`            |
| `p2-lean`       | One cube dragged off the left: it leans, 4x + 6 ≠ 31. "Take the same off the right?"   | `lesson-p2-lean-390.png`       |
| `p2-hint`       | Hint, in Pip's bubble: "Undo the + 7 first, then divide by the number multiplying x."  | `lesson-p2-hint-390.png`       |
| `p2-wrong`      | The 7 swept off the left only, in the dark look. "Dropped like a stone."               | `lesson-p2-wrong-390-dark.png` |
| `p3-done`       | 7x − 4 = 3x + 20 without the scale. Each move is written under both sides.             | `lesson-p3-done-390.png`       |
| `click`         | "One bag, 6 cubes, perfectly level. Go on, open the bag."                              | `lesson-click-390.png`         |
| `click-open`    | Six cubes out of the bag, still level. "It clicks!", with 7 × 6 − 4 = 38 = 3 × 6 + 20. | `lesson-click-open-390.png`    |
| `handoff-wrong` | Normal question, Solve 2 − 3x = 11. A wrong answer gets the item's hint.               | `lesson-handoff-wrong-390.png` |
| `end`           | Lesson done. Three stars pop in.                                                       | `lesson-end-390.png`           |

Also `lesson-p2-320-2-light.png` (320 at 200% text). Other states: `handoff`, `handoff-right`,
`p1-hint`, `p2-cleared`, `p2-done`, `p3`.

**Results.** Every state at 390 × 844 is exactly one screen, with the main task and the primary
button in view. Nothing scrolls sideways at 390, at 320, or at 320 with 200% text; at the smaller
sizes the page grows downwards only. No button, slider or input is under 44 px.

Puzzles 1 and 2 were solved start to finish with the keyboard only (Tab, Enter and the arrow keys
on the slider), with reduced motion off and on, and nothing went wrong.

### Where the maths comes from

Every equation and answer is from an existing A17 item in the question bank:

| Step     | Item | Question         | Answer |
| -------- | ---- | ---------------- | ------ |
| Puzzle 1 | 0110 | 3x = 18          | x = 6  |
| Puzzle 2 | 0101 | 4x + 7 = 31      | x = 6  |
| Puzzle 3 | 0103 | 7x − 4 = 3x + 20 | x = 6  |
| Hand-off | 0105 | 2 − 3x = 11      | x = −3 |

The checks (3 × 6 = 18 from item 0110; 4 × 6 + 7 = 31; 7 × 6 − 4 = 38 and 3 × 6 + 20 = 38) are
plain arithmetic on the items' answers. Opening the bag to find 6 cubes shows the same answer, x = 6. The step-by-step moves are the standard inverse-operation steps for these items.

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

- **Keyboard and screen reader.** Every move is a real button or a native range slider; dragging
  is an extra, never the only way. The scene has a text description that updates after each move
  (for example "Balance scale. Left pan: 3 bags. Right pan: 15 cubes. Tipped, heavier on the
  left."), and Pip's bubble is a status message, so each result is read out.
- **Targets** are at least 44 × 44 px. **Focus** shows the standard two-ring outline and moves to the
  next button when the moves change.
- **Reduced motion.** With reduced motion on, the beam goes straight to its new angle with no
  swing, items move at once, and the stamp, stars and slide-ins appear without movement.
- **No colour-only signals.** Pip's bubble says what happened in words, the equation shows ≠ when
  the scale tips, and the scene description says "Tipped" or "Level".
- **No tracking of puzzle moves.** Only the lesson's normal question answers count towards
  mastery, the same as today. Puzzle moves are not stored or sent anywhere.

## Open questions for the owner

1. Is a balance scale the right first puzzle type, and A17 the right first topic?
2. Should the hands-on start be skippable for pupils who already know the topic?
3. Is a Puzzle of the day on Home worth the last bit of spare room?
