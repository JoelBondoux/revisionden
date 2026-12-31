# J18: interactive-first lessons (mockups only)

The lead's brief: when a pupil opens a topic on the map, they get 2 or 3 short puzzle steps that
teach the idea by doing, then the normal practice questions. There is no separate Games tab. The W8
area-model pilot (A4) is the existing example, and these mockups build on it. This is design only:
no app code has changed.

> **Updated by PL17 (owner decision, 2026-12-31).** There is still no Games tab, but there is now a
> page of puzzles to choose from, opened by "Play a puzzle" on Home. The rules are in
> `docs/PRODUCT_RULES.md`, "Puzzles to choose". The rest of this page is the design as it was first
> approved.

Open [index.html](index.html) in a browser to click through. Each page also takes `?s=<state>` to
jump to a state, and `&theme=dark` for the dark look.

## How they were made

- Plain HTML, CSS and a little script in this folder. The lesson can show every look (see v3).
  The map and the index use the Doodle Diary look (the default skin). The fonts are self-hosted
  copies of the app's own (all SIL OFL; licences in `fonts/`). Pip is the existing fox,
  unchanged. All art is original; no other product's layout, characters, art or wording is used.
- Playwright, Chromium. "390" is 390 × 844. "320" is 320 × 568 (the smallest phone we support).
  "200%" is text at 200%. Images are at 1× and reduced to 128 colours.
- Every state was checked for: page height, sideways scroll, and buttons, links or inputs smaller
  than 44 × 44 px.

## v3: the scene follows every look

**Approved by the owner on 2026-12-15**, with one note: "the rainbow theme is a little thick. we
could probably tune it down to perhaps not representing every single rainbow colour on every prop."
Done: in Rainbow Parade the rainbow is now only on the ground stripe and in the sparkles. The cubes
and the beam use the look's main colour.

The owner's note on v2: "much, much better. But I worry the graphical art style is still not quite
right. Note it needs to fit with all the themes we have." v3 keeps v2's behaviour, wording and
maths, and redraws the scene in each look.

- **Colours come from the look.** `looks.css` is generated from the app's own
  `apps/web/src/features/juice/styles/looks.ts`: every token of all ten looks, light and dark.
  The scene uses only those tokens:
  - lines: text colour;
  - scale body, pans and tags: surface;
  - needle and pivot: main colour (its lighter edge colour in dark);
  - cubes: main colour;
  - sacks: mastery fill;
  - ground: soft main colour.

  The scene's backdrop is the look's own page (its wash and texture), so in Doodle Diary the scale
  is drawn on the lined diary page. The cards, buttons and fonts follow the look too. The brown
  workbench is gone.

- **Shapes come from the look's drawing language.** Each look has a small spec: line weight,
  corners, shadow, ground, ledge, note, cube, sack and sparkle style. The shadow follows the look:
  the die-cut sticker edge, the look's own 3D drop (offset and colour read from its tokens), a glow,
  or the wobbly pen.
- **The "Look" switcher** under the lesson flips looks and light or dark live, mid-puzzle. The
  scene is redrawn in place, so nothing resets. A `look=` URL parameter picks one directly.
- **Contact sheets.** `looks-contact-light.png` and `looks-contact-dark.png` show puzzle 2 mid-move
  (a cube dragged off, the scale leaning) and the "it clicks" frame, in all ten looks. The GIF ends
  by flipping through the looks.

### Per look: what changed, and what still doesn't sit right

| Look           | What the scene does in it                                                                                                                                                                                                                                                      | Still not right (for the owner to react to)                                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Doodle Diary   | Drawn on the diary page itself: the lined paper and red margin show through. Every line goes through a wobble filter, so it looks penned and "boils" slightly as things move, like an animated doodle. Pencil ground line with hatching under the stand; the note is taped on. | Pip is crisp vector art among wobbly pen lines. The sacks use the pale mastery yellow, so in light they read more like paper bags than sacks.               |
| Sticker Book   | Every part is a sticker: the look's white die-cut edge (its dark ring in dark mode) and soft drop shadow. The ground is a strip of dashed washi tape; the note is a sticker label.                                                                                             | The die-cut edge runs around a whole pile of cubes, so a stack reads as one sticker rather than many.                                                       |
| Pop Burst      | A jelly platform with the look's pink 3D lip, squashy rounded cubes with a shine, round pouches tied with a bow, confetti sparkles and floating dots.                                                                                                                          | Dark mode is very purple. The cubes rely on their outline to stand out from the platform there. The bows are small at phone size.                           |
| Starlight      | Parts glow in the look's colour. A glowing horizon arc; twinkling stars (they stop with reduced motion on); gem-cut cubes with a glint.                                                                                                                                        | In light mode the glow is faint on the pale lavender page, so it feels less magical than dark.                                                              |
| Comic Pop      | 3px ink outlines, the look's hard offset shadow, halftone dots on the beam, pans, sacks, cubes and the ground panel. The note is a speech bubble; "clonk!" bursts out of a yellow starburst in Bangers.                                                                        | Halftone on 15px cubes is busy. It may want plain cubes, with halftone only on the big shapes.                                                              |
| Garden Grow    | A grassy hill with blades, a branch for Pip with leaves, the note on a garden stake, soft rounded cubes, the look's tan shadow, petal sparkles.                                                                                                                                | Green cubes on a green hill: the outline separates them, but a warmer cube colour would read better. That colour isn't in the look's tokens today.          |
| Pixel Arcade   | Crisp pixel shapes and stepped motion: the beam moves in 2° steps, items snap to a 2px grid and spin in 15° steps, and "clonk!" moves in steps. A tile floor, a pixel-sprite sack, plus-shaped sparkles.                                                                       | Pip stays smooth (Pip is unchanged by rule), which stands out here. Any tilt rotates pixels off the grid. Press Start is wide, so headings are set smaller. |
| Petal Glow     | A soft pink glow, a cloud to stand on, drifting petals (they stop with reduced motion on), squashy cubes, bow-tied pouches.                                                                                                                                                    | Pink on pink: the glow is faint on the pale page, and the pale yellow sacks are the only strong contrast.                                                   |
| Turbo Drive    | A race-track road with kerb stripes and a dashed lane line. Slanted beam ends and pans, a racing stripe on the beam, a slanted "clonk!", a chequered note and streak sparkles.                                                                                                 | In light mode the road had to be pale grey, not tarmac, to keep the cube outlines clear. There are no speed lines behind moving cubes yet.                  |
| Rainbow Parade | Tuned down after the owner's note (2026-12-15): the rainbow is only on the stripe ground and in the glitter sparkles. The cubes and the beam use the look's main colour, so groups are easy to count.                                                                          | The ground stripe is the one strong rainbow element. If it still feels heavy, it could thin to three stripes.                                               |

