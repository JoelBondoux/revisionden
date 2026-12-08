### Changed

- F31 (owner, 2026-12-01): staging serves draft questions too, so the family can test there. `SERVE_DRAFT_CONTENT` now works when `ENVIRONMENT` is `development` or `staging` and is set in `[env.staging.vars]`; production still never serves drafts, even if the variable is set (env and wrangler config tests). Every draft question keeps its "Draft content: not checked yet" note. `docs/ENVIRONMENTS.md` corrected: migrations run on every deploy, and `/health` reports 200 on dev and staging (lead, not re-checked from a session).
