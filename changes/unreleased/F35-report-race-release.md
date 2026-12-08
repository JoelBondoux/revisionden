### Fixed

- F35 (lead, from the train #608 review of F34): when two of a family's reports of the same item raced and the winning report was decided "no error" before the losing one's hide landed, the item stayed hidden with no open report to release it. Now the losing report releases it again, and a decided report never takes over a hide. Tests: `apps/api/src/report-limits.test.ts`.
