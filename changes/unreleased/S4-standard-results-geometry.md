### Added

- S4: first shared standard results file, `content/standard-results/gcse-maths.json`: four Geometry results quoted from the DfE subject content (circle circumference and area, Pythagoras' theorem, isosceles base angles), still draft. 28 GCSE Higher items name the results they use in `relies_on`. `pnpm verify:quote-check` now checks and records result quotes too. Tests: `scripts/verify/record.test.mjs`, `scripts/verify/content-files.test.mjs`.
