### What's new

- Read aloud now reads SQL questions sensibly: `SELECT *` is read as "select star", a `%` in a pattern as "wildcard", and the layout of a query is not read out as indentation.

### Fixed

- Read aloud for SQL (W37, S5's SQL questions #729, F41's `sql` language): `*` was read "times", `%` was read "mod", and clause alignment was read as indentation. SQL now reads `*` as "star", `%` as "wildcard" and skips indentation, as Little Man Computer already did. Pseudocode is unchanged. The on-screen "SQL query" block was checked and keeps its layout exactly (guard test).
