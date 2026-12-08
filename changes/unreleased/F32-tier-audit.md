### Added

- F32: every content sync ends with a tier audit (`auditTierFlags` / `assertTierFlags` in `apps/api/src/learning/content-sync.ts`) and fails, naming the items, if any item that content/ marks Higher-only is stored with `higher_only` false, so the tier filter fails closed instead of relying on a note. `docs/ENVIRONMENTS.md` gains a production release checklist: run `content:sync` (with its audit) on production before the first content publish and after a content-column migration such as 0036.
