# Content

Topic trees (from official exam board specifications) and question banks, stored as JSON and
validated in CI. Owned by workstream D (see `docs/WORKSTREAMS.md`).

- No personal data here, ever.
- Every item records its source (specification point or mark scheme reference) and how it was
  checked (second model, maths engine, human).

| Folder              | Holds                                                                                                                                                                                                                         | Schema                                                                           |
| ------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `subjects/`         | One file per subject (boards, spec codes, tiers)                                                                                                                                                                              | `schemas/subject.schema.json`                                                    |
| `topic-trees/`      | One tree per subject, board and tier                                                                                                                                                                                          | `schemas/topic-tree.schema.json`                                                 |
| `items/`            | JSON arrays of items, any sub-folder                                                                                                                                                                                          | `schemas/item.schema.json` (each item)                                           |
| `mark-schemes/`     | Reusable mark schemes (points or levels)                                                                                                                                                                                      | `schemas/mark-scheme.schema.json`                                                |
| `support/`          | UK support services for the Get help page                                                                                                                                                                                     | `schemas/support-services.schema.json`                                           |
| `learn-links/`      | One file per topic, `<topic id>.json`: "Learn it first" and "Learn more" links to Oak National Academy, BBC Bitesize and Isaac (title, URL, provider, level, optional board, learning points or items, `checked_at`, `match`) | `schemas/learn-links.schema.json`; `pnpm content:check-links` requests every URL |
| `standard-results/` | One file per subject, `<subject>.json`: shared standard results (rules declared once, with a `route`: quote, engine, fact-check or definition) that items name in `relies_on`                                                 | `schemas/standard-results.schema.json`; see `docs/VERIFICATION.md`               |
| `fact-tables/`      | One file per subject, `<subject>.json`: fact rows (one short statement each, with a `source_route`: dfe, official or curriculum) that a person approves once; `docs/VERIFICATION.md` section 3, "Fact tables"                 | `schemas/fact-table.schema.json`                                                 |
| `equation-sheets/`  | Official equation sheets, with citations                                                                                                                                                                                      | checked by `pnpm content:exact-check`                                            |

Check everything with `pnpm content:validate` (see `docs/CONTENT_PLAN.md`). The verification
tools (`pnpm content:quote-check`, `content:model-check`, `content:exact-check`,
`content:audit`) are described in `docs/VERIFICATION.md` section 9.
