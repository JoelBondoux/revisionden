### Changed

- Verification (S5, lead 2026-12-08): an adversarial-review claim now counts as backed only when the words the reviewer copies from its backing (`backing_quote`, at least three words) really appear, as whole words and whole numbers, in that declared fact, definition, passing engine record or quoted source. Before, a pointer to any existing fact was enough. A strategy's encoded fact is backed only by a verified standard result the item relies on. The notes record the quote for audit. Docs: `docs/VERIFICATION.md`, product facts. Tests: `adversarial-review.test.mjs`.
