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

## Still open

- **Pearson location citations.** Each leaf should also carry a location-only Pearson citation
  (no quote). This needs the `location` citation type on `dev` (S4) and the 9MA0 section numbers.
  S6 cannot establish those numbers without opening a Pearson document, so none are written
  here; they must be supplied by someone permitted to read the specification.
- Not recorded, because they are Pearson facts S6 cannot cite: the paper structure, calculator
  rules, the formulae booklet and the large data set. Statistics items will use made-up data
  and say so.
- The tree is `draft`. No items yet; the fact-check stage is capped, so item PRs will list what
  could not be checked.
