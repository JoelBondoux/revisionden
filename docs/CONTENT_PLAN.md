# Content plan

> Live document. How topic trees and question banks are built, checked and kept up to date.

## Initial subject set

| Level   | Subjects                                                                                                                         |
| ------- | -------------------------------------------------------------------------------------------------------------------------------- |
| GCSE    | English Language, English Literature, Maths, Combined Science, Biology, Chemistry, Physics, Drama, Film Studies, French, History |
| A-Level | Maths, Further Maths, Computer Science, Physics                                                                                  |

Exam boards and tiers are chosen in the app. Content is built only for the board and tier
combinations actually selected, starting with the subjects that need most help.

## What is built per subject

| Content                 | Target per subject        | Notes                                                     |
| ----------------------- | ------------------------- | --------------------------------------------------------- |
| Topic tree              | Every specification point | From the board's published specification                  |
| Quiz items              | 600 to 1,000              | Mixed types, every topic covered, difficulty tagged       |
| Flashcards              | 200 to 400                | Key terms, formulae, quotes, dates                        |
| Worked examples         | 1 to 3 per topic          | Step by step, for the lesson player                       |
| Command-word lessons    | Shared across subjects    | Explain, describe, evaluate, compare and so on            |
| Extended-answer prompts | 20 to 40                  | With mark-scheme-style level descriptors (essay subjects) |

Start smaller (about 500 items) and grow where students struggle.

## Sources (allowed)

- The exam board's published specification, sample assessment materials, past papers, mark
  schemes and examiner reports (used as references; past papers are linked, not copied).
- Required practical sheets.
- No content copied from commercial revision sites.

## Build process

Every item goes through the verification pipeline in [`VERIFICATION.md`](VERIFICATION.md) before
release. In short:

1. **Topic tree.** Read the specification; write the tree as JSON with a citation (specification
   point, quote and location) on every leaf. Validate.
2. **Write items.** In subscription working sessions, generate items topic by topic from the
   source excerpts only. Every claim carries a citation (at least one official citation per item).
3. **Verify.** Quote check against the source, blind answer by a different provider's model,
   adversarial review, exact checks (maths engine, units, equations), schema validation.
4. **Approve.** Human approval for each item, or a 10% sample per batch (at least 30) with zero
   defects allowed; 3% (at least 10) for batches made only of items from owner-approved templates
   (decision 0010); items with no official source are always approved individually.
5. **Release.** Content merges like code: pull request into `dev`.
6. **Teaching notes (decision 0010).** Approved individually until 50 consecutive clean approvals,
   then batch-sampled; Oak open-licence lessons (after 1 September 2022) may be a starting draft
   with attribution, never a citation. A notes schema with an `adapted_from` field is still to be
   built.
7. **Readability (decision 0010).** Notes and explanations are scored with `textstat` (subject
   terms left out). It warns, never blocks: the aim is a reading age of 13 to 14 for GCSE and 15 to
   16 for A-Level. Not built into the pipeline yet.

## Keeping it right

- "Report a problem" on every item; reported items are hidden until reviewed.
- Reported items are quarantined immediately; confirmed errors trigger a re-check of the whole
  batch and are recorded in `project_memory/misadventures/`.
- `pnpm content:audit` reports the citations and checks behind any item, topic or subject.
- When a board publishes a new specification, the affected subject is rebuilt and versioned
  (`spec_version` on topics and enrolments).

## Item format (summary)

```json
{
  "id": "gcse-maths-h-alg-quad-0042",
  "topic": "gcse-maths-h-alg-quadratics",
  "type": "worked_maths",
  "difficulty": 3,
  "prompt": "Solve 3x^2 + 5x - 2 = 0",
  "answer": { "solutions": ["1/3", "-2"] },
  "verify": { "method": "solve", "equation": "3x^2 + 5x - 2 = 0", "variable": "x" },
  "steps": ["3x^2 + 5x - 2 = 0", "(3x - 1)(x + 2) = 0", "x = 1/3 or x = -2"],
  "marks": 3,
  "mark_scheme": ["M1 correct factorisation", "A1 x = 1/3", "A1 x = -2"],
  "source_ref": "Pearson Edexcel GCSE Mathematics (1MA1) content reference A18",
  "checked_by": ["model-b", "maths-engine"]
}
```

## Schemas and folders

The full schemas (JSON Schema draft 2020-12) live in `content/schemas/`:

