### Changed

- `content:quote-check` and `content:exact-check`: `--write` over the whole content folder now
  needs `--all`; without it nothing is written and the command says how many files it would
  rewrite. Use `--only <id>` for one item.

### Fixed

- Rerunning a check replaces it where it stands in the record instead of moving it to the end, so
  a repeat `--write` changes only the check's time and no longer reorders checks across many files.
