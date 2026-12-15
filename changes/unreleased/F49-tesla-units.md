### What's new

- Physics answers in teslas can now be typed as "0.5 T", "0.5 tesla" or "0.5 teslas".

### Added

- F49 (lead, for S8's force on a conductor #907): `unitSpellings` knows the tesla: T, tesla and teslas. The symbol stays case-sensitive, so a lower-case t is not accepted for T. No content uses t for tonnes; if any ever does, that unit will need its own case-sensitive key. Tests: core `answer-format.test.ts`.

### Fixed

- F50 (Codex on train #923, thread 4924689514, bundled here by the lead): the schema refuses model `steps` on the computed methods whose steps would reach the maths engine with no expected answer (the engine refuses those: "could not check: 'expected'"), but the vector `line_equation` and `plane_equation` methods (F47) were missing from that list. They are on it now, and a guard test keeps every computed method that is not a solutions method on it. Cross-lane by the lead's ruling: `content/schemas/item.schema.json`. Tests: scripts `content/computed-steps.test.mjs`.
