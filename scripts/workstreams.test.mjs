import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { duplicateIds, dedupeWorkstreams } from './workstreams.mjs';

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
