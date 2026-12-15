### Added

- S6 (maths engine, matrix mode; in S7's matrix reader by the lead's ruling of 2026-12-11): `norm(v)` for the magnitude of a vector of numbers, `abs`, and every function the ordinary reader knows (`sqrt`, `arccos`, `cos`, ...; one list of names, none kept in the matrix reader) of a number with no letter in it, so a length, a distance or an angle can be worked from the vectors of a question. `pi` is the number.
- S6 (maths engine): `matrix_value` and the expected side of a line of working take `where` (named matrices, as `matrix_choice` already did). The answer is read without the names.
- S6 (maths engine): two check kinds for a typed answer, `line_equation` (a point plus a parameter times a direction; any point on the line and any multiple of the direction but zero are accepted) and `plane_equation` (an equation of degree one in x, y and z; the expected one times any number but zero). Engine only: the item schema and the content validator do not offer them to items yet.

### Changed

- S6 (maths engine): `matrix_choice` reads its named matrices with the same function as `matrix_value` (one implementation, in `matrices.py`). No behaviour change.
