### Added

- S6 (maths engine, A-Level): new verify methods the engine works out from the function in the question, so a writer never supplies the derivative or integral an answer is checked against: `derivative` (any order, as an expression or a value at a point), `integral` (indefinite up to a constant, with a constant of integration required; definite as a value), `compose`, `inverse` (with a domain point to pick the branch), `partial_fractions` (equal and written as partial fractions) `derivative_roots` (stationary points), `tangent` (the tangent or normal line), `implicit_derivative` and `parametric_derivative`. New modules `services/maths/app/calculus.py`, `functions.py` and `partial_fractions.py`; `content/schemas/item.schema.json` and `scripts/content/validate.mjs` accept and map them. Model solution `steps` are refused where the line-by-line check does not apply. Documented in `docs/VERIFICATION.md`.
- S6 (maths engine): two opt-in options, off by default so existing items and marking are unchanged: `real: true` on `solve` counts only real roots (x^3 + 2 = 10 has the one solution 2), and `euler: true` on `solve` and numeric expressions reads the letter e as Euler's number (ln(e^3) is 3).

### Fixed

- S6 (maths engine, A-Level methods): every method now reads decimals as exact fractions through one reader, so a value ending in 5 rounds half up (2.675 to 2 decimal places is 2.68); and every method works only where the function itself is defined, so a stationary point, value, tangent or definite integral outside the function's domain is refused instead of passing.
