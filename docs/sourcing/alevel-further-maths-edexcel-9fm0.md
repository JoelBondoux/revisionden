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

**Optional papers: awaiting owner.** The other half is board-defined options (further pure,
further statistics, further mechanics, decision). The owner has not yet said which are taken.
They are not in the tree and no items are written for them. The DfE document does not describe
them, so they will need the location-only route above.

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

## Items

None yet. Strands follow one pull request each, complex numbers first, then matrices. All land as
`draft`. The fact-check stage is capped at present; each strand's section here will list what
could not be checked.

## Still open

- Pearson location citations (section numbers): see "The Pearson rule" above.
- Owner to say which optional papers are taken.
- Engine support for the answer types listed above.
