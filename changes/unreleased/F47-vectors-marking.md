### What's new

- Typed answers to complex number, matrix and A-Level calculus questions are now marked the same way their model answers were checked.

### Fixed

- F47: live marking sent the maths engine only the answer key, so complex, matrix and roots answers, and A-Level answers with e, were read as ordinary algebra and a right answer could be marked wrong. The app now sends the item's mode, and e as Euler's number with real letters for the A-Level methods, from one function shared with content checking (core `liveExpectedAnswer`, used by the API's `markItem` and by `liveAnswerChecks` in `scripts/content/validate.mjs`). A complex-mode equation and a typed vector line or plane have no live check and are left unmarked, never marked wrong.

### Added

- F47 (lead, wiring S6's vectors engine #890): items can use `verify.where` (named vectors or matrices, single letters, at most 10) with `mode: "matrix"` on numeric and worked expression items, sent with `matrix_value` and the steps' expected answer; and the worked methods `line_equation` (`line`, optional `parameter` and `where`) and `plane_equation` (`plane`, or `normal` and `point` with optional `where`). Cross-lane by the lead's ruling: `content/schemas/item.schema.json` and `scripts/content/validate.mjs`; the verify method lists now live in core (`ENGINE_COMPUTED_METHODS`, `ENGINE_SOLUTION_METHODS`). Open contradiction recorded: the engine's `/check-working` route drops `where`. Tests: core `live-expected.test.ts`, API `learning/items.test.ts`, scripts `content/vectors-wiring.test.mjs` (with the Python engine).
