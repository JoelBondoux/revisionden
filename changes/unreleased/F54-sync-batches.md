### Fixed

- F54: every "Deploy dev" run since 2026-12-16 00:58Z failed at `content:sync`, because the items upsert sent the whole bank (4,096 items, 73,566 parameters) in one statement, over Postgres's limit of 65,535. The sync now sends items in batches sized from the column count (`rowsPerStatement` in `apps/api/src/learning/content-sync.ts`), so each statement stays under the limit. Topics and subject views were already one row per statement. Test: API `sync-batches.test.ts` syncs 5,000 items twice (it failed before the fix).
