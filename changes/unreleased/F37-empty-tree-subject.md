### Changed

- F37 (for S8's GCSE science topic trees): an API test covers a subject whose topic tree is synced before any question. The map shows it as coming soon with every topic locked and no mission, the map opens on another subject that has questions, and lessons (by topic and by subject), recall, the 5-a-day and the topic list are all empty. No code change was needed. Test: `apps/api/src/empty-subjects.test.ts`.
