### Changed

- Verification (S4, lead ruling 2026-12-01): in the blind check, a short answer whose item declares `answer.equation` may give the equation in another form; only the maths engine's `equation` check (the same solution set, from S6) decides, with no second text rule. Trailing words, or anything that is not exactly one equation, stay a mismatch. New optional item field `answer.equation` for short answers. The content validator refuses `answer.equation` on an item that asks for a particular form ("in the form", "give your answer as" and similar).