| Content      | Folder                  | Schema                    | Key rules                                                              |
| ------------ | ----------------------- | ------------------------- | ---------------------------------------------------------------------- |
| Subjects     | `content/subjects/`     | `subject.schema.json`     | Level GCSE or A-Level; boards with spec codes and tiers                |
| Topic trees  | `content/topic-trees/`  | `topic-tree.schema.json`  | At most 3 levels; every leaf has `spec_ref`; links to a subject        |
| Items        | `content/items/**`      | `item.schema.json`        | Files hold arrays; every item has `source_ref` and `checked_by`        |
| Mark schemes | `content/mark-schemes/` | `mark-scheme.schema.json` | `points` (M1, A1, B1) or `levels` (level descriptors with mark ranges) |

Optional on every item: `learning_point` (an id for the finer skill, e.g.
`gcse-maths-h-n7-lp-fractional-indices`; similar-question retries pick another item with the same
one, so write at least 3 per learning point) and `expected_seconds` (5 to 900, how long a
confident student takes; slower than twice this counts as shaky).

Item types: `multiple_choice`, `short_answer`, `numeric`, `worked_maths`, `flashcard`,
`extended_answer`. Maths items carry a `verify` block the maths engine can check:

- `numeric`: `verify.expression` is evaluated and compared with `answer.value` (exactly, or
  within `answer.tolerance`). When the question asks for rounding, set `answer.decimal_places`
  or `answer.significant_figures` instead of a tolerance: only the correctly rounded value,
  written to that accuracy, is right (VERIFICATION.md, "Answer format").
- An answer that is the value of a letter or function (`t`, `f^-1(x)`) may declare
  `answer.subject` (numeric, or a worked_maths expression), so "t = ..." is accepted.
- `worked_maths`: `verify.method` is `solve` (`equation`, `variable`) compared with
  `answer.solutions`, or `expression` (`expression`, optional `form`: `factorised` or
  `expanded`) compared with `answer.expression`. Optional `steps` (a model solution) are checked
  line by line.

