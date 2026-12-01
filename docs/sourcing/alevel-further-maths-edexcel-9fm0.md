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

## What the maths engine cannot check yet

`services/maths` reads single-letter symbols, + - \* / ^, `sqrt`, `sin`, `cos`, `tan`, `log`,
`ln`, `exp` and `pi`. It cannot yet check:

- complex numbers (`i` is read as an ordinary letter): a + bi answers, complex roots,
  modulus-argument and exponential form; no modulus or argument function;
- matrices (no matrix type) and vectors, or equations of lines and planes;
- hyperbolic and inverse functions (`sinh`, `cosh`, `tanh`, `arsinh`, `arcsin`, `arctan` and so on);
- loci and inequalities, polar curves;
- general solutions with arbitrary constants, and series with a general term;
- proof by induction (no single answer).

These were reported to the lead (2026-12-01); engine changes belong to another lane. Until they
land, items whose answer is one real number are checked by the engine in real arithmetic, and
every other answer type is recorded here, strand by strand, as not engine-checked.

## Items, strand B (complex numbers)

`content/items/alevel-further-maths/complex-numbers/b1.json` to `b11.json`: 132 draft items, 31
learning points, at least 3 items per learning point, every item with a hint and an explanation.

| Topic | Items | Learning points | Multiple choice | Short answer | Numeric |
| ----- | ----- | --------------- | --------------- | ------------ | ------- |
| B1    | 12    | 3               | 10              | 0            | 2       |
| B2    | 15    | 4               | 3               | 8            | 4       |
| B3    | 11    | 2               | 4               | 3            | 4       |
| B4    | 10    | 3               | 4               | 3            | 3       |
| B5    | 16    | 4               | 9               | 1            | 6       |
| B6    | 8     | 2               | 4               | 2            | 2       |
| B7    | 12    | 3               | 10              | 0            | 2       |
| B8    | 13    | 3               | 8               | 1            | 4       |
| B9    | 13    | 3               | 10              | 1            | 2       |
| B10   | 11    | 2               | 7               | 0            | 4       |
| B11   | 11    | 2               | 7               | 2            | 2       |
| Total | 132   | 31              | 76              | 21           | 35      |

**Citations.** Each item's first citation is its topic leaf's DfE statement with
`supports: ["question"]`: it puts the question in scope and backs nothing else. Where the DfE
appendices state a fact in words, a second citation backs it: the loci statements in Appendix B
(page 20) for B7, the notation list in Appendix A for "imaginary part" (7.2) and "complex
conjugate" (7.9), and the Appendix B headings for B9. B2 and the root-finding items in B10 quote a
different run of their statement ("Add, subtract, multiply and divide complex numbers in the form",
"Find the n distinct") so the quote matches what the question asks. Quote check, 2026-12-01: 215
of 215 citations exact, 0 near matches.

**How the answers were checked.**

- Every item was written with an exact SymPy check of its answer (roots, products, moduli,
  arguments, identities), and a multiple-choice item's wrong options were checked to be wrong.
  The writing script stops if any check is not exactly true. Trigonometric identities (B8, B9)
  were tested at 12 values of θ to 30 digits.
- **Engine-checked (35 numeric items):** the answer is one real number, and `verify.expression`
  gives it in real arithmetic the maths engine can read (for example a modulus as
  `sqrt(6^2 + 8^2)`, a real part as `2*3 - 1*(-2)`).
- **Not engine-checked (97 items: 76 multiple choice, 21 short answer):** answers in the form
  a + bi, modulus-argument or exponential form, sets of complex roots, loci and identities. The
  maths engine cannot read these yet, so each rests on the SymPy check at writing time. The
  grounded-writing note on every item says which.
- Short answers in the form a + bi use whole-number parts and `any_order`, so "7 - 2i" and
  "-2i + 7" both mark right. Number answers that the question names (a, b, c, r, Re(z), Im(z))
  set `answer.subject`.

**Model checks** (OpenAI `gpt-5.4-2026-03-05` for both steps; Gemini returned HTTP 429, capped).

- Blind answer: 116 of 132 agree. The 16 that disagree (B1-0008, B1-0009, B2-0010, B2-0011,
  B3-0010, B4-0007, B6-0004, B7-0010, B8-0002, B8-0003, B8-0004, B10-0004, B10-0010, B10-0011,
  B11-0005, B11-0006) were each recomputed a third way, with plain floating-point complex
  arithmetic, and the keyed answer is right in all 16 (for example the model gave 9 for the
  distance between -2 + i and 6 - 5i, which is 10). They are recorded as failed and go to
  individual review; they were not re-run to get a pass.
- Adversarial review: 92 of 132 pass. Of the 40 that fail, 39 are "a claim the quoted sources do
  not back" (the reviewer wants a quoted source for standard method facts in the hint or
  explanation, such as i² = -1 or "moduli multiply and arguments add", and for questions whose
  DfE quote had to be shortened), and one (B10-0002) is an unsure reviewer with no problem named.
  One of the 39 (B11-0004) is also marked "outside specification": see the scope query below.
  None reports a wrong answer, a factual error or a second correct option in the items as they
  stand.
- Fixed after the first review pass, then re-checked: the three "write in modulus-argument form"
  items in B5 and B9-0001 now state the range of the argument (-π < θ ≤ π), because the reviewer
  pointed out that 3π/2 is as valid as -π/2 without it. 35 items changed after the first pass
  (those four, the B9 and B10 citations, and the numeric items given `answer.subject`); their
  two model checks were run again on the changed item. Three of them had failed the blind answer
  before the change (B1-0009, B2-0011, B9-0006): B9-0006 passed on the changed item, the other
  two failed again and stay in the list above. B10-0004 passed before its citation changed and
  failed after, so it is in the list too.
- After the hint change below, the adversarial-review records stand at 88 pass, 39 fail and 5
  not run.
- Five hints (B2-0004, B2-0006, B2-0013, B2-0015, B11-0009) were reworded on 2026-12-01 so that no
  power appears only in a hint (the app's display test raises powers it can see in the question).
  Their adversarial-review records, made on the old hints, were removed; the review is to be run
  again once the reviewer change is on `dev`. Their blind answers stand (the hint is not shown to
  the blind answerer).
- Fact check (step 4b): **not run** (capped). One item lists `facts` and has
  `needs_human_approval`: B8-0005, which asks for the statement of de Moivre's theorem. The DfE
  statement names the theorem but does not state it.

**Standard facts the cited DfE quotes name but do not state** (so review can see them): i² = -1;
how to multiply and divide in the form a + bi; modulus by Pythagoras and argument from the
quadrant; moduli multiply and arguments add (the DfE gives this only as a typeset formula in
Appendix B, which cannot be quoted as text); de Moivre's theorem; e^(iθ) = cos θ + i sin θ (also
typeset only); all nth roots share a modulus and are spaced 2π/n apart; the nth roots of unity add
up to zero.

**Scope query for review.** DfE B11 reads "Use complex roots of unity to solve geometric
problems". Six B11 items (learning point `properties-of-roots-of-unity`) are algebra with roots of
unity (their sum, powers of ω) rather than geometry. They are the working that the geometric
items use, but a reviewer may prefer them under B10 or removed.

## Still open

- Pearson location citations (section numbers): see "The Pearson rule" above.
- Optional papers: waiting for the owner's topic numbers and approved titles, paper by paper.
- Engine support for the answer types listed above.
- Complex numbers: 16 blind-answer disagreements and 40 adversarial-review failures to review
  individually; the fact check has not been run; the B11 scope query.
