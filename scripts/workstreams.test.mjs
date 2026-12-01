import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { duplicateIds, dedupeWorkstreams, newestByBlame } from './workstreams.mjs';

const TABLE = (rows) => ['| ID | Workstream | Status |', '| --- | --- | --- |', ...rows].join('\n');

const SAMPLE = [
  '# Workstreams',
  '',
  '## Wave 2',
  '',
  TABLE(['| A2 | Map | merged |', '| E | Onboarding | merged |']),
  '',
  // A whole table copied by a union merge, with one row newer than the first copy.
  TABLE(['| A2 | Map | merged |', '| E | Onboarding | in review |']),
  '',
  '## Next (queued)',
  '',
  TABLE([
    '| S5 | CS content | in progress |',
    '| S5 | CS content | in review |',
    '| S6 | Maths | queued |',
  ]),
  '',
].join('\n');

test('duplicate workstream ids are found, wherever they are in the page', () => {
  assert.deepEqual(duplicateIds(SAMPLE), ['A2', 'E', 'S5']);
});

test('the real WORKSTREAMS.md has exactly one row per workstream id (G14)', () => {
  const page = readFileSync(new URL('../docs/WORKSTREAMS.md', import.meta.url), 'utf8');
  assert.deepEqual(duplicateIds(page), []);
});

test('deduping keeps one row per id, in the first place it appears, using the newest version', () => {
  // Rows are numbered by line; the chooser picks the newest (here: the later line).
  const out = dedupeWorkstreams(SAMPLE, (candidates) => candidates[candidates.length - 1]);
  assert.deepEqual(duplicateIds(out), []);
  assert.match(out, /\| E \| Onboarding \| in review \|/);
  assert.doesNotMatch(out, /\| E \| Onboarding \| merged \|/);
  assert.match(out, /\| S5 \| CS content \| in review \|/);
  // The emptied copy of the table (header and divider) is gone, with no stray blank lines.
  assert.equal(out.match(/^\| ID \|/gm).length, 2);
  assert.doesNotMatch(out, /\n\n\n/);
  assert.ok(out.indexOf('| E |') < out.indexOf('## Next'));
});

test('a page with no duplicates comes back unchanged', () => {
  const clean = dedupeWorkstreams(SAMPLE.split('\n').slice(0, 6).join('\n'), (c) => c[0]);
  assert.equal(clean, SAMPLE.split('\n').slice(0, 6).join('\n'));
});

test('local merges of WORKSTREAMS.md conflict again instead of silently keeping both rows', () => {
  const attrs = readFileSync(new URL('../.gitattributes', import.meta.url), 'utf8');
  assert.doesNotMatch(attrs, /WORKSTREAMS\.md\s+merge=union/);
});

test('CI fails a pull request whose WORKSTREAMS.md has a duplicate row', () => {
  const ci = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');
  assert.match(ci, /run: pnpm workstreams:check/);
  const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  assert.match(pkg.scripts['workstreams:check'], /node scripts\/workstreams\.mjs check/);
  assert.equal(pkg.scripts['workstreams:dedupe'], 'node scripts/workstreams.mjs dedupe');
});

test('a formatting-only commit does not make a stale duplicate row look newest (Codex on #537)', async () => {
  const { mkdtempSync, writeFileSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { execFileSync } = await import('node:child_process');
  const dir = mkdtempSync(join(tmpdir(), 'workstreams-'));
  const git = (args, date) =>
    execFileSync('git', args, {
      cwd: dir,
      env: {
        ...process.env,
        GIT_AUTHOR_NAME: 'Test',
        GIT_AUTHOR_EMAIL: 'test@example.invalid',
        GIT_COMMITTER_NAME: 'Test',
        GIT_COMMITTER_EMAIL: 'test@example.invalid',
        GIT_AUTHOR_DATE: date,
        GIT_COMMITTER_DATE: date,
      },
    });
  const commit = (rows, message, date) => {
    writeFileSync(join(dir, 'page.md'), TABLE(rows) + '\n');
    git(['add', 'page.md'], date);
    git(['commit', '-q', '-m', message], date);
  };
  git(['init', '-q'], '2026-11-01T10:00:00Z');
  commit(['| UX-1 | Polish | in progress |'], 'stale row', '2026-11-01T10:00:00Z');
  // A union merge kept both sides: the newer "in review" row is a duplicate below the stale one.
  commit(
    ['| UX-1 | Polish | in progress |', '| UX-1 | Polish | in review |'],
    'newer row',
    '2026-11-02T10:00:00Z',
  );
  // Later, a formatter re-pads the stale row; only whitespace changes.
  commit(
    ['| UX-1 | Polish | in progress   |', '| UX-1 | Polish | in review |'],
    'format docs',
    '2026-11-03T10:00:00Z',
  );
  const page = readFileSync(join(dir, 'page.md'), 'utf8');
  const out = dedupeWorkstreams(page, newestByBlame('page.md', { cwd: dir }));
  assert.match(out, /in review/);
  assert.doesNotMatch(out, /in progress/);
});
