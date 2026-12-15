### What's new

- If checking typed maths working takes too long, the question is now skipped with no XP lost, instead of showing an error.

### Fixed

- F43 (found by S6): the API called the maths engine with no time limit, so one pathological typed answer could hold a marking request open. Every call now has an 8-second cap, reply included (`MATHS_ENGINE_TIMEOUT_MS`, abort signal in `createMathsEngineClient`, injectable for tests). A timeout, an unreachable engine, an error reply or an unreadable reply now leaves the answer unmarked (`{ unmarked: true }`, the F12 path): nothing saved, never marked wrong. Before, an unreachable engine gave a 500 "Something went wrong". Tests: `learning/maths-engine.test.ts`, `maths-engine-down.test.ts`.
