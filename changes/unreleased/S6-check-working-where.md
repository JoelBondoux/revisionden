### Fixed

- S6 (maths service, `POST /check-working`): the route now takes `where` (the matrices a question names) on a matrix-mode expected answer. The engine's working check already read it, and the README said the route did, but the request model had no such field and dropped it without saying so, so an expected answer written with names could not be marked. `where` without `mode: "matrix"` is refused (422).

### Added

- S6 (maths service, `POST /check-working`): `form: "partial_fractions"` on an expected expression, with an optional `variable`. The final line is marked by the `partial_fractions` content check itself (equal to the fraction, written as partial fractions, defined wherever it is), so live marking and content checking agree and the fraction copied unchanged is not accepted. For the app's marking of A-Level items (F48); nothing sends it yet.
