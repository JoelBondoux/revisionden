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

## Still open

- Owner to confirm the board.
