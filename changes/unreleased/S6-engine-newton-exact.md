### Added

- S6: the maths engine's Newton-Raphson check now follows steps that are not fractions (e^x - 3x, cos x - x, ln x, surds). The point is kept as an exact expression and rounded once, by the engine's one exact rounding rule, so nothing is carried as an approximation. Such a value is compared only to decimal places or significant figures.

### Changed

- S6: the engine's rounding rule only tries to simplify a value that figures did not decide when it is small (at most 60 operations); a larger one is refused. How a rounding is decided is unchanged, and no item's answer changes.
