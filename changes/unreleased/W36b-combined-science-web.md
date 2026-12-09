### What's new

- For a pupil doing Combined Science, the parent dashboard shows Biology, Chemistry and Physics as three rows, with the Combined Science grade shown once below them.

### Added

- Combined Science on the web, part 2 (W36, owner decision 2026-12-09, F40's shapes):
  - Parent Subjects page: a "Pick one" notice for a study pair the API reports in `clashesWith`, naming the subjects and asking the parent to remove the one the child is not taking.
  - Parent dashboard and Save as PDF: science rows reached through Combined Science (`course`) say "In the Combined Science grade" instead of a grade, and one "Combined Science (paired grade)" row shows `pairedGrades`. Its target is set in the Target grades panel from the paired scale (for example 7-6) and the row updates as soon as it is saved.
  - Map Subject selection: a science reached through Combined Science carries a "Combined Science" label.
  - Demo mode answers GET /v1/subjects.
