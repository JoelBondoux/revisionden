# Sourcing record: A-Level Computer Science, OCR H446

> Live record (workstream S5). What was read, what each citation backs and what is still open.

## Board

OCR H446 is **confirmed**: the owner chose it on 2026-11-27. It is the most-used A-Level Computer
Science board in England and no OCR AI clause has been found (`docs/research/board-shares-2026-11.md`,
`docs/research/question-generation-2026-11.md`).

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
- Input and casting (checked 2026-12-16 against the downloaded specification, Version 3.0, April
  2026): the guide's "Casting" and "Taking Input from User" sections are on printed page 33 (PDF
  page 39). They back `INPUT_FACT` (2.2.1 (a) `branch-boundary`), which is worded to claim only
  what those sections show; the items cite this location, with no quote (decision 0013).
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
  rule, shift fill rules, AND/OR/XOR, and hexadecimal digit values (the 28 hexadecimal items,
  2026-12-01). These 98 items need individual human approval.
- Model checks on a sample of 17 (one per template; OpenAI `gpt-5.4-2026-03-05` for blind answer
  and adversarial review, while Gemini is capped): see the PR for results.
- Model checks re-run on a sample of 17 (the first item of each template), 2026-12-01, with the
  location-aware reviewer (#507; OpenAI `gpt-5.4-2026-03-05`): blind answer 14 of 17,
  adversarial review 10 of 17. Every failure was checked by code; none found a wrong answer.
  The 3 blind failures are floating point items where the model's arithmetic was wrong. Review:
  2 "factual errors" are false (binary addition 01's carries are 01111000; subtraction 01's
  negation 00110110 is right); 4 floating point explanations state true intermediate values the
  engine does not check (individual review). 1 real gap: hexadecimal to binary stated "each
  hexadecimal digit is exactly 4 bits" and the digit values, which no quote backs and no fact
  declared (decision 0009).
- Hexadecimal facts (lead ruling 2026-12-01): the 4 hexadecimal templates (28 items) now declare
  the digit facts they rely on, each with a `cs_base` engine proof that the engine passes: "each
  hexadecimal digit stands for exactly 4 bits" (F is 1111), each digit's 4-bit pattern (hexadecimal
  to binary), the letter values A to F (all six where the hint names them), and the place values
  1, 16 and 256 (hexadecimal to denary). All 28 need individual approval. Quote check 28 of 28.
  The 4 hexadecimal sample items were checked again: blind answer 4 of 4, review 3 of 4 (denary to
  hexadecimal 01 is flagged for the hint's division method, which the recheck itself uses;
  individual review). The first run of hexadecimal to denary 01 found the hint's "A to F are 10
  to 15" undeclared, which led to declaring all six; it found digits 0 to 9 undeclared too, which
  is left to individual review.
- Floating point intermediates (lead, 2026-12-01): each floating point recheck now reads back the
  values its explanation states (the exponent and mantissa values, the power of 2 and product,
  the shifted mantissa and exponent arithmetic, the two values and their sum) and checks them with
  its own place-value decoder; the record says so. Version 2 (28 items); quote check 28 of 28.
  The 4 floating point sample items checked again: review 3 of 4 (all 4 failed before; addition
  01 still treats the engine record as no support for its values, which the record covers);
  blind answer 1 of 4 (the same model arithmetic errors).
- Floating point blind-answer failures (lead ruling 2026-11-27): the four sampled floating point
  items failed blind answer because the model's own arithmetic was wrong (it gave 9, then 4.5,
  for an item whose answer is 1.125). They go to individual review and are not re-run to get a
  pass. Each item's `maths-engine` check records that the CS engine wrote the answer and the
  template's independent recheck agreed; every floating point item is also hand-checkable in
  `docs/TEMPLATE_PREVIEW_CS.md`.

## Items, strand 2 (Boolean algebra)

- 63 template items (9 templates) for 1.4.3 (a) to (e). Each cites its leaf by location and
  quotes the DfE subject content line "Boolean algebra" (Annex, Topics, page 3).
- Quote check, 2026-12-01: all 63 items pass (the DfE quote is exact; the OCR citation is
  location only).
- Unsupported by any cited source (listed in `facts`, decision 0009): what OCR's symbols mean,
  how Karnaugh map groups are formed, what De Morgan's laws, commutation, association,
  distribution and double negation say (the specification names them in 1.4.3 (c) but does not
  state them), how a full adder's outputs follow from its inputs, and how a D type flip-flop
  responds to the clock. All 63 items need individual human approval.
