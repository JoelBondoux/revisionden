### What's new

- Questions that look almost the same no longer come one after the other, even when they test different things.

### Fixed

- F44 (owner bug report): the A-Level Computer Science starting test put two near-identical questions side by side ("What does this program print?" twice, or two floating point questions) from different topics and learning points, which F42 could not see. A look-alike family is now content's `look_alike` when set, else the question's opening with numbers masked, else the learning point (core `lookAlikeFamily`). The starting test, lessons, warm-ups, the 5-a-day and recall keep two of a family apart wherever another question fits (core `arrangeApart`, `warmUpsThenLesson`); order only, never which questions are picked. Stand-in review of #799: warm-up ordering now reads families from the stored item (content `look_alike` included), and lower-case hexadecimal with a digit ("2f") is masked like upper case while words like "bad" are not. On dev content this removes the 8% of starting tests that had such a pair. Content sync now copies `look_alike` into the item body as `lookAlike` (S5 adds the field to templates; cross-lane line agreed with the lead). Tests: core `look-alike-family.test.ts`, `daily.test.ts`; API `look-alike-family.test.ts`.
