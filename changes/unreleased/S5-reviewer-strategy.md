### Fixed

- Verification (S5, lead ruling 2026-12-08): the adversarial review no longer counts a bare computation (such as "3 × 50 = 150") that the model filed as an `unsupported_claim`. Each claim now says in `content` whether it is a fact, a computation or a strategy; a computation with no named rule is not counted, as #532 intended (r2-0110 in the #625 pilot).

### Changed

- Verification (S5, lead ruling 2026-12-08): a strategy or mnemonic in a hint or explanation ("walk round the shape", "look at the first number", "a C shape") is not counted as a claim. Any fact it encodes goes in the new `fact` field and still needs a backing, normally a relied-on standard result. A missing or unknown `content` counts as a fact. A bare computation or strategy must name no rule and no fact, and a strategy is only possible in a hint or explanation (lead review). Named rules still need a backing and the two-run rule is unchanged. Docs: `docs/VERIFICATION.md`, product facts. Tests: `adversarial-review.test.mjs`.