- Model checks on every item, 2026-11-27, before the re-citation (OpenAI `gpt-5.4-2026-03-05`, blind answer and
  adversarial review, while Gemini is capped). Blind answer passed 53 of 63 and adversarial review
  31 of 63. Every failure was checked by hand or by code, and none found a wrong item:
  - Blind answer failed on 5 truth tables, 3 flip-flop change counts and 2 Karnaugh maps
    because the model's own working was wrong: it gave 00110000 for (A ⊕ B) ∧ C, whose column is 00010100. These go to individual review and are not re-run to get a pass (lead ruling
    2026-11-27). The CS engine wrote each answer; the template's recheck (its own `ast`
    evaluator) and the tests' separate evaluator agree.
  - On 13 of the 14 Karnaugh map items the review claimed a simpler or different answer. An
    exhaustive search over every set of implicants confirms each marked answer is a minimal sum of
    products (fewest terms, then fewest letters), and the tests prove it is the only option that
    matches the map. The review's alternatives covered cells that hold 0 (for example
    ¬B ∧ ¬D, which needs the 0s at AB = 10, CD = 00 and 10).
  - On a truth table (row 101) and a simplify item, the review contradicted its own working.
  - The rest flag claims that no quote supports (OCR's notation, the adder and flip-flop
    behaviour, truth-table results). Those rules are listed in `facts` for the fact-check stage;
    computed results are backed by the CS engine, not by a citation.
  - Review fixes made from these results: Karnaugh questions now ask for the simplest sum of
    products (a factored form can have fewer letters), and every item that uses OCR's symbols
    lists their meaning as a fact.
  - The re-citation (2026-12-01) changed every item, so these results were reset.
- Model checks re-run on every item, 2026-12-01, with the location-aware reviewer (#507; OpenAI
  `gpt-5.4-2026-03-05`): blind answer 54 of 63, adversarial review 29 of 63. Every failure was
  checked by code; none found a wrong item.
  - The 9 blind failures (5 truth tables, 2 flip-flop counts, 2 Karnaugh maps) are the model's
    own errors: a separate evaluator gives every stored answer. They go to individual review.
  - Karnaugh maps and simplifying (20 failures): the 5 "wrong answer" and 3 "second correct
    option" claims are false; a brute force over every row shows exactly one option matches each
    map or expression, the marked one. Most other findings flag the explanation's "each other
    option is 1 for a different set of inputs" or "the same truth table on all 8 rows": true, and
    the template's recheck proves them (`_only_right_option`), but the reviewer is only told the
    engine checked the answer. "No sum of products with fewer letters" is true (exhaustive search)
    but the recheck tests only that no single letter can be dropped, so it rests on individual
    review.
  - Defining a problem, De Morgan and naming the rule (12): the same "other options" claim, and
    explanation steps about the named rules that go beyond the declared facts; all true.
  - Flip-flop 01 and full adder 09: the "factual errors" are false (2 changes; sum 0). The
    wording could be clearer ("0 inputs are 1"; listing Q's start value with its values after each
    edge): suggestions for individual review.
- Exact engine records (lead ruling 2026-12-01): each template's engine check now says exactly
  what its recheck established (for a choice question, that the marked option and no other
  matches), the reviewer sees it word for word, and tests tie each statement to its check. The
  template version went to 2, so records reset; quote check 63 of 63. Model checks run once more
  on every item (accuracy fix, not a re-roll): blind answer 54 of 63 (the same 9 items, all
  confirmed by code), adversarial review 40 of 63 (up from 29). No "wrong answer" or "second
  correct option" claims remain. Checked, none is a wrong item:
  - Karnaugh maps (14): "no sum of products with fewer letters" is true (exhaustive search) but
    the recheck only tests single-letter drops, so its record does not claim it: individual
    review. Follow-up: an exhaustive minimality check in the recheck would let the record say it.
  - Defining a problem and simplifying (5): flag "each other option differs", which the record
    states (some findings contradict themselves).
  - Truth table 04 (row values equal to the checked answer bits), full adder 04 (the hint's
    "column of binary addition") and full adder 09 ("0 inputs are 1" is true): no change needed.
  - De Morgan 02: a fair wording point; the explanation always says "two NOTs cancel" even when no
    double negation appears. Suggested template wording fix, for individual review.
- Follow-up (lead, 2026-12-01): the Karnaugh recheck now proves "no sum of products with fewer
  letters" by an exhaustive search over every set of prime implicants (its own code, not the CS
  engine), and the record says so; De Morgan explanations say "two NOTs cancel" only when a part
  was negated. Karnaugh and De Morgan templates at version 3 (21 items); quote check 21 of 21.
  One re-run on those 21: blind answer 18 of 21 (the same 3 Karnaugh model errors), review 16 of
  21 (14 of these 21 failed before). The 4 remaining Karnaugh findings flag "no sum of products
  with fewer letters" while quoting the record that establishes it; four-letters 06's "second
  correct option" says itself that the option does not match the map (a brute force shows only
  the marked option does). Individual review.
