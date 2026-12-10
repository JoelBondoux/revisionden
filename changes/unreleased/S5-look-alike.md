### Added

- Items may carry an optional `look_alike` family (kebab case, at most 40 characters) so the app
  can avoid serving questions that read alike back to back. A-Level CS templates whose questions
  share a stem across learning points now name one: `cs-trace-print`, `cs-scheduling`,
  `cs-floating-point`, `cs-sql-product`, `cs-karnaugh`, `cs-bubble-sort`, `cs-lmc`, `cs-rle` and
  `cs-dict-coding` (252 items).
  A rebuild that only adds a family keeps each item's review record.
