### Fixed

- Adversarial review, answer-path scope: a wrong option (distractor) is no longer treated as a
  claim the item makes. The prompt says not to report `unsupported_claim` for one, and a sourcing
  flag on a numbered wrong option is not counted (recorded as "not counted: … on a wrong option").
  A wrong option that is also correct, or false, still counts; strict mode is unchanged (S4 pilot
  3b, #745).
