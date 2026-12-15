### Fixed

- Verification (S5, for S4 and the lead): `pnpm content:exact-check` no longer fails gcse-maths-h-n13-0003 with `unknown unit "minutes"`. The unit check now reads the unit words the app uses (minutes, hours, seconds, days, metres, litres, grams, degrees, percent, pounds, pence and their listed variants) and "per" between units. Each word means one unit, takes no prefix, and any other word is still refused. Docs: `docs/VERIFICATION.md`. Tests: `scripts/verify/exact/units.test.mjs`.
