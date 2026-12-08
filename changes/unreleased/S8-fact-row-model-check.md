### Added

- `pnpm content:fact-rows`: the two-model check for curriculum-cited biology fact rows. Dry run
  by default; with `--paid` it writes each provider's check onto the row, counts the spend from
  reported token use and stops before the US$5 cap (S8).

### Changed

- Verification model providers now also return the tokens a call used (`usage`), so cost can be
  counted; nothing else about them changes (S8, in workstream V's files).
