# Sourcing record: A-Level Computer Science, OCR H446

> Live record (workstream S5). What was read, what each citation backs and what is still open.

## Board

OCR H446 is **provisional**: it is the most-used A-Level Computer Science board in England and no
OCR AI clause has been found (`docs/research/board-shares-2026-11.md`,
`docs/research/question-generation-2026-11.md`). The owner has not confirmed it yet.

## Source read

| Document                                                                                 | Version                  | URL                                                                                                 | SHA-256 (as fetched 2026-11-27)                                    |
| ---------------------------------------------------------------------------------------- | ------------------------ | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Cambridge OCR Level 3 Advanced GCE in Computer Science H446 Specification (56 PDF pages) | Version 3.0 (April 2026) | https://www.ocr.org.uk/Images/170844-specification-accredited-a-level-gce-computer-science-h446.pdf | `8551bc2636fa4d8718d97901b462b0642b4bb6148e06407f662c507750764a44` |

The hash matches the one recorded in the question-generation research. The file is not
committed (public repository); the quote checker caches it outside the repo.

## Topic tree

- Section 2c, Components 01 (printed pages 6 to 10) and 02 (pages 11 to 12). Printed page N is
  PDF page N + 6; every location gives both.
- Structure: section (1.1 to 2.3) > subsection (1.1.1 to 2.3.1) > lettered point. 1.5.2 has
  bullets, not lettered points, so it is one leaf whose quote is its lead-in sentence.
- Not included: the programming project (Component 03 or 04, non-exam assessment) and the
  appendices. Appendix 5d (pseudocode, SQL, HTML and Boolean notation) is referenced by 1.2.4,
  1.3.2, 1.3.4 and 1.4.3 and will be read when the engines are built.
- Citations are by location only (lead ruling 2026-12-01, following
  `docs/research/ocr-terms-2026-11.md`): OCR grants no permission to republish its
  specifications, so a leaf cites its code and page ("H446 1.4.1(b) (page 6; PDF page 12)") with
  no quoted text, as Pearson documents are cited (decision 0013). Each backs `topic` only: it
  shows the topic is in the specification, nothing more. Leaf titles are our own wording.
- The OCR document is no longer fetched: `www.ocr.org.uk` is not on the quote checker's allowed
  hosts, and the content validator rejects a quoted OCR citation.
- DfE lines (2026-12-01, lead's go-ahead): 79 of the 111 leaves also quote the DfE subject content
  line that genuinely covers their topic, backing `topic` only; for example 1.1.1 and 1.1.2 quote
  "characteristics of contemporary systems architectures, including processors, storage, input,
  output and their connectivity", 1.2.1 "the need for and functions of systems software", 1.5
  the line on moral, social, legal and cultural risks, and 2.3.1(d) "Comparison of complexity of
  algorithms". The mapping is in the tree itself.
- 32 leaves stay location only, because no DfE line covers them without stretching: 1.2.2(a),
  (c) to (f); 1.2.3(a), (b); 1.2.4(c), (d); 1.3.1(a) to (d); 1.3.3(c); 1.3.4(a) to (d); 1.4.2(c);
  2.1.2(a) to (c); 2.1.3(a) to (c); 2.1.4(a) to (c); 2.1.5(a), (b); 2.2.1(e); 2.2.2(f).
- Quote check (`pnpm content:quote-check --only alevel-computer-science-ocr-h446`), 2026-12-01:
  pass; all 79 DfE quotes exact on their stated page, and the 111 OCR citations are location only.

## Engine notation (appendix 5d, printed pages 32 to 43; PDF pages 38 to 49)

- Boolean algebra: OCR uses ∧, ∨, ¬, exclusive disjunction and ≡, and accepts AND, A.B, OR, +,
  a bar, ~, NOT, XOR, ⊕ and ↔ from learners. The engine reads all of them except the bar (not
  typeable). The specification's glyphs for exclusive disjunction do not survive text
  extraction, so questions write ⊕, an accepted alternative.
- Pseudocode: the interpreter follows the appendix 5d guide (printed pages 32 to 37). The
  guide says learners may answer "in any style of pseudocode", so the interpreter computes
  answers to questions; it never marks a student's code. Files and classes are not built yet.
- LMC: the simulator uses the mnemonic table on printed page 40 (PDF page 46), including the
  alternatives OCR accepts. SQL, HTML and CSS: read; not built yet.
- Standard algorithms (2.3.1(e) and (f)): the specification names them but not their exact
  variants, so the tracers' conventions are our own, and a question that depends on one must
  state it.
- Floating point: the specification names "Representation and normalisation of floating point
  numbers in binary" (1.4.1(g)) but not the format. The engine uses a two's complement mantissa
  and exponent with the binary point after the first bit; each question must state this itself,
  so no item relies on an unstated convention.

## Items, strand 1 (data representation)

- 119 template items (17 templates) for 1.4.1 (b) to (i). Each item cites its topic leaf by
  location (word for word, with `supports: ["question"]`) and quotes the DfE "GCE AS and A level
  subject content for computer science" (Open Government Licence v3.0): "Number representations
  and bases" (Annex, Topics, page 3). The answer is computed by the CS engine and rechecked by a
  second method.
- Quote check, 2026-12-01: all 119 items pass (the DfE quote is exact; the OCR citation is
  location only).
- Unsupported by any cited source (listed in `facts`, decision 0009): two's complement place
  values and negation, sign and magnitude, the meaning of the mantissa bits, the normalisation
  rule, shift fill rules, and AND/OR/XOR. These 70 items need individual human approval.
- Model checks on a sample of 17 (one per template; OpenAI `gpt-5.4-2026-03-05` for blind answer
  and adversarial review, while Gemini is capped): see the PR for results.
- Floating point blind-answer failures (lead ruling 2026-11-27): the four sampled floating point
  items failed blind answer because the model's own arithmetic was wrong (it gave 9, then 4.5,
  for an item whose answer is 1.125). They go to individual review and are not re-run to get a
  pass. Each item's `maths-engine` check records that the CS engine wrote the answer and the
  template's independent recheck agreed; every floating point item is also hand-checkable in
  `docs/TEMPLATE_PREVIEW_CS.md`.

