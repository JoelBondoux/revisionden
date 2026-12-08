### Added

- S6 (maths engine): `equation` check kind and `same_equation`: two equations are the same relation when one is a non-zero constant multiple of the other, exactly, and both are restricted as written in the same way. For comparing answers that are an equation in any form (lines, circles, Cartesian curves). In `services/maths/app/equation.py`.
- S6 (maths engine API): `/check-working` accepts `expected: {"equation": "..."}`, for an answer that is an equation in any form (only the final line is marked). Exactly one of `solutions`, `expression`, `equation` is given; existing requests are unchanged. Content validation now puts equation answers through this live check too.

### Fixed

- S6 (content validation): model-solution steps are read the way the answer was, so a `solve` item with `euler: true` (and the steps of `derivative_roots`) no longer fails on e being read as an unknown.
- S6 (maths engine, `equation`): an equation too large to multiply out (more than 500 terms, or degree above 50, counting powers of powers) is refused at once instead of running for minutes; equation model answers are also marked written another way and as a near miss.
- S6 (maths engine, `equation`): the size limit is now checked first, on the equation as written, so a huge product inside a function, root or denominator is refused at once instead of being expanded before the limit was looked at.