- Fact fix (Codex on #470, 2026-12-01): the Karnaugh group fact said groups hold 1, 2, 4 or 8
  cells; a four-letter map can also hold a group of 16, so it now says any power of two (1, 2, 4
  or 8, or 16 on a four-letter map). Karnaugh templates at version 4 (14 items); quote check 14 of 14. One run on those 14: blind answer 11 of 14 (the same 3 model errors), review 11 of 14. The 3
  review findings call "each other option gives a different map" or the explanation's
  expressions unsupported, which the engine record establishes. Individual review.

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
- The program is in each item's `code` field (lead ruling, 2026-12-01). Model checks, 2026-12-01,
  with the structured reviewer (#532): 98 of 105 pass both. Blind answer 101 of 105: the 4 misses
  (one do ... until boundary, three recursion base cases) were traced again by hand and the engine's
  answer stands. Review 102 of 105: 3 wording points on the explanation (two while loop counts,
  one array maximum); the answers are not disputed. Second run, same day (lead ruling): the while
  loop and array maximum explanations were reworded (version 2: the starting value is kept apart
  from the values after each pass, and the recheck checks every number they state), and their 14
  items were checked once more: blind and review 14 of 14. So 101 of 105 now pass both; the 4
  blind misses stay recorded for individual review with the hand trace above.

## Items, strand 5a (scheduling algorithms)

- 35 template items (5 templates) for 1.2.1 (d): first come first served, shortest job first,
  shortest remaining time and round robin. Answers come from the CS engine's scheduler
  (`app/cs/scheduling.py`), each rechecked by the template's own Python (see `docs/TEMPLATES.md`).
- Citations: each item cites its leaf by location and quotes the DfE subject content line "the need
  for and functions of systems software" (paragraph 4, page 2), the same line the topic tree's
  1.2.1 leaves quote. No OCR text is quoted. Quote check, 2026-12-09: 35 of 35 pass (exact).
- Unsupported by any quoted source (listed in `facts`): how each of the four algorithms chooses
  the next process. Conventions the specification leaves open are stated in every question (no
  switching time; round robin's queue order, that every process arrives at time 0 and that a
  finished process gives up the processor at once). All 35 need individual approval.

## Items, strand 5b (SQL)

- 35 template items (5 templates) for 1.3.2 (d): SELECT with AND, OR and LIKE, an INNER JOIN and
  DELETE. Answers come from the CS engine's SQL runner (`app/cs/sql.py`, Python's sqlite3 in
  memory), each rechecked by the template's own Python (see `docs/TEMPLATES.md`).
- Citations: each item cites its leaf by location and quotes the DfE subject content line "the use
  of databases to store, retrieve and manipulate data, including database programming and producing
  a data model" (paragraph 5, page 2), the line the topic tree's 1.3.2 leaves quote. No OCR text is
  quoted, and no OCR appendix was read for this strand. Quote check, 2026-12-09: 35 of 35 pass
  (exact).
- Unsupported by any quoted source (listed in `facts`): how SELECT ... WHERE, AND, OR, LIKE with
  `%`, INNER JOIN and DELETE behave. All 35 need individual approval.
- Model checks: not run yet.

## Items, strand 6a (compression)

- 35 template items (5 templates) for 1.3.1 (b): run length encoding (encode, decode, bytes saved)
  and dictionary coding (encode, decode). Answers come from the CS engine's compression module
  (`app/cs/compression.py`), each rechecked by the template's own Python (see `docs/TEMPLATES.md`).
- Citations: each item cites its leaf by location only. The DfE subject content (DFE-00359-2014)
  was read in full on 2026-12-10: no line of its knowledge and understanding paragraphs, and no
  annex topic, covers compression, so no quote is used (as for Little Man Computer). No OCR text is
  quoted.
- Unsupported by any quoted source (listed in `facts`): what run length encoding and dictionary
  coding store. The conventions (count before character, one digit a count, one byte a character
  or count, dictionary numbers from 1) are stated in every question. All 35 need individual
  approval.

## Items, strand 6b (linked lists and hash tables)

- 35 template items (5 templates) for 1.4.2 (c): linked-list traversal, insertion in order and
  deletion, and hash table placement and search with linear probing. Answers come from the CS
  engine's structures module (`app/cs/structures.py`), each rechecked by the template's own Python
  (see `docs/TEMPLATES.md`).
- Citations: each item cites its leaf by location and quotes the DfE subject content line "the
  concept of data type, including primitive data types and complex data structures" (paragraph 4,
  PDF page 1), the line the topic tree's 1.4.2 (b) leaf quotes; the 1.4.2 (c) leaf itself has a
  location only. No OCR text is quoted. Quote check, 2026-12-10: 35 of 35 pass (exact).
- Unsupported by any quoted source (listed in `facts`): how a linked list's pointers order, insert
  and delete nodes, and how linear probing places and finds keys. The conventions (null ends the
  list, alphabetical order, lowest-numbered free place, key MOD size, wrapping) are stated in every
  question. All 35 need individual approval.

## Still open

- Nothing open for the topic tree.
