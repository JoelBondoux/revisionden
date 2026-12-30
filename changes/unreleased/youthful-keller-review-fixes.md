### What's new

- Parent home is much calmer with several children: pick a child and see just their things, with longer lists folded away until you need them.
- "Who's revising?" is one short row per child, and only says something when a child needs a device linked or a subject checked.
- Blocking or removing a friend now asks "are you sure?" first.
- After a question, your own answer is marked, and Continue stays in reach on a phone.
- More Higher maths questions now explain the working after you answer.
- Names and Pip the fox no longer show twice on the same screen.
- Boxes and menus are easier to tap, and chart labels are bigger.
- For money questions, the £ sign now sits in front of the answer box, and in front of the right answer.
- Many Higher maths questions are clearer about how to write the answer.

### Added

- Explanations for the 134 GCSE Maths Higher questions that had none (still draft, awaiting sign-off).
- Browser tab titles name the screen, for tabs, history and screen readers.
- `docs/question-review/`: one Markdown file per subject listing every question, for reviewers.
- Mark schemes for the GCSE Maths Higher questions worth 2 or more marks that had none.
- `FoldCard`, a card that folds behind its title.

### Changed

- Blind answers for 31 changed GCSE Maths Higher questions are recorded, run by hand in the Copilot app (30 pass, 1 fails).
- Two AI reviews are recorded for the 164 GCSE Maths Higher questions with new explanations or changed wording (159 passed both). Seven questions are reworded to say exactly what is meant; three of the 164 still need a person to decide.
- The bug button is always in a page's top row; it no longer floats anywhere.
- The About page shows the newest five changes, with a button for the rest.
- Home uses two columns on wide screens. The student rewards page is headed "My rewards".
- "Your data" on Parent home opens at the download.

### Fixed

- The parent stats dashboard no longer links to "Add a school report", which can't be done yet; it says it is coming.
- Keyboard focus moves to the feedback after Check and to the next question after Continue, instead of back to the top of the page.
- The Friends page no longer has two sections with the same name.
- Reviewer corrections to four GCSE Maths Higher questions: the last mark point of `gcse-maths-h-n7-0202` now gives k, the explanation of `gcse-maths-h-n3-0009` follows its working, and two questions in `pilot.json` use × instead of x.
- Reviewer corrections to about 80 GCSE Maths Higher questions, among them: `P(A | B)` notation (A-Level) replaced by worded questions, `gcse-maths-h-r15-0201` rewritten, `gcse-maths-h-g5-0106` changed so the triangles really are not fixed, and instructions added where only a fraction was accepted. Questions whose wording changed need their AI checks again.
- The right answer to a money question shows as £36, not 36 £.
