import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from './fact-quote-check-cli.mjs';

const URL_ = 'https://www.genome.gov/genetics-glossary/Fixture';
const PAGE = new TextEncoder().encode('<p>Mitosis makes two identical cells.</p>');
const store = {
  async get(url) {
    if (url !== URL_) throw new Error(`${url}: download failed: HTTP 404`);
    const sha256 = createHash('sha256').update(PAGE).digest('hex');
    return { url, bytes: PAGE, contentType: 'text/html', sha256 };
  },
};
const row = (id, quote, url = URL_) => ({
  id,
  statement: `Statement ${id}.`,
  citations: [{ role: 'states', url, location: 'Main text of the page', quote }],
  verification: { status: 'draft', version: 1, checks: [] },
});
const NOW = () => new Date('2026-12-09T16:00:00Z');

async function setup(rows) {
  const file = join(await mkdtemp(join(tmpdir(), 'fact-quote-cli-')), 'table.json');
  await writeFile(file, JSON.stringify({ subject: 'gcse-biology', rows }));
  const lines = [];
  const deps = { store, now: NOW, out: (l) => lines.push(l), err: (l) => lines.push(l) };
  return { file, lines, deps };
}

test('reports each row and the totals, and changes nothing without --write', async () => {
  const rows = [row('a', 'Mitosis makes two identical cells.'), row('b', 'Not on the page.')];
  const { file, lines, deps } = await setup(rows);
  const before = await readFile(file, 'utf8');
  assert.equal(await run(['--table', file], deps), 1);
  assert.match(lines.join('\n'), /pass {2}a /);
  assert.match(lines.join('\n'), /FAIL {2}b .*quote not found/);
  assert.match(lines.at(-1), /Quote check: 1 of 2 rows passed\./);
  assert.equal(await readFile(file, 'utf8'), before);
});

test('--write records the result on each row checked', async () => {
  const { file, deps } = await setup([row('a', 'Mitosis makes two identical cells.')]);
  assert.equal(await run(['--table', file, '--write'], deps), 0);
  const [a] = JSON.parse(await readFile(file, 'utf8')).rows;
  assert.equal(a.verification.checks[0].name, 'quote-check');
  assert.equal(a.verification.checks[0].result, 'pass');
  assert.equal(a.verification.checks[0].at, '2026-12-09T16:00:00Z');
});

test('says so when there is no table or no such row', async () => {
  const { file, lines, deps } = await setup([row('a', 'x')]);
  assert.equal(await run([], deps), 2);
  assert.equal(await run(['--table', file, '--only', 'zzz'], deps), 1);
  assert.match(lines.join('\n'), /Give --table/);
  assert.match(lines.join('\n'), /Nothing found for zzz/);
});
