# Sourcing record: GCSE Biology, Chemistry, Physics and Combined Science (AQA)

> Live record (workstream S8, started 2026-12-08). What was read, what each source may back and
> what is still open. Nothing is built yet.

## Board and course

- Target board: **AQA** for GCSE Biology, Chemistry, Physics and Combined Science
  (`project_memory/domain/product-facts.md`). All four are tiered (Foundation and Higher).
- **Not yet known:** whether the family takes Combined Science (Trilogy) or the three separate
  sciences. The lead is asking the owner. Until then the build serves both: the separate-science
  trees are the full set, and each learning point is flagged as in Combined, separate-only, and
  Higher-only where that applies.

## Sources read (2026-12-08)

| Document                                                                   | Version                                       | URL                                                                                                                | SHA-256 (as fetched 2026-12-08)                                    |
| -------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------ |
| DfE, "Biology, Chemistry and Physics: GCSE subject content" (52 PDF pages) | © Crown copyright 2015; file updated May 2019 | https://assets.publishing.service.gov.uk/media/5cd2b951ed915d50c208b4d5/GCSE_single_science_updated_May_2019.pdf   | `511abad44dc6752a4d92bd8176e6a56e5eae3bd2f3159f10e18638c65039ad62` |
| DfE, "Combined science: GCSE subject content" (43 PDF pages)               | © Crown copyright 2015; file updated May 2019 | https://assets.publishing.service.gov.uk/media/5cd2b8b4ed915d50b6c44ffa/Combined_science_GCSE_updated_May_2019.pdf | `3449916da7a1be1d512521613422d773cd2a672d7b46bde7a74306ed39dd6c2c` |

Landing pages: https://www.gov.uk/government/publications/gcse-single-science and
https://www.gov.uk/government/publications/gcse-combined-science. The files are not committed
(public repository); the quote checker caches them outside the repo.

Both documents state on their last page that they may be reused "under the terms of the Open
Government Licence v3.0", and both landing pages carry the same licence. They are the **only
quoted sources** for S8.

What the DfE documents give us:

- Subject content for each science, with Higher-only content shown **only by underlining**. Text
  extraction loses underlining, so Higher-only flags must be read from the page image and
  checked by a person before they are trusted.
- **Appendix 1, the physics equations** (single sciences: contents page 46; combined: page 37).
  It is headed "Equations required for higher tier only are underlined". The body text
  separates equations students must recall from those they select from a list.
- Appendix 2 (units) and the "use of mathematics" and "working scientifically" sections.
- Comparing the two documents line by line gives the Combined versus separate-only split
  without opening a board document.

## AQA documents: none read

- AQA's terms were checked first (`docs/research/aqa-terms-2026-12.md`). AQA has an explicit AI
  clause, permits no reproduction without written permission, and its website terms limit
  downloading to personal non-commercial or school use.
- So far S8 has **not** downloaded, read, quoted or stored any AQA specification, paper or mark
  scheme.
- Rule for S8 (from the lead): AQA is cited by **specification section number only**, never
  quoted, stored or machine-processed. How the section numbers are obtained is the open question
  below.

## Open (waiting for the lead)

1. **How do AQA section numbers reach the topic trees** without a build session reading the
   specification? Options are in `docs/research/aqa-terms-2026-12.md`. S8 recommends starting
   with DfE-first trees and adding AQA numbers once the owner or AQA has answered.
2. **Combined (Trilogy) or separate sciences?** With the owner.
3. **Code not yet matching the rule** (outside S8's paths, noted in the PR): the content
   validator's location-only rule covers Pearson and OCR but not AQA
   (`scripts/content/validate.mjs`, `BOARD_PUBLISHER`, `BOARD_HOST`), and AQA is still on the
   quote checker's list of official hosts.

## Planned order (after the go-ahead)

1. Topic trees for Physics, Chemistry and Biology with tier and Combined/separate flags.
2. Physics calculations from the DfE equation list: standard results, then engine-checked
   template items, Foundation and Higher.
3. Chemistry calculations. Recall and explain questions come last, to a plan agreed with the
   lead.
