### Changed

- Sources (S4, owner decision 0013): Pearson documents are cited by location only (`source_type` `location`, for example `1MA1 N7`) and never quoted, fetched or machine-processed, because Pearson's terms reserve text and data mining and AI training. Every 1MA1 citation (items, topic tree, mark schemes and maths templates) now quotes the DfE GCSE mathematics subject content (DFE-00233-2013, Open Government Licence v3.0) instead; all 1,027 entries pass the quote check against the DfE PDF. The quote checker no longer allows Pearson's host and skips location citations; a guard test refuses any Pearson quote in the content. The text-extraction test fixtures now use DfE text.

### Fixed

- Content audit (S4): a location citation is no longer counted as a missing quote.
