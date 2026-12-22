# Sourcing record: A-Level Mathematics, Pearson Edexcel 9MA0

> Live record (workstream S6). What was read, what each citation backs and what is still open.

## Board

Pearson Edexcel 9MA0: A-Level target boards (owner, 2026-11-27).

## The rule for this subject

Pearson reserves text and data mining and AI training rights
(`docs/research/pearson-terms-2026-11.md`). So for this subject:

- No Pearson document (specification, papers, mark schemes) is fetched, stored, quoted or
  machine-read. S6 did not open one, not even to read it.
- There is no Pearson wording in the tree or the items.
- Every quote comes from the DfE subject content below (Open Government Licence v3.0).
- Pearson is to be cited by location only (specification section or topic number, no quote), with
  the `location` citation type once it is on `dev`. That is a follow-up: see "Still open".

## Source read

| Document                                                                          | Reference                   | URL                                                                                                                                            | SHA-256 (as fetched 2026-12-01)                                    |
| --------------------------------------------------------------------------------- | --------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| DfE, "Mathematics AS and A level content" (27 PDF pages; printed page = PDF page) | DFE-00706-2014 (April 2016) | https://assets.publishing.service.gov.uk/media/5a7f273a40f0b62305b85670/GCE_AS_and_A_level_subject_content_for_mathematics_with_appendices.pdf | `65cf23ce356eb4c1dab3d336236ab35ed9189461e7c29e5c98f4315242cb575d` |

- Linked from https://www.gov.uk/government/publications/gce-as-and-a-level-mathematics (the page
  calls it "GCE AS and A level subject content for mathematics").
- Licence, from the document's last page: "You may re-use this document/publication (not including
  logos) free of charge in any format or medium, under the terms of the Open Government Licence
  v3.0." © Crown copyright 2014.
- What it is, paragraph 1: "AS and A level subject content sets out the knowledge, understanding
  and skills common to all AS and A level specifications in mathematics." Paragraph 11: "A level
  specifications in mathematics must include the following content." So each quote shows a topic
  is required content for every A-Level Mathematics specification, 9MA0 included. It does not show
  where the topic sits in the 9MA0 specification.
- The file is not committed; the quote checker caches it outside the repository.

## Not read

- Any Pearson document. The tree's `specification` block (title, "Issue 4" and link) is copied
  from the table in `docs/research/pearson-terms-2026-11.md`; S6 did not open the link.

## Topic tree

- "Detailed content statements", pages 6 to 15: sections A to S, content references A1 to S1.
- Structure: strand > DfE section > one leaf per content reference. 88 leaves.

| Strand     | Sections (leaves)                                                                                                                                                                                                                         | Leaves |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| Pure       | A Proof (1), B Algebra and functions (11), C Coordinate geometry (4), D Sequences and series (6), E Trigonometry (9), F Exponentials and logarithms (7), G Differentiation (6), H Integration (8), I Numerical methods (4), J Vectors (5) | 61     |
| Statistics | K Statistical sampling (1), L Data presentation and interpretation (4), M Probability (3), N Statistical distributions (3), O Statistical hypothesis testing (3)                                                                          | 14     |
| Mechanics  | P Quantities and units in mechanics (1), Q Kinematics (5), R Forces and Newton's laws (6), S Moments (1)                                                                                                                                  | 13     |

- The grouping into Pure, Statistics and Mechanics is RevisionDen's. The DfE document lists
  sections A to S in one run; its paragraph 13 treats K to O together (statistics), and P to S are
  the mechanics sections by their headings.
- `spec_ref` is the DfE reference (`B1`, `G3`), not a Pearson topic number.
- Leaf and section titles are short summaries written for RevisionDen, not source text.
- Each citation backs `topic` only: it shows the topic is required content, nothing more.
- Not leaves: the overarching themes OT1 to OT3 (17 statements on argument and proof, problem
  solving and modelling, pages 4 to 5). They apply across all content. The appendices (notation,
  formulae students must know) are not in the tree either; they will be cited by items that need
  them.
- AS content: the DfE document marks content also required at AS in bold inside square brackets.
  The tree does not record this (the schema has no field for it); quotes leave the brackets out.

### Quotes shortened to avoid typeset maths

Typeset maths and italic letters do not survive text extraction, so these quotes are a run of
plain words from the reference instead of its opening words. Each was checked against a rendered
image of the page.

- B9, C2, D1, E1, E6, F5, F6, H2, Q4: the quote stops before, or starts after, a formula.
- E4, J2: the quote stops where the reference runs on to the next page.
- F3: the quote is the reference's second statement (the natural logarithm and its graph).
- C1: the quote is the closing words (the gradient conditions), after the two line equations.
- D2: the quote is the closing list of sequence types; D4 stops before the italic n; D5 starts
  after it.
- F1, F2, G1, G2: the quote starts after the function being named.
- I1: the quote is the reference's second statement (the first is mostly notation).
- K1: the second statement (the first has typographic quotation marks).
- O1: the quote stops before "p-value" (italic p).
- R4, R6: a run from the middle of the reference.
- **E5** is almost entirely formulae (the tan identity and the Pythagorean identities). The only
  plain words are its lead-in, so the quote is just "Understand and use". It is exact and sits
  under E5, but it says little by itself: a reviewer should look at page 9.

### Quote check

`pnpm content:quote-check --only alevel-maths-edexcel-9ma0`, 2026-12-01: 88 of 88 citations exact,
0 near matches. (First run: 83 exact, 4 near matches from italic letters, 1 not found; those five
quotes were then shortened as listed above.)

## Items, Pure: algebra and functions (B1 to B11)

120 draft items in `content/items/alevel-maths/pure/algebra-functions/` (`b1.json` to `b11.json`):
39 numeric, 48 worked maths and 33 multiple choice. 40 learning points, 3 items each. Every item
has a hint and an explanation.

| Reference | Items | Learning points                                                                                                                       |
| --------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------- |
| B1        | 9     | fractional indices; negative fractional indices; combining indices                                                                    |
| B2        | 9     | simplifying surds; rationalising denominators; expanding surd brackets                                                                |
| B3        | 15    | discriminant; equal roots; completing the square; turning point; hidden quadratics                                                    |
| B4        | 6     | two linear equations; one linear and one quadratic                                                                                    |
| B5        | 12    | linear inequalities; quadratic inequalities; set notation; regions                                                                    |
| B6        | 15    | expanding three brackets; factor theorem; factorising cubics; algebraic division; simplifying rational expressions                    |
| B7        | 15    | y-intercept of a factorised curve; asymptotes of reciprocal graphs; intersections; modulus equations; proportion                      |
| B8        | 15    | composite function values; composite function expressions; inverse function values; inverse function expressions; range of a function |
| B9        | 9     | translations; stretches; combined transformations                                                                                     |
| B10       | 9     | two linear factors; three linear factors; repeated linear factor                                                                      |
| B11       | 6     | using a quadratic model; limitations of a model                                                                                       |

