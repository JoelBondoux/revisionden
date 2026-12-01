### Added

- S6 (maths engine): `equation` check kind and `same_equation`: two equations are the same relation when one is a non-zero constant multiple of the other, exactly, and both are restricted as written in the same way. For comparing answers that are an equation in any form (lines, circles, Cartesian curves). In `services/maths/app/equation.py`.
- S6 (maths engine API): `/check-working` accepts `expected: {"equation": "..."}`, for an answer that is an equation in any form (only the final line is marked). Exactly one of `solutions`, `expression`, `equation` is given; existing requests are unchanged. Content validation now puts equation answers through this live check too.
