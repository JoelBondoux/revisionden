### What's new

- 29 GCSE Maths questions now have a diagram, including circle theorems, parallel lines,
  trigonometry, bearings, a histogram and a box plot.

- Questions that need a three-figure bearing now say so and show the answer as 035°. Typing 35 is
  still right, with a short reminder about the zero.

### Added

- DG: the first set of diagrams for GCSE Maths Higher, all drafts: Geometry (G3, G10, G15 to G20,
  G22, G23, G25), Algebra (A9, A15, A16) and Statistics (S3, S4). Each is drawn to scale from its
  question's numbers, and a test checks that every number labelled is one the question gives.
- DG: in dark mode a diagram's "?" is lighter, close to its labels, and a browser test fails if a
  line shows between a label's words.
- DG (owner ruling 2026-12-29): numeric items may set `answer.bearing: true`. Core `markNumeric`
  adds a note to a right bearing typed with fewer than three figures, the API shows the answer with
  three (`threeFigures`), and the content validator holds the wording. Set on G15 0101 to 0103; 0102
  is reworded, so its blind-answer and review records are removed and it needs both checks again.
- DG: S3 0201 (histogram) now asks for 10 to 20, so the count is a whole number (22, not 14.8), at
  the owner's request. It needs its blind-answer and review checks again.
- DG: the owner's approval of the 29 drawings is recorded on each diagram. They stay drafts.
