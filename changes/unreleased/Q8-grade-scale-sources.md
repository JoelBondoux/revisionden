### Changed

- Q8: the target grade scale (`packages/core/src/target-grades.ts`) now cites Ofqual on gov.uk (Open Government Licence) instead of quoting the Pearson Edexcel 1MA1 specification (owner ruling: no Pearson text quoted or stored). Four verbatim quotes, each checked against the fetched page: the GCSE qualification-level conditions (Condition GCSE3.1: the 9 to 1 scale and unclassified) and the GCSE maths subject-level conditions (tiering paragraphs 4 and 5). Grades on offer are unchanged. A new test refuses any board-owned publisher, link or quote in a scale citation.
- Q8 follow-up: ticks the "Pearson grade-scale quotes" entry in `project_memory/operations/contradictions.md` (it repeated garbled lines after the first merge) and names decision 0013 in `target-grades.ts`.
