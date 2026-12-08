### What's new

- "Factorise fully" questions now need the full factorisation: an answer that leaves a common factor inside a bracket, like x(6x − 15), is no longer marked fully right.

### Fixed

- F33 (lead, from a Codex review of the staging release): the maths engine's "factorised" check only looked for a product, so an incomplete factorisation such as `x(6x - 15)` for "factorise 6x² − 15x fully", or even `1*(6x^2 - 15x)`, got full credit. "factorised" now means factorised fully over the integers (each factor primitive and irreducible, `factor_list`), judged on the written line. "expanded" is also judged on the written line: no bracketed sum left multiplied, raised to a power or divided, so `2(x - 1) + 1` is no longer accepted as expanded (SymPy distributes a number over a bracket on reading, so the text is read). Both live marking and content checks use this one rule. A power counts its base's factors once, so the work grows with the length of the line only (Codex P1), and a bracket after any name the reader knows (`is_name`: sinh, arsinh, sec, cot and the rest) holds a function's argument, not a sum to expand (Codex P2). Sweep: all 18 items with a factorised or expanded answer still pass, and `pnpm content:validate` passes on all 1544 items. Tests: `services/maths/tests/test_working.py`.
