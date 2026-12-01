import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  splitPage,
  assemblePage,
  buildPage,
  readRows,
  fileNameFor,
  parseRowFile,
  formatRowFile,
  rowProblems,
  pageCheck,
  pageOnlyEdits,
  TEMPLATE,
  ROWS_DIR,
} from './workstream-rows.mjs';

const PAGE = `# Workstreams

Intro.

## Wave 2

| ID  | Workstream | Status |
| --- | ---------- | ------ |
| A2  | Map        | merged |
| $   | Payments   | queued |

## Next (queued)

| ID  | Workstream | Depends on |
| --- | ---------- | ---------- |
| S5  | CS content | None       |
`;

test('a page splits into a template and one row per workstream, in page order', () => {
  const { template, rows } = splitPage(PAGE);
  assert.deepEqual(
    rows.map((r) => [r.id, r.section, r.order]),
    [
      ['A2', 'Wave 2', 10],
      ['$', 'Wave 2', 20],
      ['S5', 'Next (queued)', 10],
    ],
  );
  assert.equal(rows[0].row, '| A2 | Map | merged |');
  assert.doesNotMatch(template, /\| A2 /);
  assert.match(template, /<!-- workstream rows: Wave 2 -->/);
  assert.match(template, /<!-- workstream rows: Next \(queued\) -->/);
});

test('assembling the template and rows gives the page back (formatting aside)', async () => {
  const { template, rows } = splitPage(PAGE);
  assert.equal(await buildPage(template, rows), PAGE);
});

test('rows go in order, then by id, and a row without an order goes last in its section', async () => {
  const { template, rows } = splitPage(PAGE);
  const extra = { id: 'B9', section: 'Wave 2', order: undefined, row: '| B9 | New | queued |' };
  const early = { ...rows[1], order: 5 };
  const out = assemblePage(template, [rows[0], early, rows[2], extra]);
  const ids = [...out.matchAll(/^\| (\S+) +\|/gm)]
    .map((m) => m[1])
    .filter((id) => id !== 'ID' && !id.startsWith('-'));
  assert.deepEqual(ids, ['$', 'A2', 'B9', 'S5']);
});

test('a row file holds its section, order and row, and reads back the same', () => {
  const row = { id: 'S3-A', section: 'Next (queued)', order: 30, row: '| S3-A | Algebra | None |' };
  const text = formatRowFile(row);
  assert.equal(text, 'section: Next (queued)\norder: 30\n| S3-A | Algebra | None |\n');
  assert.deepEqual(parseRowFile(text, 'S3-A.md'), row);
  assert.throws(() => parseRowFile('order: 1\n| X | y |\n', 'X.md'), /X\.md.*section/);
  assert.throws(() => parseRowFile('section: Wave 2\n', 'X.md'), /X\.md.*row/);
});

test('file names are the id, with characters a file name cannot carry spelled out', () => {
  assert.equal(fileNameFor('S3-A'), 'S3-A.md');
  assert.equal(fileNameFor('$'), '_24.md');
});

test('row files must not repeat an id, and each must sit in its own id’s file', () => {
  const rows = [
    { id: 'A2', file: 'A2.md', section: 'Wave 2' },
    { id: 'A2', file: 'A2-copy.md', section: 'Wave 2' },
    { id: 'E', file: 'F.md', section: 'Wave 2' },
    { id: 'Z', file: 'Z.md', section: 'Nowhere' },
  ];
  const problems = rowProblems(rows, '<!-- workstream rows: Wave 2 -->');
  assert.ok(problems.some((p) => /A2/.test(p) && /more than one/.test(p)));
  assert.ok(problems.some((p) => /F\.md/.test(p) && /E/.test(p)));
  assert.ok(problems.some((p) => /Z\.md/.test(p) && /Nowhere/.test(p)));
});

