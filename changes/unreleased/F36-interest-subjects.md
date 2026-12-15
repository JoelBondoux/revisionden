### Added

- F36 (owner approved 2026-12-08): interest subjects in the API. An enrolment is `study` or `interest` (`enrolments.kind`, migration 0038). A pupil can add a subject just for interest at any level (`POST /v1/student/subjects`) and remove one (`DELETE`, study subjects refused with 403 `study_subject`), and the parents are told without a push. A parent can add either kind and change it (`PATCH .../enrolments/:subjectId` with `kind`), and turning a study subject into an interest one clears its target grades. Interest subjects have no target grades (422 `interest_subject`) and appear under `forFun` on both stats responses, while effort figures count study subjects only. Study subjects come first in the daily 5-a-day and the 20-a-day flashcards. The web screens follow from W.

### What's new

- A pupil can take any GCSE or A-Level subject just for fun. It earns rewards as normal but never counts towards grades (the screens for it are coming next).
