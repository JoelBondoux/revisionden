### Fixed

- G19: every GitHub Actions job now has a `timeout-minutes` of about twice its usual run (the TypeScript lint, typecheck and unit test job stops at 30 minutes; it usually takes 13-17). On #766 that job hung in `pnpm test:coverage` for an hour with no limit. A new script test, `scripts/workflow-timeouts.test.mjs`, fails if any job lacks one.
