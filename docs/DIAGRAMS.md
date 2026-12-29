# Diagrams

> Live document. How a question gets a diagram, and the rules every diagram keeps. Sourcing and
> checking: `docs/VERIFICATION.md` section 4.

A diagram is a drawing made by code from the question's own numbers. No picture is ever made by an
image model or copied from a document. The app shows it under the question's words in lessons, the
starting test, 5-a-day, recall and Cards, and to a reviewer.

## Add one

1. Add an entry to a set in `scripts/content/diagrams/sets/` (one file per strand or subject):

   ```js
   {
     for: ['gcse-maths-h-g20-0101'], // the questions that show it; the first names the diagram
     height: 190,
     data: { across: 8, up: 6, unit: 'cm' }, // the values it is drawn from
     alt: 'A right-angled triangle. The two shorter sides ...',
     draw(d, data) { /* uses scripts/content/diagrams/svg.mjs */ },
   }
   ```

2. Run `pnpm content:diagrams`. It writes `content/diagrams/<subject>/<first item id>-diagram.json`
   and points each question at it with `diagram_ref`. Never edit those by hand: a test compares
   them with the set (`pnpm content:diagrams --check`).
3. Run `pnpm content:validate`, build the web app and run `e2e/tests/diagram.spec.ts`. Look at it on
   a phone-sized screen, light and dark.

A diagram cites the question's own sources unless its entry gives `citations`. It starts as a draft
with no checks. When its drawing changes, its checks start again, as a new version if it had been
released. Questions written by a template (`templated/`) can't be given one this way yet.

## Rules for the drawing

Checked by `packages/core/src/diagram.ts` in content validation, in the API and in the app. The app
draws each shape itself from what that file reads, so no markup from content reaches the page.

- `viewBox="0 0 320 H"`, H from 80 to 320. Aim for 200 or less: a taller one is shrunk so the
  answer and Check stay on one phone screen.
- Only `svg`, `g`, `line`, `path`, `circle`, `ellipse`, `rect`, `polyline`, `polygon`, `text` and
  `tspan`, with their positions and sizes, `transform`, `text-anchor` and `class`. No colours,
  styles, fonts, ids, links, scripts or images.
- Every shape and label says what it is with a class. The look gives it its colour
  (`apps/web/src/components/diagram.css`), so it works in every look, dark mode and high contrast.

  | Class            | For                                                    |
  | ---------------- | ------------------------------------------------------ |
  | `d-line`         | the main lines                                         |
  | `d-thin`         | grids and leader lines                                 |
  | `d-dash`         | hidden edges and construction lines                    |
  | `d-accent`       | the line the question is about                         |
  | `d-shape`        | a softly filled shape with an outline                  |
  | `d-shape-2`      | a second fill, to tell two shapes apart                |
  | `d-green`        | a green part of a plant, green in every look           |
  | `d-white`        | a white part of a plant, pale in every look            |
  | `d-solid`        | dots and arrowheads                                    |
  | `d-accent-solid` | the arrowhead of an accent line                        |
  | `d-label`        | a label (16 units)                                     |
  | `d-small`        | numbers along a scale, and notes (14 units, the least) |
  | `d-ask`          | added to the label of what the question asks for       |

- Colour alone never carries meaning: say it with a label, a dash or a mark as well.
- Leave room round labels: the dyslexia-friendly font is wider. A browser test checks every
  diagram, in both fonts, for a label that leaves the drawing, touches another or has a line
  showing between its words. Put a length beside its line, not on it.
- Where a length could be read as the whole shape's, mark it end to end (`dimension`). On a
  histogram, put each frequency density above its bar: inside, it reads as the frequency.
- Label only numbers the question gives (a test checks this for maths). Draw to scale from `data`. If a drawing can't be to scale, say so in it with a small label.

## Rules for the words (`alt`)

- At most 400 characters, saying everything the drawing shows. Screen readers and read aloud say
  them.
- Neither a label nor the words may give the answer away. Validation refuses the answer in either,
  unless the question itself says it. Numbers along a scale (`d-small`) may include it.

## Limits for now

- **The question must still be answerable from its words alone.** The blind answer and the
  adversarial review do not see diagrams yet, so a question that needs one can't be checked. Until
  they do, topics that are about reading a diagram (A-Level Maths L1 and L2) still wait.
- A released question needs a released diagram, and no question may use a quarantined or retired
  one.
