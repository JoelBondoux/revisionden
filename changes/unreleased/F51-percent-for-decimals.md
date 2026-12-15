### What's new

- Efficiency answers can be typed as a percentage: "80%" is accepted for 0.8.

### Added

- F51 (lead, for S8's efficiency items #940): a numeric answer from 0 to 1 with no unit and no form may be typed as the percentage of equal value ("80%" or "80 %" for 0.8). The decimal point moves two places in the text (core `percentAsDecimal`: "80%" is "0.80", "12.5%" is "0.125"), so the item's own decimal places, significant figures or tolerance then judge it as typed. A plain "80" stays wrong, as does a percentage for any other answer ("250%" for 2.5), for a negative value, or for an item with a unit. Tests: core `learning.test.ts`, `answer-format.test.ts`.
