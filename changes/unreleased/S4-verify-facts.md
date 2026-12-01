### Changed

- Verification (S4, lead's ruling): the adversarial review now sees an item's declared facts and decision-0008 definition, treats a matching claim as checked elsewhere, still reports false or misapplied ones and anything undeclared, and records which facts it relied on. The blind check compares number flashcards and number worked answers by their final value, and other worked expressions with the maths engine. Only a fixed list of units may follow the number, so "2" never matches "2n", and a number worked answer must be in the asked fraction or standard form, so "2.4" never matches 12/5 (Codex on #433); a test re-runs the compare over the whole item bank.

### Fixed

- Verification (S4, Codex on the #433 train): a number flashcard answer that names a unit of measure must name the card's unit or a spelling of it, so "100 km" no longer passes against "100 cm" (r2-0109). An answer with no unit, or a count word such as "people", is still judged on the number.
- Verification (S4, lead ruling on #433): the blind check's number compare now fails closed. A number answer passes automatically only with the key's value, in the key's form, followed by nothing, the key's own unit or word in a known spelling, or the unit the question asks for; anything else (another unit, "thousand", "recurring", money or a percentage against a key without one, "10%" for 0.1, "0.75" for "3/4") is a mismatch for individual review. A test mutates every number key in the bank and requires each mutation to fail.
- Verification (S4, Codex on the #433 train): one rule now decides the text around a number answer, so a currency sign can no longer carry extra words: "£121 thousand", "£121 cm" and "£121p" fail for "£121", while "£121 pounds" still passes. The bank-wide mutations also run on currency keys with the sign kept.
- Verification (S4, Codex on #433): a percentage unit must be the whole text after the number, so "35 thousand percent" no longer passes for "35%".