Pip, the cue colours (the red ≠, the green "yay" and yellow hint bubbles) and the wording are the
same in every look, as in the app.

### Contrast in every look

Contrast ratios worked out from the tokens:

- "Lines on backdrop": the scale's outline colour against the look's page, including every
  colour in its gradient wash. This is what keeps the beam's tilt and the pans clear.
- "Needle on dial": the beam's needle and pivot against the dial.
- "Outline on ground": cube and sack outlines against the ground they land on.
- "≠ on card": the red ≠ shown when the scale tips.

All of these are at least 3:1, the WCAG minimum for graphics and large text.

The cube fill against the ground is lower in some dark looks.
The cubes there are told apart by their outlines, which are at least 8.8:1.

| Look           | Mode  | Lines on backdrop | Needle on dial | Outline on ground | Cube fill on ground | ≠ on card |
| -------------- | ----- | ----------------- | -------------- | ----------------- | ------------------- | --------- |
| Doodle Diary   | light | 12.5              | 5.7            | 11.8              | 4.9                 | 5.7       |
| Doodle Diary   | dark  | 14.7              | 8.5            | 10.8              | 2.4                 | 6.8       |
| Sticker Book   | light | 10.9              | 6.4            | 12.0              | 5.6                 | 6.0       |
| Sticker Book   | dark  | 11.4              | 8.0            | 12.1              | 2.7                 | 6.5       |
| Pop Burst      | light | 11.1              | 7.3            | 12.5              | 6.0                 | 6.0       |
| Pop Burst      | dark  | 6.2               | 6.6            | 8.8               | 1.6                 | 3.9       |
| Starlight      | light | 12.0              | 9.4            | 12.6              | 7.6                 | 5.8       |
| Starlight      | dark  | 6.9               | 11.9           | 11.9              | 2.6                 | 6.7       |
| Comic Pop      | light | 10.3              | 6.8            | 16.3              | 5.9                 | 6.0       |
| Comic Pop      | dark  | 12.5              | 9.1            | 11.1              | 2.1                 | 7.3       |
| Garden Grow    | light | 8.1               | 6.0            | 9.8               | 5.3                 | 5.8       |
| Garden Grow    | dark  | 8.8               | 10.2           | 11.4              | 2.5                 | 6.7       |
| Pixel Arcade   | light | 14.5              | 7.6            | 13.3              | 6.2                 | 5.8       |
| Pixel Arcade   | dark  | 13.2              | 14.9           | 13.2              | 2.8                 | 7.8       |
| Petal Glow     | light | 8.9               | 5.9            | 11.2              | 5.0                 | 5.8       |
| Petal Glow     | dark  | 8.4               | 8.6            | 11.1              | 2.1                 | 6.3       |
| Turbo Drive    | light | 13.2              | 5.5            | 10.2              | 3.1                 | 6.0       |
| Turbo Drive    | dark  | 9.8               | 8.9            | 18.1              | 3.6                 | 6.9       |
| Rainbow Parade | light | 8.4               | 8.9            | 12.6              | 7.4                 | 6.0       |
| Rainbow Parade | dark  | 8.0               | 7.6            | 11.2              | 1.9                 | 6.6       |

## 1. One full lesson: Linear equations (A17), v2

[lesson.html](lesson.html). A17 is a live GCSE Higher Algebra topic. The puzzle is a balance scale:
cubes are numbers, and a sack with an "x" tag hides x cubes.

**v2, after the owner's notes** ("sterile in both language and interest; animation and graphics
need significant work"). The maths and the four items are the same. v3 has since replaced v2's
brass-and-wood workbench art; everything else below still holds. What changed:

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
3. Is a Puzzle of the day on Home worth the last bit of spare room? Answered by PL17: no tile. One
   puzzle is marked "Today's pick" on the puzzles page.
