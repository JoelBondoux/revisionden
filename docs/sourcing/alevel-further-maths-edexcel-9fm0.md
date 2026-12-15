# Sourcing record: A-Level Further Maths, Pearson Edexcel 9FM0

> Live record (workstream S7). What was read, what each citation backs and what is still open.

## Board

Pearson Edexcel 9FM0: **A-Level target boards (owner, 2026-11-27)**.

## The Pearson rule for this subject

Pearson reserves text and data mining and AI training rights, and its copyright policy gives no
permission to quote its specifications in a public repository
(`docs/research/pearson-terms-2026-11.md`). So, for this subject:

- **No Pearson document was opened, fetched, stored, quoted or machine-processed**: not the
  specification, not papers, not mark schemes.
- **Every quote comes from the DfE subject content** below (Open Government Licence v3.0).
- Pearson is to be cited **by location only** (specification section or topic number, no text),
  using the `location` citation type that workstream S4 is adding. That is the one follow-up: it
  is not done yet, for two reasons. The citation type is not on `dev`, and the Pearson section
  numbers cannot be established without opening a Pearson document, so none is recorded here.
  Nothing in the repository guesses one.
- The topic tree's `specification` block is a link only. Its URL, title and issue are the ones
  already recorded in `docs/research/pearson-terms-2026-11.md`.

## Source read

| Document                                                         | Reference                   | URL                                                                                                                                                    | SHA-256 (as fetched 2026-12-01)                                    |
| ---------------------------------------------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| DfE, "Further mathematics AS and A level content" (25 PDF pages) | DFE-00707-2014 (April 2016) | https://assets.publishing.service.gov.uk/media/5a8185ebe5274a2e8ab54725/GCE_AS_and_A_level_subject_content_for_further_mathematics_with_appendices.pdf | `cb800f94210a6832419c87189a3f323f21418e7584e2bf0a66d19932ad0b30fb` |

- Publication page: https://www.gov.uk/government/publications/gce-as-and-a-level-further-mathematics
  ("GCE AS and A level further mathematics"). The document's last page gives the licence: reuse
  "free of charge in any format or medium, under the terms of the Open Government Licence v3.0".
- The file is not committed; the quote checker caches it outside the repository.
- Printed page numbers and PDF page numbers are the same in this document.

## Scope: the compulsory core only

The DfE document says the A-Level has "a prescribed core which must comprise approximately 50% of
its content", set out "in sections A to I" (paragraph 6, page 4). That core is what the tree
holds. On this board it is examined as Core Pure Mathematics.

**Optional papers: in scope, owner 2026-12-01, after Core Pure.** The other half is board-defined
options: Further Pure 1 and 2, Further Statistics 1 and 2, Further Mechanics 1 and 2, Decision 1
and 2. All eight are in scope once Core Pure is done. They are not in the tree yet and no items
are written for them. The DfE document does not describe them and no Pearson document may be
opened, so the route (accepted by the lead, with the owner) is: the owner reads the specification
himself and supplies topic numbers only; each leaf gets a `location` citation with no quote
(decision 0013) and a title in our own words that he approves; every option leaf and item is
approved individually. Nothing can machine-check that scope, and the Decision papers have no DfE
text at all. No option is started until the numbers and titles for that paper arrive.

## Topic tree

`content/topic-trees/alevel-further-maths-edexcel-9fm0.json`, subject
`content/subjects/alevel-further-maths.json`.

- 9 strands (DfE sections A to I), 54 leaves: one per DfE content statement, A1 to I9
  (pages 7 to 10). `spec_ref` is the DfE statement code, **not** a Pearson section number.

| Section | Strand                        | Leaves |
| ------- | ----------------------------- | ------ |
| A       | Proof                         | 1      |
| B       | Complex numbers               | 11     |
| C       | Matrices                      | 8      |
| D       | Further algebra and functions | 6      |
| E       | Further calculus              | 6      |
| F       | Further vectors               | 5      |
| G       | Polar coordinates             | 3      |
| H       | Hyperbolic functions          | 5      |
| I       | Differential equations        | 9      |

- 56 citations: one per leaf, and two for C6 and F5, which each hold two statements under one
  code. Each backs `topic` only: it shows the topic is in the prescribed core, nothing more.
- Shortened quotes. Typeset maths does not survive text extraction, so these leaves quote a run
  of plain words beside it rather than the whole statement: B2, B7, B9, B10, C3, C5, D6, E4, E6,
  G2, H1, H5, I1, I4, I5, I7, I8, I9. B9's quote is only its lead-in ("Know and use the
  definition"), because the rest of the statement is a formula. C6's second quote stops before
  the closing square bracket.
- Square brackets in the DfE text mark content that must also be in AS Further Maths. Quotes
  leave the brackets out; this tree is for the full A-Level.
- Quote check (`pnpm content:quote-check --only alevel-further-maths-edexcel-9fm0`), 2026-12-01:
  56 of 56 citations exact, 0 near matches.
- Leaf and strand titles are RevisionDen summaries, not source text.

## Assumed knowledge

The DfE document says Further Maths builds on "the whole GCSE subject content for mathematics and
the subject content for AS and A level mathematics" (paragraph 9, page 4). A-Level Maths (9MA0)
belongs to workstream S6 (`content/items/alevel-maths/**`). Further Maths items build on it and
do not repeat it.

## What the maths engine can and cannot check

The lead widened this workstream's lane to the engine on 2026-12-01. Built in `services/maths`
(see its README): the modulus of a real expression; complex mode, opt-in per item
(`verify.mode: "complex"`: a + bi equivalence, modulus, principal argument, real and imaginary
parts, conjugate, complex root sets, Cartesian, modulus-argument and exponential forms, and lines
of working); matrices, opt-in (`verify.mode: "matrix"`); and the names `sinh`, `cosh`, `tanh`,
`arsinh`, `arcosh`, `artanh`, `arcsin`, `arccos`, `arctan`.

Still not checkable, so such items stay multiple choice and are reviewed individually:

- loci and regions, the shape of a polar curve, and anything read from a diagram;
- an equation of a line or a plane typed as an answer (numbers about lines and planes are
  checked: see strand F below);
- an answer that must be "in terms of" something (the engine checks equality, not that form);
- the logarithmic form of an inverse hyperbolic function in a letter (numbers are checked);
- general solutions with arbitrary constants, and series with a general term;
- proof by induction (no single answer).

Live marking: the engine side is built (`/check-working` takes the domain and form and reports a
right value in the wrong form). The app and API side that sends them is the marking lane's, so
complex and matrix items stay draft until it lands.

## Items, strand B (complex numbers)

`content/items/alevel-further-maths/complex-numbers/b1.json` to `b11.json`: 132 draft items, 31
learning points, at least 3 items per learning point, every item with a hint and an explanation.
100 are checked by the maths engine; 32 multiple-choice items are not, and are listed below.

