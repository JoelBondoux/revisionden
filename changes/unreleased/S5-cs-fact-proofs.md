### Added

- S5: CS engine fact proofs for the fact-check stage (decision 0009 (b), lead ruling): `cs_arithmetic`, `cs_base`, `cs_signed` (a value, or the two's complement or sign and magnitude rule for every pattern of a width) and `cs_logic_equivalence` (truth table), in `services/maths/app/cs/facts.py`, allowed in the item schema's `facts[].engine.kind`. Docs: `docs/VERIFICATION.md` step 4b. Tests: `services/maths/tests/test_cs_facts.py`.

### Fixed

- S5 (Copilot review): `cs_arithmetic` refuses a power whose result would pass 4,096 bits before working it out, and the two's complement width proof states and checks that inverting then adding 1 negates every pattern except the most negative, which maps to itself; the strand 1 negation fact says the same.
