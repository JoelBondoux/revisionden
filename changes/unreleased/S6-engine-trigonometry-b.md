### Added

- S6 (maths engine, A-Level): trigonometry verify methods, part B: `trig_solve` (exactly the solutions of a trigonometric equation in an interval, proved complete against a numeric scan, with rounded answers and open or closed ends handled explicitly), `harmonic_form` (a cos x + b sin x as R cos(x - alpha) and the related forms) and `small_angle` (the small-angle approximations substituted by the engine). In `services/maths/app/trigonometry.py`; schema, validator and `docs/VERIFICATION.md` updated.

### Fixed

- S6 (maths engine, trigonometric equations): an equation too large to solve (a wave making more than 12 turns across the interval, powers above 6, an angle that is not a multiple of the unknown) is refused at once instead of running for minutes; the numeric cross-check and the root finder are now the same ones the calculus checks use.
- S6 (maths engine, `trig_solve`, `derivative_roots`): "these are all the roots" is certified only where it is proved (a polynomial, a polynomial in one wave, and equations that identities reduce to those, now solved from the wave's own period with no solver). Anything else returns the new outcome `completeness_not_proved`, never a pass: each root given is still verified and a numeric scan may still disprove the set, but the item needs a person's approval for completeness.
- S6 (maths engine, trigonometry part B): wrong passes closed by reading what is written, not what it simplifies to. A harmonic expression must have the form a cos x + b sin x as written (3cos(x) + 4sin(x) + 0/x is refused); each small angle must be a multiple of the letter as written; and a small-angle answer must be defined wherever the expression is for small angles (2x^3/x is not 2x^2).