- A-Level methods the engine works out from the function itself (VERIFICATION.md, "A-Level verify
  methods"): `derivative`, `integral`, `derivative_roots`, `tangent`, `implicit_derivative`,
  `parametric_derivative`, `differential_equation`, `second_order_equation`, `coupled_equations`, `compose`, `inverse` and `partial_fractions`, on `worked_maths` (compared with `answer.expression` or `answer.solutions`)
  and, with `at` or `lower` and `upper`, on `numeric` (compared with `answer.value`). Never write
  the derivative yourself in `verify.expression`. Coordinate geometry works the same way: `line`,
  `circle`, `circle_tangent`, `intersection` and `cartesian` take how the line, circle or curve is
  given in the question, never its equation. Sequences and series: `binomial`, `choose`, `sequence`,
  `series_sum`, `arithmetic` and `geometric` take the expression, rule or terms from the question
  and the engine expands, steps through or adds up itself. Trigonometry: `triangle`, `sector` and
  `trig_graph` take the sides, angles, radius or function from the question, with the unit of
  the angles stated. `trig_solve` takes the equation, the interval and the unit; `harmonic_form`
  and `small_angle` take the expression. Numerical methods: `trapezium` takes the function, limits and
  number of strips (or the ordinates and strip width) and `newton_raphson` the function, start and number of steps;
  an iteration x\_(n+1) = g(x_n) uses `sequence` with `first` and `next`. `solve` takes `real: true` (real roots only),
  and `solve` and a numeric expression take `euler: true` (e is Euler's number).

Complex numbers (A-Level Further Maths): add `verify.mode: "complex"` to a numeric or
worked_maths item and the engine reads `i` as the imaginary unit (`abs`, `arg`, `re`, `im`, `conj`
allowed; `solve` compares the full set of complex roots; `verify.form` may be `cartesian`,
`modulus_argument` or `exponential`). Without it `i` is an ordinary letter. `steps` are checked in
complex mode too. An answer that is a real number stays `numeric`; an answer that is a complex
number or a set of roots is `worked_maths` with a one-line answer, so it reaches the engine when a
student answers. Details: `services/maths/README.md`.

Matrices (A-Level Further Maths): add `verify.mode: "matrix"` and write matrices by rows,
`[[1, 2], [3, 4]]`. `verify.expression` may use products, `^n`, `^-1`, `^T`, `det(...)`, `inv(...)`
and `entry(M, row, column)`. A determinant or a single entry is a `numeric` item; a matrix answer is
`worked_maths` with `answer.expression` a matrix.

Roots of polynomials (A-Level Further Maths): add `verify.mode: "roots"`. For a symmetric
function of the roots write `roots(x^3 - 2x^2 + 5x - 7, x, alpha^2 + beta^2 + gamma^2)` (a number
is a `numeric` item; an answer in letters is `worked_maths`). For an equation with changed roots
write `transformed(x^3 - 2x^2 + 5x - 7, x, 2x + 1, w) = 0` (with the `= 0`, so an equation is
asked for) and give the answer as an equation, `w^3 - 7w^2 + 31w - 81 = 0`: any non-zero multiple
of it, arranged any way, is accepted.

Matrix multiple choice (until the app has a matrix entry box, a matrix-valued answer stays
multiple choice): give every option its claims in `verify.options`, with
`verify.mode: "matrix"`, so the engine works the answer out. For "which matrix represents a
reflection in the x-axis?" option 1's claims are `["[[-1, 0], [0, 1]] = reflection(0)"]`, and so
on. Validation fails unless the keyed option is proved and every other option is proved wrong. Wrong
options should be mistakes a student could really make (the other axis, the opposite turn, the
product the other way round). See `docs/VERIFICATION.md` and `services/maths/README.md`.

A maths `flashcard` can add `back_formula` (`formula` in maths-engine notation, e.g.
`x = (-b +- sqrt(b^2 - 4ac)) / (2a)`, and optional `conditions`, e.g. `["a ≠ 0"]`) so its blind
answer is compared by the maths engine instead of word for word.

`checked_by` values: `maths-engine`, `model-b` (second AI model agreed), `human`, and `author`
(only the writing session checked it). It is a short summary; the full audit trail is the
`verification` record below. Maths items must include `maths-engine`.

### Citations and verification (see `docs/VERIFICATION.md`)

Shared definitions live in `content/schemas/common.schema.json`.

- **`citations`** (required, at least one) on every item, topic leaf, mark scheme and diagram.
  Each has `source_type`, `publisher`, `title`, `document_ref`, `url` (https), `location` and
  `supports` (`question`, `answer`, `explanation`, `hint`, `steps`, `mark_scheme`, `diagram`,
  `topic`, `front`, `back`, or `distractor:N` for wrong option N). `quote` (at most 50 words,
  verbatim) and `retrieved_at` (ISO date) go together. Optional `sha256` of the archived source.
  Never commit copies of board documents: the validator refuses PDFs and raster images in
  `content/`.
- Items whose citations are all `other_authoritative` must set `needs_human_approval: true`.
- **`verification`** (required) on every item, topic tree, mark scheme and diagram: `status`
  (`draft`, `verified`, `quarantined`, `retired`), integer `version`, `checks` (name, pass or
  fail, tool or model id, tool version, UTC time) and `reviewed_by` (a role, never a name).
- Check names are the pipeline steps: `grounded-writing`, `quote-check`, `blind-answer`,
  `adversarial-review`, `maths-engine`, `schema`, then `human-approval` or `batch-sample`.
  Template items add `template-approval` once the owner has approved their template's preview
  (decision 0010).
  A `verified` item needs every step to pass (plus `maths-engine` for maths items), a quote in
  every citation, a reviewer role, and `human-approval` (not just `batch-sample`) when
  `needs_human_approval` is set. Topic trees, mark schemes and diagrams need `quote-check`,
  `schema` and a release check.
- Verified content is immutable: a change needs a higher `version`, and versions never go down.
  CI checks this against the base branch.
- **Diagrams** (`content/diagrams/`, `diagram.schema.json`): SVG drawn by code from verified
  `data`, with alt text, citations and verification. AI-generated and raster images are refused.
  Items point at them with `diagram_ref`. Written by `pnpm content:diagrams` from the sets in
  `scripts/content/diagrams/sets/`; the drawing rules are in `docs/DIAGRAMS.md`.
- **Programs** (`code`, `code_language`; lead ruling 2026-12-01): a program-tracing item shows its
  program in `code` under the prompt, never in the prompt. Plain text with real newlines, spaces
  for indentation (no tabs), at most 30 lines of at most 60 characters, no trailing newline;
  `code_language` is `pseudocode` (OCR reference pseudocode), `lmc` (Little Man Computer) or `sql`
  (an SQL query, lead ruling 2026-12-09; the table it runs on is one prompt sentence) and is the
  block's caption. Only template items may carry it, the two fields always come together, and
  the prompt has no line break. The app shows it as a code block (W29); the adversarial review sees
  it. An explanation that refers to the program names its line numbers (counted from 1).

Draft content may have citations without quotes yet (for example when the source still needs to
be read). The validator passes it but lists every entry that still needs sourcing; it can never
become `verified` without quotes.

## Validator

```bash
pip install -r services/maths/requirements.txt   # once, for maths answer checks
pnpm content:validate                             # schemas, ids, links, maths answers
pnpm content:validate --no-maths                  # schemas and links only (prints a warning)
pnpm content:validate --baseline <old content dir> # also refuse in-place edits to verified content
pnpm content:validate --report                    # audit summary for everything, as JSON
pnpm content:validate --audit <item, topic, tree or subject id>  # full audit trail (JSON)
MATHS_PYTHON=.venv/bin/python pnpm content:validate   # pick the Python that has SymPy
node --test 'scripts/content/*.test.mjs'          # validator tests
```

It fails on: schema errors, missing or empty citations, quotes over 50 words, distractor
citations that do not point at a wrong option, verified content missing quotes, checks or a
reviewer role, edits to verified content without a new version, PDFs or images in `content/`,
duplicate ids (across all files), items linked to a missing or
non-leaf topic, trees linked to a missing subject, missing mark schemes, multiple-choice answers
outside the options, maths items without `maths-engine`, and any maths answer or model solution
the engine does not confirm. Maths checks run locally by starting `python -m app.content_check`
in `services/maths`; CI runs the same in the `content` job.

## Pilot

GCSE Maths Higher, Pearson Edexcel 1MA1: `content/topic-trees/gcse-maths-edexcel-1ma1-higher.json`
(content references N1 to S6, one leaf each) and sample items in
`content/items/gcse-maths-higher/`. Every citation has been sourced from the official documents
(quote, page, `retrieved_at`, `sha256`); the record of what was read, what each citation backs
and what is still unsupported is in [`sourcing/gcse-maths-1ma1-pilot.md`](sourcing/gcse-maths-1ma1-pilot.md).
All pilot content is still `draft` until it passes the rest of the pipeline.

## GCSE sciences (AQA; built from the DfE subject content)

Decision 0014: no AQA document is read. `content/topic-trees/gcse-physics-aqa.json` (123 leaves),
`content/topic-trees/gcse-chemistry-aqa.json` (161 leaves) and
`content/topic-trees/gcse-biology-aqa.json` (143 leaves) have one leaf per bullet of the
DfE "Biology, Chemistry and Physics: GCSE subject content" (Open Government Licence v3.0): our
own titles, the DfE bullet quoted, `separate_only` for content
that is not in Combined Science, and Higher-only flags from the DfE's underlining. Those flags
are provisional until a person has checked [`SCIENCE_TIER_SIGNOFF.md`](SCIENCE_TIER_SIGNOFF.md),
and until then no item in the tree can be released. AQA's own section numbers are left empty.
The owner wants both Combined Science and the separate sciences offered (2026-12-08). The
Combined Science subject is not built yet; the proposal is
[`design/combined-science.md`](design/combined-science.md).
`content/standard-results/gcse-physics.json` declares the 28 physics equations of DfE Appendix 1
as shared standard results (quote route, all quotes exact, draft until the owner signs them off).
It also holds four definitions: deceleration, which the owner approved on 2026-12-15, Newton's first
and third laws, and scalars and vectors, whose wording the owner approved on 2026-12-23.
`content/items/gcse-physics/magnetism/` holds 12 more draft understanding questions, on magnetism, reworked
from pull request 1131. They rest on three further draft definitions (magnets; the motor effect;
transformers).
`content/items/gcse-physics/circuits/` holds 13 more draft understanding questions, on circuits and mains
electricity, reworked from pull request 1131. They rest on three further draft definitions (series and
parallel circuits; direct and alternating voltage; the mains wires).
`content/items/gcse-physics/templated/` holds the first 529 draft physics calculation items (113
templates, `docs/TEMPLATES.md`), each checked by the maths engine, an independent recheck and the
units checker. `content/items/gcse-physics/energy/`, `energy-resources/`,
`forces/`, `motion/` and `road/` hold the understanding questions written by hand (82 draft items: 24 on energy
stores and transfers, 13 on energy resources and choosing equations, 15 on forces and Newton's laws, 6
on scalars, vectors and circular orbits, 12 on describing motion, 12 on road safety). Record:
[`sourcing/gcse-sciences-aqa.md`](sourcing/gcse-sciences-aqa.md). Still `draft`.

`content/items/gcse-physics/forces-and-graphs/` holds 10 more draft physics understanding questions, on
forces and graphs, reworked from pull request 1131. They rest on two further draft definitions.
`content/items/gcse-physics/space/` holds 13 more draft physics understanding questions, on space, reworked
from pull request 1131. They rest on three further draft definitions.
`content/items/gcse-physics/atoms-and-radioactivity/` holds 14 more draft physics understanding questions,
on atoms and radioactivity, reworked from pull request 1131. They rest on three further draft definitions.
`content/items/gcse-physics/pressure-and-particles/` holds 15 more draft physics understanding questions, on
pressure and particles, reworked from pull request 1131. They rest on four further draft definitions.
`content/items/gcse-physics/light/` holds 17 more draft physics understanding questions, on light, colour and
radiation, reworked from pull request 1131. They rest on four further draft definitions (reflection and
refraction; lenses; colour; radiation and temperature).
`content/items/gcse-physics/em-waves/` holds 14 more draft understanding questions, on electromagnetic
waves, reworked from pull request 1131.

`content/items/gcse-physics/static-and-the-grid/` holds 15 more draft physics understanding questions, on
static electricity and the grid. They rest on four further draft definitions.

`content/items/gcse-physics/magnetic-fields-and-motors/` holds 15 more draft physics understanding
questions, on magnetic fields and motors. They rest on five further draft definitions.

`content/items/gcse-physics/induction-and-sound-devices/` holds 11 more draft physics understanding
questions, on induction and sound devices. They rest on three further draft definitions.

`content/items/gcse-physics/density-and-changes-of-state/` holds 12 more draft physics understanding
questions, on density and changes of state. They rest on three further draft definitions.

`content/items/gcse-physics/compressing-gases/` holds 9 more draft physics understanding questions, on
compressing gases. They rest on three further draft definitions.

`content/items/gcse-physics/models-of-the-atom/` holds 14 more draft physics understanding questions, on
models of the atom. They rest on three further draft definitions.

`content/items/gcse-physics/models-of-the-atom/` holds 14 more draft physics understanding questions, on
models of the atom. They rest on three further draft definitions.

`content/items/gcse-physics/radioactive-decay/` holds 18 more draft physics understanding questions, on
radioactive decay. They rest on four further draft definitions.

`content/items/gcse-physics/radioactive-decay/` holds 18 more draft physics understanding questions, on
radioactive decay. They rest on four further draft definitions.

`content/items/gcse-physics/uses-of-radiation-fission-and-fusion/` holds 14 more draft physics understanding
questions, on uses of radiation, fission and fusion. They rest on four further draft definitions.

`content/items/gcse-physics/uses-of-radiation-fission-and-fusion/` holds 14 more draft physics understanding
questions, on uses of radiation, fission and fusion. They rest on four further draft definitions.

`content/items/gcse-physics/waves-at-boundaries/` holds 13 more draft physics understanding questions, on
waves at boundaries. They rest on four further draft definitions.

`content/items/gcse-physics/waves-at-boundaries/` holds 13 more draft physics understanding questions, on
waves at boundaries. They rest on four further draft definitions.

`content/items/gcse-physics/light-and-the-spectrum/` holds 15 more draft physics understanding questions, on
light and the spectrum. They rest on four further draft definitions.

`content/items/gcse-physics/light-and-the-spectrum/` holds 15 more draft physics understanding questions, on
light and the spectrum. They rest on four further draft definitions.

`content/items/gcse-physics/light-and-the-spectrum/` holds 15 more draft physics understanding questions, on
light and the spectrum. They rest on four further draft definitions.

`content/items/gcse-physics/levers-vectors-and-motion-graphs/` holds 13 more draft physics understanding
questions, on levers, vectors and motion graphs. They rest on three further draft definitions.

`content/items/gcse-physics/levers-vectors-and-motion-graphs/` holds 13 more draft physics understanding
questions, on levers, vectors and motion graphs. They rest on three further draft definitions.

`content/items/gcse-physics/circuits-and-the-solar-system/` holds 12 more draft physics understanding
questions, on circuits and the solar system. They rest on three further draft definitions.

`content/standard-results/gcse-chemistry.json` declares 22 draft chemistry results: nine formula
and unit definitions, the DfE's 24 dm³ molar gas volume, and twelve relative atomic masses
"taken as" rounded values citing CIAAW by page only (`sourcing/gcse-sciences-aqa.md`).
`content/items/gcse-chemistry/templated/` holds the first 122 draft chemistry items (percentage
yield, concentration in g/dm³ (with the volume in dm³ or cm³) and mol/dm³, moles from mass, gas volume, relative formula mass
from the owner-approved formula rows, and atom economy from the owner-approved equations).

`content/items/gcse-physics/waves/` holds 13 more draft physics understanding questions, on waves in matter,
reworked from pull request 1131. They rest on two further draft definitions (wave quantities; transverse
and longitudinal waves), which bring the physics definitions to six.

## GCSE French (AQA; built from the DfE subject content)

`content/topic-trees/gcse-french-aqa.json` (4 units, 9 topics) and
eight sets of draft questions in `content/items/gcse-french/` (nouns and articles, adjectives, pronouns
and negatives, present and future, past tenses, conditional, commands and passive, vowel sounds, and
consonant sounds and word families), all approved by the owner on 2026-12-29. Record: [`sourcing/gcse-french.md`](sourcing/gcse-french.md). Still `draft`.

## A-Level Computer Science (OCR H446)

`content/topic-trees/alevel-computer-science-ocr-h446.json`: one leaf per lettered point of
Components 01 and 02 in specification version 3.0 (April 2026), 111 leaves, each cited by
location only (code and page, no quoted text; lead ruling 2026-12-01). 79 leaves also quote the
DfE subject content line that covers their topic; 32 stay location only. The owner confirmed the
board on 2026-11-27. Record: [`sourcing/alevel-cs-ocr-h446.md`](sourcing/alevel-cs-ocr-h446.md). Still `draft`.

Items, strand 1 (data representation, 1.4.1 (b) to (i)): 119 template items in
`content/items/alevel-computer-science/templated/` (`docs/TEMPLATES.md`), all draft. Each cites
its leaf by location and quotes the DfE subject content for computer science (Open Government
Licence); every DfE quote is exact. 98 of them state a rule no cited source states, so they list `facts` and need individual
human approval (decision 0009).

Items, strand 2 (Boolean algebra, 1.4.3 (a) to (e)): 63 template items (9 templates), all draft.
Each cites its leaf by location and quotes the DfE line "Boolean algebra"; every DfE quote is exact. All 63 list `facts` (OCR's notation, Karnaugh map grouping, De Morgan's laws
and the other named rules, the full adder, the D type flip-flop) and need individual human
approval.

Items, strand 3 (algorithm tracing, 2.3.1 (e) and (f)): 63 template items (9 templates), all
draft. They cite OCR by location only and quote the DfE subject content for computer science
(lead ruling 2026-12-01). All 63 list `facts` and need individual human approval.

Items, strand 4 (program tracing, 2.2.1 (a) to (d) and 1.2.4 (c)): 105 template items (15
templates), all draft. 2.2.1 items quote the DfE line "fundamentals of programming"; Little Man
Computer items cite by location only. All 105 list `facts` and need individual human approval.

Second kinds (lead plan, 2026-12-10): 35 draft template items, one new kind of question on each
topic that had only one: hexadecimal addition (1.4.1 (e)), floating point subtraction (1.4.1 (h)),
counting the rows a Boolean problem makes true (1.4.3 (a)), a gate circuit's output (1.4.3 (d)) and
a global variable's final value (2.2.1 (c)), plus four reversed forms (28 more items: a missing
hexadecimal addend, which row makes Q 1, which input makes a circuit give 1, a global's start
value). Each cites as its topic's other items do. All list
`facts` and need individual human approval.

Binary forms (lead 2026-12-15, toward 10 families on 1.4.1 (b)): 21 draft items, which of four
8-bit numbers is largest (multiple choice), what the leftmost 1 is worth and how many bits a
denary number needs, taking 1.4.1 (b) from two families to five. No facts (place values are on
the course).

Further binary forms (lead 2026-12-15, 1.4.1 (b) from five families to seven): 14 draft items,
how many 1s a number has in 8-bit binary and the binary number that comes straight after a given
one. No facts (place values are on the course).

Binary arithmetic forms (lead 2026-12-15, toward 10 families on 1.4.1 (d)): 14 draft items, the
missing number in an unsigned binary addition and how many columns carry, taking 1.4.1 (d) from
two families to four. No facts (column addition is on the course).

Further binary arithmetic forms (lead 2026-12-15, 1.4.1 (d) from four families to six): 14 draft
items, the missing number in a two's complement subtraction and how many columns borrow in an
unsigned subtraction. New families only: the 14 owner-approved items are unchanged, and the new
ones go to the owner as drafts.

Hexadecimal forms (lead 2026-12-10, toward the 1.4.1 (e) ceiling of 6): 21 draft items, which of
four hexadecimal numbers is largest (multiple choice), what one digit is worth in denary, and how
many hexadecimal digits a denary number needs. All list `facts` and need individual human
approval.

Shift and mask forms (lead 2026-12-15, toward 10 families on 1.4.1 (i)): 14 draft items, which
operation (AND, OR or XOR) a mask used (multiple choice) and what a register held before a
logical shift, taking 1.4.1 (i) from two families to four. Both declare facts and need
individual human approval.

Further floating point representation forms (lead 2026-12-15, 1.4.1 (g) from five families to
seven): 14 draft items, the exponent that makes a mantissa worth a stated value, and which of
three mantissa and exponent pairs is worth the same as a normalised number (multiple choice).
All list `facts` and need individual human approval.

Further shift and mask forms (lead 2026-12-15, 1.4.1 (i) from four families to six): 14 draft
items, designing a mask that clears, sets or flips named bits, and which way and how far a
logical shift moved a number. New families only: the 14 owner-approved items are unchanged, and
the new ones go to the owner as drafts. Both declare facts and need individual human approval.

Floating point representation forms (lead 2026-12-11, 1.4.1 (g) from 1 family to 5): 28 draft
items, which mantissa is normalised, the largest number a format holds, which of two numbers is
larger, and the gap to the next larger number. All list `facts` and need individual human
approval.

Scheduling forms (lead 2026-12-11, 1.2.1 (d) from 1 family to 6): 35 draft items, a process's
waiting time, which algorithm gives a run, how much shortest job first lowers the average wait,
how many times round robin switches, and which process runs at a given time. All list `facts` and

Reversed SQL forms (lead 2026-12-11, 1.3.2 (d) from 1 family to 3): 14 draft items, which
condition gives a stated result and which town a join's WHERE clause names. All list `facts` and
need individual human approval.

Little Man Computer forms (lead 2026-12-11, 1.2.4 (c) from 1 family to 4): 21 draft items, an
instruction's machine code, what a loop leaves in a mailbox and a missing input. All list `facts`
and need individual human approval.

Recursion forms (lead 2026-12-11, 2.2.1 (b) from 1 family to 3): 14 draft items, how many calls a
two-branch recursion makes and the base value worked back from the output. All list `facts` and
need individual human approval.

Further recursion forms (lead 2026-12-15, 2.2.1 (b) from 3 families to 6): 21 draft items, the
call that never reaches its base case, the calls still waiting when the base case starts, and
the print order when each call prints after its recursive call. All list `facts` and need
individual human approval.

Parameter and function forms (lead 2026-12-11, 2.2.1 (d) from 1 family to 3): 14 draft items,
which parameter is byRef given the output and a missing argument worked back from the output.
All list `facts` and need individual human approval.

Further parameter and function forms (lead 2026-12-15, 2.2.1 (d) from 3 families to 6): 21
draft items, a byRef procedure called twice with its arguments swapped, one function's result
passed straight into another, and counting how many times a true-or-false function returns
true. All list `facts` and need individual human approval.

Scope forms (lead 2026-12-10, toward the 2.2.1 (c) ceiling of 6): 21 draft items, which
variables are local to a procedure, which variable stops a program because it is out of scope,
and which of three procedures changes a global variable. All list `facts` and need individual
human approval.

Floating point forms (lead 2026-12-10, toward the 1.4.1 (h) ceiling of 4): 21 draft items, which
mantissa moves (and how far) before adding, how much is lost when a sum is stored with extra
mantissa bits cut off, and a sum given in denary. All list `facts` and need individual human
approval.

Items, strand 5a (scheduling algorithms, 1.2.1 (d)): 35 template items (5 templates), all draft.
They cite OCR by location and quote the DfE line "the need for and functions of systems
software". All 35 list `facts` and need individual human approval.
Items, strand 5b (SQL, 1.3.2 (d)): 35 template items (5 templates), all draft, with the query in
`code` as `sql` and the table as one prompt sentence (lead ruling 2026-12-09). They cite OCR by
location and quote the DfE line on databases. All 35 list `facts` and need individual human
approval. The app shows the query as an "SQL query" code block (F41, W37).

Items, strand 6a (compression, 1.3.1 (b)): 35 template items (5 templates), all draft: run length
encoding (encode, decode, bytes saved) and dictionary coding (encode, decode), each question
stating its convention. They cite OCR by location only (no DfE line covers compression). All 35
list `facts` and need individual human approval.

Compression forms (lead 2026-12-15, toward 10 families on 1.3.1 (b)): 28 draft items, the wrong
pair in a student's run length encoding, which of three texts run length encoding makes smaller,
building a dictionary from a text and encoding with it, and the bytes dictionary coding saves,
taking 1.3.1 (b) from two families to six. All 28 list `facts` and need individual human approval.

Items, strand 6b (linked lists and hash tables, 1.4.2 (c)): 35 template items (5 templates), all
draft: linked-list traversal, insertion and deletion, and hash table placement and search with
linear probing, each question stating its conventions. They cite OCR by location and quote the
DfE line on complex data structures. All 35 list `facts` and need individual human approval.

Linked list and hash table forms (lead 2026-12-15, toward 10 families on 1.4.2 (c)): 28 draft
items, the wrong pointer in an alphabetical linked list, the start pointer after a new first item,
how many keys linear probing moves, and which key ends up in a given place, taking 1.4.2 (c) from
two families to six. All 28 list `facts` and need individual human approval.

Boolean rules forms (lead 2026-12-15, toward 10 families on 1.4.3 (c)): 14 draft items, which
option distribution, association or De Morgan's laws turns an expression into, and, with one
letter given, the values of the other two that show a student's misapplied rule is wrong, taking
1.4.3 (c) from two families to four. All 14 list `facts` and need individual human approval.

Karnaugh map forms (lead 2026-12-15, toward 10 families on 1.4.3 (b)): 14 draft items, the
fewest groups that cover every 1 in a map and which product term a named group gives, taking
1.4.3 (b) from two families to four. All 14 list `facts` and need individual human approval.

Program forms (lead 2026-12-16, toward 10 families on 2.2.1 (a)): 14 draft items, how many times
one line of a loop runs, and the smallest or largest whole number typed in that makes a
branching program print a given word, taking 2.2.1 (a) from two families to four. All 14 list
`facts` and need individual human approval. The owner approved all 14 on 2026-12-29 (a `human-approval` check on each); they stay draft until the rest of the verification pipeline runs.

Flip-flop and adder forms (lead 2026-12-15, toward 10 families on 1.4.3 (e)): 14 draft items, how
many full adders in a 4-bit chain give a carry out, and Q after each rising edge when D is given
as a timeline with a pulse between edges, taking 1.4.3 (e) from two families to four. All 14 list
`facts` and need individual human approval.

## A-Level Further Maths (Pearson Edexcel 9FM0, compulsory core only)

`content/topic-trees/alevel-further-maths-edexcel-9fm0.json`: one leaf per content statement of
the prescribed core in the DfE subject content (DFE-00707-2014, sections A to I), 54 leaves, each
with a verbatim DfE quote that passes the quote check exactly. No Pearson document is opened,
quoted or processed (`research/pearson-terms-2026-11.md`); Pearson is to be cited by location
only. The optional papers are in scope after Core Pure (owner, 2026-12-01) and are not in the tree yet. Record:
[`sourcing/alevel-further-maths-edexcel-9fm0.md`](sourcing/alevel-further-maths-edexcel-9fm0.md).
Still `draft`.

Items, strand B (complex numbers, B1 to B11): 132 draft items in
`content/items/alevel-further-maths/complex-numbers/`, at least 3 per learning point, all quotes
exact. 100 are engine-checked: 40 numeric items and 60 worked-maths items in complex mode
(`verify.mode: "complex"`). 32 multiple-choice items cannot be engine-checked (loci, reading a
diagram, "in terms of" identities) and are listed in the sourcing record for individual review.

Items, strand C (matrices, C1 to C8): 85 draft items in
`content/items/alevel-further-maths/matrices/`, at least 3 per learning point, all quotes exact.
79 are worked out by the maths engine: 11 worked-maths items with a matrix answer, 27 numeric
items, and 41 multiple-choice items whose options carry engine claims
(`verify.mode: "matrix"`). 6 multiple-choice items ask what a fact means and are listed in the
sourcing record for individual review.

Items, strand D (roots of polynomials, D1 and D2): 28 draft items in
`content/items/alevel-further-maths/roots-of-polynomials/`, at least 3 per learning point, all
quotes exact. All 28 are worked out by the maths engine from the coefficients
(`verify.mode: "roots"`): 15 numeric and 13 worked maths. No multiple choice. D3 to D6 (series)
are not written yet.

## Citation conventions (settled while sourcing the pilot)

- **`url`** points at the document itself (the PDF), not the qualification page, so the
  `sha256` refers to exactly that file. **`sha256`** is the hash of the file as fetched on
  `retrieved_at`; the private archive (once it exists) must store that same file.
- **`title`** is the title printed on the document; **`document_ref`** is the code plus the
  issue and date printed on it (for example `1MA1 Issue 2 (June 2015)`), not the PDF's
  modified date.
- **`location`** gives the heading path, the content reference and both page numbers: the page
  number printed on the page and the PDF page, for example
  `Higher tier knowledge, skills and understanding, 1. Number, Structure and calculation, content reference N7 (page 12; PDF page 24)`.
- **`quote`** is one contiguous, word-for-word run of text from that location, at most 50 words.
  Do not join pieces with ellipses. Typeset maths (superscripts, fractions, formulae) does not
  survive copying as text, so choose a run of plain words next to it instead, and check the
  quote against a rendered image of the page, not only against extracted text.
- **`supports`** names only the parts the quote itself backs. A specification quote shows the
  question is in scope for that tier (`question`, `topic`, `front`); it does not show that an
  answer is right. Maths answers, steps and worked values are backed by the maths engine (or,
  for types the engine does not check yet, an exact check recorded in the sourcing record).
  Definitions, hints, explanations and hand-written mark points that no official document
  states are listed as unsupported in the sourcing record, so review can see them.
