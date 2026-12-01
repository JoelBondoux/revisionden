### Changed

- Verification (S4, lead's ruling): the adversarial review now sees an item's declared facts and decision-0008 definition, treats a matching claim as checked elsewhere, still reports false or misapplied ones and anything undeclared, and records which facts it relied on. The blind check compares number flashcards and number worked answers by their final value, and other worked expressions with the maths engine. Only a fixed list of units may follow the number, so "2" never matches "2n", and a number worked answer must be in the asked fraction or standard form, so "2.4" never matches 12/5 (Codex on #433); a test re-runs the compare over the whole item bank.

### Fixed

- Verification (S4, Codex on the #433 train): a number flashcard answer that names a unit of measure must name the card's unit or a spelling of it, so "100 km" no longer passes against "100 cm" (r2-0109). An answer with no unit, or a count word such as "people", is still judged on the number.
- Verification (S4, Codex and Copilot on the #433 trains): the unit check now reads the whole number first, so "3.6 m/s" and "1.5 km" no longer pass against "3.6 km/h" and "1.5 cm"; when a card names a unit, an unknown unit word such as "inches" fails; radians are not degrees. The bank-wide test also tries every unit card with a different unit, and treats short units such as "g" as units, not algebra letters.
- Verification (S4, Codex on #433): a percentage answer counts as its value divided by 100, on flashcards with no unit and on worked number answers, so "10%" matches 0.1 and "0.1%" or "18%" for 18 no longer pass. The division is exact, so a tiny percentage never reads as a different number.
