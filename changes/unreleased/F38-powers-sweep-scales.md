### Changed

- F38 (lead, before the A-Level Maths items land): the check that real content shows powers raised (x² not x^2) now covers every item in a fast test without a browser (`apps/web/src/features/learn/powers.content.test.tsx`, under a second for about 200 items). The Playwright sweep (`e2e/tests/powers.spec.ts`) opens a fixed sample of 3 items per subject and item type, with a time limit sized to the sample, so it no longer times out as content grows (it was opening one page per item under a fixed 3-minute limit).