- **Citations.** One DfE citation per item, `supports: ["question"]`: it shows the question is
  required content, never that an answer is right. Most items reuse their leaf's quote. Nine
  learning points use a closer run of words from the same reference (B5 set notation and regions,
  B6 rational expressions, B7 asymptotes, intersections, modulus and proportion, B9 combinations).
  The three range items quote overarching theme OT1.4 on page 4 ("domain and range of
  functions"), because B8 itself does not name range.
- **Answers.** All 87 numeric and worked items are checked by the maths engine. 66 are checked
  from the numbers or the equation in the question (`verify.expression`, `solve`). 21 use the
  A-Level methods, where the engine works the answer out from the functions in the question:
  `compose` (6, B8), `inverse` (6, B8) and `partial_fractions` (9, B10, which also checks the
  answer is written as partial fractions). The 33 multiple choice items have no engine check; S6
  checked the right option and every wrong option with SymPy. S6 also checked every item's answer
  a second way with SymPy.
- **Rewritten on 2026-12-01 for the A-Level engine methods (lead ruling):** B8 0101 to 0109 and
  all of B10. The B10 items used to ask for one constant and now ask for the whole decomposition.
  The inverse value items became numeric. Three inverse expression items were added (B8 0113 to
  0115). These 21 items had all their checks run fresh.
- **Conventions stated in the question**, so no item rests on an unstated one: "fg(x) means
  f(g(x))" and "f^-1 is the inverse function of f".
- **Unsupported by any cited source** (listed in `facts`, decision 0009), 24 items: the
  discriminant and the equal-roots condition (6), set notation (3), the factor theorem (3), the
  asymptotes of y = a/x (3) and the graph transformation rules (9, plus 2 of the asymptote items).
  The 11 transformation facts carry a maths engine proof. The other rules have none (the engine
  cannot express them).
- **Not listed in `facts`:** standard rules that hints and explanations use while working (index
  laws, "multiply by the conjugate", "the squared bracket is never negative"), following the pilot's
  practice for items whose answer the engine checks. The adversarial review flags many of these;
  see below.
- **Marking note.** The app checks each line of typed working against the line before. For the
  compose, inverse and partial fractions items, honest working lines are not equal to one another,
  so these items stay draft until the app marks the final line only (routed by the lead).

### Checks run (2026-12-01)

| Step                 | Result                                                                                                                                                                  |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2 Quote check        | 120 pass, all exact                                                                                                                                                     |
| 3 Blind answer       | OpenAI `gpt-5.4-2026-03-05`: 95 pass, 25 fail at first (18 model slips, 7 format mismatches; none is an error in the item); after the re-run 101 pass, 19 fail          |
| 4 Adversarial review | OpenAI `gpt-5.4-2026-03-05`: 91 pass, 29 fail at first (27 "unsupported claim" only; 2 where the reviewer's own reasoning is wrong); after the re-run 110 pass, 10 fail |
| 4b Fact check        | **Not run** (capped): 24 items list `facts`                                                                                                                             |
| 5 Maths engine       | 87 of 87 numeric and worked items pass                                                                                                                                  |
| 6 Schema and links   | Pass                                                                                                                                                                    |

- **Blind answer failures.** Not re-run to get a pass (lead ruling for S5, 2026-11-27); they go to
  individual review. In each case the engine and S6's SymPy check agree with the item:
  - Model gave a wrong value: B2 0102, 0103, 0106; B3 0114; B4 0105; B5 0102; B6 0104, 0105, 0106;
    B7 0108; B8 0103; B9 0109; B10 0102, 0104, 0105, 0106, 0107, 0108. Examples: for
    √98 + √50 - √8 = k√2 it answered 12 (7 + 5 - 2 = 10); for fg(-3) with f(x) = 12/x and
    g(x) = x + 7 it answered -3 (12/4 = 3); for (7x - 1)/((x + 1)(x - 3)) it gave constants 5/2
    and 9/2 (they are 2 and 5).
  - Format only, the same answer written another way: B6 0109 (factors in another order), B6 0114,
    B8 0108 and B10 0101, 0103, 0109 (LaTeX), and B8 0115 (a √ sign). The blind comparison does
    not read these forms (reported to the lead for S4).
- **Adversarial review failures.**
  - 27 are "unsupported claim": the reviewer wants a quoted source for a standard rule in a hint
    or explanation, or says the DfE line is too general for the exact question (B9, B5 and B7
    mostly). The DfE quote can only show scope, so these cannot pass by quoting more. Not re-run
    until the reviewer change (S5) lands.
  - B6 0101: the reviewer says (x + 2)(x - 3)(x + 1) is x^3 - 5x - 6. It is x^3 - 7x - 6 (engine,
    SymPy, and its own first expansion).
  - B5 0111: filed as "wrong answer", but its text ends "option 3 is correct; no issue here".
  - The 27 items given a closer quote were reviewed again after the change, since the citation
    the reviewer sees had changed.
  - All 21 rewritten B8 and B10 items pass the review.
- **Modulus.** The three modulus items first checked the squared equation, because the engine
  could not read modulus signs. They now give the engine the equation as the question writes it
  (`|2x - 1| = 5`), using the modulus support added to the engine by workstream S7. The questions
  and answers did not change, so their blind answer and review records stand.
- **Engine limit still met:** products of two letters ("xh") are not read.
- **Re-run on 2026-12-01** (once, after the reviewer change #507 and the blind LaTeX fix #510
  reached dev).
  - Adversarial review, the 29 failures run again: 19 now pass, 10 still fail. Now 110 pass, 10
    fail. Still failing: B1 0101; B5 0112; B6 0101, 0114; B7 0102, 0103; B8 0111; B11 0102, 0103, 0104. Nine are "unsupported claim" (a method step, or the DfE line being too general for the
    exact question). B11 0102 is a fair wording point (P is in thousands of pounds, so "18" could
    be read as £18 or £18 000). It has been reworded (the prompt now asks for the value of P itself,
    in thousands of pounds) and its blind answer run again; its review waits for the next
    reviewer change, so the count is 110 pass, 9 fail, 1 not yet reviewed.
  - Blind answer, the 7 format-only failures run again as an accuracy fix: 6 now pass. Now 101
    pass, 19 fail: the 18 model slips (not re-run) and B10 0109, where the model wrote the whole
    identity "fraction = partial fractions" rather than the partial fractions alone.

## Items, Pure: differentiation (G1 to G6)

69 draft items in `content/items/alevel-maths/pure/differentiation/` (`g1.json` to `g6.json`): 27
numeric, 27 worked maths and 15 multiple choice. 23 learning points, 3 items each. Every item has a
hint and an explanation.

| Reference | Items | Learning points                                                                                                                                                                     |
| --------- | ----- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| G1        | 15    | gradient of a chord; first principles; second derivative; rate of change; convex and concave                                                                                        |
| G2        | 9     | differentiating powers; exponentials and logarithms; trigonometric functions                                                                                                        |
| G3        | 21    | gradient at a point; equation of a tangent; equation of a normal; finding stationary points; nature of stationary points; increasing and decreasing functions; points of inflection |
| G4        | 12    | chain rule; product rule; quotient rule; connected rates of change                                                                                                                  |
| G5        | 6     | implicit differentiation; parametric differentiation                                                                                                                                |
| G6        | 6     | writing a differential equation; finding the constant in a differential equation                                                                                                    |

- **Answers: the engine does the calculus.** All 54 numeric and worked items pass the maths
  engine, and none is author-checked. For 48 of them the engine works the answer out from the
  function in the question (`docs/VERIFICATION.md`, "A-Level verify methods"): `derivative` (30:
  expressions, values at a point, second derivatives, rates of change and connected rates),
  `tangent` (6: tangent and normal lines), `derivative_roots` (6: stationary points and points of
  inflection, with their solving steps checked), `implicit_derivative` (3) and
  `parametric_derivative` (3). The other 6 (chord gradients, constants in differential equations)
  are checked from the question's own numbers. The 15 multiple choice items have no engine check;
  S6 checked the right option and every wrong option with SymPy.
- **History (lead ruling, 2026-12-01).** These 48 items were first written with the derivative
  typed in by S6 and only its arithmetic engine-checked. That is not allowed. The engine methods
  were built first (#493), the items were moved onto them, and all their checks were run fresh.
  The engine agreed with every answer. Six "find c" and "gradient of the normal" items became
  "find the equation of the tangent" and "find the equation of the normal".
- **Connected rates.** The engine differentiates with respect to time: a radius of 5 cm growing at
  2 cm per second is written 5 + 2t and differentiated at t = 0.
- **Answers typed as "dy/dx = …" or "y = …"** are accepted (`answer.subject`).
- **Citations.** One DfE citation per item, `supports: ["question"]`. Five learning points use a
  closer run of words from the same reference (G1 convex and concave; G2 exponentials and
  logarithms, and trigonometric functions; G3 increasing and decreasing, and points of inflection).
  The sentence in G2 that names e^(kx), sin kx and cos kx is typeset and cannot be quoted, so those
  items quote the plain words next to it; the reviewer notices this.
- **Conventions stated in the question:** "a stationary point is a point where dy/dx = 0", "x is in
  radians", and the formulae for the area of a circle and the volume of a sphere and a cube.
- **Unsupported by any cited source** (listed in `facts`, decision 0009), 24 items. With a maths
  engine proof, 9 items (all of G2): the rules for differentiating x^n, e^(kx), ln x, sin kx and
  cos kx. Without one, 15 items (the engine cannot express them): convex and concave by the sign
  of the second derivative (3), perpendicular gradients for a normal (3), the second derivative
  test (3), increasing and decreasing by the sign of the derivative (3), points of inflection (3).
- **Marking note.** The app checks each line of typed working against the line before, and the
  lines of a differentiation are not equal to one another. The worked items here stay draft until
  the app marks the final line only for these methods (routed by the lead).

### Checks run (2026-12-01)

| Step                 | Result                                                                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2 Quote check        | 69 pass, all exact                                                                                                                                           |
| 3 Blind answer       | OpenAI `gpt-5.4-2026-03-05`: 50 pass, 19 fail at first (7 model slips, 12 format mismatches; none is an error in the item); after the re-run 62 pass, 7 fail |
| 4 Adversarial review | OpenAI `gpt-5.4-2026-03-05`: 43 pass, 26 fail at first (25 "unsupported claim" only; 1 reviewer confusion); after the re-run 54 pass, 15 fail                |
| 4b Fact check        | **Not run** (capped): 24 items list `facts`, 9 of them with an engine proof                                                                                  |
| 5 Maths engine       | 54 of 54 numeric and worked items pass; 48 worked out by the engine from the function                                                                        |
| 6 Schema and links   | Pass                                                                                                                                                         |

- **Blind answer failures** (not re-run to get a pass; the engine's own calculus agrees with every
  item):
  - Model gave a wrong value: G1 0109, 0111, 0112, 0114; G3 0109, 0113; G5 0103. Examples: for the
    rate of change of A = 5t^2 - t^3/3 at t = 3 it answered 36 (10 × 3 - 3^2 = 21); for the normal
    to y = x^2 - 5x at x = 4 it gave the intercept 28/3 (it is -8/3).
  - Format only, the same answer written another way: G2 0102, 0106, 0107, 0108, 0109; G3 0105,
    0107, 0108; G4 0103, 0104, 0105, 0106 (LaTeX such as `\cos` and `\frac`, a `√` sign, or
    factors in another order). The blind comparison does not read these forms (reported to the
    lead for S4).
- **Adversarial review failures.** 25 are "unsupported claim" (differentiation rules stated in
  hints and explanations, G1 to G3 mostly). G3 0115 is filed as "wrong answer" but its text agrees
  the marked option is right; it is confused by option numbering. Not re-run until the reviewer
  change (S5) lands.
- **Re-run on 2026-12-01** (once, after the reviewer change #507 and the blind LaTeX fix #510
  reached dev).
  - Adversarial review, the 26 failures run again: 11 now pass, 15 still fail. Now 54 pass, 15
    fail. Still failing: G1 0101, 0102, 0103, 0105, 0106; G2 0105, 0106, 0109; G3 0113, 0114,
    0115; G4 0105, 0106; G6 0101, 0102. Thirteen are "unsupported claim" (for example the
    constant-multiple step, or that a chord gradient is close to the tangent's). G1 0102 and
    G3 0115 are filed as errors but their own text agrees the marked answer is right.
  - Blind answer, the 12 format-only failures run again as an accuracy fix: all 12 now pass. Now
    62 pass, 7 fail: the 7 model slips (not re-run).

## Items, Pure: integration (H1 to H8)

54 draft items in `content/items/alevel-maths/pure/integration/` (`h1.json` to `h8.json`): 24
numeric, 27 worked maths and 3 multiple choice. 18 learning points, 3 items each. Every item has a
hint and an explanation. Written engine-first: no answer was ever checked against working typed by
S6.

| Reference | Items | Learning points                                                                                |
| --------- | ----- | ---------------------------------------------------------------------------------------------- |
| H1        | 6     | change as a definite integral; curve through a point                                           |
| H2        | 9     | integrating powers; exponentials and reciprocals; trigonometric functions                      |
| H3        | 9     | evaluating definite integrals; area under a curve; area between two curves                     |
| H4        | 3     | limit of a sum                                                                                 |
| H5        | 9     | integration by substitution; integration by parts; definite integrals by substitution or parts |
| H6        | 6     | integrating partial fractions; definite integrals with partial fractions                       |
| H7        | 6     | particular solutions; general solutions                                                        |
| H8        | 6     | using a solution; limitations of a solution                                                    |

- **Answers.** All 51 numeric and worked items pass the maths engine. 48 are worked out by the
  engine from the question: `integral` (39: indefinite integrals, which must add a constant of
  integration and pass for any correct antiderivative, and definite integrals as values, three of
  them rounded to 3 significant figures) and `differential_equation` (9: the curve through a
  point, particular solutions and general solutions with one arbitrary constant). The 3 "using a
  solution" items evaluate a formula the question states in full (`euler: true`). The 3 multiple
  choice items have no engine check; S6 checked every option with SymPy.
- **Stated in the question:** the limits where two graphs meet and which is above; the partial
  fractions to integrate, with the range of x that keeps each logarithm real (the engine has no
  modulus yet, so answers are written ln(x - 1) for x > 1); "use c for the constant of
  integration"; "use A for the arbitrary constant".
- **Citations.** One DfE citation per item, `supports: ["question"]`. The area between two curves
  items quote the closer words of H3 ("and the area between two curves").
- **Unsupported by any cited source** (listed in `facts`, decision 0009), 17 items, all with a
  maths engine proof: the rules for integrating x^n, e^(kx), 1/x, cos kx and sin kx.
- **Marking note (reported to the lead).** These worked items stay draft. Besides the "final line
  only" need, an indefinite integral cannot be marked by comparing with one stored expression:
  "+ C" for "+ c", or another correct antiderivative, is right but not equal. The app needs to
  mark these through the engine's `integral` method. The prompts ask for c to reduce the gap.

### Checks run (2026-12-01)

| Step                 | Result                                                                                                                                                       |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 2 Quote check        | 54 pass, all exact                                                                                                                                           |
| 3 Blind answer       | OpenAI `gpt-5.4-2026-03-05`: 29 pass, 25 fail at first (8 model slips, 17 format mismatches; none is an error in the item); after the re-run 45 pass, 9 fail |
| 4 Adversarial review | OpenAI `gpt-5.4-2026-03-05`: 32 pass, 22 fail at first (21 "unsupported claim" only; 1 reviewer confusion); after the re-run 38 pass, 16 fail                |
| 4b Fact check        | **Not run** (capped): 17 items list `facts`, all with an engine proof                                                                                        |
| 5 Maths engine       | 51 of 51 numeric and worked items pass; 48 worked out by the engine from the question                                                                        |
| 6 Schema and links   | Pass                                                                                                                                                         |

- **Blind answer failures** (not re-run to get a pass; the engine's own calculus agrees with every
  item):
  - Model gave a wrong value: H1 0101, 0103; H3 0101; H5 0108; H6 0104, 0105, 0106; H8 0102.
    Examples: for the increase in y with dy/dx = 6x^2 - 4x from x = 1 to 2 it answered 10
    ((16 - 8) - (2 - 2) = 8); for T = 20 + 60e^(-0.5t) at t = 2 it answered 56.4 (20 + 60/e = 42.1).
  - Format only, the same answer written another way: H2 0105 to 0109; H3 0107, 0108 (the right
    fraction followed by "square units"); H5 0102, 0104, 0105, 0106; H6 0101; H7 0101 to 0105
    (LaTeX, or an equal expression such as x e^x - e^x + c for (x - 1)e^x + c).
- **Adversarial review failures.** 21 are "unsupported claim". H3 0105 is filed as "wrong answer"
  but its text says "No problem here". Not re-run until the reviewer change (S5) lands.
- **Changed after the first run, then run again (24 items).** The first run found three real
  improvements: (1) the 18 indefinite integral prompts now say which letter to use for the
  constant, because the blind model wrote "+ C"; (2) three H7 explanations now integrate 1/y to
  ln|y|, as the reviewer rightly asked; (3) the three "using a solution" prompts now state the
  differential equation the formula solves, so they sit squarely under H8.
- **Re-run on 2026-12-01** (once, after the reviewer change #507 and the blind LaTeX fix #510
  reached dev).
  - Adversarial review, the 22 failures run again: 6 now pass, 16 still fail. Now 38 pass, 16
    fail. Still failing: H1 0102, 0104, 0106; H2 0102, 0105, 0106, 0107; H3 0105; H4 0102;
    H5 0103; H6 0101, 0103; H7 0104; H8 0104, 0105, 0106. Fifteen are "unsupported claim" (for
    example that a bracket is positive for x > 1, or integrating term by term). H3 0105 is filed
    as a wrong answer but its text agrees the answer is right.
  - Blind answer, the 17 format-only failures run again as an accuracy fix: 16 now pass. Now 45
    pass, 9 fail: the 8 model slips (not re-run) and H3 0108, where the model added "square
    units" after the right fraction.

## Items, Pure: coordinate geometry (C1 to C4)

67 draft items in `content/items/alevel-maths/pure/coordinate-geometry/` (`c1.json` to `c4.json`):
19 numeric and 48 worked maths. 21 learning points, 3 or 4 items each. Every item has a hint and
an explanation. Written engine-first: the coordinate geometry methods (`line`, `circle`,
`circle_tangent`, `intersection`, `cartesian`; `services/maths/app/coordinate.py`) were built
before any item, and no answer was ever checked against an equation typed by S6.

| Reference | Items | Learning points                                                                                                                                                             |
| --------- | ----- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| C1        | 22    | equation from a point and a gradient; line through two points; gradient and intercepts; parallel lines; perpendicular lines; where two lines meet; straight line models     |
| C2        | 19    | equation of a circle; completing the square for a circle; angle in a semicircle; perpendicular from the centre to a chord; tangent to a circle; where a line meets a circle |
| C3        | 17    | parametric to Cartesian; eliminating a trigonometric parameter; the part of a curve that is traced; points on a parametric curve; Cartesian to parametric                   |
| C4        | 9     | position at a time; times from the model; path of the model                                                                                                                 |

- **Answers.** All 67 items pass the maths engine. 55 are worked out by the engine from how the
  question gives the line, circle or curve: `line` (22), `circle` (10),
  `circle_tangent` (3), `intersection` (6) and `cartesian`
  (14). The other 12 substitute into, or solve, an equation the question states in
  full (points on a parametric curve, Cartesian to parametric, position at a time, times from
  the model).
- **Part of a curve.** Six `cartesian` items trace only part of their curve (x = t², y = t⁴ is
  y = x² for x ≥ 0 only; a path for 0 ≤ t ≤ 6). Each states the part to the engine (`x_range`),
  which checks it is exactly what the parametric equations reach. The prompt asks for the equation
  only, and the explanation gives the values of x for which it is valid. (At first the prompt
  also asked for those values "in your working"; the blind model then wrote them after its
  answer, so the prompts were changed and the blind answer run again.)
- **Not written, because the engine cannot decide them** (it reports so): a Cartesian equation
  for half a circle (a restricted angle) and for a circle traced twice (cos 2t, sin 2t).
- **Citations.** One DfE citation per item, `supports: ["question"]`. The circle property items
  quote the property itself from C2 ("the angle in a semicircle is a right angle", "the
  perpendicular from the centre to a chord bisects the chord", "the radius of a circle at a given
  point on its circumference is perpendicular to the tangent to the circle at that point"), and
  the model items quote "Be able to use straight line models in a variety of contexts".
- **Unsupported by any cited source** (listed in `facts`, decision 0009), 28 items, all with a
  maths engine proof for every fact: parallel lines have equal gradients; perpendicular gradients
  multiply to -1; the midpoint formula; cos² t + sin² t = 1; cos 2t = 2cos² t - 1; and the meaning
  of (x - a)² + (y - b)² = r², proved with general letters in both directions (every point at
  distance r from (a, b) satisfies it, and a point that satisfies it is at distance r).
- **Marking note.** These worked items stay draft, like the calculus ones: an equation "in any
  form" can only be marked through the engine's own method (2x - y + 1 = 0 is right for
  y = 2x + 1 but is not an equal expression).

### Checks run (2026-12-01)

| Step                 | Result                                                                                                                                                                                                            |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2 Quote check        | 67 pass, all exact                                                                                                                                                                                                |
| 3 Blind answer       | OpenAI `gpt-5.4-2026-03-05`: 55 pass, 12 fail at first (4 model slips, 8 format mismatches; none is an error in the item); after the re-run 56 pass, 11 fail                                                      |
| 4 Adversarial review | OpenAI `gpt-5.4-2026-03-05`: 34 pass, 16 fail at first (15 "unsupported claim" only; 1 reviewer arithmetic slip); after the re-run 48 pass, 19 fail; 17 items edited after their review have no review record yet |
| 4b Fact check        | **Not run** (capped): 28 items list `facts`, all with an engine proof for every fact                                                                                                                              |
| 5 Maths engine       | 67 of 67 pass; 55 worked out by the engine from the question                                                                                                                                                      |
| 6 Schema and links   | Pass                                                                                                                                                                                                              |

- **Blind answer failures** (not re-run to get a pass; the engine's own working agrees with every
  item):
  - Model gave a wrong answer: C2 0111, 0112 (perpendicular bisector with the wrong constant),
    C2 0116 (tangent gradient -1/3 for -2/3), C4 0106 (times 1 and 2.2 for 6/5 and 2: at t = 1
    the height 16t - 5t² is 11, not 12).
  - Format only: C1 0113 and C3 0107 (LaTeX); C3 0108 to 0111 and C4 0107, 0108 (the right
    equation followed by the valid values of x, which the prompt asks for in the working).
- **Adversarial review failures.** 15 are "unsupported claim" (method steps such as
  y - y1 = m(x - x1), or that a given point lies on a given circle). C1 0112 is filed as a
  factual error, but the reviewer's own substitution is wrong: 2y = 6x + 1 does follow from
  6x - 2y + 1 = 0. Not re-run until the reviewer change (S5) lands.
- **Changed after the first run (17 items), review not run again yet.** The first review found
  real improvements, made in place: C1 0119 now gives its unit as pounds per mile (blind answer
  re-run for the new wording: pass); C4 0103's hint no longer calls an angle a time; C3 0108 to
  0111 have hints that mention only what the item uses; C2 0108, 0109, 0111 and 0112 list the
  midpoint formula as a fact with an engine proof. The nine items that rest on the circle form
  (C2 0101 to 0109) then had that fact split in two and proved by the engine with general
  letters. The earlier review records of all 17 no longer describe them and were removed (7 of
  them were passes); they will be reviewed with the 16 failures once the reviewer change lands.
- **Re-run on 2026-12-01** (once, after the reviewer change #507 and the blind LaTeX fix #510
  reached dev).
  - Adversarial review, the 16 failures and the 17 edited items run: of the 16, 5 now pass and 11
    still fail; of the 17, 9 pass and 8 fail. Now 48 pass, 19 fail, and every item has a review
    record. Still failing: C1 0104, 0112; C2 0106, 0108, 0109, 0110, 0112, 0113, 0115, 0116, 0119;
    C3 0105, 0108, 0109, 0110, 0111; C4 0105, 0108, 0109. Eighteen are "unsupported claim" (the
    converse of the semicircle property, the range of sin and cos, that a given point lies on a
    given circle). C1 0112 is filed as a factual error over a rearrangement that is correct.
  - Blind answer, the 8 format-only failures run again as an accuracy fix: 1 now passes (C3 0107,
    LaTeX). Now 56 pass, 11 fail: the 4 model slips (not re-run); six where the model gave the
    right equation followed by the valid values of x, as the prompt asks; and C1 0113, where it
    wrote y = -1/2\*x + 6 for y = -x/2 + 6. The blind comparison does not yet see two forms of
    one equation as equal (reported to the lead).
- **Prompt change after the re-run (six items).** C3 0108 to 0111 and C4 0107, 0108 now ask for
  "the equation only", because asking for the valid values of x "in your working" made the blind
  model write them after its answer. Blind answer run again for these six: 5 pass; C4 0107 fails
  only because the model wrote y = (4/3)x - (5/144)x^2, the same equation in another form. Blind
  answer now stands at 61 pass, 6 fail (4 model slips; C1 0113 and C4 0107, one equation in two
  forms). Their review records were removed as stale, so review stands at 47 pass, 14 fail, 6
  not yet reviewed; they wait for the next reviewer change.

## Items, Pure: sequences and series (D1 to D6)

61 draft items in `content/items/alevel-maths/pure/sequences-series/` (`d1.json` to `d6.json`): 50
numeric, 8 worked maths and 3 multiple choice. 20 learning points, 3 or 4 items each. Every item
has a hint and an explanation. Written engine-first: the sequences and series methods
(`binomial`, `choose`, `sequence`, `series_sum`, `arithmetic`, `geometric`;
`services/maths/app/sequences.py`) were built before any item.

| Reference | Items | Learning points                                                                                                                                                           |
| --------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D1        | 19    | expanding with a positive whole power; finding one coefficient; factorials and nCr; expansions with a rational power; range of validity; approximations from an expansion |
| D2        | 12    | terms from an nth-term formula; terms from a recurrence relation; increasing and decreasing sequences; periodic sequences                                                 |
| D3        | 6     | evaluating a sum in sigma notation; sums that are arithmetic series                                                                                                       |
| D4        | 9     | nth term of an arithmetic sequence; sum of an arithmetic series; number of terms in an arithmetic sequence                                                                |
| D5        | 9     | nth term of a geometric sequence; sum of a geometric series; sum to infinity                                                                                              |
| D6        | 6     | modelling with arithmetic sequences; modelling with geometric sequences                                                                                                   |

- **Answers.** All 58 numeric and worked items pass the maths engine, and every one is worked out
  by the engine from the question: `binomial` (16), `arithmetic` (12), `geometric` (12),
  `sequence` (9), `series_sum` (6) and `choose` (3). The 3 multiple choice items (how a sequence
  behaves) each carry an engine proof of the behaviour as a fact: increasing and decreasing are
  proved for every term, and "neither" by a pair of terms that falls and a pair that rises.
- **Conditions are enforced by the engine and stated in the item.** The three sum-to-infinity
  items, and the bounce model, say the ratio is between -1 and 1; the three approximation items
  give the range of validity in the prompt, say how many terms to use and to how many decimal
  places, and use a value of x inside the range. The engine refuses each of these outside its
  condition.
- **Citations.** One DfE citation per item, `supports: ["question"]`. Rational-power items quote
  "Extend to any rational n, including its use for approximation"; sum to infinity quotes "the
  sum to infinity of a convergent geometric series"; the D2 term items quote "Work with sequences
  including those given by a formula for the" and "those generated by a simple relation of the
  form" (each stops before a typeset letter, which the quote check reads as a near match only).
- **Unsupported by any cited source** (listed in `facts`, decision 0009), 49 items, all with a
  maths engine proof for every fact: the binomial term nCr a^(n - r) (bx)^r; nCr from factorials;
  the expansion of (1 + x)^n for rational n; the arithmetic nth term and sum; the geometric nth
  term and sum; the sum to infinity and its condition; and the behaviour of three sequences.
- **Marking note.** The 8 worked items (expansions and nth-term formulas) stay draft like the
  other A-Level worked items: an expansion or formula in another order is right but not an equal
  string.

### Checks run (2026-12-01)

| Step                 | Result                                                                                                                          |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| 2 Quote check        | 61 pass, all exact                                                                                                              |
| 3 Blind answer       | OpenAI `gpt-5.4-2026-03-05`: 59 pass, 2 fail (both model slips; neither is an error in the item)                                |
| 4 Adversarial review | OpenAI `gpt-5.4-2026-03-05`, reviewer as on dev after #507: 40 pass, 11 fail, 10 edited after review and not yet reviewed again |
| 4b Fact check        | **Not run** (capped): 49 items list `facts`, all with an engine proof for every fact                                            |
| 5 Maths engine       | 58 of 58 numeric and worked items pass, all worked out by the engine from the question                                          |
| 6 Schema and links   | Pass                                                                                                                            |

- **Blind answer failures** (not re-run to get a pass): D2 0104 (x_4 given as 29; the terms are
  5, 14, 41) and D4 0106 (sum given as 160; it is 210).
- **Adversarial review failures (11).** Ten are "unsupported claim" or "outside specification":
  that the short DfE quote for D1 does not name factorials or a three-term expansion (D1 0103,
  0107, 0108), that |kx| < 1 is not stated for (1 + kx)^n (D1 0114 to 0116), or that listed terms
  of a sum are unsourced (D3 0101, 0103, 0105; D6 0103). D5 0102 is filed as a second correct
  answer, but r^3 = 8 has the one real root 2. Not re-run: they wait for the next reviewer change.
- **Changed after the first run (10 items).** The first review and blind run found real
  improvements, made in place: the three approximation prompts (D1 0117 to 0119) now say how many
  decimal places to give (the blind model had rounded one of them; blind answer run again, all
  three pass); the six D2 term items (0101 to 0106) quote the part of D2 about formulas and
  recurrence relations instead of the leaf's general quote (quote check run again, exact); and
  D4 0109's hint no longer mentions the sum formula. Their review records no longer describe
  them and were removed.

## Items, Pure: trigonometry (E1 to E9)

73 draft items in `content/items/alevel-maths/pure/trigonometry/` (`e1.json` to `e9.json`): 40
numeric, 27 worked maths and 6 multiple choice. 24 learning points, 3 or 4 items each. Every item
has a hint and an explanation. Written engine-first: the trigonometry methods (`triangle`,
`sector`, `trig_graph`, `small_angle`, `harmonic_form`, `trig_solve`;
`services/maths/app/trigonometry.py`) were built before any item.

| Reference | Items | Learning points                                                                                       |
| --------- | ----- | ----------------------------------------------------------------------------------------------------- |
| E1        | 12    | the sine rule; the cosine rule; the area of a triangle; arcs and sectors                              |
| E2        | 6     | approximating an expression; approximate values of a fraction                                         |
| E3        | 9     | the period of a graph; greatest and least values; exact values                                        |
| E4        | 9     | reciprocal functions; inverse functions; equations with reciprocal functions                          |
| E5        | 9     | using sin squared plus cos squared; using tan equals sin over cos; using the sec and cosec identities |
| E6        | 9     | double angle equations; R alpha form; addition formulae                                               |
| E7        | 9     | equations in an interval; quadratic equations; multiples of the angle                                 |
| E8        | 3     | proving an identity                                                                                   |
| E9        | 7     | models with sine and cosine; forces and displacements                                                 |

- **Answers.** All 67 numeric and worked items pass the maths engine. 58 are worked out by the
  engine from the question: `trig_solve` (24), `triangle` (12), `trig_graph` (9), `small_angle`
  (6), `harmonic_form` (4) and `sector` (3). The other 9 (exact values, sec, cosec and cot, and
  arcsin, arccos and arctan) ask for the value of an expression the question writes out, and the
  engine evaluates that same expression (a test holds the item to it). The 6 multiple choice
  items (addition formulae and proofs) each carry an engine proof of the identity as a fact.
- **Every equation is proved complete.** All 24 `trig_solve` items are a polynomial in one sin,
  cos or tan, or reduce to one by an identity the engine checks, so the engine proves the solutions listed are all of them in the interval;
  none returns "completeness not proved". Each prompt states the interval and the unit.
- **Answers that would need π or a surd typed** are avoided for now, because the engine reads
  `pi` and `sqrt(3)` and not the symbols: exact-value items are chosen to have rational answers,
  inverse-function items ask for the angle divided by π, and the one radian equation tells the
  student to write π as pi.
- **Context items (E9)** give the angle inside the triangle in the question, so that no diagram
  is needed; graph models are written in x because `trig_graph` reads a function of x only.
- **Citations.** One DfE citation per item, `supports: ["question"]`. Sector items quote "Work
  with radian measure, including use for arc length and area of sector"; exact-value items quote
  "Know and use exact values of sin and cos for"; R alpha items quote "Understand and use
  expressions for" (the last two stop before typeset maths).
- **Unsupported by any cited source** (listed in `facts`, decision 0009), 64 items, all with a
  maths engine proof for every fact: the sine rule, the cosine rule and the triangle area; arc
  length and sector area; the small angle approximations; periods and ranges of the graphs; the
  identities for sin² + cos², tan, sec² and cosec²; the reciprocal and inverse definitions; the
  double angle and addition formulae; and the R cos(x - α) and R sin(x + α) forms.
- **Marking note.** The 27 worked items stay draft like the other A-Level worked items.

### Checks run (2026-12-08)

| Step                 | Result                                                                                        |
| -------------------- | --------------------------------------------------------------------------------------------- |
| 2 Quote check        | 73 pass, all exact                                                                            |
| 3 Blind answer       | OpenAI `gpt-5.4-2026-03-05`: 59 pass, 14 fail (all model slips; none is an error in the item) |
| 4 Adversarial review | OpenAI `gpt-5.4-2026-03-05`, two runs each: 23 pass, 50 fail                                  |
| 4b Fact check        | **Not run** (capped): 64 items list `facts`, all with an engine proof for every fact          |
| 5 Maths engine       | 67 of 67 numeric and worked items pass                                                        |
| 6 Schema and links   | Pass                                                                                          |

- **Blind answer failures (14, not re-run to get a pass):** E1 0101, 0102, 0103, 0105, 0106 and
  E9 0107 (calculator slips, for example 11.2 for 8 sin 75° ÷ sin 40° = 12.0); E5 0101, 0102,
  0103, 0106, 0108, 0109, E6 0102 and E7 0105 (wrong or missing angles). Each expected answer
  passes the engine and was also confirmed by this session with a brute-force numeric search
  that does not use the engine.
- **Adversarial review failures (50).** All are "unsupported claim": that a step of the working
  (an exact value such as cos 60° = 1/2, the sign of sin, cos or tan in a quadrant, a
  factorisation, the period of tan) is not in the short DfE quote or a declared fact. Three also
  carry a label that does not hold up: E4 0103 "factual error" (the hint says cot is 1 over tan;
  the declared fact writes it as cos x over sin x), E6 0106 "wrong answer" (the reviewer's own
  working reaches the same 67.4°) and E8 0101 "outside specification" (double angles are in E6).
  Not re-run: they wait for declared standard results (`relies_on`) and the next reviewer change.
- **Changed after the first run (4 items), review run again on each:** E5 0104 and 0105 explain
  more clearly why dividing by cos x is safe; E3 0109 has its own hint (the shared one talked
  about quadrants, which this item does not need); E1 0106 names the inverse cosine. All four
  still fail on "unsupported claim" only.

### Standard results for trigonometry (2026-12-08)

The 50 adversarial review failures above are all steps the short DfE quotes do not carry. On the
lead's ruling they are answered with shared standard results, not rewording and not another
review run: `content/standard-results/alevel-maths.json` declares 22, and 51 of the 73 items name
the ones their working leans on in `relies_on`.

- **20 by the engine route** (an `identity` proof each, recorded with
  `pnpm content:results --engine --write`): exact values at 30°, 45° and 60° and at the quarter
  turns; sin and cos of 180° - x, 180° + x, 360° - x and -x (which give the sign in each
  quadrant and the period of tan); sin and cos repeating every 360°; sin² + cos² = 1; tan as sin
  over cos; the sec² and cosec² identities; the double angle formulae; the addition formulae for
  sin, cos and tan; the cosine rule (by coordinates); and the difference of two squares. Where a
  result states several facts, the proof adds the squares of every difference, which is zero only
  if each one is; the build confirmed a wrong value makes that proof fail.
- **2 by the definition route** (individual approval): what sec, cosec and cot mean, and the
  ranges of arcsin, arccos and arctan.
- **All 22 are draft** until the owner signs off the list (`docs/STANDARD_RESULTS_SIGNOFF.md`).
  No paid model check was run for them, and the item reviews were not run again, so the review
  records above still describe the items as reviewed without these results.
- **Not declared**, because neither the engine nor a DfE quote can back them yet: the sine rule
  and the triangle area formula (the DfE text names them without stating them), arc length and
  sector area, the small angle approximations (the DfE text states them, but in typeset maths
  that does not extract cleanly, and the quote route needs a paid check), the greatest and least
  values of sin and cos, and "a product is zero only when a factor is zero". The items keep
  their own `facts` for these, each with an engine proof by example.

## Named unknowns declare their subject (2026-12-22)

Numeric marking reads "k = 4" as 4 only when the item declares `answer.subject` (`docs/VERIFICATION.md`,
"Answer format"). 26 older number items asked for "the value of" a named unknown without declaring
it, so a right answer written with its name was marked wrong. Each now declares it: marking data
only, with no prompt, answer value, working or check changed.

- Single letter (14): b7-0113 to 0115 (y), c1-0108 (c), c1-0109 (a), d1-0114 to 0116 (k), d4-0108
  (n), e6-0104 (R), e6-0105 and 0106 (α), q2-0103 and q2-0106 (t).
- Derivative (12): g4-0107 to 0109 and g5-0101 to 0106 (dy/dx), g1-0107 to 0109 (d^2y/dx^2).
- A test holds, for every number item in the subject, that a question asking for "the value of" a
  single letter or a derivative declares it. Values of an expression (f(4), log_2 32, an integral,
  a sum) are not names and are left alone.
- Checked with the app's own marker (`markNumeric`) for all 26: the named answer ("t = 10 s",
  "dy/dx = -3/4", "α = 53.1") was refused before and is accepted now, and the plain answer is still
  accepted.

## Still open

- **Pearson location citations.** Each leaf should also carry a location-only Pearson citation
  (no quote). This needs the `location` citation type on `dev` (S4) and the 9MA0 section numbers.
  S6 cannot establish those numbers without opening a Pearson document, so none are written
  here; they must be supplied by someone permitted to read the specification.
- Not recorded, because they are Pearson facts S6 cannot cite: the paper structure, calculator
  rules, the formulae booklet and the large data set. Statistics items will use made-up data
  and say so.
- Everything is `draft`. The fact-check stage (step 4b) is capped and has not been run for any
  item.

## Items, Pure: exponentials and logarithms (F1 to F7)

64 draft items in `content/items/alevel-maths/pure/exponentials-logarithms/` (`f1.json` to
`f7.json`): 37 numeric, 16 worked maths and 11 multiple choice. 21 learning points, 3 items each
(one has 4). Every item has a hint and an explanation. No new engine method was needed.

| Reference | Items | Learning points                                                                                                   |
| --------- | ----- | ----------------------------------------------------------------------------------------------------------------- |
| F1        | 9     | values of exponential functions; graph of a to the x; graph of e to the x                                         |
| F2        | 9     | gradient of e to the kx; gradient at a point; rate of change proportional to the value                            |
| F3        | 10    | logarithm as the inverse of a power; ln and e as inverses; graph of ln x                                          |
| F4        | 9     | adding and subtracting logarithms; power law for logarithms; equations with logarithms                            |
| F5        | 9     | solving a to the x equals b; exact solutions with ln; equations that are quadratics in a power                    |
| F6        | 9     | graphs for y equals a x to the n; graphs for y equals k b to the x; finding the constants from points on the line |
| F7        | 9     | exponential growth; exponential decay and half life; long term behaviour and limits of a model                    |

- **Answers.** All 53 numeric and worked items pass the maths engine. 19 are worked out by the
  engine from the equation or function in the question: `solve` over the real numbers (12),
  `derivative` (6) and `inverse` (1). The other 34 are numeric items where the engine evaluates
  one expression. For 27 of those the expression is the question's own numbers put together (a
  value of a function, a sum of logarithms, a gradient between two points, a power of 10). For
  the other 7 (an equation answered to 3 significant figures, where `solve` takes no rounding)
  the expression is the writer's rearrangement, and the engine's `solve` check confirmed at
  build time that it is the only real solution of the equation as the question gives it; that
  second check is not stored in the item.
- **Wrong answers are refused.** Every one of the 53 answers was changed to a wrong one (a digit
  changed, a solution dropped or 1 added) and `pnpm content:validate` refused all 53.
- **Equations with logarithms** are solved with `real: true`, so a value that would need the
  logarithm of a negative number is not a solution; a test holds every `solve` item to that. The three items whose quadratic has a root to reject say so in the explanation.
- **Logarithms to a base** are written log_2 32 in the prompt and `log(32)/log(2)` for the
  engine. No item asks the student to type a logarithm law in letters: the engine does not take
  log(xy) = log x + log y as true for every value (letters are not assumed positive), so law
  items ask for a number.
- **Multiple choice (11)** has no engine check. Each was checked by the writer; the graph and
  long-term-behaviour items were also checked numerically.
- **Citations.** One DfE citation per item, `supports: ["question"]`, with the quote its content
  reference has in the topic tree.
- **Unsupported by any cited source** (listed in `facts`, decision 0009), 54 items, 70 facts: 11
  carry an engine proof (the derivative of e^(kx), dy/dx = ky for y = Ae^(kx), ln 1 = 0). The
  other 59 have none: the definition of a logarithm, ln as the inverse of e^x, the three laws of
  logarithms, the two straight-line forms for logarithmic graphs, and how a^x, e^(-kt) and e^(kt)
  behave. The engine cannot prove a law of logarithms in letters, for the reason above.
- **Marking note.** The 16 worked items stay draft like the other A-Level worked items.

### Checks run (2026-12-15)

- Quote check: 64 of 64 exact.
- `pnpm content:validate`: content valid, engine checks included.
- **Not run:** blind answer, adversarial review and the fact-check stage. Model checks are capped
  (lead ruling 2026-12-09) and no budget was given for this strand.

## Items, Pure: numerical methods (I1 to I4)

37 draft items in `content/items/alevel-maths/pure/numerical-methods/` (`i1.json` to `i4.json`): 21
numeric and 16 multiple choice. 11 learning points, at least 3 items each. Every item has a hint
and an explanation. Written engine-first: the `trapezium` and `newton_raphson` checks
(`services/maths/app/numerical.py`, #957) were built before any item.

| Reference | Items | Learning points                                                                                            |
| --------- | ----- | ---------------------------------------------------------------------------------------------------------- |
| I1        | 9     | locating a root by change of sign; a root to a given accuracy; when change of sign fails                   |
| I2        | 14    | using an iterative formula; rearranging and diagrams; the Newton-Raphson method; when Newton-Raphson fails |
| I3        | 10    | trapezium rule with a function; trapezium rule from a table; over and under estimates                      |
| I4        | 4     | numerical methods in context                                                                               |

- **Answers.** All 21 numeric items pass the maths engine. 17 are worked out by the engine from
  what the question gives: `trapezium` (7: three from a function and its limits, four from a table
  of values), `sequence` with `first` and `next` for an iteration (4), `newton_raphson` (5) and
  `derivative` at a point (1). The other 4 ask for a value of the function at a number, or the
  area of two rectangles, and the engine evaluates that expression of the question's own numbers.
  A test holds every trapezium, Newton-Raphson and iteration item to an engine method.
- **Newton-Raphson items.** Three use polynomials, where every step is a fraction. Two more, for
  e^x - 3x (two steps) and cos x - x (one step), were written with the others and held back until
  the engine could follow a step that is not a fraction without carrying an approximation (#986);
  they were added afterwards, unchanged, as I2 items 0113 and 0114.
- **Wrong answers are refused.** Each of the 21 answers was changed by one digit and
  `pnpm content:validate` refused all 21.
- **One answer was wrong as first written** and was caught before the engine saw it: the build
  step checks every number in an explanation numerically, and it refused a third term of the
  population iteration (I4) that had been mis-keyed. The item now carries the engine's value.
- **Multiple choice (16)** has no engine check of the option. 7 carry an engine proof of the fact
  they turn on (a change of sign in the interval, a rearrangement as an identity, the roots of a
  factorised quadratic, a zero gradient). The other 9 are about why a method works or fails
  (a discontinuity, a repeated root, cobweb and staircase diagrams, chords above or below a
  curve, a nearly horizontal tangent) and were checked by the writer only.
- **Iterations start at x_1**, as `sequence` counts terms: "find x_3" is two uses of the formula.
  Newton-Raphson items say how many times the method is used.
- **Diagrams.** No item needs a diagram: cobweb and staircase diagrams are described in words.
- **Citations.** One DfE citation per item, `supports: ["question"]`, with the quote its content
  reference has in the topic tree.
- **Unsupported by any cited source** (listed in `facts`, decision 0009), 30 items, 35 facts: 9
  carry an engine proof. The other 26 have none: the change of sign rule, the Newton-Raphson
  formula, the trapezium rule formula, and the statements about diagrams and over and under
  estimates.

### Checks run (2026-12-15)

- Quote check: 37 of 37 exact.
- `pnpm content:validate`: content valid, engine checks included.
- **Not run:** blind answer, adversarial review and the fact-check stage. No spend is approved
  (lead ruling 2026-12-15); the items stay draft until those run under a budget the owner approves.

## Items, Pure: vectors (J1 to J5)

48 draft items in `content/items/alevel-maths/pure/vectors/` (`j1.json` to `j5.json`): 37 numeric
and 11 multiple choice. 15 learning points, at least 3 items each. Every item has a hint and an
explanation. No engine change was needed: the matrix mode of the maths engine (S7's reader, with
the S6 additions of 2026-12-11: `norm`, named vectors with `where`) already works out everything
the strand asks.

| Reference | Items | Learning points                                                                                |
| --------- | ----- | ---------------------------------------------------------------------------------------------- |
| J1        | 9     | components of a vector; equal and parallel vectors; vectors in three dimensions                |
| J2        | 10    | magnitude of a vector; direction of a vector; magnitude and direction form                     |
| J3        | 10    | adding and subtracting vectors; multiplying by a scalar; parallel vectors and scalar multiples |
| J4        | 9     | position vectors; distance between two points; midpoints and dividing a line                   |
| J5        | 10    | vector problems in geometry; forces as vectors; vectors in context                             |

- **Answers.** All 37 numeric items pass the maths engine. 25 name the question's vectors
  (`verify.where`) and the engine works the answer out from them in matrix mode: a component
  (`entry`), a magnitude or a distance (`norm`), a unit vector, a midpoint or a point that divides
  a line, a resultant. The other 12 give the engine an expression of the question's own numbers:
  an angle in degrees (`arctan(...)*180/pi`), a component from a magnitude and a direction, or the
  one step that finds an unknown in a parallel or collinear question.
- **Multiple choice.** 10 of the 11 are proved by the engine (`matrix_choice`): every claim of the
  keyed option is proved, and a claim of every other option is proved false, from the vectors in
  the question (`=`, `parallel`, `not parallel`). The remaining one (the triangle law in words) is
  checked by the writer only.
- **Wrong answers are refused.** Each of the 37 numeric answers was changed by one digit and each
  of the 10 proved keys was moved to the next option; `pnpm content:validate` refused all 47.
- **Answers are numbers or choices, not i, j, k.** The engine reads an answer as a number or a
  column vector. Questions are written in i, j, k (or with coordinates) and ask for a component, a
  magnitude, an angle or a choice between vectors.
- **One angle convention.** Every question that asks for a direction says how the angle is
  measured (anticlockwise from the direction of i, between 0° and 360°), and the engine accepts that
  angle only: for 5i - 5j it is 315°, not 45° or -45°.
- **Choices.** The keyed option is spread over the four positions (2, 3, 3 and 3 of the 11), and
  no two choices ask the same thing of the same kind of vectors.
- **No vector twice.** No two items give the engine the same vector, and at most two rest on a
  3-4-5 triangle or a multiple of it (a test holds both). Lengths are spread over other exact
  values (13, 17, 25, 26) and rounded ones.
- **Three dimensions under J1.** The DfE statement for J1 reads "[Use vectors in two dimensions]
  and in three dimensions": the square brackets are the document's own mark for the part also
  required at AS, so the statement straddles a bracket. The nine J1 items quote the whole
  statement, brackets included, exactly as the document gives it (owner's review, 2026-12-15); it
  passes the quote check exactly. The topic tree's J1 leaf is already titled "Vectors in two and
  three dimensions" but still stores the first part only ("Use vectors in two dimensions"), under
  the tree's rule that quotes leave the brackets out. Lengthening it is a tree change, left to the
  lead.
- **Not on this course, so not asked:** the scalar (dot) product and the equation of a line.
- **Quotes.** 48 of 48 exact against the DfE document. No Pearson document was opened or quoted,
  and no item names the board.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). 39
  items list `facts` (9 distinct statements, none with an engine proof: they are definitions and
  rules in words).

## Items, Mechanics: the language of kinematics (Q1)

9 draft items in `content/items/alevel-maths/mechanics/kinematics/q1.json`: 6 numeric and 3
multiple choice. 3 learning points with 3 items each: displacement and distance travelled; velocity
and speed; signs and meanings. Every item has a hint and an explanation. No engine change was
needed: the existing value and `matrix_choice` checks were probed with right and wrong answers
before any item was written.

- **Answers.** The 6 numeric answers are the value of an expression of the question's own numbers.
- **Choices between numbers.** 2 multiple choice items give a pair of numbers in each option
  (average velocity and average speed; acceleration and change in speed). The engine proves both
  numbers of the keyed option and finds a wrong number in every other option.
- **Checked by the writer only.** 1 multiple choice item (`alevel-maths-q1-0109`) asks which
  statement about the words is always true. Its key is a definition, not arithmetic, so the engine
  has nothing to prove; it is the only such item on this leaf and a test holds that there is at
  most one.
- **Wrong answers are refused.** Each numeric answer was changed and each proved key was moved to
  the next option; `pnpm content:validate` refused all 8.
- **Signs.** Every question with a negative answer states the direction taken as positive or gives
  positions on the x-axis; a test holds this. No item asks for "the deceleration".
- **Not the GCSE Physics questions again.** The GCSE Physics motion families ask for one of speed,
  distance and time, or use one acceleration formula. These items turn on the difference between
  displacement and distance, and between velocity and speed, with journeys that turn round. A test
  holds that none shares its set of numbers with any GCSE Physics motion item or with another item
  here.
- **Quotes.** 9 of 9 exact against the DfE document, one citation per item. No Pearson document was
  opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All 9
  items list `facts` (6 distinct statements: position, displacement, distance travelled, average
  velocity, average speed and acceleration, in words); none has an engine proof of its own.

## Items, Mechanics: kinematics graphs (Q2)

12 draft items in `content/items/alevel-maths/mechanics/kinematics/q2.json`: 10 numeric and 2
multiple choice. 4 learning points with 3 items each: the gradient of a displacement-time graph;
the gradient of a velocity-time graph; the area under a velocity-time graph; reading a journey from
its graph. Every item has a hint and an explanation. No engine change was needed: the existing
value and `matrix_choice` checks were probed with right and wrong answers before any item was
written, and the probe caught one wrong answer in the plan.

- **Graphs described by vertices; no drawn graph yet.** The item schema has no field for a graph
  and the app cannot draw one, so each question says which graph it is, what t and the other
  letter measure, and lists the points its straight lines join, in order, as (t, value) pairs.
  Every coordinate is a whole number or has one decimal place, the first point is at t = 0 and t
  increases, so a later renderer can draw the graph from the text as given. A test holds all of
  this, and that no two items use the same graph. This is a limit: a learner has to sketch the
  graph from the points, which is harder than reading a printed one.
- **Answers.** The 10 numeric answers are the value of an expression of the question's own
  coordinates. Three need the time at which a line crosses the axis, which the expression works
  out from the two ends of the line.
- **Choices between numbers.** The 2 multiple choice items give two or three numbers in each
  option. The engine proves every number of the keyed option and finds a wrong number in every
  other option. None is checked by the writer only.
- **Wrong answers are refused.** Each numeric answer was changed and each key was moved to the next
  option; `pnpm content:validate` refused all 12.
- **Signs.** The sign of a velocity or an acceleration comes from the graph's own axis, so a
  negative answer is read off the coordinates given. No item asks for "the deceleration".
- **Not the GCSE Physics questions again.** A test holds that none shares its set of numbers with
  any GCSE Physics motion item.
- **Quotes.** 12 of 12 exact against the DfE document, one citation per item. No Pearson document
  was opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (8 distinct statements about gradients, areas, crossing the axis and
  averages, in words); none has an engine proof of its own.

## Items, Mechanics: constant acceleration formulae (Q3)

12 draft items in `content/items/alevel-maths/mechanics/kinematics/q3.json`: 8 numeric, 1 worked
(a pair of times) and 3 multiple choice. 4 learning points with 3 items each: using the formulae
with time; vertical motion under gravity; quadratics and several stages; deriving the formulae.
Every item has a hint and an explanation. No engine change was needed: the existing value, `solve`
and `matrix_choice` checks were probed with right and wrong answers before any item was written.

- **Answers.** The 8 numeric answers are the value of an expression of the question's own numbers.
  The pair of times is found by `solve` over the real numbers from the equation the question
  describes. One item (the time to travel 40 m) has a quadratic with a root to reject; the engine
  checks the positive root and the explanation says why the other is rejected.
- **Deriving the formulae.** The 3 multiple choice items are proved by the engine as algebra in
  letters: the step of the keyed option is true for every value, and the same step for every other
  option is false. None is checked by the writer only.
- **Wrong answers are refused.** Each numeric answer was changed by one digit, one of the two times
  was changed, and each key was moved to the next option; `pnpm content:validate` refused all 12.
- **Gravity.** g = 9.8 m/s² is stated in every question that uses it, with the direction taken as
  positive, and the answer is asked for to 2 significant figures, which is what that value of g
  supports. A test holds this.
- **Signs.** No item asks for "the deceleration" (which, by the owner's ruling, may be answered
  with either sign). The one slowing-down item asks for the acceleration with the direction of
  motion taken as positive, so the sign is part of the answer.
- **Not the GCSE Physics questions again.** The GCSE Physics motion families are cars, one formula
  (v² - u² = 2as) and small whole numbers. These items use the formulae with time, signs, gravity
  and quadratics, in other settings, and a test holds that none shares its set of numbers with any
  of those items or with another item here.
- **Quotes.** 12 of 12 exact against the DfE document, one citation per item. No Pearson document
  was opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (6 distinct statements: the four formulae, free fall under gravity, and
  displacement as the area under a velocity-time graph); none has an engine proof of its own.

## Items, Mechanics: calculus in kinematics (Q4)

12 draft items in `content/items/alevel-maths/mechanics/kinematics/q4.json`: 7 numeric and 5
worked. 4 learning points with 3 items each: differentiating to find velocity and acceleration;
integrating to find velocity and displacement; finding key times; a journey that turns round. Every
item has a hint and an explanation. No engine change was made: the existing checks were probed with
right and wrong answers before any item was written.

- **Answers.** Every answer is worked out by the engine with its own calculus on the function of t
  that the question gives: 3 derivatives at a time (`derivative`), 4 definite integrals
  (`integral`), 2 expressions found by integrating from a starting condition
  (`differential_equation`), and 3 sets of times (`solve` once, `derivative_roots` twice). No answer
  rests on a derivative or an integral that the writer worked out; a test holds this.
- **The variable is t.** Each check names `"variable": "t"`. Without it the engine refuses even the
  right answer, so a missing variable cannot pass.
- **No multiple choice.** The choice check cannot differentiate or integrate, so an option's claim
  would hold the writer's own calculus as arithmetic. The lead ruled that this leaf has none.
- **Limit: total distance over a turn is not asked: the engine cannot integrate |v|.** The three
  items on a journey that turns round ask for a displacement (over the whole time, up to the turn,
  or between two stops), which is one definite integral. The total distance appears only in the
  working, as the sum of the stage sizes, and is never the keyed answer. A total-distance item can
  be added if the integral check learns absolute values.
- **Stated facts in a question.** Two items tell the learner when the particle is at rest (t = 2;
  t = 2 and t = 4). These were checked by substitution by the writer, not by the engine.
- **Wrong answers are refused.** Each answer was changed (a value by 1, one of a set of times by 1,
  an expression by adding 1); `pnpm content:validate` refused all 12.
- **Signs.** Every question gives its quantity "in the positive x direction", so a negative answer
  has a meaning; a test holds this. No item asks for "the deceleration".
- **Not repeated.** A test holds that no item's function is used by any other A-Level Maths item,
  and that none shares its set of numbers with a GCSE Physics motion item or with another item here.
- **Quotes.** 12 of 12 exact against the DfE document, one citation per item. The DfE statement
  for this reference ends in formulae; only its opening words are quoted. No Pearson document was
  opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (6 distinct statements, in words and symbols); none has an engine proof of
  its own.

## Items, Mechanics: projectiles (Q5)

12 draft items in `content/items/alevel-maths/mechanics/kinematics/q5.json`, all numeric. 4
learning points with 3 items each: horizontal projection; projection at an angle; motion in vector
form; modelling with projectiles. Every item has a hint and an explanation. No engine change was
made: the existing value and matrix-mode checks were probed with a right and a wrong answer for
every planned item before any was written.

- **Answers.** Every answer is the value of an expression of the question's own numbers, worked out
  by the engine and rounded by it to 2 significant figures. 4 items give the velocity of projection
  as an i, j vector and are worked out in matrix mode (a component, a speed by `norm`, a direction,
  a height). No multiple choice.
- **The model and g.** Every question says to model the object as a particle (or calls it a
  particle), gives g = 9.8 m/s² and says air resistance is ignored. Every answer is asked for to 2
  significant figures, which is what that value of g supports. A test holds this.
- **Angles in degrees are converted inside the verify expression; the engine has no degrees mode
  for value checks.** It reads an angle in radians, so a question's 50° appears in that item's
  check as `50*pi/180`, and an angle asked for is turned back with `*180/pi`. A wrong conversion
  makes the engine refuse the right answer. A test holds that every angle in degrees in a question
  appears in its own check in this form. One item gives the angle by its sine instead, with no
  conversion.
- **Angle conventions.** Every angle is "above the horizontal" or "below the horizontal", one
  accepted value. Vector items state that i is horizontal and j is vertically upwards. Tests hold
  both.
- **Writer-assembled: a root to reject.** One item (`alevel-maths-q5-0111`, thrown at an angle
  from the top of a tower) leads to a quadratic in t. The `solve` check wants every real root
  exactly and cannot round, so the check is a value expression: the positive root written from the
  question's own numbers. The engine checks the value of that root; it does not check that the
  quadratic was set up correctly or that the right root was kept. The working states the other root
  and why it is rejected. This follows `alevel-maths-q3-0107`.
- **Wrong answers are refused.** Each answer was moved by one step in its last significant figure;
  `pnpm content:validate` refused all 12.
- **Not repeated.** A test holds that no item shares its set of numbers with a GCSE Physics motion
  item or with another item here.
- **Quotes.** 12 of 12 exact against the DfE document, one citation per item. No Pearson document
  was opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (6 distinct statements, in words and symbols); none has an engine proof of
  its own.

## Items, Mechanics: forces and Newton's first law (R1)

9 draft items in `content/items/alevel-maths/mechanics/forces/r1.json`: 7 numeric and 2 multiple
choice. 3 learning points with 3 items each: resultant force along a line; using Newton's first
law; what the forces say about the motion. Every item has a hint and an explanation. No engine
change was made: the existing value and matrix-mode checks were probed with a right and a wrong
answer for every numeric item before any was written.

- **Answers.** The 7 numeric answers are the value of an expression of the question's own forces,
  in newtons and exact (no g on this leaf, so nothing is rounded). One is worked out in matrix mode
  from forces given in i and j.
- **Writer-only keys: 2.** `alevel-maths-r1-0108` and `alevel-maths-r1-0109` ask what happens to a
  particle with balanced forces, and how the tension in a lift cable compares with the weight at a
  constant speed. The key is a statement in words that follows from Newton's first law. The engine
  can work out a resultant but cannot prove the conclusion drawn from it ("it keeps moving" and "it
  is at rest" would carry the same true number), so these keys are the writer's alone, approved
  item by item by the owner. The lead ruled that the idea "constant velocity is not the same as at
  rest" should be tested directly. A test caps such keys at 2 on this leaf.
- **Each wrong option is wrong for a stated reason.** In both choice items the working says why
  each wrong option fails: for example "at rest" when the question says the particle is moving.
- **Named unknowns.** Two questions name the unknown and give the unit with it ("a friction force
  of F N"; "(ai + bj) N"). Their answers are the plain numbers, with no unit of their own (owner's
  note), and each declares its subject so that an answer typed as "F = 480" or "b = -5" is marked
  right. A test holds both.
- **Wrong answers are refused.** Each numeric answer was changed by 1; `pnpm content:validate`
  refused all 7.
- **Signs.** Every question with a negative answer along a line states the direction taken as
  positive; a test holds this. The one vector item takes its signs from i and j.
- **Not repeated.** The vectors strand already has forces in i and j (`alevel-maths-j5-0104` to
  `0107`), and GCSE Physics has force and acceleration families. A test holds that no item here
  shares its numbers, or its i, j forces, with any of those or with another item here.
- **Quotes.** 9 of 9 exact against the DfE document, one citation per item. No Pearson document was
  opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All 9
  items list `facts` (5 distinct statements, in words); none has an engine proof of its own.

## Items, Mechanics: Newton's second law (R2)

12 draft items in `content/items/alevel-maths/mechanics/forces/r2.json`, all numeric. 4 learning
points with 3 items each: resultant force and acceleration; finding a force from the motion; the
second law in vector form; with the constant acceleration formulae. Every item has a hint and an
explanation. No engine change was made: the existing value and matrix-mode checks were probed with
a right and a wrong answer for every planned item before any was written.

- **Answers.** Every answer is the value of an expression of the question's own numbers, worked out
  by the engine. All 12 are exact, so nothing is rounded. 3 items give forces or an acceleration in
  i and j and are worked out in matrix mode (a magnitude by `norm`, two components). No multiple
  choice.
- **More than GCSE Physics asks.** The GCSE Physics families are one force and one step (find the
  acceleration, the force or the mass). Every item here combines more than one force or goes on to
  a second step, and a test holds that each check does so and uses the mass.
- **No weight and no g.** Vertical motion, lifts and weight belong to the next leaf (R3). Every item
  here is horizontal, or in i and j with the forces given; a test holds that no item mentions
  weight, gravity or g.
- **Writer-assembled.** In every item the expression is the writer's reading of the question: which
  forces oppose the motion, and which formula follows. The engine proves the value of that
  expression from the question's numbers; it does not prove the reading.
- **Signs and slowing down.** One item asks for the acceleration of a body that is slowing, with the
  direction of motion stated as positive, so the sign is required. One gives "the magnitude of the
  deceleration". No item asks for a bare "the deceleration"; a test holds this.
- **Still where the question says.** The braking item asks for the distance to rest, so the car is
  moving throughout; the block starts from rest and is pulled for the whole time asked.
- **Wrong answers are refused.** Each answer was changed by 1; `pnpm content:validate` refused all 12.
- **Not repeated.** A test holds that no item shares its numbers, or its i, j forces, with a GCSE
  Physics forces item, a vectors-strand forces item, a constant acceleration item (Q3), a first law
  item (R1, once it is on dev) or another item here.
- **Quotes.** 12 of 12 exact against the DfE document, one citation per item. No Pearson document
  was opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (5 distinct statements, in words and symbols); none has an engine proof of
  its own.

## Items, Mechanics: weight and motion under gravity (R3)

12 draft items in `content/items/alevel-maths/mechanics/forces/r3.json`, all numeric. 4 learning
points with 3 items each: weight and mass; vertical motion with a cable; falling and rising with
resistance; the value of g. Every item has a hint and an explanation. No engine change was made:
the existing value check was probed with a right and a wrong answer for every planned item before
any was written.

- **Answers.** Every answer is the value of an expression of the question's own numbers, worked out
  and rounded by the engine. No multiple choice.
- **The value of g and the figures it supports.** Every item states the g it uses, once: 9.8 m/s²
  (9 items) or 9.81 m/s² (3 items). The answer is asked for to the significant figures of that
  value, 2 or 3, and the check uses the same value. A test reads the g in each question and holds
  all of this. g = 10 is not used, because whether it has 1 or 2 significant figures is arguable
  (lead's ruling).
- **More than W = mg.** The GCSE Physics weight family is one multiplication. Every item here
  converts a unit (grams, tonnes, kilonewtons), combines the weight with a tension or a resistance,
  or goes on to a second step; a test holds that no check is a single multiplication.
- **Writer-assembled.** In every item the expression is the writer's reading of the question: which
  way each force acts (air resistance against the motion) and which formula follows. The engine
  proves the value and the rounding of that expression.
- **Signs.** A signed acceleration is asked for with upwards stated as positive (3 items). Where
  only a size is wanted the item asks for "the magnitude of the acceleration". No item asks for a
  bare "the deceleration"; a test holds this.
- **Still where the question says.** The package dropped from 60 m has fallen 25 m at the time
  asked, so it is still in the air (the working says so). The ball is asked about "while it is
  rising". The other items ask about an instant of steady motion on a cable or in free fall.
- **Named unknowns.** No item here names an unknown letter. The test that a numeric item whose
  question says "find the value of" a letter declares that letter as its answer subject, so
  "F = 480" is marked right, began here for the forces leaves (R); it now covers the whole subject
  (see "Named unknowns declare their subject").
- **Wrong answers are refused.** Each answer was moved by one step in its last significant figure;
  `pnpm content:validate` refused all 12.
- **Not repeated.** A test holds that no item shares its numbers with a GCSE Physics weight or
  forces item, a constant acceleration item (Q3), a projectiles item (Q5), a first or second law
  item (R1, R2) or another item here.
- **Quotes.** 12 of 12 exact against the DfE document, one citation per item. No Pearson document
  was opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (5 distinct statements, in words and symbols); none has an engine proof of
  its own.

## Items, Mechanics: friction (R6)

12 draft items in `content/items/alevel-maths/mechanics/forces/r6.json`, all numeric. 3 learning
points with 4 items each: a rough horizontal surface; limiting friction and statics (one on a rough
slope); motion on a rough inclined plane. Every item has a hint and an explanation. No engine
change was made. The tests for this leaf were written and seen to fail before any item was built.

- **Scope, and what is not placed.** Plan agreed with the lead on 2026-12-22. Every item is on a
  rough surface, so each sits under the leaf's quote (coefficient of friction; motion of a body on
  a rough surface; limiting friction and statics); a test holds that every item says "rough" and
  none says "smooth". **Smooth inclined planes were not placed under any leaf when these items were written**: they
  were left out of R5 (whose quote is about adding forces and motion in a plane) and are not
  covered by this quote either. The lead has since placed them under R2 (ruling 2026-12-22); see
  "forces that need resolving (R2, second file)" below.
- **Answers.** Every answer is the value of an expression of the question's own numbers, worked out
  and rounded by the engine. Each item states the g it uses once: 9 use 9.8 m/s² and ask for 2
  significant figures, 3 use 9.81 m/s² and ask for 3, which a test holds. No multiple choice, so no
  key is the writer's alone. Angles in degrees are converted inside the check.
- **Moving or not is said, never assumed.** Every item says the body is sliding, is projected, is
  on the point of sliding, is in limiting equilibrium, or asks for the greatest force without it
  moving; a test holds this. Where a body slides down a slope under friction alone (r6-0109 to
  0111), a test checks tan θ is more than μ, so it really would slide. In r6-0102 the 75 N pull is
  more than the limiting friction of 41.16 N. Friction is never taken above μR.
- **Writer-assembled.** In every item the expression is the writer's reading of the question; the
  engine proves its value, not the reading. Per item:
  r6-0101, 0105, 0108: R = mg on a horizontal surface with no other vertical force;
  r6-0102, 0103: friction μmg opposes the pull, then F = ma;
  r6-0104: friction alone slows the stone, a = μg, then v² = u² + 2as to rest;
  r6-0106: the rope's vertical part reduces R (R = mg - T sin 30°); the check is the writer's
  rearrangement of the two resolved equations for T;
  r6-0107: friction balances mg sin 22° along the plane (friction acts up the plane);
  r6-0109 to 0111: R = mg cos θ, with mg sin θ down the plane and friction up it;
  r6-0112: the particle moves up, so friction acts down the plane with the weight component.
- **Signs.** r6-0112 asks for an acceleration with up the plane stated as positive, so the sign is
  required. No item asks for a deceleration.
- **Named unknown.** r6-0103 and r6-0108 ask for the value of μ and declare `answer.subject`, so
  "μ = 0.37" is marked right. They have no unit.
- **Still where the question says.** r6-0104 asks for the distance to rest, so the stone is moving
  throughout; r6-0111 asks for the speed after sliding 3 m down, which fixes where it is; r6-0112
  asks only about the motion up the plane.
- **Wrong answers are refused.** Each answer was changed by one in its last figure;
  `pnpm content:validate` refused all 12.
- **Not repeated.** A test holds that no item shares its numbers (g aside) with a GCSE Physics
  forces item, a vectors-strand forces item (J5), a Q3, Q5 or R1 to R5 item on dev, or another item
  here. R4 and R5 were not on dev when this was written; the same comparison was run by hand
  against their branches and found nothing shared.
- **Quotes.** 12 of 12 exact against the DfE document, one citation per item. No Pearson document
  was opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (7 distinct statements, in words and symbols); none has an engine proof of
  its own.

## Items, Mechanics: moments (S1)

12 draft items in `content/items/alevel-maths/mechanics/moments/s1.json`, all numeric. 4 learning
points with 3 items each: the moment of a force; a light rod on a pivot; a uniform beam on two
supports; on the point of tilting. Every item has a hint and an explanation. No engine change was
made. The tests for this leaf were written and seen to fail before any item was built.

- **Scope.** Plan agreed with the lead on 2026-12-22, kept to the leaf's "simple static contexts":
  horizontal rods, every force vertical, nothing moving. No ladder, no friction, no force at an
  angle and no non-uniform rod with an unknown centre of mass; a test holds that none appears and
  that every item says its rod is light or uniform.
- **Answers.** Every answer is the value of an expression of the question's own numbers, worked out
  by the engine. 8 are exact. 3 work a weight out from a mass and state g once (2 with 9.8 m/s², to
  2 significant figures; 1 with 9.81 m/s², to 3), which a test holds. 1 (s1-0106) has no g and is
  rounded to 3 significant figures. In s1-0110 g cancels, so none is given. No multiple choice, so
  no key is the writer's alone.
- **Senses.** s1-0102 asks for a signed total moment and states "taking anticlockwise as positive";
  it and s1-0103 say which end of the rod is on the left, so each sense is fixed by the question.
  s1-0103 asks for a magnitude.
- **Writer-assembled.** In every item the expression is the writer's reading of the question; the
  engine proves its value, not the reading. Per item, the point moments are taken about and the
  distances from it:
  s1-0101, about the nut, 0.24 m;
  s1-0102, about A, 0.8 m (anticlockwise) and 1.5 m (clockwise);
  s1-0103, about M, 2 m, 2 m and 1 m, with senses +, -, -;
  s1-0104, about P, 0.6 m and 1.4 m against 2 m;
  s1-0105, about C, 1.2 m against 1.8 m and the unknown; the check is the rearranged equation;
  s1-0106, about the hinge A, 1.5 m against 0.9 m;
  s1-0107, about A, weight at 3 m and load at 2 m against the reaction at 6 m;
  s1-0108, about A for the reaction at C (2 m and 1 m against 3 m), then vertical resolution;
  s1-0109, about P, weight at 2 m and load at 1 m against the reaction at 4 m;
  s1-0110, about C, weight at 1 m against the person at 1.5 m;
  s1-0111, about D, weight at 1 m against the load at the unknown distance;
  s1-0112, about D, weight at 0.5 m against the force at 1 m.
- **Really resting, really on the rod.** In the three two-support items both reactions are
  positive (s1-0107: about 360 N and 280 N; s1-0108: 240 N and 180 N; s1-0109: about 309 N and
  162 N), so the beam does rest on both. In s1-0105 the point found (1.5 m from C) is between C
  and B, and in s1-0111 the point found (0.4 m from D) is on the beam; the explanations say so.
  Every tilting item says "on the point of tilting about" a named support; a test holds this.
- **Positions.** Every distance is measured from a named point, which a test holds.
- **Owner's review edit (2026-12-22).** One sentence of s1-0104 was reworded at the owner's
  request ("act at distances of 0.6 m and 1.4 m from P, respectively"). No number, answer, working
  or check changed; a test holds the wording.
- **Wrong answers are refused.** Each answer was changed by one in its last digit (280 to 281);
  `pnpm content:validate` refused all 12.
- **Not repeated.** A test holds that no item shares its numbers (g aside) with a GCSE Physics
  moments item, an earlier A-Level mechanics item on dev (Q and R leaves) or another item here.
  R4, R5 and R6 were not on dev when this was written; the same comparison was run by hand against
  their branches and found nothing shared.
- **Quotes.** 12 of 12 exact against the DfE document, one citation per item. No Pearson document
  was opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (7 distinct statements, in words and symbols); none has an engine proof of
  its own.

## Items, Mechanics: resultant forces and motion in a plane (R5)

12 draft items in `content/items/alevel-maths/mechanics/forces/r5.json`, all numeric. 4 learning
points with 3 items each: the resultant of two forces; resolving a force; dynamics in i and j;
three or more forces. Every item has a hint and an explanation. No engine change was made. Plan
agreed with the lead on 2026-12-22: the smooth inclined plane is left to R6 with friction, so every
item here stays inside the leaf's quote (addition of forces, resultant forces, dynamics in a
plane).

- **Answers.** Every answer is the value of an expression of the question's own numbers, worked out
  by the engine. 9 are rounded by the engine to 3 significant figures, which the question asks for;
  3 are exact (8.5 N, 14 m/s and p = -2). 2 items give forces in i and j and are worked out in
  matrix mode (a magnitude by `norm`, a direction from two entries). No multiple choice, so no key
  is the writer's alone.
- **Angles.** The engine's value check works in radians, so each angle in degrees is converted
  inside the check (`50*pi/180`, and `*180/pi` for an angle asked for), as on Q5.
- **Direction conventions.** 3 items ask for a direction. Each says how it is measured: the angle
  between the resultant and a named force, or the angle anticlockwise from i or from the positive
  x-direction. In those two the resultant has both components positive, so the angle is the
  acute one the working finds; the explanation says so. A test holds that every angle question
  states its convention.
- **Writer-assembled.** In every item the expression is the writer's reading of the question; the
  engine proves the value of that expression, not the reading. The resolving set-ups are:
  r5-0103, 6 cos 50° along the 9 N force and 6 sin 50° at right angles to it;
  r5-0104, the horizontal component is 46 cos 35°;
  r5-0105, the forward pull is 90 cos 28°, less the resistance;
  r5-0106, each tension has its cosine component along the canal and the two add;
  r5-0111, the 25 N force is 25 cos 60° in x and 25 sin 60° in y, with the 10 N force taken off y.
  Other writer's steps: r5-0101, 0102, 0110 and 0112 treat stated perpendicular forces by
  Pythagoras or a tangent; r5-0107 takes speed as acceleration times time from rest; r5-0108 takes
  the acceleration to be along the resultant; r5-0109 is the writer's rearrangement of "the
  resultant is parallel to (3i - 4j)" for p, and the check is that rearranged expression.
- **Named unknown.** r5-0109 asks for the value of p and declares `answer.subject`, so "p = -2" is
  marked right. It has no unit.
- **Not R1, R2 or R6.** A test holds that every item has forces in more than one direction, and
  that none mentions g, a slope, a rough surface, friction or a deceleration.
- **Still where the question says.** r5-0107 starts from rest on a smooth plane with constant
  forces, so it moves in a straight line for the whole 3.5 s; r5-0112 asks about one instant.
- **Wrong answers are refused.** Each answer was changed by one in its last figure;
  `pnpm content:validate` refused all 12.
- **Not repeated.** A test holds that no item shares its numbers, or its i, j forces, with a GCSE
  Physics forces item, a vectors-strand forces item (J5), a Q3, Q5 or R1 to R4 item on dev, or
  another item here. R4 was not on dev when this was written; the same comparison was run by hand
  against its branch and found nothing shared.
- **Quotes.** 12 of 12 exact against the DfE document, one citation per item. No Pearson document
  was opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (7 distinct statements, in words and symbols); none has an engine proof of
  its own.

## Items, Statistics: populations, samples and sampling techniques (K1)

12 draft items in `content/items/alevel-maths/statistics/sampling/k1.json`: 9 numeric and 3
multiple choice. 4 learning points with 3 items each: sampling in proportion; random and
equal-interval samples; estimating from a sample; choosing and criticising a method. Every item has
a hint and an explanation. No engine change was made. This is the first Statistics leaf (owner's
go relayed by the lead, 2026-12-22). The tests for this leaf were written and seen to fail before
any item was built.

- **What the DfE document says.** Content reference K1 has four statements (page 12 of the document
  in "Source read", the copy fetched on 2026-12-01): "Understand and use the terms ‘population’ and
  ‘sample’"; "Use samples to make informal inferences about the population"; "Understand and use
  sampling techniques, including simple random sampling and opportunity sampling"; and "Select or
  critique sampling techniques in the context of solving a statistical problem, including
  understanding that different samples can lead to different conclusions about the population".
  The topic tree's leaf carries the second. **Each item cites the statement it rests on** (7 the
  third, 2 the second, 2 the fourth, 1 the first), which a test holds.
- **Only the two techniques the DfE names are named.** Simple random sampling and opportunity
  sampling. Sampling in proportion to group size and taking names at equal intervals are described
  in plain words and never given a label; a test holds that no item, hint, explanation or fact uses
  another technique's name. This is the lead's ruling of 2026-12-22.
- **Nothing from the large data set.** It is a Pearson resource; no item uses or mentions it.
- **Numeric answers (9).** Each is the value of an expression of the question's own numbers, worked
  out by the engine, and all are exact (8 whole numbers and the fraction 1/24). The engine has no
  statistics check: it proves the arithmetic, not the statistics. The writer's reading in each:
  k1-0101 to 0103, a group's share of the sample equals its share of the population;
  k1-0104, interval = list size ÷ sample size; k1-0105, the 12th name is 11 intervals after the
  first; k1-0106, each member of a simple random sample of n from N is included with probability
  n/N; k1-0107, the claim predicts 5% of the sample size; k1-0108, each estimate is sample mean ×
  number of households; k1-0109, the two samples are pooled by adding counts and sizes.
- **More than GCSE asks.** GCSE Maths already has one-step estimates from a sample. The estimating
  items here compare a sample with a claim, compare two samples' estimates, or pool two samples.
- **Multiple choice keys (3) are the writer's alone.** Which method is a simple random sample
  (k1-0110), the name of a method with a fair criticism of it (k1-0111), and why two sample means
  differ (k1-0112) are statements in words that the engine cannot prove. A test caps such keys at 3
  on this leaf, requires four distinct options, and requires the keys to sit in different slots
  (they are third, first and fourth). The lead hand-checks each and flags them to the owner.
- **Estimates say so.** Every item that asks for an estimate says the sample is random; a test
  holds this. k1-0107 says in its explanation that the difference alone does not disprove the
  claim.
- **Wrong answers are refused.** Each of the 9 numeric answers was changed (by 1, or to 1/25);
  `pnpm content:validate` refused all 9.
- **Not repeated.** A test holds that no numeric item shares its numbers with a GCSE Maths sampling
  item or another item here.
- **Owner's review edits (2026-12-22).** Two wording changes at the owner's request: k1-0104's
  prompt now describes the list as divided into 45 consecutive groups of equal size with one name
  taken from the same position in each, and k1-0111 says "40 adults from the town". No
  answer, option, working or check changed; a test holds both wordings.
- **Extra citations (2026-12-22).** After a capped review said one quote did not cover what each
  item in words asks, the three multiple choice items cite every K1 statement they rest on:
  k1-0110 two, k1-0111 two and k1-0112 three, all exact. Citations only (lead ruling): no prompt,
  option, answer, hint, explanation or fact changed. A test holds which statements each cites.
- **Quotes.** 16 of 16 citations exact against the DfE document, across the 12 items. No Pearson document
  was opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (7 distinct statements); none has an engine proof of its own.

## Items, Mechanics: Newton's third law, equilibrium and connected particles (R4)

12 draft items in `content/items/alevel-maths/mechanics/forces/r4.json`: 11 numeric and 1 multiple
choice. 4 learning points with 3 items each: Newton's third law and contact forces; equilibrium of
a particle; connected particles on a line; particles over a smooth pulley. Every item has a hint
and an explanation. No engine change was made: the existing value and matrix-mode checks were
probed with a right and a wrong answer for every numeric item before any was written.

- **Answers.** The 11 numeric answers are the value of an expression of the question's own numbers,
  worked out by the engine. 6 use g = 9.8 m/s², stated in the question, and are rounded by the
  engine to 2 significant figures; 1 (a force resolved at an angle) is asked for to 3; 4 are exact.
- **Writer-only key: 1.** `alevel-maths-r4-0103` asks which force is the third law pair of a
  book's weight. The key is a statement in words, so the engine has nothing to prove and no check
  is attached. Weight and normal reaction, the usual wrong pairing, is one of the options, and the
  working says why each wrong option fails. A test caps such keys at 1 on this leaf and holds that
  a normal reaction option is present (lead's ruling).
- **Scope against R5 and R6.** Every table and pulley is smooth and no item has friction (R6). All
  motion is along a line; inclined planes are left to R5. Resolving a force at an angle appears in
  one equilibrium item only. Tests hold the friction and the resolving limits.
- **Angles.** The one angle in degrees appears in its item's check as `25*pi/180`, as on Q5.
- **Writer-assembled.** In every numeric item the expression is the writer's reading of the
  question. For connected particles it collapses two equations of motion into one expression: for
  example the tension over a pulley is checked as `2*6*2*9.8/(6 + 2)`. The engine proves the value
  and rounding of that expression; the working shows both equations so the reader can check the
  step the engine cannot.
- **Still where the question says.** Pulley and tow items ask for an acceleration, a tension or a
  force "while both are moving freely", "while A is moving towards the pulley" or "while they are
  slowing down", so no particle has reached the pulley, the floor or rest. No item goes on to a
  distance or a time.
- **Wrong answers are refused.** Each numeric answer was moved by one step in its last figure;
  `pnpm content:validate` refused all 11.
- **Not repeated.** A test holds that no item shares its numbers, or its i, j forces, with a GCSE
  Physics forces or weight item, a vectors-strand forces item, a Q3, R1, R2 or R3 item (once on
  dev) or another item here.
- **Owner's review edits (2026-12-22).** Two wording changes at the owner's request: r4-0103 now
  asks "Which force forms a Newton's third law pair with the weight of the book?", and r4-0112 adds
  "The part of the string between A and the pulley is horizontal." No option, answer, working or
  check changed; a test holds both wordings.
- **After a capped review (2026-12-22).** Two fixes. Citations (lead ruling, citations only): DfE
  reference R4 reads in full "Understand and use Newton’s third law; equilibrium of forces on a
  particle and motion in a straight line (...); application to problems involving smooth pulleys
  and connected particles", and the leaf carries only the middle part. r4-0101 to 0103 now also
  cite "Understand and use Newton’s third law", and r4-0107 to 0112 also cite "application to
  problems involving smooth pulleys and connected particles"; both are exact, same page. Working
  (owner's wording): r4-0108's explanation stopped at "T = 1200 + 3000" and now ends "= 4200 N".
  No prompt, option, answer or check changed; a test holds the citations and the ending.
- **Quotes.** 21 of 21 citations exact against the DfE document, across the 12 items. The leaf's quote is
  the part of the DfE statement that this leaf covers. No Pearson document was opened or quoted, no
  item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (7 distinct statements, in words); none has an engine proof of its own.

## Items, Statistics: mutually exclusive and independent events (M1)

12 draft items in `content/items/alevel-maths/statistics/probability/m1.json`, all numeric. 4
learning points with 3 items each: mutually exclusive events; independent events; combining
events; independent trials in context. Every item has a hint and an explanation. No engine change
was made. The tests for this leaf were written and seen to fail before any item was built.

- **What the DfE document says.** Content reference M1 has two statements: "Understand and use
  mutually exclusive and independent events when calculating probabilities" and "Link to discrete
  and continuous distributions". Every item cites the first. **The second has no item here**: it
  belongs with the distributions leaves (N1, N2) and is recorded for them (lead ruling,
  2026-12-22).
- **Said, never assumed.** Every question says in words that its events are mutually exclusive or
  that they (or its trials) are independent; a test holds this. 3 items are on mutually exclusive
  events and 9 on independent ones; the three context items also use the fact that different
  orders are mutually exclusive, which their explanations say.
- **Not M2.** No conditional probability, tree diagram, Venn diagram or two-way table: those are
  the next leaf. A test holds that none appears.
- **Answers.** Every answer is the value of an expression of the question's own numbers, worked out
  by the engine, and all are exact: 10 as decimals and 2 as fractions in their simplest form, and
  each question says which form to give. No multiple choice, so no key is the writer's alone.
- **Writer-assembled.** The expression in each item is the writer's reading of the question: which
  rule applies (add for mutually exclusive, multiply for independent, 1 minus for "not" and "at
  least one", and P(A or B) = P(A) + P(B) - P(A and B)). In m1-0108 the check is the writer's
  rearrangement of 0.7 = 0.4 + p - 0.4p for p. In m1-0110 and m1-0111 the count of orders (2 and 3)
  is the writer's. The engine proves the value, not the reading.
- **Named unknown.** m1-0108 asks for the value of p and declares `answer.subject`.
- **A change from the plan.** The plan had an item asking for P(A) × P(B) - P(A and B) as a test of
  independence. It read awkwardly, so m1-0109 asks instead for P(A and not B) for independent
  events; the lead was told with the answers.
- **Wrong answers are refused.** Each answer was changed by one in its last digit (or to a nearby
  fraction); `pnpm content:validate` refused all 12.
- **Not repeated.** A test holds that no item shares its numbers with a GCSE Maths probability item
  or another item here. It caught one while the items were being written (m1-0105), whose numbers
  were changed before anything was committed.
- **Owner's review edit (2026-12-22).** m1-0112's prompt was reworded at the owner's request to
  say "The outcomes of all shots are mutually independent." No answer, working, hint or check
  changed; a test holds the whole prompt.
- **Quotes.** 12 of 12 exact against the DfE document, one citation per item. No Pearson document
  was opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (7 distinct statements); none has an engine proof of its own.

## Items, Statistics: averages, spread and standard deviation (L3)

12 draft items in `content/items/alevel-maths/statistics/data/l3.json`, all numeric. 4 learning
points with 3 items each: the standard deviation of a data set; from summary statistics; from a
frequency table; interpreting the mean and standard deviation. Every item has a hint and an
explanation. No engine change was made. The tests for this leaf were written and seen to fail
before any item was built.

- **Leaves held for diagrams (lead ruling, 2026-12-22).** L1 (diagrams for single-variable data)
  and L2 (scatter diagrams, regression lines and correlation) **wait on diagram support**: the
  content has no diagrams, and describing a histogram, box plot or scatter diagram in words is not
  interpreting one. No item exists for either. L3 is the next leaf that needs no diagram.
- **What the DfE document says.** Content reference L3 has two statements: "Interpret measures of
  central tendency and variation, extending to standard deviation" and "Be able to calculate
  standard deviation, including from summary statistics". The second runs over a page break in the
  DfE file (the page number falls between "summary" and "statistics"), so the quote checker matches
  it only nearly. **Every item therefore cites the first statement**, which the checker matches
  exactly; the second is quoted here by hand from the same page of the same file and is not used as
  a citation.
- **Divide by n, and say so.** The DfE document does not say whether a standard deviation divides
  by n or by n - 1, and no board document is read. So every item that asks for a variance or a
  standard deviation, or gives one to work back from, states the formula in the question
  (variance = Σx²/n - x̄², or with Σfx²/Σf for a frequency table). A test holds this and that no
  item divides by n - 1. This is the lead's ruling of 2026-12-22.
- **Answers.** Every answer is the value of an expression of the question's own numbers, worked out
  by the engine: the data values, or n, Σx and Σx², exactly as the question gives them. 6 are exact
  (9.2, 4, 20.96, 3825, 2.25 and 18) and 6 are rounded by the engine to 3 significant figures,
  which the question asks for. No multiple choice, so no key is the writer's alone.
- **Writer-assembled.** The expression in each item is the writer's reading: which formula applies,
  and in l3-0106 the rearrangement Σx² = n(σ² + x̄²); in l3-0112 that removing a value takes 1 from
  n, the value from Σx and its square from Σx². The engine proves the value, not the reading.
- **More than GCSE asks.** GCSE Maths has the mean of a list and of a table. Only one item here
  asks for a mean alone from a table (l3-0107), and one a combined mean (l3-0111); the rest are
  about variance or standard deviation, which GCSE does not have.
- **Left out.** Coding (y = (x - a)/b), which the DfE wording does not name; estimates from grouped
  data, which belong with histograms; anything from the large data set, a Pearson resource.
- **Wrong answers are refused.** Each answer was changed by one in its last digit;
  `pnpm content:validate` refused all 12.
- **Not repeated.** A test holds that no item shares its numbers with a GCSE Maths averages or
  sampling item or another item here.
- **Owner's review edit (2026-12-22).** l3-0110's explanation was reworded at the owner's request
  and no longer calls the mark unusually high. No prompt, answer, hint or check changed; a test
  holds the whole explanation.
- **Units declared (2026-12-22, review finding).** l3-0103 and l3-0109 ask for an answer in
  kilograms but did not declare `answer.unit`, so "0.642 kg" was marked wrong. Both now declare
  `kg`: marking data only, no wording changed. A test holds it, and the app's marker was run on
  both (refused before, accepted now; the plain number is accepted either way).
- **Quotes.** 12 of 12 exact against the DfE document, one citation per item. No Pearson document
  was opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (7 distinct statements); none has an engine proof of its own.

## Items, Statistics: conditional probability (M2)

12 draft items in `content/items/alevel-maths/statistics/probability/m2.json`, all numeric. 4
learning points with 3 items each: the conditional probability formula; conditional probability
from counts; two-stage problems; reversing the condition. Every item has a hint and an
explanation. No engine change was made. The tests for this leaf were written and seen to fail
before any item was built.

- **What the DfE document says.** Content reference M2 has two statements: "Understand and use
  conditional probability, including the use of tree diagrams, Venn diagrams, two-way tables" and
  "Understand and use the conditional probability formula", followed by the formula
  P(A | B) = P(A ∩ B)/P(B) set out over three lines. The quote checker cannot match a statement
  laid out like that exactly, so **every item cites the first statement**, as on L3; the formula
  items rest on the second as well, which is recorded here and not used as a citation.
- **Why this leaf does not wait for diagrams (lead ruling, 2026-12-22).** A tree diagram or a Venn
  diagram is the pupil's method here, not something to be read off. Every question gives its
  probabilities or counts in words, and none shows a diagram or a table; a test holds that no
  prompt refers to one. Two-way counts are given in a sentence, since the app is not assumed to
  show tables.
- **Conditions are said in words.** Every question says "given that", "if", "of those" or "without
  replacement"; where the notation P(A | B) is used (the three formula items) the question explains
  it. A test holds both.
- **Answers.** Every answer is the value of an expression of the question's own numbers, worked out
  by the engine, and all are exact: 4 decimals, 7 fractions in their simplest form and 1 count
  (m2-0106). Each question says which form to give. No multiple choice, so no key is the writer's
  alone.
- **Writer-assembled.** The expression in each item is the writer's reading: which group the
  condition restricts to (m2-0104 to 0106), which path or paths are followed (m2-0107 to 0109), and
  in the three reversing items (m2-0110 to 0112) the ratio of one path to all the paths that reach
  the outcome. The engine proves the value, not the reading. m2-0109 gives one figure that is not
  needed (the probability of a late bus when it does not rain), and its explanation says so.
- **Wrong answers are refused.** Each answer was changed by one in its last digit (or to a nearby
  fraction); `pnpm content:validate` refused all 12.
- **Not repeated.** A test holds that no item shares its numbers with a GCSE Maths probability
  item, an M1 item on dev or another item here. It caught one while the items were being written
  (m2-0112), whose numbers were changed before anything was committed. M1 was not on dev when this
  was written; the same comparison was run by hand against its branch and found nothing shared.
- **Owner's review edits (2026-12-22).** m2-0106's prompt was reworded at the owner's request (the
  person is chosen from the whole survey, and the question asks for "the number of people who own
  both"). m2-0109's prompt, hint and explanation say "not late" where they said "on time". No answer or
  check changed; a test holds the four texts.
- **Quotes.** 12 of 12 exact against the DfE document, one citation per item. No Pearson document
  was opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (7 distinct statements); none has an engine proof of its own.

## Items, Statistics: outliers and cleaning data (L4)

12 draft items in `content/items/alevel-maths/statistics/data/l4.json`: 9 numeric and 3 multiple
choice. 4 learning points with 3 items each: outliers by a quartile rule; outliers by a standard
deviation rule; cleaning data; keep, correct or remove. Every item has a hint and an explanation.
No engine change was made. The tests for this leaf were written and seen to fail before any item
was built.

- **What the DfE document says.** Content reference L4 has three statements: "Recognise and
  interpret possible outliers in data sets and statistical diagrams"; "Select or critique data
  presentation techniques in the context of a statistical problem"; and "Be able to clean data,
  including dealing with missing data, errors and outliers". Items cite the first and the third.
  **The second (data presentation techniques) has no item and waits on diagram support**, as do
  outliers in statistical diagrams (lead ruling, 2026-12-22). A test holds that no item here leans
  on a diagram.
- **The outlier rule is stated in each question.** The DfE document gives no rule for what counts
  as an outlier, and no board document is read. So each numeric outlier item states the rule it
  uses: more than 1.5 × the interquartile range beyond a quartile (l4-0101 to 0103), or more than 2
  standard deviations from the mean (l4-0104 to 0106). A test holds this. l4-0105 also states the
  standard deviation formula, dividing by n. Lead ruling, 2026-12-22.
- **Numeric answers (9).** Each is the value of an expression of the question's own numbers, worked
  out by the engine, and all are exact. The writer's reading in each: l4-0101 to 0103, boundary =
  quartile ± 1.5 × (upper quartile - lower quartile); l4-0104 to 0106, boundary = mean ± 2 ×
  standard deviation (l4-0106 rearranged for the standard deviation); l4-0107, the total is
  corrected by taking out the wrong reading and putting in the right one; l4-0108, a removed
  reading leaves the total and leaves one fewer; l4-0109, the missing value is the full total less
  the recorded total. Each cleaning item says what was done to the data and why.
- **Multiple choice keys (3) are the writer's alone.** What to do with an impossible value
  (l4-0110), whether to keep a genuine extreme value (l4-0111), and which measure an outlier
  affects least (l4-0112) are judgements in words that the engine cannot prove. A test caps such
  keys at 3 on this leaf, requires four distinct options, and requires the keys to sit in different
  slots (they are fourth, second and third). l4-0110 and l4-0111 cite both statements they rest on.
  The lead hand-checks each and flags them to the owner.
- **Wrong answers are refused.** Each of the 9 numeric answers was changed by one in its last
  digit; `pnpm content:validate` refused all 9.
- **Not repeated.** A test holds that no numeric item shares its numbers with a GCSE Maths averages
  or sampling item, an L3 item on dev, or another item here.
- **Quotes.** 14 of 14 citations exact against the DfE document, across the 12 items. No Pearson
  document was opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (7 distinct statements); none has an engine proof of its own.

## Items, Statistics: discrete distributions and the binomial distribution (N1)

12 draft items in `content/items/alevel-maths/statistics/distributions/n1.json`, all numeric. 4
learning points with 3 items each: discrete probability distributions; binomial probabilities;
binomial ranges; the binomial as a model. Every item has a hint and an explanation. No engine
change was made. The tests for this leaf were written and seen to fail before any item was built.

- **What the DfE document says.** Content reference N1 is one statement: "Understand and use simple,
  discrete probability distributions (calculation of mean and variance of discrete random variables
  is excluded), including the binomial distribution, as a model; calculate probabilities using the
  binomial distribution". Every item cites it. **No item uses the mean, variance or standard
  deviation of a random variable**, which the statement excludes; a test holds this over prompts,
  hints, explanations and facts. This is also where M1's "link to discrete ... distributions"
  statement is picked up: the values of a random variable are mutually exclusive and binomial
  trials are independent, which the facts and explanations here say.
- **Limit: the engine has no nCr.** A value check cannot read nCr, a factorial or binomial(n, r);
  it reads plain arithmetic (probed 2026-12-22, no engine change). So each binomial coefficient is
  written into the check as a product from the question's n and r, and **that coefficient is the
  writer's step**, listed here for hand-checking (lead ruling, 2026-12-22):
  n1-0104, (4×3)/(2×1) = 6; n1-0105, 1 way (no coefficient); n1-0106, (6×5×4)/(3×2×1) = 20;
  n1-0107, 1 way for X = 0 and 5 ways for X = 1; n1-0108, 1 way (complement of X = 0);
  n1-0109, 3 ways for X = 1 and 3 ways for X = 2; n1-0110, 4 ways; n1-0111, (5×4)/(2×1) = 10;
  n1-0112, 1 way (complement of none).
- **Small n, exact answers.** Every binomial item has n ≤ 6, so its answer is exact and needs no
  calculator distribution function or rounding; a test holds n ≤ 6 and that no answer is rounded.
  Larger n, cumulative tables and calculator functions are left out and are recorded here as not
  covered.
- **Answers.** Every answer is the value of an expression of the question's own numbers, worked out
  by the engine: 9 exact decimals and 3 fractions in their simplest form, and each question says
  which form to give. No multiple choice, so no key is the writer's alone.
- **Notation explained.** Each of the six items that write X ~ B(n, p) explains it in the question;
  a test holds this. The three context items state a fixed number of independent trials with the
  same probability each time, in words.
- **Named unknowns.** n1-0101 (p) and n1-0103 (k) declare `answer.subject`.
- **Wrong answers are refused.** Each answer was changed by one in its last digit (or to a nearby
  fraction); `pnpm content:validate` refused all 12.
- **Not repeated.** A test holds that no item shares its numbers with a GCSE Maths probability
  item, an M1 to M3 item on dev or another item here. M1 to M3 were not all on dev when this was
  written; the same comparison was run by hand against their branches and found nothing shared.
- **Owner's review edits (2026-12-22).** The explanations of n1-0110 to 0112 now say the count
  "follows the binomial distribution B(n, p)" where they said it "is B(n, p)". No prompt, hint,
  answer or check changed; a test holds the three sentences.
- **Quotes.** 12 of 12 exact against the DfE document, one citation per item. No Pearson document
  was opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (6 distinct statements); none has an engine proof of its own.

## Items, Statistics: choosing a distribution (N3)

12 draft items in `content/items/alevel-maths/statistics/distributions/n3.json`: 7 numeric and 5
multiple choice. 4 learning points with 3 items each: reading off a binomial model; where a Normal
model breaks; when the binomial is not appropriate; which model and why. Every item has a hint and
an explanation. No engine change was made. The tests for this leaf were written and seen to fail
before any item was built.

- **Leaves held for an engine check (lead ruling, 2026-12-22).** N2 (the Normal distribution) and
  O3 (hypothesis tests for the mean of a Normal distribution) **wait on a Normal probability check
  in the maths engine**: its value check has no Normal distribution function (probed 2026-12-22),
  so it cannot work out or check a Normal probability. No item exists for either. Supplying the
  probabilities in the question was considered and rejected, because finding them is most of what
  N2 asks. The engine check is not in this workstream's lane; the lead has raised it.
- **What the DfE document says.** Content reference N3 is one statement: "Select an appropriate
  probability distribution for a context, with appropriate reasoning, including recognising when
  the binomial or Normal model may not be appropriate". Every item cites it.
- **No held N2 material.** Items use only the shape of a Normal model in words (continuous,
  symmetrical, unbounded) and one stated rule. No item asks for a Normal probability; a test holds
  this.
- **The 3 standard deviations rule is stated in each question that uses it** (n3-0104 to 0106):
  "In a Normal model, almost all values lie within 3 standard deviations of the mean." The engine
  cannot derive it, so it is given, as the outlier rules were on L4; a test holds this.
- **Numeric answers (7).** Each is the value of an expression of the question's own numbers, worked
  out by the engine, and all are exact. Three are deliberately light, because the work is reading
  the model off the context: n3-0101 (p = 1/6), n3-0102 (n = 15, with the 40 a distractor) and
  n3-0112 (n × p = 2.5); their checks are a single number or product. n3-0103 rearranges n × p = 14.
  n3-0104 to 0106 show where a Normal model allows impossible values (a waiting time of -3.5
  minutes, a mark of 23 out of 20, a height of 0 only 1.5 standard deviations below the mean).
- **Multiple choice keys (5) are the writer's alone**, on this leaf only (lead ruling, 2026-12-22;
  the cap elsewhere is 3). Choosing a model and saying why is judgement in words that the engine
  cannot prove. In n3-0107 to 0109 **exactly one binomial condition plainly fails** and the
  question makes the others hold: no fixed number of trials (tossing until a head); the
  probability differs between trials (shots from different distances, stated to be independent);
  the trials are not independent (wet days, with the same probability each day and 7 days).
  n3-0110 chooses the binomial for a count in a sample from a very large batch; n3-0111 rules out
  both models for a skewed waiting time. A test caps the keys at 5 and requires four distinct
  options. **Slots:** five keys cannot all be in different slots of four, so the test requires
  every slot to be used and none more than twice (they are second, fourth, first, third, second).
  The lead hand-checks each and flags all five to the owner.
- **Expected number.** n3-0103 and n3-0112 use n × p, called the "expected number" at the owner's
  choice (see the review edits below); no item uses the variance of a random variable.
- **Wrong answers are refused.** Each of the 7 numeric answers was changed (by one in its last
  digit, or to 1/7); `pnpm content:validate` refused all 7.
- **Not repeated.** A test holds that no numeric item shares its numbers with a GCSE Maths
  probability item, an M1 to M3, N1, L3 or L4 item on dev, or another item here; the same
  comparison was run by hand against the branches not yet on dev and found nothing shared.
- **Owner's review edits (2026-12-22).** The owner's exact texts were applied to six items; no
  answer, check or fact changed, and a test holds every new text. (1) n3-0103 and n3-0112 now say
  "expected number" where they said the model "predicts": the owner chose the term knowingly, for
  these two items; it is still n × p, and no item calculates the mean of a random variable from
  its distribution. (2) The explanations of n3-0104 to 0106 now give the probability the Normal
  model puts on the impossible values: about 5.48%, 6.68% and 6.68%. **These three percentages are
  writer-supplied (the owner's figures, checked by the lead), not engine-checked**: the engine has
  no Normal probability check. They appear only in explanations; no question asks for one. (3)
  n3-0110's key and explanation now say the trials "can be treated as approximately independent",
  since the sample is taken without replacement from a very large batch.
- **Quotes.** 12 of 12 exact against the DfE document, one citation per item. No Pearson document
  was opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (6 distinct statements); none has an engine proof of its own.

## Items, Statistics: the language of hypothesis testing (O1)

12 draft items in `content/items/alevel-maths/statistics/hypothesis-testing/o1.json`: 9 numeric
and 3 multiple choice. 4 learning points with 3 items each: setting up and concluding a test;
p-values from a binomial model; critical and acceptance regions; interpreting a correlation
coefficient. Every item has a hint and an explanation. No engine change was made. The tests for
this leaf were written and seen to fail before any item was built.

- **What the DfE document says.** Content reference O1 reads "Understand and apply the language of
  statistical hypothesis testing, developed through a binomial model: null hypothesis, alternative
  hypothesis, significance level, test statistic, 1-tail test, 2-tail test, critical value,
  critical region, acceptance region, p-value", and then "extend to correlation coefficients as
  measures of how close data points lie to a straight line and be able to interpret a given
  correlation coefficient using a given p-value or critical value (calculation of correlation
  coefficients is excluded)". **Citations:** the 9 binomial items cite the first part up to
  "acceptance region": the DfE file sets the p of "p-value" in italics and the quote checker only
  near-matches the full list, so the citation stops one term short (this is the quote the topic
  tree's leaf already carries). The 3 correlation items cite the second part, which matches
  exactly. The term p-value is therefore used by items whose exact citation does not include the
  word, though the DfE statement does; this is recorded here.
- **Every item states the significance level and whether the test is 1-tail or 2-tail**; a test
  holds this.
- **No Normal test, and no calculated correlation coefficient.** The Normal test is O3, held for an
  engine check. A correlation coefficient is always given, with its critical value or p-value, as
  the DfE wording requires; a test holds both. The critical values and p-values in the correlation
  items are data given in the question, not values from any published table, and no sample size is
  stated, so no claim is made that they come from one.
- **Numeric answers (9).** Each is the value of an expression of the question's own numbers, worked
  out by the engine, and all are exact (5 fractions in simplest form, 4 decimals). The engine has
  no nCr, so each binomial coefficient is written into the check by the writer, for hand-checking:
  o1-0104, 8 ways and 1 way; o1-0105, 1 way and 10 ways; o1-0106, (5×4)/(2×1) = 10, 5 and 1;
  o1-0107, 1, 12 and (12×11)/(2×1) = 66; o1-0108, the complement of 8 ways and 1 way; o1-0109, 1
  way at each end. Binomial items use p = 1/2 (n up to 12, exact as a fraction) or n ≤ 6; a test
  holds this.
- **Multiple choice keys (3) are the writer's alone.** Which hypotheses fit a claim (o1-0102), a
  conclusion in context from a p-value (o1-0103) and what a correlation result allows us to say
  (o1-0112) are judgements in words. Each keyed conclusion is worded "there is evidence, at the
  ... level, that", and a test holds that no key claims proof. A test caps such keys at 3,
  requires four distinct options and puts the keys in different slots (second, third, fourth).
- **Wrong answers are refused.** Each of the 9 numeric answers was changed (by one in its last
  digit, or to a nearby fraction); `pnpm content:validate` refused all 9.
- **Not repeated.** A test holds that no numeric item shares its numbers with a GCSE Maths
  probability item, an M1 to M3, N1 or N3 item on dev, or another item here; the same comparison
  was run by hand against the branches not yet on dev and found nothing shared.
- **Quotes.** 12 of 12 exact against the DfE document, one citation per item. No Pearson document
  was opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (7 distinct statements); none has an engine proof of its own.
- **Owner's review edits (2026-12-22).** The owner approved the 12 items with wording changes,
  applied character for character and held by a test: the prompt, hint and explanation of o1-0101
  (which now says "two-tailed" and that the level is divided equally between the tails) and of
  o1-0108 (which now also names the non-rejection region and says that not rejecting H0 does not
  show it is true). No answer, option, citation or other item changed. The test that requires
  every prompt to say "1-tail" or "2-tail" now also accepts "one-tailed" and "two-tailed"; it was
  seen to fail on the owner's text first. The mixed terms within the leaf are the owner's choice.

## Items, Statistics: hypothesis tests for a binomial proportion (O2)

12 draft items in `content/items/alevel-maths/statistics/hypothesis-testing/o2.json`: 9 numeric
and 3 multiple choice. 4 learning points with 3 items each: the p-value of a test; the critical
region of a test; incorrectly rejecting the null hypothesis; interpreting a test in context. Every
item has a hint and an explanation. No engine change was made. The tests for this leaf were
written and seen to fail before any item was built.

- **What the DfE document says.** Content reference O2 reads "Conduct a statistical hypothesis
  test for the proportion in the binomial distribution and interpret the results in context", and
  then "Understand that a sample is being used to make an inference about the population and
  appreciate that the significance level is the probability of incorrectly rejecting the null
  hypothesis". **Citations:** 8 items cite the first statement and 4 (o2-0107 to o2-0109 and
  o2-0112, on incorrectly rejecting the null hypothesis and the meaning of the significance
  level) cite the second. Both match the DfE file exactly; a test holds that each item cites one
  of the two and that both are used.
- **Every item is a whole test in context.** Each question states the significance level and
  whether the test is 1-tail or 2-tail; each numeric question also states both hypotheses, says
  what p is the probability of, and names the binomial model under the null hypothesis. A test
  holds all of this.
- **Conventions stated in the question.** The DfE document does not say how a 2-tail test is to be
  judged, so the 2-tail p-value item (o2-0103) says in the question that the probability in one
  tail is compared with half the significance level, the convention O1 teaches (lead ruling
  2026-12-22); a test holds it. The 2-tail critical region item (o2-0108) gives its critical
  region in the question. Every numeric question says whether to answer as a fraction in its
  simplest form or as a decimal.
- **No Normal test, no tables and nothing from the large data set**; a test holds this. Every
  context and every figure is the writer's own.
- **Numeric answers (9).** Each is the value of an expression of the question's own numbers, worked
  out by the engine, and all are exact (7 fractions in simplest form, 2 decimals). The engine has
  no nCr, so each binomial coefficient is written into the check by the writer, for hand-checking:
  o2-0101, 9 ways and 1 way; o2-0102, 1, 6, (6×5)/(2×1) = 15 and (6×5×4)/(3×2×1) = 20; o2-0103, 11
  ways and 1 way; o2-0104, (11×10)/(2×1) = 55, 11 and 1; o2-0105, 1 way and 7 ways; o2-0106,
  (6×5)/(2×1) = 15, 6 and 1; o2-0107, 1 way; o2-0108, 1 way and 10 ways at each end; o2-0109, the
  complement of 1 way and 4 ways. Binomial items use p = 1/2 (n up to 12, exact as a fraction) or
  n ≤ 6; a test holds this.
- **Writer's steps beyond the engine.** The engine checks each probability. The comparison with
  the significance level and the conclusion in each explanation are the writer's, as is the remark
  in o2-0105 that the critical region would have to be X = 0, with probability 1/128.
- **Multiple choice keys (3) are the writer's alone.** A conclusion when the result is in the
  critical region (o2-0110), a conclusion when the p-value is above the level (o2-0111) and what
  the significance level means (o2-0112) are judgements in words. Each keyed conclusion is worded
  "there is evidence, at the 5% level, that" or "there is not enough evidence, at the 5% level,
  that"; a test holds that no key claims proof and that no explanation says to accept the null
  hypothesis. The key of o2-0112 says "at most 5%" because a binomial critical region rarely has
  probability exactly 5%. A test caps such keys at 3, requires four distinct options and puts the
  keys in different slots (fourth, second, third). o2-0111 reuses the context and p-value of
  o2-0102 on purpose, to ask for the conclusion.
- **Wrong answers are refused.** Each of the 9 numeric answers was changed (by one in its last
  digit, or to a nearby fraction); `pnpm content:validate` refused all 9.
- **Not repeated.** A test holds that no numeric item shares its numbers with a GCSE Maths
  probability item, an M1 to M3, N1, N3 or O1 item on dev, or another item here; the same
  comparison was run by hand against the branches not yet on dev. With p = 1/2 and n at most 12
  some distributions recur: o2-0108 and o1-0105 both use B(10, 1/2) and the region X ≤ 1, but
  o2-0108 is a 2-tail test with a second region and a different answer; o2-0107 uses B(8, 1/2), as
  two O1 items do, with a different region.
- **Quotes.** 12 of 12 exact against the DfE document, one citation per item. No Pearson document
  was opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (7 distinct statements); none has an engine proof of its own.
- **Owner's review edits (2026-12-22).** The owner approved the 12 items with wording changes,
  applied character for character and held by a test: the explanation of o2-0107 (which now adds
  that the critical region could be extended to include X = 1 within the 5% level; checked by
  hand, P(X ≤ 1) = 9/256, about 0.035) and the prompt of o2-0109 (which now says "one-tailed" and
  that a researcher proposes the rule). No answer, option, citation or other item changed. The
  test that requires every prompt to say "1-tail" or "2-tail" now also accepts "one-tailed" and
  "two-tailed"; it was seen to fail on the owner's text first. The mixed terms within the leaf
  are the owner's choice.

## Items, Mechanics: quantities and units (P1)

12 draft items in `content/items/alevel-maths/mechanics/quantities/p1.json`: 9 numeric and 3
multiple choice. 4 learning points with 3 items each: length, time and mass in S.I. units;
velocity and acceleration in S.I. units; force and weight in newtons; naming quantities and units.
Every item has a hint and an explanation. No engine change was made. The tests for this leaf were
written and seen to fail before any item was built.

- **What the DfE document says.** Content reference P1 reads "Understand and use fundamental
  quantities and units in the S.I. system: length, time, mass" and then "Understand and use
  derived quantities and units: velocity, acceleration, force, weight", followed, outside the
  square brackets, by ", moment". **Citations:** 4 items (p1-0101 to p1-0103 and p1-0110) cite
  the first statement and 8 cite the second, as far as "weight". Both match the DfE file exactly.
  With ", moment" added the quote is only a near match, because the bracket closes before the
  word, so no item cites it and no item here is about the unit of a moment (S1 teaches it); a
  test holds that the word is not used.
- **S.I. and metric only.** Conversions are between metric multiples only (km, g, tonnes, kN,
  minutes, hours, km/h) and the S.I. units of the quantities the DfE names (m, s, kg, m/s, m/s²,
  N). A test refuses imperial units.
- **Every numeric question names the unit it wants and declares it** as `answer.unit`, so an
  answer typed with its unit is marked right; a test holds both.
- **g is stated.** The two weight items say "Take g = 9.8 m/s²" and, as elsewhere in Mechanics,
  are answered to 2 significant figures, which the question says; a test holds this. The other 7
  numeric answers are exact.
- **Numeric answers (9).** Each is the value of an expression of the question's own numbers,
  worked out by the engine. The conversion factors are written into each check by the writer, for
  hand-checking: 1000 (km to m, tonnes to kg, kg to g, kN to N), 60 (minutes to seconds) and 3600
  (hours to seconds). p1-0101, ×1000; p1-0102, ×3600 and ×60; p1-0103, ×1000 and ÷1000; p1-0104,
  ×1000 ÷ 3600; p1-0105, ×1000 and ×60; p1-0106, ×1000 ÷ 3600; p1-0107, ÷1000; p1-0108, ×1000;
  p1-0109, ×1000.
- **Multiple choice keys (3) are the writer's alone.** Which quantity is fundamental (p1-0110,
  mass, the other options being three derived quantities the DfE lists), the unit of acceleration
  (p1-0111) and the newton in kilograms, metres and seconds (p1-0112). A test caps such keys at 3,
  requires four distinct options and puts the keys in different slots (third, first, fourth).
- **Wrong answers are refused.** Each of the 9 numeric answers was changed by one in its last
  digit; `pnpm content:validate` refused all 9.
- **Not repeated.** A test holds that no numeric item shares its numbers with another A-Level
  Mechanics item (Q, R and S leaves) or another item here.
- **Quotes.** 12 of 12 exact against the DfE document, one citation per item. No Pearson document
  was opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (7 distinct statements); none has an engine proof of its own.
- **Owner's review edits (2026-12-22).** The owner approved the 12 items with two wording changes,
  applied character for character and held by tests: the explanation of p1-0109 (which now adds
  "which is 6.0 × 10¹ kg to 2 significant figures"), and "SI" in place of "S.I." in every string
  outside the citations (29 strings: the prompts of p1-0110 to p1-0112, 15 fact statements and 11
  fact questions). The citations keep the government's exact "S.I.". No answer, option, citation
  or other text changed; the answer 60 to p1-0109 is still accepted.

## Items, Mechanics: forces that need resolving (R2, second file)

12 more draft items for Newton's second law, in a new file
`content/items/alevel-maths/mechanics/forces/r2-resolving.json`, ids r2-0113 to r2-0124, all
numeric. 4 learning points with 3 items each: resolving the weight on a smooth plane; acceleration
on a smooth plane; a force along a smooth plane; a force at an angle on a smooth floor. Every item
has a hint and an explanation. No engine change was made. The test for these items was written and
seen to fail before any item was built.

- **Why a second file.** Smooth inclined planes had no home (recorded under R6, which is about
  rough surfaces). The lead placed them under R2 (ruling 2026-12-22). The first file, `r2.json`,
  holds 12 owner-approved items and is unchanged, byte for byte. The two earlier R2 tests (no
  weight or g; a check with more than one force or step) now apply to items r2-0101 to r2-0112
  only, because the new items need weight and g by design; the new items have their own test.
- **What the DfE document says.** Content reference R2 ends "extend to situations where forces
  need to be resolved (restricted to 2 dimensions)". All 12 items cite exactly that part, which
  matches the DfE file exactly; the whole R2 sentence joined is only a near match, so it is not
  used. This part sits outside the DfE's square brackets, so it is A-level content and not AS
  content; nothing else follows from that here.
- **Stated in every question**, and held by a test: the surface is smooth; the angle in degrees,
  to, above or below the horizontal; the forces that act ("the only forces on ... are ..."); and a
  direction or a magnitude for the answer (down the plane, up the plane, magnitude of, speed of).
  No answer is signed. The three items with a force at an angle on a floor say that the body stays
  in contact, or that the force pushes downwards. No item needs a diagram.
- **g and figures**, as in R3 and R6: a question that uses g states it once; g = 9.8 m/s² gives an
  answer to 2 significant figures (6 items) and g = 9.81 m/s² to 3 (4 items). Two items need no g
  (a weight given in newtons, r2-0115, and a horizontal equation of motion, r2-0122) and ask for 3
  significant figures. The question says how many. A test holds all of this.
- **Numeric answers (12).** Each is the value of an expression of the question's own numbers,
  worked out by the engine with the angle written as degrees × π/180. The writer's steps are the
  resolving itself (which of sin and cos goes with which direction) and, in three items, the
  choice of constant acceleration formula: r2-0113 mg sin θ; r2-0114 and r2-0115 mg cos θ or
  W cos θ; r2-0116 g sin θ; r2-0117 v² = 2(g sin θ)s; r2-0118 s = u²/(2g sin θ); r2-0119
  P = mg sin θ; r2-0120 a = (P - mg sin θ)/m; r2-0121 T = ma + mg sin θ; r2-0122 a = P cos θ/m;
  r2-0123 R = mg - T sin θ; r2-0124 R = mg + P sin θ.
- **Wrong answers are refused.** Each of the 12 answers was changed by one in its last digit;
  `pnpm content:validate` refused all 12.
- **Not repeated.** A test holds that no item shares its numbers with an R2 to R6 item or another
  item here; the angles differ from every angle used in R5 and R6.
- **Quotes.** 12 of 12 exact against the DfE document, one citation per item. No Pearson document
  was opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (7 distinct statements); none has an engine proof of its own.
- **Owner's review edits (2026-12-22).** The owner approved the 12 items with one wording change,
  applied character for character and held by a test: the hint and explanation of r2-0123, which
  now tell the student to keep full calculator accuracy until the final step, because 73.49... is
  close to a rounding boundary (rounding to 73.5 first would wrongly give 74 N). No answer,
  citation or other item changed.

## Items, Statistics: modelling with probability (M3)

12 draft items in `content/items/alevel-maths/statistics/probability/m3.json`: 9 numeric and 3
multiple choice. 4 learning points with 3 items each: what a model predicts; changing one
assumption; the effect of a changed assumption; critiquing a model. Every item has a hint and an
explanation. No engine change was made. The tests for this leaf were written and seen to fail
before any item was built.

- **What the DfE document says.** Content reference M3 is one statement: "Modelling with
  probability, including critiquing assumptions made and the likely effect of more realistic
  assumptions". Every item cites it.
- **Pinned to numbers where it can be.** The leaf is mostly judgement, so 9 of the 12 items make it
  a calculation: what a stated model predicts, the same probability under a more realistic
  assumption given as numbers, and the difference between the two models' answers, so that "the
  likely effect" is a number. Every question names its model and says what it assumes; a test
  holds this.
- **Limit: the engine proves the arithmetic of each model, not that an assumption is realistic.**
  Whether independence, equal chances or a fixed probability is realistic in a context is the
  writer's judgement in every item.
- **Predicted counts.** m3-0101 and m3-0109 ask how many the model predicts, which is n × p in
  plain words. No item says "expected value" or uses the mean of a random variable, which the DfE
  wording for N1 excludes; a test holds this (lead ruling, 2026-12-22).
- **Numeric answers (9).** Each is the value of an expression of the question's own numbers, worked
  out by the engine, and all are exact: 5 decimals, 2 fractions in simplest form and 2 counts. The
  writer's reading in each: which probabilities are multiplied or added under each model, and in
  the "effect" items which model's answer is taken from which.
- **Multiple choice keys (3) are the writer's alone.** Which assumption is least realistic
  (m3-0110), which change makes a model more realistic (m3-0111), and which way a more realistic
  assumption moves a probability (m3-0112) are judgements in words that the engine cannot prove.
  In m3-0112 the direction follows from the product of three factors, two of which increase, and
  the explanation shows it. A test caps such keys at 3 on this leaf, requires four distinct
  options, and requires the keys to sit in different slots (they are third, first and second).
  The lead hand-checks each and flags them to the owner.
- **Wrong answers are refused.** Each of the 9 numeric answers was changed by one in its last digit
  (or to a nearby fraction); `pnpm content:validate` refused all 9.
- **Not repeated.** A test holds that no numeric item shares its numbers with a GCSE Maths
  probability item, an M1 or M2 item on dev, or another item here. It caught one while the items
  were being written (m3-0102, which had no figures in its prompt), changed before anything was
  committed. M1 and M2 were not on dev when this was written; the same comparison was run by hand
  against their branches and found nothing shared.
- **Quotes.** 12 of 12 exact against the DfE document, one citation per item. No Pearson document
  was opened or quoted, no item names the board, and no Pearson section number is used.
- **Not run.** Blind answer, adversarial review and the fact-check stage (no spend approved). All
  12 items list `facts` (7 distinct statements); none has an engine proof of its own.
- **Owner's review edits (2026-12-22).** The owner approved the 12 items with wording changes,
  applied character for character and held by a test: the prompt, hint and explanation of m3-0101
  and m3-0109 (which now ask for the "expected number"), and the explanations of m3-0107 and
  m3-0111. No answer, option, citation or other item changed. The test that requires a count
  question to say "how many" or "find the number" now also accepts "expected number"; it was seen
  to fail on the owner's text first. The fact row on m3-0101 and m3-0109 kept its
  earlier wording at that point; the owner reworded it later (next note).
- **Owner's wording of the fact row (2026-12-22, later the same day).** On m3-0101 and m3-0109
  the fact "the model predicts about n × p successes" now reads "If each of n trials succeeds
  with probability p, the expected number of successes is n × p.", with the question "What is the
  expected number of successes in n trials with success probability p?". Applied character for
  character and held by a test that was seen to fail first. Nothing else changed.
