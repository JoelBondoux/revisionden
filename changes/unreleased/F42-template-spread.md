### What's new

- You no longer get the same kind of question several times in a row.

### Fixed

- F42 (owner bug report): A-Level Computer Science served four Little Man Computer questions in a row from one template. Lessons listed a topic's items in content-id order, and a template's seeds have neighbouring ids, so they came out together; the pickers never compared items. Items on one learning point (every template's seeds share one) are now look-alikes: topic, unit and subject lessons, the starting test, the 5-a-day and recall give one of each kind before any repeat and never two back to back while another kind is left (core `spreadLookAlikes`, `lookAlikeGroup`). The 3-in-a-row topic rule always wins (stand-in review of #768). Tests: core `look-alikes.test.ts`, `next-item.test.ts`, `learning.test.ts`, `daily.test.ts`; API `look-alikes.test.ts`.
