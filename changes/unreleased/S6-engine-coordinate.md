### Added

- S6 (maths engine, A-Level): coordinate geometry verify methods `line`, `circle`, `circle_tangent`, `intersection` and `cartesian`. The engine builds the line, circle, tangent or Cartesian curve from how the question gives it (so the perpendicular gradient, the completed square and the elimination of a parameter are its own work) and an answer passes only when it is that same curve. A parametrisation that traces only part of its curve must state the part, which the engine checks. In `services/maths/app/coordinate.py`; schema, validator and `docs/VERIFICATION.md` updated.

### Fixed

- S6 (maths engine, coordinate geometry): the meeting points of two curves are proved complete instead of trusted from the solver; oversized work (curves that could meet in more than 36 points, a parametric curve of degree above 8) is refused at once instead of running for minutes; and an answer that is not a number is an error, not just "wrong". Three wrong passes are closed: a parametric curve with a bare parameter beside trigonometry (x = t, y = sin t) is refused instead of being turned into the wrong algebraic curve; an equation restricted as written (y = x^2/x) is refused instead of being read as y = x; and a Cartesian answer that as written covers only part of the curve (y = sqrt(x)^4 for y = x^2) fails.