test('pull requests edit row files, never the generated page; trains must commit the built page', () => {
  const page = 'docs/WORKSTREAMS.md';
  const row = 'docs/workstreams/F22.md';
  // An ordinary PR: editing a row file is fine, editing the page is not.
  assert.equal(pageCheck({ changed: [row], head: 'feature/F22-x', upToDate: false }).ok, true);
  const direct = pageCheck({ changed: [row, page], head: 'feature/F22-x', upToDate: true });
  assert.equal(direct.ok, false);
  assert.match(direct.reason, /docs\/workstreams\//);
  // Changing the page's shape (the template) may rebuild the page in the same PR.
  assert.equal(
    pageCheck({ changed: [page, TEMPLATE], head: 'feature/G14b', upToDate: true }).ok,
    true,
  );
  assert.equal(
    pageCheck({ changed: [page, TEMPLATE], head: 'feature/G14b', upToDate: false }).ok,
    false,
  );
  // A merge train may change the page, but only to exactly what the row files build.
  assert.equal(pageCheck({ changed: [page], head: 'train/0715', upToDate: true }).ok, true);
  const stale = pageCheck({ changed: [row], head: 'train/0715', upToDate: false });
  assert.equal(stale.ok, false);
  assert.match(stale.reason, /pnpm workstreams:build/);
});

test('the row files are valid and every row reaches the built page (G14b)', async () => {
  // Not "committed page == build": a feature PR edits only its row file and leaves the
  // generated page alone, so that equality holds only on merge trains, where the Workstreams
  // page check (pageCheck, train/*) enforces it (Codex on #540).
  const template = readFileSync(new URL(`../${TEMPLATE}`, import.meta.url), 'utf8');
  const rows = readRows(new URL(`../${ROWS_DIR}/`, import.meta.url));
  assert.deepEqual(rowProblems(rows, template), []);
  const built = await buildPage(template, rows);
  const cells = (line) =>
    line
      .split('|')
      .slice(1, -1)
      .map((c) => c.trim())
      .join('|');
  const builtRows = new Set(
    built
      .split('\n')
      .filter((l) => l.startsWith('|'))
      .map(cells),
  );
  for (const r of rows) assert.ok(builtRows.has(cells(r.row)), `${r.id} is on the built page`);
});

test('reading the row files skips only the page template, so the $ row (_24.md) is kept', async () => {
  const { mkdtempSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const dir = mkdtempSync(join(tmpdir(), 'rows-'));
  writeFileSync(join(dir, '_page.md'), '# page\n');
  writeFileSync(join(dir, '_24.md'), 'section: Next (queued)\norder: 10\n| $ | Payments | x |\n');
  writeFileSync(join(dir, 'A2.md'), 'section: Wave 2\norder: 10\n| A2 | Map | merged |\n');
  assert.deepEqual(
    readRows(dir)
      .map((r) => r.id)
      .sort(),
    ['$', 'A2'],
  );
});

test('pull requests into dev run the page rule, with the head branch passed through the environment', () => {
  const wf = readFileSync(new URL('../.github/workflows/workstreams.yml', import.meta.url), 'utf8');
  assert.match(wf, /pull_request:\n\s+branches: \[dev\]/);
  assert.match(wf, /fetch-depth: 0/);
  assert.match(wf, /pnpm install --frozen-lockfile/);
  assert.match(wf, /HEAD_REF: \$\{\{ github\.head_ref \}\}/);
  assert.match(
    wf,
    /node scripts\/workstream-rows\.mjs check-pr --base "origin\/\$\{\{ github\.base_ref \}\}" --head "\$HEAD_REF"/,
  );
});

test('one command builds the page, and the check covers both the row files and the page', () => {
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.equal(pkg.scripts['workstreams:build'], 'node scripts/workstream-rows.mjs build');
  assert.equal(
    pkg.scripts['workstreams:check'],
    'node scripts/workstream-rows.mjs check && node scripts/workstreams.mjs check',
  );
  const ignore = readFileSync(new URL('../.prettierignore', import.meta.url), 'utf8');
  assert.match(ignore, /^docs\/workstreams\/_page\.md$/m);
});

test('a train can name the merged PRs that edited the old page but not their row file', () => {
  const found = pageOnlyEdits({
    'feature/S5-x': ['docs/WORKSTREAMS.md', 'content/a.json'],
    'feature/S6-y': ['docs/WORKSTREAMS.md', 'docs/workstreams/S6.md'],
    'feature/F1-z': ['apps/web/src/App.tsx'],
    'feature/G14b': ['docs/WORKSTREAMS.md', 'docs/workstreams/_page.md'],
  });
  assert.deepEqual(found, ['feature/S5-x']);
});
