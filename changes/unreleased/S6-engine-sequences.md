### Added

- S6 (maths engine, A-Level): sequences and series verify methods `binomial`, `choose`, `sequence`, `series_sum`, `arithmetic` and `geometric`. The engine expands (a + bx)^n, follows a recurrence in exact fractions, adds a sum term by term and finds the terms of an arithmetic or geometric sequence from how the question gives it. Conditions are enforced: a sum to infinity needs a ratio between -1 and 1, and a binomial approximation must be inside its range of validity. In `services/maths/app/sequences.py`; schema, validator and `docs/VERIFICATION.md` updated.
