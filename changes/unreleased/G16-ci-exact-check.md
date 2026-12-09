### Changed

- CI's content-validation job now runs `pnpm content:exact-check` across the whole bank (units, chemical equations and equation-sheet lookups). Before this, no workflow ran it, so an item with a failing unit check reached `dev` (G16).
