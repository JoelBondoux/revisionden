### Added

- S6 (maths engine, A-Level): trigonometry verify methods, part A: `triangle` (the engine solves the triangle, choosing the sine rule, cosine rule or area formula itself; the ambiguous case must say which triangle), `sector` (arc length, sector area, perimeter and segment area in radians or degrees) and `trig_graph` (period, amplitude, greatest and least value of one sine, cosine or tangent wave). In `services/maths/app/trigonometry.py`; schema, validator and `docs/VERIFICATION.md` updated.

### Fixed

- S6 (maths engine, trigonometry): an answer must be real in every part as written, as the givens already were. `6 + sqrt(-1) - sqrt(-1)` reads as 6 and was accepted as the area of a 3-4-5 triangle; it is now an error for `triangle`, `sector` and `trig_graph`. The same holds for the function of a `trig_graph` (`3sin(2x) + sqrt(-1) - sqrt(-1)` was read as `3sin(2x)`). And a field that holds a number has no letter in it as written: `3x/x` was accepted as a side of 3 and `6 + 0/x` as an area of 6.
- S6 (maths engine, trigonometry): a graph function must be one plain wave as written. 3 + 2sin(x)*x/x and 3 + 2sin(x) + 0*tan(x) read as 3 + 2sin(x) but are not defined everywhere, and are now refused instead of being answered as if they were.
- S6 (maths engine, `trig_graph`): a wave shifted by a quarter or half turn is read as written. `tan(x + pi/2)`, `2sin(x + pi)` and `1 - 3cos(2x + pi)` were refused, because the worked-out form rewrites them (as `-cot(x)`, `-2sin(x)`); the wave, its coefficients and the one-wave count now come from what the item wrote (found in review).