## Items, strand 3 (algorithm tracing)

- 63 template items (9 templates) for 2.3.1 (e) and (f).
- Citations (lead ruling 2026-12-01, `docs/research/ocr-terms-2026-11.md`): each item cites its
  OCR leaf by location only (code and page, the leaf's own citation; no quoted text) and quotes the DfE
  _GCE AS and A level subject content for computer science_ (DFE-00359-2014, April 2014, Open
  Government Licence v3.0), paragraph 4: "following and writing algorithms" (page 2). Source:
  https://assets.publishing.service.gov.uk/media/5a7dbefb40f0b65d88634282/A_level_computer_science_subject_content.pdf,
  SHA-256 `c9350aaa3f7eb4df070caa7e153f7df27cb4d5d2aeb44b83e6ebbbac64c8eee9` (fetched
  2026-12-01).
- Quote check, 2026-12-01: all 63 items pass. The DfE quote is found exactly on page 2, and the
  OCR location citation is skipped.
- Model checks on every item, 2026-12-01, before the citations matched the tree (OpenAI
  `gpt-5.4-2026-03-05`): blind answer passed 49
  of 63 and adversarial review 1 of 63. Every failure was checked; none found a wrong answer:
  - The 14 blind-answer failures are the model's own tracing errors (for example "5" passes
    where the list sorts in 4, or a binary search stopping too early). The template's recheck and
    the tests' separate implementations agree with every stored answer. They go to individual
    review, not a re-run.
  - Almost every review failure is `unsupported_claim`: with OCR cited by location only, the
    one quoted line ("following and writing algorithms") does not state how each algorithm
    works. That is expected under the ruling; each procedure is listed in `facts` for the
    fact-check stage. One review (shortest distance, item 04) called 9 wrong and then worked out
    that 9 is right; a brute force over every path confirms 9.
  - From the model check: a pass-count answer now also accepts "4 passes".
  - Matching the OCR citation to the tree's own location citation changed every item, so these
    results were reset; the 1 of 63 above is not counted as a pass.
- Model checks re-run on every item, 2026-12-01, with the location-aware reviewer (#507; OpenAI
  `gpt-5.4-2026-03-05`): blind answer 49 of 63, adversarial review 56 of 63. Every failure was
  checked by code; none found a wrong item.
  - The 14 blind failures (5 circular queues, 3 binary searches, 3 pass counts, 1 bubble sort
    pass, 2 shortest distances) are the model's own tracing errors: separate implementations
    give every stored answer. They go to individual review.
  - Review: 4 "factual errors" are false (circular queue 06 ends at front 1, rear 0; insertion
    sort 01's passes are right; shortest distance 01 and 05 are the unique shortest paths, by a
    brute force over every path). 2 flag the named shortest path (06, 07) as unchecked: true, and
    unique, but the engine checks the length only. 1 (quick sort 01) flags the partition rule,
    which the question itself states.
- Follow-up (lead, 2026-12-01): the shortest-distance recheck now reads the path the explanation
  names and proves it runs along the graph's edges from A, has the stated length, which is the
  shortest, and is the only path of that length (trying every route, not the CS engine); the
  record says so. Version 2 (7 items); quote check 7 of 7. Model checks on those 7: blind answer 5
  of 7 (the same 2 model tracing errors), review 7 of 7 (was 3 of 7).
- Unsupported by any quoted source (listed in `facts`): how each algorithm and data structure
  works (bubble, insertion and quick sort, binary search, Dijkstra, stacks, circular queues,
  binary search trees and their traversals).

## Items, strand 4 (program tracing)

- 105 template items (15 templates) for 2.2.1 (a) to (d) and 1.2.4 (c). Answers come from the
  CS engine's pseudocode interpreter and Little Man Computer, each rechecked by the template's own
  Python (see `docs/TEMPLATES.md`).
- Citations: 2.2.1 items cite their leaf by location and quote the DfE subject content line
  "fundamentals of programming" (paragraph 4, PDF page 1). No DfE line covers Little Man Computer
  (#499 left 1.2.4 (c) location only), so its 21 items cite by location only and wait for
  individual approval (decision 0013). Quote check, 2026-12-01: 105 of 105 pass.
- Unsupported by any quoted source (listed in `facts`): how OCR's for, while, do ... until and
  if ... elseif behave, MOD and DIV, array numbering, recursion, parameter scope, byRef and byVal,
  what a function returns, and what each Little Man Computer instruction does (BRP: zero or more,
  stated in every question that uses it). All 105 need individual approval.
- The program is in each item's `code` field (lead ruling, 2026-12-01). Model checks: not run yet
  (the strand waits for the app's code block, W29, and for the blind answer to show the program).

## Still open

- Owner to confirm the board.