| Topic | Items | Learning points | Worked maths (engine) | Numeric (engine) | Multiple choice (not engine-checked) |
| ----- | ----- | --------------- | --------------------- | ---------------- | ------------------------------------ |
| B1    | 12    | 3               | 10                    | 2                | 0                                    |
| B2    | 15    | 4               | 10                    | 5                | 0                                    |
| B3    | 11    | 2               | 4                     | 4                | 3                                    |
| B4    | 10    | 3               | 4                     | 3                | 3                                    |
| B5    | 16    | 4               | 9                     | 7                | 0                                    |
| B6    | 8     | 2               | 6                     | 2                | 0                                    |
| B7    | 12    | 3               | 0                     | 2                | 10                                   |
| B8    | 13    | 3               | 2                     | 4                | 7                                    |
| B9    | 13    | 3               | 7                     | 2                | 4                                    |
| B10   | 11    | 2               | 4                     | 4                | 3                                    |
| B11   | 11    | 2               | 4                     | 5                | 2                                    |
| Total | 132   | 31              | 60                    | 40               | 32                                   |

**Citations.** Each item's first citation is its topic leaf's DfE statement with
`supports: ["question"]`: it puts the question in scope and backs nothing else. Where the DfE
appendices state a fact in words, a second citation backs it: the loci statements in Appendix B
(page 20) for B7, the notation list in Appendix A for "imaginary part" (7.2) and "complex
conjugate" (7.9), and the Appendix B headings for B9. B2 and the root-finding items in B10 quote a
different run of their statement ("Add, subtract, multiply and divide complex numbers in the form",
"Find the n distinct") so the quote matches what the question asks. Quote check, 2026-12-01: 215
of 215 citations exact, 0 near matches.

**How the answers were checked.**

- Every item was written with an exact SymPy check of its answer, and a multiple-choice item's
  wrong options were checked to be wrong. Trigonometric identities (B8, B9) were tested at 12
  values of θ to 30 digits.
- **Engine-checked: 100 of 132.** 40 numeric items (a real value: a modulus, an argument to a
  stated accuracy, a real or imaginary part) and 60 worked-maths items with a one-line answer (a
  complex number or a set of roots). 65 of these were converted on 2026-12-01 from multiple
  choice or short answer once the engine gained complex mode: they opt in with
  `verify.mode: "complex"`, and where the question asks for a form the engine checks it too
  (`verify.form`: `cartesian`, `modulus_argument` or `exponential`). The rule followed (marking
  lane, 2026-12-01): a real-valued answer stays numeric; a complex answer or root set is worked
  maths, so it reaches the engine when a student answers. Exact real answers such as √13 and π/4
  are worked maths too, so a typed surd or multiple of π is compared by the engine.
- Three cubic items ask for "the other two roots" after giving one. Their `verify.equation` is the
  cubic divided by the known factor, for example `(z^3 - 4z^2 + 9z - 10)/(z - 2) = 0`, so the
  engine's root set is exactly the two roots asked for.
- **Not engine-checked: 32 multiple-choice items**, for individual review. The engine cannot check
  them for a stated reason:
  - a locus or region described in words, or its Cartesian equation with a condition (B7-0001,
    B7-0002, B7-0003, B7-0006, B7-0007, B7-0008, B7-0009, B7-0010, B7-0011, B7-0012);
  - reading an Argand diagram (B4-0001, B4-0002, B4-0004) or the shape the roots make (B10-0007,
    B10-0008, B10-0009, B11-0009);
  - an identity whose answer is an expression "in terms of cos θ" or in e^(iθ). The engine can
    confirm two such expressions are equal, but it cannot tell the asked form from the
    unsimplified left-hand side, so typed marking would accept "cos 3θ" for itself (B8-0006,
    B8-0007, B8-0008, B8-0010, B8-0011, B8-0012, B9-0010, B9-0011, B9-0012, B9-0013);
  - a statement or a choice between sets of roots (B3-0005, B3-0010, B3-0011, B8-0005), and a
    power of ω left in terms of ω (B11-0003).
    Each rests on the SymPy check made at writing time; the grounded-writing note says so.
- No typed answer is left to the text matcher: there are no short-answer items now.

**Model checks** (OpenAI `gpt-5.4-2026-03-05`; Gemini returned HTTP 429, capped).

- Blind answer: 120 of 132 agreed when run; 117 passes are on record now, 3 were withdrawn on
  2026-12-11 (B1-0002, B5-0010, B9-0001; see "Blind-answer examples that were keyed answers"
  below). For the 65 converted items the blind answer was run again on the
  new form, compared by the maths engine in complex mode (fail closed: an answer the engine
  cannot read is a mismatch): 61 agree. The 12 on record as failed are B1-0009, B2-0011, B3-0010,
  B4-0007, B6-0004, B7-0010, B8-0002, B8-0004, B10-0004, B10-0010, B10-0011 and B11-0006. Each
  keyed answer was recomputed independently, and the eight that are numeric or worked maths are
  engine-checked; the model was wrong, or in one case (B10-0004) typed `2e^(i -pi/2)`, which
  reads as i minus π/2. None was re-run to get a pass.
- Adversarial review: on record for all 132 items: 81 pass, 51 fail. The first run covered 64
  items (45 pass, 19 fail). The 65 converted items and three items whose hints were reworded
  (B2-0013, B2-0015, B11-0009) changed after that run, so their records were removed rather than
  left standing on old text; those 68 were reviewed once more, on 2026-12-01, with the reviewer as
  it is on `dev` after #507: 36 pass, 32 fail. None was run again after that.
  - The 32: B1-0003, B1-0005, B1-0007, B2-0004, B2-0007, B3-0001, B4-0003, B4-0008, B4-0010,
    B5-0005, B5-0006, B5-0007, B5-0008, B5-0013, B6-0003, B8-0004, B9-0002, B9-0003, B9-0006,
    B9-0009, B10-0001, B10-0002, B10-0003, B10-0004, B11-0004, B11-0005, B11-0006, B11-0007,
    B11-0008, B11-0009, B11-0010, B11-0011.
  - 31 of them are `unsupported_claim`: the hint or explanation uses a standard fact (how to
    multiply in the form a + bi, moduli multiply and arguments add, roots are spaced 2π/n apart)
    that the short DfE quote names but does not state. One (B9-0009) found no problem but with
    medium confidence, which counts as a fail. None reports a wrong answer, a second right
    answer or a factual error, and every one of the 32 has an engine-checked answer or is in the
    list of 32 multiple-choice items above.
  - The 19 failures from the first run are the same kind (a quoted source wanted for a standard
    method fact, or a fuller DfE quote, or an unsure reviewer).
  - What would clear them: the reviewer accepts a claim that matches a fact the item declares in
    `facts`. The complex kinds can now prove such facts (`complex_expression` for i² = -1 and
    for a product of moduli), so declaring engine-proved facts on these items is the follow-up,
    by the lead's rule that facts are listed only where the engine can prove them. Items with
    `facts` need individual approval.
