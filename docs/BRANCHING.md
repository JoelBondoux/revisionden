# Branches, environments and versions

> Live document.

## Branches

```
feature/<workstream>-<short-name>  ──PR──▶  dev  ──PR──▶  staging  ──PR──▶  main
```

| Branch      | Purpose                                                | Who merges                                       | Required checks                                        |
| ----------- | ------------------------------------------------------ | ------------------------------------------------ | ------------------------------------------------------ |
| `feature/*` | One piece of work                                      | The author opens a PR into `dev`                 | CI green                                               |
| `dev`       | Integration of finished features                       | Any session after CI is green and review is done | CI                                                     |
| `staging`   | Release candidate, deployed to the staging environment | Product owner or lead session                    | CI + end-to-end + accessibility                        |
| `main`      | Production                                             | Product owner                                    | All of the above, staging checked by the product owner |

- Never push directly to `dev`, `staging` or `main`. Always a pull request.
- Keep feature branches short-lived (a few days). Rebase on `dev` before opening the PR.
- Use conventional commit messages: `feat:`, `fix:`, `test:`, `docs:`, `chore:`, `refactor:`.

## Environments

| Environment | Web                       | API                           | Database              |
| ----------- | ------------------------- | ----------------------------- | --------------------- |
| Development | `dev.revisionden.com`     | `api-dev.revisionden.com`     | Neon branch `dev`     |
| Staging     | `staging.revisionden.com` | `api-staging.revisionden.com` | Neon branch `staging` |
| Production  | `app.revisionden.com`     | `api.revisionden.com`         | Neon `main`           |

Deploys run from GitHub Actions (`.github/workflows/deploy-*.yml`): a push to `dev` deploys
development, a push to `staging` deploys staging, and production deploys once the release
workflow has bumped the version on `main`. Each deploy migrates that environment's database
first. Set-up and secrets: `docs/ENVIRONMENTS.md`.

## Versions

- Format: `xx.xx.xxx` (major.minor.patch), stored in `/VERSION`. Started at `00.01.000`.
- **Every push to `main` bumps the version** automatically (`.github/workflows/release.yml`):
  - patch by default;
  - put `[minor]` in the merge commit message when a stage ships;
  - put `[major]` for the public launch.
- The workflow also tags the release (`v00.01.001`), dates the changelog section and merges the
  release commit back into `staging` and `dev`.
- Every PR updates its own row in `docs/WORKSTREAMS.md`, and only that row. The page has exactly one
  row per workstream id: CI runs `pnpm workstreams:check`, which fails on a duplicate id
  (formatting is `pnpm format:check`). After merging `dev` or building a train, run
  `pnpm workstreams:dedupe` (keeps the newest version of each row, by `git blame`, where the id
  first appears) and then `pnpm format`. Git no longer union-merges this page (G14), so two edits to
  the same row show up as a conflict instead of a silent duplicate.
- Every PR adds a changelog fragment, `changes/unreleased/<your-branch>.md` (format in
  `changes/README.md`), instead of editing `CHANGELOG.md`: separate files never conflict. The
  **Changelog fragment** check (`.github/workflows/changelog.yml`) fails a PR into `dev` without
  one (only a newly added fragment counts), unless it is labelled `no-changelog`, is a merge train
  (head branch `train/...`) or only touches tests or CI. The release workflow runs
  `pnpm changelog:assemble` on `main`, which folds the fragments under **Unreleased** and deletes
  them, before it dates that section. Deploys fold them into the build's copy (not committed) so
  the About page shows unreleased What's new lines on dev and staging.
