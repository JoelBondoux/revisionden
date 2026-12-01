### Changed

- Verification (S4, S5 request): the blind answer prompt now shows a program-tracing item's program (`code`, with `code_language` "pseudocode" or "lmc") under the question, unchanged, labelled "Program (OCR pseudocode):" or "Little Man Computer program:", so the second model can trace it. Items without code get the same prompt as before. Docs: the S4 row in `docs/WORKSTREAMS.md` was listed three times (merge leftovers) and is now one current row. Tests: `blind-answer.test.mjs`.