- Earlier fixes from the first review pass stand: the "write in modulus-argument form" and
  exponential-form items state the range -π < θ ≤ π.
- Five hints (B2-0004, B2-0006, B2-0013, B2-0015, B11-0009) were reworded so that no power appears
  only in a hint (the app's display test raises powers it can see in the question), and two more
  (B1-0012, B10-0001) so that a hint does not contain a root the student now types.
- Fact check (step 4b): **not run** (capped). One item lists `facts` and has
  `needs_human_approval`: B8-0005, which asks for the statement of de Moivre's theorem. Per the
  lead's ruling, facts are listed only where the engine can prove them; adding engine-provable
  facts (i² = -1, moduli multiply, arguments add) is a follow-up now that complex mode exists.

**Standard facts the cited DfE quotes name but do not state** (so review can see them): i² = -1;
how to multiply and divide in the form a + bi; modulus by Pythagoras and argument from the
quadrant; moduli multiply and arguments add (the DfE gives this only as a typeset formula in
Appendix B, which cannot be quoted as text); de Moivre's theorem; e^(iθ) = cos θ + i sin θ (also
typeset only); all nth roots share a modulus and are spaced 2π/n apart; the nth roots of unity add
up to zero.

**Scope ruling (lead, 2026-12-01).** DfE B11 reads "Use complex roots of unity to solve geometric
problems". Six B11 items (learning point `properties-of-roots-of-unity`) are algebra with roots of
unity (their sum, powers of ω): they stay under B11 as the supporting learning point. B11 also has
five geometric items (learning point `geometric-problems`); the ruling asks for at least three.

## Items, strand C (matrices)

`content/items/alevel-further-maths/matrices/c1.json` to `c8.json`: 85 draft items, 21 learning
points, at least 3 items per learning point, every item with a hint and an explanation. **79 are
worked out by the maths engine; 6 multiple-choice items are not, and are listed below.** An item
is counted as engine-worked only when the engine derives its answer (lead ruling 2026-12-01).

| Topic | Items | Learning points | Worked maths (engine) | Numeric (engine) | Multiple choice (engine-worked) | Multiple choice (not engine-worked) |
| ----- | ----- | --------------- | --------------------- | ---------------- | ------------------------------- | ----------------------------------- |
| C1    | 13    | 3               | 6                     | 3                | 4                               | 0                                   |
| C2    | 7     | 2               | 0                     | 1                | 6                               | 0                                   |
| C3    | 18    | 4               | 1                     | 4                | 13                              | 0                                   |
| C4    | 8     | 2               | 0                     | 1                | 7                               | 0                                   |
| C5    | 12    | 3               | 0                     | 10               | 0                               | 2                                   |
| C6    | 15    | 4               | 4                     | 5                | 4                               | 2                                   |
| C7    | 6     | 2               | 0                     | 3                | 3                               | 0                                   |
| C8    | 6     | 1               | 0                     | 0                | 4                               | 2                                   |
| Total | 85    | 21              | 11                    | 27               | 41                              | 6                                   |

