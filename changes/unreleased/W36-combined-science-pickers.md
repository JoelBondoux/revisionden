### What's new

- When choosing subjects, you can pick Combined Science or the separate sciences (Biology, Chemistry, Physics), not both. The other choices are greyed out with a short reason. A subject taken just for fun is not affected.

### Added

- Combined Science pickers (W36, part 1): the onboarding subject picker and the parent's Add a subject form (Study) grey out the clashing choices, with "Combined Science already covers Biology, Chemistry and Physics. Pick it, or pick the separate sciences." The relation is read from GET /v1/subjects (`drawsOn`); until that loads nothing is greyed out, and the server's refusal still stops a clash. Interest subjects are exempt. A child who already has both for study sees a "Pick one" notice on the parent's Subjects page. A 409 `combined_clash` refusal on the Subjects page shows the same line.
