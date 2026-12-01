### Fixed

- G14: `docs/WORKSTREAMS.md` had silent duplicate rows, including the whole Wave 2 table six times (449 rows for 100 workstreams). The cause was the `merge=union` rule G13 added for it, which keeps both versions of a changed row. The page is deduped to one row per id (newest version of each, by `git blame`), the union rule is gone, `pnpm workstreams:check` runs in CI and fails on a duplicate id, and `pnpm workstreams:dedupe` fixes one after a merge or a train. Tests: `scripts/workstreams.test.mjs`.