**Citations.** As for strand B, each item's first citation is its topic leaf's DfE statement with
`supports: ["question"]`. A second citation is added where the DfE appendices state the fact in
words: Appendix A notation 8.2 ("zero matrix") and 8.3 ("identity matrix") for C2, 8.7 (the image
of a column vector) and the Appendix B statement that AB is the transformation B followed by A for
C3, and 8.4 ("the inverse of the matrix M") for C6. The four 3D items (C3-0015 to C3-0018) also
quote the part of the C3 statement that names the 3D transformations in scope ("3-D
transformations confined to reflection in one of x = 0, y = 0, z = 0 or rotation about one of the
coordinate axes"), added after the adversarial review showed the short quote did not cover them.
Quote check, 2026-12-01: 115 of 115 citations exact, 0 near matches.

**How the answers were checked.**

- Every item was written with an exact SymPy check of its answer, and each wrong option of a
  multiple-choice item was checked to be wrong.
- **Worked maths and numeric: 38.** 11 worked-maths items whose answer is a matrix (a sum, a
  multiple, a product, an inverse), typed by rows as `[[1, 2], [3, 4]]` and compared entry by
  entry with `verify.mode: "matrix"`. 27 numeric items: 20 use matrix mode to work the number
  out from the matrices in the question (a determinant with `det(...)`, one entry of a product or
  an inverse with `entry(...)`), and 7 are ordinary arithmetic (for example the k that makes a
  determinant zero). The same rule as strand B: a single number stays numeric; a matrix answer is
  worked maths.
- **Multiple choice worked out by the engine: 41.** Typed matrix entry does not exist in the app
  yet, so a matrix-valued or statement answer stays multiple choice, but the engine derives it.
  Each option carries its claims (`verify.options`), and validation passes only if the engine
  proves every claim of the keyed option and proves a claim of every other option false
  (`matrix_choice`, `services/maths/README.md`). A test also gives every one of these items each
  other key in turn and requires the engine to refuse it (164 keyings, 41 accepted). What the
  engine works out:
  - which sums and products exist and the size of a product, from matrices of the stated sizes
    (C1-0004, C1-0011, C1-0012), and AB against BA (C1-0013);
  - the identity and zero matrices and their rules, for a general matrix with letter entries, so
    the rule is proved for every 2 by 2 matrix and not for an example (C2-0001, C2-0002, C2-0004,
    C2-0005, C2-0006), and a product that is zero though neither factor is (C2-0007);
  - transformations, from matrices the engine builds itself: rotation by an angle, reflection in a
    line through the origin, enlargement, stretch, reflection in a coordinate plane, rotation
    about the z-axis (C3-0001 to C3-0006, C3-0015 to C3-0018); a matrix from the images of (1, 0)
    and (0, 1) (C3-0009); "A then B" as BA, proved on a general point for general A and B
    (C3-0011); a rotation applied twice (C3-0013);
  - invariant points, as an equation true for every point of the line, with the rank of M - I
    showing they form exactly a line (C4-0001, C4-0002, C4-0003); invariant lines, as a direction
    mapped to a parallel direction, with a general gradient m for "every line" and "not every
    line" (C4-0005, C4-0006, C4-0007, C4-0008);
  - which matrix is singular (C6-0001) and the rules for inverses, for general matrices (C6-0009,
    C6-0010, C6-0011);
  - equations written as Mv = b, by multiplying each offered matrix by (x, y, z) (C7-0001,
    C7-0003), and v = M^-1 b for a general 3 by 3 matrix (C7-0002);
  - how three given planes meet, from the rank of M, whether the equations are consistent, and
    which normals are parallel (C8-0003, C8-0004, C8-0005, C8-0006).
    Limits to be clear about: a rule "for any matrix" is proved for a general 2 by 2 matrix (C7-0002
    for 3 by 3), not for every size; "only" in an invariant-line answer is proved against the other
    options offered, not against every possible line. A rule about inverses of general matrices
    (C6-0009 to C6-0011) is proved wherever the inverses exist, which is what those questions say
    ("non-singular"); the engine does not decide whether an inverse of a matrix of letters exists.
    C6-0010's engine claims were rewritten on 2026-12-01 to state the inverse in each claim instead
    of naming it (a stricter engine rule); the question, options and key did not change.
- **Not engine-worked: 6 multiple-choice items**, for individual review. Each asks what a fact
  means, which the engine cannot derive: what a negative determinant tells you about area and
  orientation (C5-0010, C5-0012), what "singular" means (C6-0004), that a matrix with determinant
  0 has no inverse (C6-0015), and the two general statements linking det M to how three planes
  meet (C8-0001, C8-0002). Each rests on the SymPy check made at writing time; the
  grounded-writing note says so.
- Wrong options are mistakes a student could make: the other axis or the opposite turn, the
  product the other way round, rows and columns swapped, a sign slip in the determinant, "no
  solution" confused with "infinitely many".

**Model checks** (OpenAI `gpt-5.4-2026-03-05`; Gemini capped).

- Blind answer: 77 of 85 agree. Matrix answers were compared by the maths engine in matrix mode
  (fail closed). The 8 on record as failed are C1-0013, C3-0014, C4-0002, C4-0008, C5-0004,
  C7-0005, C7-0006 and C8-0005. Every one of the eight keyed answers is worked out by the engine
  (four numbers, four multiple choice), and each was also recomputed by hand: the model was wrong
  each time. None was re-run to get a pass. C4-0008 and C8-0005 were reworded after the
  adversarial review (below), so their blind answer was run once on the new wording: C8-0005
  disagreed as before, and C4-0008, which had agreed, now disagrees (the model picked "a line of
  invariant points", though (x, 0) moves to (2x, 0)). C4-0005 was reworded on 2026-12-11 (below)
  and its blind answer run once on the new wording: it agrees, as before. That one call
  (2026-12-11T00:03Z) was unbudgeted: no owner approval was recorded for it and it has no ledger
  entry; its cost is estimated at under $0.01, not measured. From now on any model call uses
  `--ledger` and a recorded owner approval (lead, 2026-12-11).
- One exception, recorded so it is not mistaken for a re-roll: on the first run five matrix
  answers (C3-0012, C6-0005, C6-0006, C6-0008, C6-0013) were marked as mismatches although the
  model's matrix was identical to the key. The cause was this workstream switching the working
  copy to a branch without matrix mode while the run was in progress, so the engine could not read
  matrices and failed closed, as designed. Those five were run once more with the engine in place
  and all agree. Lesson recorded: never switch branches while a model check is running.
- Adversarial review: run once on all 85, on 2026-12-01, with the reviewer as it is on `dev`
  after #507: 52 pass, 33 fail. None was run again. Six of the 33 were then changed in answer to
  the review (lead, 2026-12-01), so their records were removed rather than left on old text and
  they wait for one more review once the next reviewer change is on `dev`: the four 3D items
  (fuller DfE quote), C4-0008 (the question now reads "which statement correctly describes the
  x-axis under this transformation?") and C8-0005 (the option and explanation now state what
  happens before naming it a triangular prism). A seventh followed on 2026-12-11 (lead): C4-0005
  now says what an invariant line is, "(lines that are mapped onto themselves)", the reading the
  reviewer asked to have stated; its record was removed in the same way and it waits with the six.
  On record now: 78 items, 52 pass, 26 fail.
  - The 33: C1-0012, C2-0001, C2-0007, C3-0001, C3-0002, C3-0003, C3-0004, C3-0005, C3-0006, C3-0015,
    C3-0016, C3-0017, C3-0018, C4-0003, C4-0005, C4-0006, C4-0007, C4-0008, C5-0001, C5-0008,
    C5-0009, C5-0010, C5-0011, C5-0012, C6-0012, C6-0015, C7-0001, C7-0002, C7-0003, C8-0002,
    C8-0004, C8-0005, C8-0006.
  - 27 are `unsupported_claim` only: a hint or explanation uses a standard fact (the
    matrix of a named rotation or reflection, what the sign of a determinant means, how the rank
    decides the way planes meet) that the short DfE quote names but does not state.
  - Three add `outside_specification` (C1-0012, C3-0015, C3-0018). C1-0012 asks which products
    exist from the sizes alone, which the reviewer does not find in "multiply conformable
    matrices"; that is for the individual reviewer to judge. For the two 3D items this is a
    real gap in the citation, not in the item: the quote stops at "single transformations in 3-D",
    and the same DfE statement goes on to confine them to "reflection in one of x = 0, y = 0,
    z = 0 or rotation about one of the coordinate axes". Quoting that bracket is the fix, and it
    applies to all four 3D items. Made on 2026-12-01 (see Citations above).
  - Three question a keyed answer, and in each the engine has proved the key and disproved the
    other options: C4-0005 (the reviewer suggests "every line through the origin" could also be
    right, while agreeing only the two axes are invariant), C4-0008 (asks for the wording "which
    statement correctly describes the x-axis"), and C8-0005 (agrees there is no common point and
    the three lines of intersection are parallel, but objects to calling that a triangular
    prism, which is the usual name at this level). These three go to individual review with the
    reviewer's notes; all three wording points were taken (above).
  - As for strand B, declaring engine-proved facts (`matrix_value`) on the items is the way to
    clear the `unsupported_claim` findings.
- Fact check (step 4b): **not run** (capped). One item lists `facts` and has
  `needs_human_approval`: C6-0004, the meaning of "singular".

**Standard facts the cited DfE quotes name but do not state**: how matrices are added and
multiplied and when they conform; the standard matrices for reflections, rotations, enlargements
and stretches; the 2 × 2 determinant ad - bc and its meaning as an area scale factor (negative:
orientation reversed); the 2 × 2 inverse; (AB)^-1 = B^-1 A^-1; the three ways three planes can
fail to meet at one point.

## Items: roots of polynomials (strand D, D1 and D2)

28 draft items in `content/items/alevel-further-maths/roots-of-polynomials/` (2026-12-01): 19 for
D1 (sum and product of the roots; symmetric functions of the roots; relations in terms of the
coefficients) and 9 for D2 (multiples of the roots; roots increased or decreased by a constant; a
linear change of the roots). 6 learning points, at least 3 items each, every item with a hint and
an explanation. Each item quotes its leaf's DfE content statement (D1 or D2); 28 of 28 quotes
exact. D3 to D6 (series) are not written yet: they wait for the shared summation in the maths
engine.

- **All 28 are worked out by the maths engine** in roots mode (`verify.mode: "roots"`): 15
  numeric and 13 worked maths (4 answers in letters, 9 equations). No answer is typed in by hand:
  the engine works each one out from the polynomial's coefficients, by the relations between roots
  and coefficients, without solving the equation. A new equation (D2) is accepted as any non-zero
  multiple of the expected one, and must be written as an equation. No multiple choice.
- **Second method.** Every keyed answer was also recomputed from the numerical roots of the
  polynomial (40 digits): all 28 agree. For D2 each transformed root was put into the keyed
  equation and the degree checked.
- **Blind answer** (OpenAI only, Gemini capped): 20 of 28 agreed when run; 18 passes are on record
  now, 2 were withdrawn on 2026-12-11 (D1-0016, D1-0018; see "Blind-answer examples that were
  keyed answers" below). The 8 that do not are arithmetic
  slips by the model, and the key stands on the two methods above; they are listed for individual
  review, not overridden: D1-0011, D1-0013, D1-0015, D1-0019, D2-0004, D2-0006, D2-0007, D2-0008.
- One exception, recorded so it is not mistaken for a re-roll: on the first run D1-0016, D1-0017
  and D1-0018 failed because the instruction this workstream gave the model said to write "an
  equation ending in = 0" for every roots item, so it wrapped a correct expression in an equation
  (for example "alpha^2 + beta^2 - p^2 + 2q = 0" for p^2 - 2q). The instruction was corrected to
  ask for an equation only when the question does, and those three were run once more: all three
  agree. Both runs are in each of the three items' blind-answer record. No other item was run
  twice.
- Adversarial review and fact check: not run. The review waits, with strands B and C, for the
  shared standard results (so it is run once).
- **Standard facts the cited DfE quotes name but do not state**: the relations themselves (sum of
  the roots -b/a, sum of products of pairs c/a, and so on with alternating signs), and that
  substituting x = (w - c)/m gives the equation whose roots are m x + c.

## Items: polar coordinates (strand G, G1 to G3)

40 draft items in `content/items/alevel-further-maths/polar-coordinates/` (`g1.json` to
`g3.json`, 2026-12-11), 9 learning points, at least 3 items each, every item with a hint and an
explanation. Each item quotes its leaf's DfE content statement (G2 uses the leaf's shortened
quote); 40 of 40 quotes exact (`pnpm content:quote-check`, 2026-12-11).

| Topic | Items | Learning points | Numeric (engine) | Multiple choice (not engine-checked) |
| ----- | ----- | --------------- | ---------------- | ------------------------------------ |
| G1    | 16    | 3               | 12               | 4                                    |
| G2    | 13    | 3               | 9                | 4                                    |
| G3    | 11    | 3               | 11               | 0                                    |
| Total | 40    | 9               | 32               | 8                                    |

- **32 are worked out by the maths engine.** 21 are numbers from an expression (a Cartesian
  coordinate from r and θ, r from x and y, the angle as a multiple of π, r at a given angle, the
  first angle at which a curve reaches the pole). The 11 areas use the `integral` method: the
  engine is given half of r squared and the limits and does the integration itself, so no
  antiderivative is typed in. An exact area is asked as "the area is kπ, find k" (or kπ³), so the
  answer is a fraction; two are asked to 3 significant figures.
- **Second method.** Every one of the 32 keys was written by hand and checked numerically to 40
  digits with a separate library (mpmath, areas by quadrature) when the items were written: all
  agree. A test changes every keyed answer and checks that the engine refuses it.
- **Not engine-checked: 8 multiple-choice items (strand G)**, listed for individual review. An
  equation converted between polar and Cartesian form: G1-0013, G1-0014, G1-0015, G1-0016 (the
  three with a squared term were checked by substitution with a computer algebra system when
  written). Recognising a curve from its equation: G2-0010, G2-0011, G2-0012, G2-0013.
- **No sketching item.** The app has no way to draw or mark a sketch, and nothing here is read
  from a diagram: G2 is covered by values of r, where a curve meets the pole, and recognising a
  curve in words.
- **Blind answer, adversarial review and fact check: not run** (no model-paid run without a
  recorded owner approval and a ledger; lead, 2026-12-11).
- **Standard facts the cited DfE quotes name but do not state**: x = r cos θ, y = r sin θ and
  r² = x² + y²; the area formula (1/2)∫ r² dθ; and the double-angle identities used to integrate a
  squared sine or cosine.

## Items: hyperbolic functions (strand H, H1 to H5)

80 draft items in `content/items/alevel-further-maths/hyperbolic-functions/` (`h1.json` to
`h5.json`, 2026-12-11; 74 at first, 6 added the same day once the engine read the arcosh form),
18 learning points, at least 3 items each, every item with a hint and an
explanation. Each item quotes its leaf's DfE content statement (H1 to H5); 80 of 80 quotes exact
(`pnpm content:quote-check`, 2026-12-11). H1 and H5 use the leaf's shortened quote, because the
typeset maths in those statements does not survive text extraction.

| Topic | Items | Learning points | Worked maths (engine) | Numeric (engine) | Multiple choice (not engine-checked) |
| ----- | ----- | --------------- | --------------------- | ---------------- | ------------------------------------ |
| H1    | 18    | 4               | 5                     | 8                | 5                                    |
| H2    | 21    | 5               | 13                    | 8                | 0                                    |
| H3    | 13    | 3               | 0                     | 9                | 4                                    |
| H4    | 14    | 3               | 4                     | 6                | 4                                    |
| H5    | 14    | 3               | 10                    | 4                | 0                                    |
| Total | 80    | 18              | 32                    | 35               | 13                                   |

- **67 are worked out by the maths engine**, with no mode (real answers): equations by `solve`
  with `real` (9), derivatives by `derivative` (5, and 4 gradients at a point), stationary points
  by `derivative_roots` (3), integrals by `integral` (15 indefinite, 8 definite), and 23 numbers the engine evaluates from an expression
  (for example `cosh(arsinh(4/3))`, or `exp(arsinh(3/4))` for the k in "arsinh(3/4) = ln k"). No
  expression nests more than two real functions, the reader's limit since #724.
- **Second method.** Every one of the first 61 keys was recomputed numerically to 40 digits with a
  separate library (mpmath): values directly, gradients by numerical differentiation, definite
  integrals by quadrature, indefinite integrals by differentiating the key at three points, and
  each solution set by substitution and a scan for sign changes between -6 and 6. All 61 agree. The 6 added items were checked by hand (each derivative and
  each value of tanh x worked out again) and by the engine.
  A test also changes every keyed answer and checks that the engine refuses it.
- **Not engine-checked: 13 multiple-choice items (strand H)**, listed for individual review.
  Domains, ranges and features of graphs: H1-0009, H1-0010, H1-0011, H1-0012, H1-0013, H3-0010,
  H3-0011, H3-0012, H3-0013. The logarithmic form in a letter and its derivation, which the
  engine does not recognise: H4-0011, H4-0012, H4-0013, H4-0014.
- **Blind answer, adversarial review and fact check: not run.** No model-paid run is made without
  a recorded owner approval and a ledger (lead, 2026-12-11), so these items carry no model
  record at all.
- **Engine gaps found on 2026-12-11 and fixed the same day by S6 (#840).** The engine did not
  accept `arcosh(x/a) + c` as an integral of 1/√(x^2 - a^2), nor 1/√(x^2 - 1) as the derivative
  of arcosh x, and could not prove it had every stationary point of a hyperbolic function. The
  first 74 items were written around that. With #840 on `dev`, 6 items were added: three
  integrals whose answer is arcosh(x/a) + c, on a stated domain (H5-0012 to H5-0014), and three
  stationary points (H2-0019 to H2-0021).
- **What the engine still does not do:**
  - an integral whose limit is where the function is undefined (from x = a) is refused, as
    designed;
  - the arcosh form needs the domain stated (x > a); without one the answer is called wrong
    rather than "state the domain", which is what the logarithm form is told;
  - there is still no item on differentiating an inverse hyperbolic function: the DfE section H
    does not name it;
  - an answer asked for "as a logarithm" is checked for its value, not its form, so an equation
    item also accepts, for example, arcosh 2 for ln(2 + √3). The "= ln k, find k" items avoid
    this.
- **Standard facts the cited DfE quotes name but do not state**: the exponential definitions of
  sinh, cosh and tanh (the H1 statement names them; the formulas are typeset and cannot be
  quoted); cosh^2 x - sinh^2 x = 1 and the double-angle results, each derived from the
  definitions in the item's explanation; the derivatives and integrals of sinh and cosh; the three
  logarithmic forms; and the standard integrals arsinh(x/a) and arcosh(x/a).

## Items: further calculus (strand E, E1 to E6)

52 draft items in `content/items/alevel-further-maths/further-calculus/` (`e1.json` to `e6.json`,
2026-12-11), 13 learning points, at least 3 items each, every item with a hint and an
explanation. Each item quotes its leaf's DfE content statement (E4 and E6 use the leaf's
shortened quote); 52 of 52 quotes exact (`pnpm content:quote-check`, 2026-12-11).

| Topic                         | Items | Learning points | Worked maths | Numeric |
| ----------------------------- | ----- | --------------- | ------------ | ------- |
| E1 improper integrals         | 8     | 2               | 0            | 8       |
| E2 volumes of revolution      | 9     | 2               | 0            | 9       |
| E3 mean value                 | 7     | 2               | 0            | 7       |
| E4 partial fractions          | 7     | 2               | 4            | 3       |
| E5 inverse trig derivatives   | 10    | 2               | 6            | 4       |
| E6 trigonometric substitution | 11    | 3               | 7            | 4       |
| Total                         | 52    | 13              | 17           | 35      |

- **All 52 are worked out by the maths engine from the function in the question**: it integrates
  (31 definite, 8 of them improper, and 11 indefinite) or differentiates (6 expressions, 4
  gradients at a point). A volume is asked as "kπ, find k" with the engine integrating y² (or x²
  in terms of y); a mean value is the engine's integral of f(x)/(b - a).
- **The 8 improper integrals (E1) are integrated by the engine** (since 2026-12-15). Each verify
  block gives the function and the limits as asked (an upper limit of `infinity`, or a limit
  where the function has no value) and no typed-in value. When the items were written the engine
  had no limits, so it only evaluated a limiting value this workstream wrote for it; S6 then
  added improper integrals to the `integral` check, and a review of this PR pointed out that the
  items had not been moved over. A test now requires the engine's integral for every E1 item.
- **Second method.** Every one of the 52 keys was written by hand and checked numerically with a
  separate library (mpmath) when the items were written: definite and improper integrals by
  quadrature (to infinity, or up to the undefined point), indefinite integrals by differentiating
  the key at two points, derivatives by numerical differentiation. All agree. A test changes
  every keyed answer and checks that the engine refuses it.
- **Blind answer, adversarial review and fact check: not run** (no model-paid run without a
  recorded owner approval and a ledger; lead, 2026-12-11).
- **Hints.** Two hints (E5-0001 and E5-0002, "differentiate arcsin x" and "arccos x") listed the
  standard derivatives, which is the answer to those two questions; a review of this PR caught
  it. They now give the method only (write sin y = x and differentiate both sides). The hint
  check had missed them because the hints write √ and ² where the key writes `sqrt` and `^2`; a
  test now compares them in one notation for every strand E expression answer.
  A second review found that the shared hint on E4-0002 and E4-0003 promised an inverse tangent
  where the answer has none (C = 0); those two now say it appears only if C is not zero, and a
  test covers it. All 52 hints were then read again against their answers: E6-0011's hint named
  a standard result that does not exist for that integral and now gives the method, and five E2
  explanations now write a volume as (32/5)π where they had 32/5π.
- **What the engine could not do** (reported to the lead for S6; the items are written around it):
  - `partial_fractions` accepts linear factors only, so there is no "write in partial fractions"
    item for a quadratic factor: E4 asks for the integral, which needs the decomposition;
  - an indefinite integral with a logarithm needs a stated domain (x > 0, x > 1), which each E4
    question gives.
- **No "derive the formula" item** for volumes of revolution (E2 says "derive formulae for and
  calculate"): a derivation has no single answer to check. The items calculate.
- **Standard facts the cited DfE quotes name but do not state**: the volume formulas π∫ y² dx and
  π∫ x² dy; the mean value (1/(b - a))∫ f(x) dx; the derivatives of arcsin, arccos and arctan
  (derived in the explanations of the first two items); and the standard integrals
  arcsin(x/a) and (1/a) arctan(x/a).

## Items: further vectors (strand F, F1 to F5)

71 draft items in `content/items/alevel-further-maths/vectors/` (`f1.json` to `f5.json`,
2026-12-11), 16 learning points, at least 3 items each, every item with a hint and an explanation.
Each item quotes its leaf's DfE content statement; F5 has two statements, and each F5 item quotes
the one it tests. 71 of 71 quotes exact (`pnpm content:quote-check`, 2026-12-11).

| Topic | Items | Learning points | Numeric (matrix mode) | Numeric (expression) | Multiple choice (engine) |
| ----- | ----- | --------------- | --------------------- | -------------------- | ------------------------ |
| F1    | 17    | 3               | 8                     | 3                    | 6                        |
| F2    | 14    | 3               | 6                     | 2                    | 6                        |
| F3    | 12    | 4               | 3                     | 9                    | 0                        |
| F4    | 8     | 2               | 0                     | 4                    | 4                        |
| F5    | 20    | 4               | 6                     | 12                   | 2                        |
| Total | 71    | 16              | 23                    | 30                   | 18                       |

- **All 71 are worked out by the maths engine.** A vector is a column matrix, so 23 numbers come
  from matrix mode (a scalar product is `entry(a^T * b, 1, 1)`; a point on a line or plane, and
  where a line meets a plane, are worked out from the vectors in the question). 30 numbers are
  ordinary expressions built only from the numbers in the question (an angle from arccos or
  arcsin in degrees, a distance with a square root or a modulus), because matrix mode has no
  square root. 18 multiple-choice items carry claims the engine proves for the key and disproves
  for every other option (`parallel`, a scalar product equal to 0, a point that satisfies a
  plane). No item is left unchecked.
- **Second method.** The script that wrote the items worked out every key itself with exact
  fractions (angles in floating point), separately from the expression given to the engine, and
  the two agree on all 71. A test changes every typed key and checks that the engine refuses it,
  and the existing test gives every multiple-choice item each wrong key in turn.
- **Blind answer, adversarial review and fact check: not run** (no model-paid run without a
  recorded owner approval and a ledger; lead, 2026-12-11).
- **What the engine could not do** (reported to the lead for S6; the items are written around it):
  - matrix mode has no square root, modulus or inverse cosine of a number, and no magnitude of a
    vector, so an angle or a distance cannot be worked out from the vectors themselves; the
    expression spells out the arithmetic instead;
  - a numeric matrix-mode check cannot name its vectors (`where` exists only for multiple
    choice), so each vector is written out in the expression;
  - an equation of a line or plane typed as an answer cannot be checked, so those questions ask
    for a number (the d in a plane's equation, a coordinate, a parameter) or are multiple
    choice;
  - in the three "direction of a line from its Cartesian equation" items the engine is given two
    points on the line, which this workstream read off the equation by hand (each fraction 0
    and each fraction 1).
- **No vector product.** The DfE section F does not name it, so the common perpendicular to two
  skew lines is given in the question, or chosen from options by two scalar products.
- **Standard facts the cited DfE quotes name but do not state**: the scalar product formula and
  a · b = |a||b| cos θ; that a plane's normal gives the coefficients of its Cartesian equation;
  that the angle between a line and a plane is 90° minus the angle with the normal; and the
  distance formulas, each of which the explanation derives or states in words.

## Items: differential equations (strand I, I1 to I9)

65 draft items in `content/items/alevel-further-maths/differential-equations/` (`i1.json` to
`i9.json`, 2026-12-11), 19 learning points, at least 3 items each, every item with a hint and an
explanation. Each item quotes its leaf's DfE content statement (I1, I4, I5, I7, I8 and I9 use the
leaf's shortened quote); 65 of 65 quotes exact (`pnpm content:quote-check`, 2026-12-11).

| Topic                            | Items | Learning points | Worked maths (engine) | Numeric (engine) | Multiple choice (not engine-checked) |
| -------------------------------- | ----- | --------------- | --------------------- | ---------------- | ------------------------------------ |
| I1 integrating factors           | 8     | 2               | 8                     | 0                | 0                                    |
| I2 general and particular        | 6     | 2               | 6                     | 0                | 0                                    |
| I3 modelling                     | 6     | 2               | 6                     | 0                | 0                                    |
| I4 second order, homogeneous     | 8     | 2               | 4                     | 0                | 4                                    |
| I5 second order, non-homogeneous | 7     | 2               | 0                     | 4                | 3                                    |
| I6 the discriminant              | 7     | 2               | 0                     | 3                | 4                                    |
| I7 simple harmonic motion        | 9     | 3               | 0                     | 6                | 3                                    |
| I8 damped oscillations           | 7     | 2               | 0                     | 3                | 4                                    |
| I9 coupled equations             | 7     | 2               | 0                     | 4                | 3                                    |
| Total                            | 65    | 19              | 24                    | 20               | 21                                   |

- **19 typed second order and coupled items were added on 2026-12-15** (lead's ruling, as a
  separate PR), which takes strand I to 84 items and 22 learning points. They are I4-0009 to
  I4-0015 (4 general solutions, 3 particular solutions from two conditions), I5-0008 to I5-0010
  (general solutions with a constant, an exponential and a cosine on the right), I7-0010 to
  I7-0012 (simple harmonic motion: 1 general, 2 from starting conditions), I8-0008 to I8-0010
  (light, critical and heavy damping from starting conditions) and I9-0008 to I9-0010 (a
  coupled pair: x in general, then x and y from starting values). Each is `worked_maths` with
  the answer typed as an expression and checked by S6's `second_order_equation` or
  `coupled_equations` (#899): the engine puts the answer into the equation, and requires
  exactly two independent arbitrary constants, or that the two conditions fix exactly this
  solution. No value is typed in for the engine. Every key was also substituted into its
  equation and conditions with a computer algebra system when written, and for each item the
  engine was run on the key (passes) and on the key plus 1 (refused); a test repeats the second
  for every item. 19 of 19 quotes exact (`pnpm content:quote-check`, 2026-12-15). The 65
  earlier items are unchanged, so the table below still describes them; the totals after this
  addition are 84 items: 43 worked maths, 20 numeric, 21 multiple choice. Not written, because
  the engine refuses them: an equation with a letter coefficient (such as ω² left as a letter),
  a right-hand side such as 1/x, and an answer that needs a root in an exponent.
- **The 20 first order items (I1 to I3) are checked properly by the engine**: it substitutes the
  typed solution into dy/dx = ... and checks that it passes through the given point, or that a
  general solution has exactly one arbitrary constant. An integrating factor is asked as the
  solution of dμ/dx = Pμ that equals 1 at a stated point, so the engine checks that too.
- **The second order topics (I4 to I9) are only partly engine-checked.** When these items were
  written the engine had no check for a second order equation; S6 added one, and one for a
  coupled pair, on 2026-12-15 (#899). None of these 65 items asks for a typed general or
  particular solution (those questions are multiple choice), so none uses the new checks: the
  19 typed items above do. Here the engine solves the
  auxiliary equation (4 items, one in complex mode),
  and for 20 numeric items it only evaluates arithmetic this workstream wrote (a coefficient of a
  particular integral, a critical value from the discriminant, a period, an amplitude; for I9
  the determinant and trace of the matrix of coefficients, in matrix mode). Their keys rest on
  the second method below.
- **Not engine-checked: 21 multiple-choice items (strand I)**, listed for individual review. The
  general solution of a second order equation: I4-0005, I4-0006, I4-0007, I4-0008, I5-0005,
  I5-0006, I5-0007, I7-0007, I7-0008, I7-0009. The form of the solution or type of damping from
  the discriminant: I6-0001, I6-0002, I6-0003, I6-0004, I8-0001, I8-0002, I8-0003, I8-0004.
  Interpreting or solving a coupled model: I9-0005, I9-0006, I9-0007.
- **Second method.** The script that wrote the items checked every key with a computer algebra
  system (SymPy): each first order solution substituted into its equation and its condition;
  each particular integral substituted into its equation; and for every multiple-choice item
  about a solution, that the key satisfies the equation (and conditions) and no other option
  does. Two items have a wrong option that satisfies the equation but is not the general
  solution because it has too few arbitrary constants (I4-0006, I5-0005); their explanations say
  so. The four I6 and four I8 classification items were checked by their discriminants.
- **Blind answer, adversarial review and fact check: not run** (no model-paid run without a
  recorded owner approval and a ledger; lead, 2026-12-11).
- **What the engine could not do when these were written** (reported to the lead for S6, and
  since added in #899): a second order differential equation (general or particular solution);
  a pair of coupled equations.
- The 7 standard results these items rest on are in the standard-results file below.
- **Two changes after review of this PR (2026-12-15).** The 16 first order items that ask for a
  solution (I1-0005 to I1-0008, I2 and I3) now name the answer's subject (`y`, `v`, `T`, `P` or
  `m`), so a correct answer typed as "y = ..." is read; without it the engine cannot read an
  answer written as an equation. The four integrating-factor items name none. And the standard
  result on particular integrals now says the trial function is multiplied by x when its form is
  already part of the complementary function (y'' - y = e^x needs kxe^x), and that the trial
  method is for a polynomial, exponential or sine or cosine on the right; the simple harmonic
  motion result now states ω > 0.

## Standard results: declared once, and no item leaves draft yet (2026-12-11)

Decision 0009 says an item that rests on a standard result which no cited source states must
declare it. Until now each strand only listed its undeclared results in this record ("Standard
facts the cited DfE quotes name but do not state"). The automated review of #848 pointed out
that this lets items skip the fact-check stage. The lead ruled on 2026-12-11:

- **Hold: no A-Level Further Maths item leaves draft until every result it rests on is
  verified.** All 553 items (488 when the pass was made, then 65 for strand I) are draft, and a test keeps them so.
- The results are declared once in `content/standard-results/alevel-further-maths.json` (60
  results for strands B to H, and 7 more for strand I added with its items: 67) and each item names the ones it uses in `relies_on`. Which results
  a learning point uses is recorded in `scripts/content/further-maths-relies.json`; a test fails
  if an item's `relies_on` differs from it, if a learning point is missing from it, or if a
  declared result is used by no item.

| Route      | Results | State                                                                                  |
| ---------- | ------- | -------------------------------------------------------------------------------------- |
| engine     | 20      | Proved by the maths engine (`pnpm content:results --engine`); waits for owner sign-off |
| quote      | 1       | Quote found exactly; the two-run model check of the quote has not been run             |
| definition | 18      | Each keeps individual approval (decision 0008)                                         |
| fact-check | 28      | Fact check not run                                                                     |

- An engine proof proves only the check given. Five of the twenty prove one part of a result that
  has several (for example the sum of the roots of a quadratic, where the result also gives the
  product); each record says which part, and the owner's sign-off judges whether that is enough.
- Three results are fact-check rather than engine because the engine proves them only for
  particular numbers, not a general positive a (the arcsin and inverse hyperbolic integrals) or
  not in a letter (the logarithmic forms).
- One result (the nth roots form a regular n-gon) is stated by DfE B10, but its n is typeset and
  the quote check finds only a near match, so it is on the fact-check route.
- **Nothing here is verified.** No model-paid check was run (the quote check and the engine are
  free). Every result is draft, and the list has not gone to the owner for sign-off; the lead
  takes it.
- Two items also keep the per-item `facts` they already had (B8-0005 and C6-0004).

## Blind-answer examples that were keyed answers (found 2026-12-11)

The blind-answer step tells the model how to type an answer in complex, matrix or roots mode, with
examples. Four of those examples were the keyed answer of an item, so the model was shown the
answer it was meant to work out (found by the automated review of #565):

| Example in the instruction   | Item it was the answer to      |
| ---------------------------- | ------------------------------ |
| `3 - 4i`                     | B1-0002 (one of its two roots) |
| `2(cos(pi/6) + i sin(pi/6))` | B5-0010                        |
| `sqrt(2)e^(i pi/4)`          | B9-0001                        |
| `p^2 - 2q`                   | D1-0016 and D1-0018            |

- The examples were replaced (`MODE_EXAMPLES` in `scripts/verify/blind-answer.mjs`), and a test
  now fails if any example is the keyed answer of any Further Maths item in that mode.
- The five blind-answer passes are not independent, so their records were removed. The five
  items have no blind-answer record and wait for one run each. That run was **not** made: it is a
  model-paid call and needs a recorded owner approval and a ledger (lead, 2026-12-11).
- Nothing else about the five changed. Each key is still proved by the maths engine, and D1-0016
  and D1-0018 also by the second method (numerical roots).
- The matrix examples are not the answer to any item.

## The mode field was renamed (2026-12-08)

Items now switch the maths engine's mode with `verify.mode` (`complex`, `matrix`, `roots`); it was
`verify.domain`, which now means a set of values only. The rename changed no question, answer or
key, and every item was validated again afterwards. Check records written before the rename keep
the wording of the day ("verify.domain: ...") in their notes: they record what was run then.

## Still open

- **No Further Maths item leaves draft** until the 67 standard results are verified (owner
  sign-off of the list; the quote and fact-check routes also need checks that cost money).

- Five items wait for a blind answer after their records were withdrawn: B1-0002, B5-0010,
  B9-0001, D1-0016, D1-0018 (needs a recorded owner approval).
- Roots of polynomials: 8 blind-answer disagreements for individual review; adversarial review
  and fact check not run; D3 to D6 not written.
- Differential equations: 21 multiple-choice items for individual review; the second order and
  coupled numeric items are checked as arithmetic only (the 19 typed items added on 2026-12-15
  are checked by the engine's second order and coupled checks);
  blind answer, adversarial review and fact check not run.
- Further calculus: blind answer, adversarial review and fact check not run.
- Further vectors: blind answer, adversarial review and fact check not run; an equation of a
  line or plane cannot be checked as a typed answer.
- Polar coordinates: 8 multiple-choice items for individual review; no sketching item; blind
  answer, adversarial review and fact check not run.
- Hyperbolic functions: 13 multiple-choice items for individual review; blind answer,
  adversarial review and fact check not run.

- Pearson location citations (section numbers): see "The Pearson rule" above.
- Optional papers: waiting for the owner's topic numbers and approved titles, paper by paper.
- Live marking of complex and matrix answers in the app (marking lane); the app also has no
  matrix display or entry box yet. Complex and matrix items stay draft until then.
- Complex numbers: 12 blind-answer disagreements and 32 items the engine cannot check, for
  individual review; 51 adversarial-review failures (a quoted source wanted for standard
  facts, none a wrong answer), to be cleared by declaring engine-proved facts; fact check not run.
- Matrices: 8 blind-answer disagreements, 6 conceptual items the engine cannot work out and 27
  adversarial-review failures, for individual review; 6 changed items wait for their review;
  fact check not run.
