# Tooling misadventures

Tags: #tooling #ci

- **`node --test scripts/` fails** with "Cannot find module" on Node 22 when given a directory.
  Use a glob: `node --test scripts/*.test.mjs`. Also: a failure from a bad invocation is not a
  real "red" step; check the failure message is about the behaviour under test.
- **`gh auth status` reports an invalid token in Claude cloud sessions, but the CLI still works.**
  The session's token is a placeholder that the network proxy swaps for real credentials, so the
  status check fails while REST calls succeed. GraphQL is blocked, which breaks `gh pr create` and
  `gh pr list`. Use the REST API instead, e.g.
  `gh api repos/JoelBondoux/revisionden/pulls -f title='...' -f head='feature/x' -f base='dev' -f body='...'`
  and `gh api repos/JoelBondoux/revisionden/pulls?state=open`.
- **`pnpm add` leaves `pnpm-lock.yaml` failing `pnpm format:check`.** pnpm writes the lockfile in
  its own style and Prettier checks it. Run `npx prettier --write pnpm-lock.yaml` after changing
  dependencies (pnpm still reads it), or add the lockfile to a root `.prettierignore`.
- **Vitest returns an empty string for `import css from './file.css?raw'`.** Read the file with
  `readFileSync(join(__dirname, 'file.css'))` instead; `new URL(..., import.meta.url)` fails
  under jsdom because the URL is not `file:`.
- **`new Request(url, { mode: 'navigate' })` throws in Node.** To test a service worker's page
  handling, pass a plain object `{ url, method: 'GET', mode: 'navigate' }` instead.
- **The root ESLint config has no `react-hooks` plugin**, so an
  `eslint-disable react-hooks/...` comment is itself a lint error.
- **A file-writing tool turned `\u00a0`-style escapes into the real characters**, which ESLint
  rejects (`no-irregular-whitespace`, `no-misleading-character-class`). Write invisible or
  special characters as escapes from a script, quote object keys (`'\ufb01': 'fi'`), and use
  alternation rather than a character class for joiners (`/\u200b|\u200d/`).
- **PDF text has spacing artefacts and repeated text.** pdf.js gives "( including", "formula ;",
  "variable (s)" and "n th" (superscript), and the Pearson 1MA1 specification repeats most
  Higher-tier text in the Foundation section. The quote checker first matched only the first copy
  and failed 9 of 13 sourced pilot entries; it now ignores punctuation spacing, accepts any copy
  at the stated location, and reports looser `letters` and `words` matches as near matches for a
  reviewer. pdftotext breaks 6 of 109 Pearson quotes (fixtures in
  `scripts/verify/fixtures/pdftotext-cases.json`); pdf.js breaks 2.
- **Specification "page 5" is not PDF page 5.** Board specifications number pages from the start
  of the content (Pearson 1MA1: printed page 5 is PDF page 17). The quote checker accepts either.
- **`docker build` in a Claude cloud session fails pip installs with "certificate verify
  failed"** because the session proxy re-signs TLS. This is sandbox-only (CI is fine). For a
  local check, build a throwaway Dockerfile copy that trusts `/root/.ccr/ca-bundle.crt` via
  `PIP_CERT`; do not commit that change. The Docker daemon may also need starting
  (`sudo dockerd &`).
- **`pnpm content:model-check` sends the placeholder key in Claude cloud sessions.** Node's
  built-in fetch ignores `HTTPS_PROXY`, so its calls skip the proxy that swaps in the network
  secret, and Google answers "API key not valid" even though `curl` works. Run it with
  `NODE_USE_ENV_PROXY=1` (Node 22.21+). Also check the secret's host is spelled exactly
  (`generativelanguage.googleapis.com`): a typo there gives the same error.
- **vitest 4 differs from 2 in ways that look like broken tests (T-tools).** `vi.spyOn` on something
  already spied on returns the same spy with its old calls, so the web config sets
  `restoreMocks: true`. A long test with no `await` now fails at the time limit instead of passing
  late, so `packages/core` allows 20 seconds. If a test there times out, look for slow code before
  raising the limit: CI can take twice as long from one run to the next (AP13 label
  search; the doodle tile in `apps/web`, whose limit is 15 seconds).
  It no longer brings in `@types/node`, so each package that uses Node lists it.
- **jsdom 29 treats a `span` as inline, and tests load no stylesheets**, so a button's name loses
  the space a browser puts between its parts ("Again10 min"). `apps/web/src/test-setup.ts` marks
  the parts the app's CSS turns into blocks; add a new one there after checking the CSS.
- **Upgrading wrangler can leave two `@cloudflare/workers-types` in the lockfile**, and so two
  copies of drizzle-orm whose types do not match. Upgrade the one in `apps/api` as well.
