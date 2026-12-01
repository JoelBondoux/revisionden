### Changed

- Verification (S5, agreed with S4): the adversarial review shows a source cited by location only as "cited by location only, by policy; no quoted text" instead of "(no quote yet)". It is told such a source is not grounds for `outside_specification` or `unsupported_claim`, and never supports a factual claim; only quoted sources, declared facts and definitions, and engine checks do. A CS template item whose CS engine check passed tells the reviewer the engine checked the answer, so a computed result is no longer reported as unsupported.
- Maths engine tests (S5): the guard on allowed fact kinds now compares the item schema with the engine's own registry (`content_check.KINDS`), so a new engine registers its kinds without editing the test.
