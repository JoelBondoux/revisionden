### Added

- S6 (maths engine, A-Level): `differential_equation` verify method. The engine checks that an answer y(x) satisfies dy/dx = f(x, y) and either passes through a given point (a particular solution, which also covers "find the curve through this point") or, as a general solution, holds exactly one arbitrary constant. In `services/maths/app/calculus.py`; schema, validator and `docs/VERIFICATION.md` updated.
