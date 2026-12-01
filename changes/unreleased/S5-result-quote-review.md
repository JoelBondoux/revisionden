### Added

- `pnpm content:model-check --result-review <provider>`: step 2 of verifying a quote-route standard
  result (lead ruling 2026-12-01). Two separate model runs ask "does the quoted text state this
  result, with nothing added?"; both must pass, and runs that disagree are not verified. Records a
  `quote-review` check (new check name) with the two-run notes and both response ids; refuses a
  result without a passing quote check; never sets the result's status.
- `isTwoRunQuoteReviewPass` in `scripts/verify/record.mjs`, for the validator rule.

### Changed

- The two-run rule is one shared helper (`combineRuns` in `scripts/verify/record.mjs`) used by the
  adversarial review and the quote review. Writing content back can now update one result in a
  standard results file.
