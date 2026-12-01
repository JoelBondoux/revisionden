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
- Every PR updates its own workstream row file, `docs/workstreams/<ID>.md` (a `section:` line, an
  `order:` line and the one `| ID | ... |` row), and never `docs/WORKSTREAMS.md`, which is generated
  from those files and `docs/workstreams/_page.md`. Separate files never conflict. A new workstream
  adds a new file (leave out `order:` to go last in its section). The **Workstreams page** check
  (`.github/workflows/workstreams.yml`) fails a PR into `dev` that edits the generated page, unless
  it changes the page template and rebuilds the page. The merge train runs `pnpm workstreams:build`
  after merging (idempotent, and it never reads the old page, so after a conflict in the page take
  either side and build); on a `train/...` PR the check fails unless the committed page is exactly
  what the build produces. Before building, the train runs
  `node scripts/workstream-rows.mjs page-only-edits --base origin/dev <merged heads...>`, which names
  any merged branch that edited the page but no row file (that edit would be lost) and exits 1.
  `pnpm workstreams:check` (in CI) checks the row files and the page (one row per id). G14, G14b.
- Every PR adds a changelog fragment, `changes/unreleased/<your-branch>.md` (format in
  `changes/README.md`), instead of editing `CHANGELOG.md`: separate files never conflict. The
  **Changelog fragment** check (`.github/workflows/changelog.yml`) fails a PR into `dev` without
  one (only a newly added fragment counts), unless it is labelled `no-changelog`, is a merge train
  (head branch `train/...`) or only touches tests or CI. The release workflow runs
  `pnpm changelog:assemble` on `main`, which folds the fragments under **Unreleased** and deletes
  them, before it dates that section. Deploys fold them into the build's copy (not committed) so
  the About page shows unreleased What's new lines on dev and staging.
