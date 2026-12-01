### Added

- S6 (maths engine, A-Level): coordinate geometry verify methods `line`, `circle`, `circle_tangent`, `intersection` and `cartesian`. The engine builds the line, circle, tangent or Cartesian curve from how the question gives it (so the perpendicular gradient, the completed square and the elimination of a parameter are its own work) and an answer passes only when it is that same curve. A parametrisation that traces only part of its curve must state the part, which the engine checks. In `services/maths/app/coordinate.py`; schema, validator and `docs/VERIFICATION.md` updated.
