### Fixed

- S6 (maths service, `POST /check-working`): the route now takes `where` (the matrices a question names) on a matrix-mode expected answer. The engine's working check already read it, and the README said the route did, but the request model had no such field and dropped it without saying so, so an expected answer written with names could not be marked. `where` without `mode: "matrix"` is refused (422).
