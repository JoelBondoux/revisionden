### What's new

- You can type units like "cm3" or "m/s2" without the small raised number, and your answer is still marked right.

### Fixed

- F58 (lead, found by S8P on #1099): a right answer typed with its unit's power as a plain digit ("68 cm3" for 68 cm³, "9.8 m/s2") was marked wrong. Core `unitSpellings` now lists that spelling for every unit with a square or a cube, for numeric and short answers. A different power ("68 cm2" for cm³) stays wrong. Tests: core `answer-format.test.ts`, `learning.test.ts`.
