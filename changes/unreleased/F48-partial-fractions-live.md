### What's new

- Partial fractions questions now only accept an answer that is actually split into partial fractions.

### Fixed

- F48 (Codex on #639): live marking accepted the fraction copied unchanged as the answer to a partial fractions question, because the item's method was not sent. Core `liveExpectedAnswer` now sends `form: "partial_fractions"` with the question's fraction (`verify.expression`) and `variable` when it is not x, which the engine's `/check-working` takes since S6 #910; the engine marks the final line with the same check content checking uses. The other #639 finding, equation-valued answers such as `y = 3x - 1`, was already fixed by F47 (sent as `equation`) and is now pinned by a test. Tests: core `live-expected.test.ts`, API `learning/items.test.ts`, scripts `content/partial-fractions-live.test.mjs` (with the Python engine: the split answer right, the unsplit fraction and a wrong split not).
