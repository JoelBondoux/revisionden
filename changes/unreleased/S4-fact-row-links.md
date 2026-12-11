### Added

- Items can name the fact rows they rely on: `relies_on_facts`, with each row's statement hash in
  `verification.relies_on_fact_hashes`. The content validator refuses an unknown or held row, a
  reworded row (stale hash), and a verified item that relies on a row that is not verified.
