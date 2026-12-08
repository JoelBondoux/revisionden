### Added

- S6 (maths engine, A-Level): trigonometry verify methods, part B: `trig_solve` (exactly the solutions of a trigonometric equation in an interval, proved complete against a numeric scan, with rounded answers and open or closed ends handled explicitly), `harmonic_form` (a cos x + b sin x as R cos(x - alpha) and the related forms) and `small_angle` (the small-angle approximations substituted by the engine). In `services/maths/app/trigonometry.py`; schema, validator and `docs/VERIFICATION.md` updated.

### Fixed

- S6 (maths engine, trigonometric equations): an equation too large to solve (a wave making more than 12 turns across the interval, powers above 6, an angle that is not a multiple of the unknown) is refused at once instead of running for minutes; the numeric cross-check and the root finder are now the same ones the calculus checks use.
