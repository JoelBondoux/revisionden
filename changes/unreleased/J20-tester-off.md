### Changed

- J20 (owner request 2026-12-01, the family starts testing on dev): the dev style tester (J12c, "Tester: try any style") is off on every deployed environment, dev included. `STYLE_TESTER` is gone from `[env.dev.vars]` in `apps/api/wrangler.toml`, so `testerStyles` is never sent; the code and the `ENVIRONMENT=development` guard stay, for a local run with `STYLE_TESTER=true` in `apps/api/.dev.vars` (now listed in `.dev.vars.example`). `wrangler-config.test.ts` checks dev, staging and production never set it. New tests prove a device that still holds a tried style (`revisionden.effectStyleTester`) shows the style the pupil earned and chose at once, even when the tried style was never earned, and never shows it while the styles are still loading.

### Fixed

- A stale comment in `packages/core/src/catalogue/effect-styles.ts` said Sticker Book was everyone's default; it is Doodle Diary. Product facts said the tester offered "all seven styles"; the server sends nine (plus the Doodle Diary default).
