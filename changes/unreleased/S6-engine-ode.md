### Added

- S6 (maths engine, A-Level): `differential_equation` verify method. The engine checks that an answer y(x) satisfies dy/dx = f(x, y) and either passes through a given point (a particular solution, which also covers "find the curve through this point") or, as a general solution, holds exactly one arbitrary constant. In `services/maths/app/calculus.py`; schema, validator and `docs/VERIFICATION.md` updated.

### Fixed

- S6 (maths engine, `differential_equation`): a general solution must be real somewhere and its constant must be able to give every solution, so x^2 + c^2 and e^(x + c) are no longer accepted (c e^x is); one branch of a square root needs the point it passes through.
- S6 (maths engine, `differential_equation`): an answer too large to put into the equation (degree above 50 once substituted) is refused at once instead of running for minutes.
