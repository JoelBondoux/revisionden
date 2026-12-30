# Sourcing record: GCSE Computer Science, OCR J277

> Live record. What was read, what each citation backs and what is still open.

## Board and topic list

OCR J277 is **confirmed**: the owner chose it on 2026-12-30 and approved the 70 topics the same day.

## Sources read

| Document                                                                                       | Version                         | URL                                                                                                        | SHA-256 (as fetched 2026-12-30)                                    |
| ---------------------------------------------------------------------------------------------- | ------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| Cambridge OCR Level 1/Level 2 GCSE (9-1) in Computer Science J277 Specification (50 PDF pages) | Version 3.1 (May 2026)          | https://www.ocr.org.uk/images/558027-specification-gcse-computer-science-j277.pdf                          | `39aa7d6d41266f90e3b4e0b848a9eee72febc26be1d4a780d2881769e34a906d` |
| GCSE subject content for computer science, Department for Education                            | Web page, updated 31 March 2025 | https://www.gov.uk/government/publications/gcse-computer-science/gcse-subject-content-for-computer-science | `565e0c0285f2c852d39134cd8939b7bfd983035e6fe6e41e171050d3beb5a552` |

The OCR file is not committed. It was read for section numbers, pages and what each section covers.

## Topic tree

- Sections 2b (paper J277/01, printed pages 6 to 14) and 2c (paper J277/02, pages 15 to 21).
  Printed page N is PDF page N + 2; every location gives both.
- Structure: unit (1.1 to 2.5) > topic. Each of the 26 numbered subsections is split into one or
  more short topics. The specification does not letter its points, so the letters in topic
  ids are ours and `spec_ref` holds the subsection number only.
- OCR is cited by location only, with no quoted text (lead ruling 2026-12-01,
  `docs/research/ocr-terms-2026-11.md`). Topic titles are our own wording.
- 63 topics also quote the DfE line that covers them, backing `topic` only. The DfE page has no
  page numbers or codes, so each location names the heading the line sits under, which the quote
  checker confirms.
- 7 topics have no DfE line that genuinely covers them and are location only: virtual memory;
  compression; the internet, DNS and the cloud; star and mesh networks; IP and MAC addresses;
  compilers and interpreters; programming tools (IDEs). Their questions need the owner's approval
  of each fact.
- Not included: practical programming (sections 2d and 4d), which is classroom work with no paper of its own.

## To settle when questions are written

- Both papers are non-calculator, so numbers must be manageable by hand.
- 1 KB is 1,000 bytes; the specification also accepts 1,024, so file size answers must accept both.
- Binary is up to 8 bits and hexadecimal up to 2 digits.
- Code follows the OCR Exam Reference Language (section 3c, printed pages 25 to 31), cited by location only.

## Questions

Set 1, numbers (18 draft questions, approved by the owner on 2026-12-30): three on each of 1-2-3-a,
1-2-3-b and 1-2-4-a to 1-2-4-d. All original. Each cites its topic's OCR location and DfE line,
which name the topic; the rules an answer needs (data units, file size formulas, place values,
overflow, hexadecimal digits, shifts) are listed in the question's `facts`, and every question
needs individual human approval. `scripts/content/gcse-computing-numbers.test.mjs` works each
answer out again from the question. Not covered yet: comparing one binary number with another, and
text file sizes when the character set changes.

Set 2, logic and following code (18 draft questions, approved by the owner on 2026-12-30): three on
each of 2-1-2-d, 2-2-1-b to 2-2-1-d, 2-4-1-a and 2-4-1-b. Same sourcing as set 1. The 12 programs
are original, use the syntax of OCR's Exam Reference Language and are run by the computing engine
(`services/maths/tests/test_gcse_computing_programs.py`). Not covered yet: drawing logic circuits
and `switch`.

Set 3, algorithms and data (24 draft questions, approved by the owner on 2026-12-30): three on each
of 2-1-3-a to 2-1-3-e, 2-2-3-a, 2-2-3-d and 2-2-3-e. Same sourcing as set 1; nine show a program
that the computing engine ran. Textbooks differ on which item a binary search checks when two are
in the middle, so every binary search question has one middle item at each step. Not covered yet:
two-dimensional arrays, `upper` and `lower`, `ASC` and `CHR`, and naming a sort from its steps.
