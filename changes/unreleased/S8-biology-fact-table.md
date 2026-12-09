### Added

- The first fact table, `content/fact-tables/gcse-biology.json`: 171 GCSE Biology fact rows, all
  draft. 118 carry both model checks; 14 NHS-cited rows are held and cannot be used. No row is
  verified yet and nothing reaches families (S8).

### Changed

- The fact-row model-check tool reads and writes the fact-table shape, ties each check to the
  exact wording it was run on, skips held rows, and refuses a paid run without `--ledger` (S8).
- The model-check tool saves its spend ledger and rows file by writing a temporary file and
  renaming it, so a crash mid-save cannot leave a half-written ledger (S8).
