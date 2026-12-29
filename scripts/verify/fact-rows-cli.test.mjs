import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, readFile, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run, saveJson } from './fact-rows-cli.mjs';

const row = (id, extra = {}) => ({
  id,
  statement: `Statement ${id}.`,
  tier: 'foundation',
  source_route: 'curriculum',
  citations: [{ role: 'scope', quote: 'a line from the subject content' }],
  verification: { status: 'draft', version: 1, checks: [] },
  ...extra,
});
const PRICES = {
  'openai:m-o': { input_per_million: 1, output_per_million: 4 },
  'gemini:m-g': { input_per_million: 2, output_per_million: 8 },
};
const NOW = () => new Date('2026-12-08T17:00:00Z');

async function setup(rows, { prices = PRICES, ledger } = {}) {
  const dir = await mkdtemp(join(tmpdir(), 'fact-rows-'));
  const files = {
    rows: join(dir, 'rows.json'),
    prices: join(dir, 'prices.json'),
    ledger: join(dir, 'spend.json'),
  };
  await writeFile(files.rows, JSON.stringify({ rows }));
  if (prices) await writeFile(files.prices, JSON.stringify(prices));
  if (ledger) await writeFile(files.ledger, JSON.stringify(ledger));
  const lines = [];
  const calls = [];
  const providerFor = (name) => ({
    provider: name,
    model: name === 'openai' ? 'm-o' : 'm-g',
    maxOutputTokens: 1200,
    async complete() {
      calls.push(name);
      return {
        output: { verdict: 'correct', in_scope: true, reason: 'Fine.' },
        modelVersion: 'v1',
        responseId: `${name}-1`,
        usage: { inputTokens: 200, outputTokens: 50 },
      };
    },
  });
  const deps = { out: (l) => lines.push(l), err: (l) => lines.push(l), now: NOW, providerFor };
  const args = ['--rows', files.rows, '--prices', files.prices, '--ledger', files.ledger];
  return { files, lines, calls, deps, args };
}
const json = async (p) => JSON.parse(await readFile(p, 'utf8'));

test('without --paid it only reports: row count, estimate and spend so far, and calls no model', async () => {
  const s = await setup([row('a'), row('b'), row('c', { source_route: 'official' })]);
  const code = await run(s.args, s.deps);
  assert.equal(code, 0);
  const text = s.lines.join('\n');
  assert.match(text, /Dry run/);
  assert.match(text, /2 rows to check/);
  assert.match(text, /Estimated cost: \$0\.0\d+/);
  assert.match(text, /Spent so far: \$0\.00 of \$5\.00/);
  assert.equal(s.calls.length, 0);
  assert.deepEqual((await json(s.files.rows)).rows[0].verification.checks, []);
  await assert.rejects(readFile(s.files.ledger));
});

test('with --paid it writes both checks onto each row and records the spend', async () => {
  const s = await setup([row('a'), row('b')]);
  const code = await run([...s.args, '--paid'], s.deps);
  assert.equal(code, 0);
  const { rows } = await json(s.files.rows);
  assert.deepEqual(
    rows[0].verification.checks.map((c) => `${c.name} ${c.result}`),
    ['model-fact-check:openai pass', 'model-fact-check:gemini pass'],
  );
  const ledger = await json(s.files.ledger);
  assert.ok(Math.abs(ledger.spent_usd - 0.0024) < 1e-9);
  assert.equal(ledger.runs.length, 1);
  assert.equal(ledger.runs[0].rows, 2);
  assert.equal(ledger.runs[0].at, '2026-12-08T17:00:00Z');
  assert.deepEqual(
    ledger.charges.map((c) => `${c.row} ${c.tool} ${c.state}`),
    [
      'a openai:m-o settled',
      'a gemini:m-g settled',
      'b openai:m-o settled',
      'b gemini:m-g settled',
    ],
  );
  assert.match(s.lines.join('\n'), /Spent this run: \$0\.0024/);
  assert.equal(s.calls.length, 4);
});

test('a paid run is refused without prices, before any call', async () => {
  const s = await setup([row('a')], { prices: null });
  const code = await run([...s.args, '--paid'], s.deps);
  assert.equal(code, 2);
  assert.match(s.lines.join('\n'), /prices/);
  assert.equal(s.calls.length, 0);
});

test('a paid run starts no row once the recorded spend has reached the budget', async () => {
  const s = await setup([row('a')], { ledger: { spent_usd: 5, runs: [] } });
  const code = await run([...s.args, '--paid'], s.deps);
  assert.equal(code, 1);
  assert.match(s.lines.join('\n'), /Stopped: the budget/);
  assert.equal(s.calls.length, 0);
});

test('a budget above the approved five dollars is refused', async () => {
  const s = await setup([row('a')]);
  assert.equal(await run([...s.args, '--paid', '--budget', '6'], s.deps), 2);
  assert.equal(await run([...s.args, '--paid', '--budget', 'nan'], s.deps), 2);
  assert.equal(s.calls.length, 0);
});

test('a spend record that is not a number is refused rather than read as zero', async () => {
  const s = await setup([row('a')], { ledger: { spent_usd: 'lots', runs: [] } });
  assert.equal(await run([...s.args, '--paid'], s.deps), 2);
  assert.equal(s.calls.length, 0);
});

test('a row sent back to the owner is reported and makes the exit code 1', async () => {
  const s = await setup([row('a')]);
  const base = s.deps.providerFor;
  s.deps.providerFor = (name) => {
    const p = base(name);
    if (name !== 'gemini') return p;
    return {
      ...p,
      complete: async () => ({
        output: { verdict: 'check', in_scope: true, reason: 'Not sure.' },
        modelVersion: 'v1',
        responseId: 'g-1',
        usage: { inputTokens: 200, outputTokens: 50 },
      }),
    };
  };
  const code = await run([...s.args, '--paid'], s.deps);
  assert.equal(code, 1);
  assert.match(s.lines.join('\n'), /BACK TO OWNER {2}a/);
  const { rows } = await json(s.files.rows);
  assert.equal(rows[0].verification.checks[1].result, 'fail');
});

test('--limit checks only the first rows', async () => {
  const s = await setup([row('a'), row('b'), row('c')]);
  await run([...s.args, '--paid', '--limit', '1'], s.deps);
  assert.equal(s.calls.length, 2);
});

test('when the second call fails, the first call is in the spend record and a re-run counts it', async () => {
  const s = await setup([row('a')]);
  const base = s.deps.providerFor;
  s.deps.providerFor = (name) => {
    const p = base(name);
    if (name !== 'gemini') return p;
    return {
      ...p,
      complete: async () => {
        throw new Error('gemini returned HTTP 500');
      },
    };
  };
  assert.equal(await run([...s.args, '--paid'], s.deps), 1);
  const ledger = await json(s.files.ledger);
  assert.deepEqual(
    ledger.charges.map((c) => `${c.tool} ${c.state}`),
    ['openai:m-o settled', 'gemini:m-g unresolved'],
  );
  const first = (200 * 1 + 50 * 4) / 1_000_000;
  assert.ok(ledger.spent_usd > first, 'the unresolved call is counted at its worst case');
  assert.ok(Math.abs(ledger.spent_usd - ledger.charges.reduce((sum, c) => sum + c.usd, 0)) < 1e-12);
  assert.equal(ledger.runs.length, 1);
  assert.match(s.lines.join('\n'), /1 charge is unresolved/);
  assert.deepEqual((await json(s.files.rows)).rows[0].verification.checks, []);

  s.deps.providerFor = base;
  assert.equal(await run([...s.args, '--paid'], s.deps), 0);
  const after = await json(s.files.ledger);
  assert.equal(after.charges.length, 4);
  assert.ok(Math.abs(after.spent_usd - (ledger.spent_usd + 0.0012)) < 1e-9);
});

test('a spend record whose charges are not a list is refused', async () => {
  const s = await setup([row('a')], { ledger: { spent_usd: 0, runs: [], charges: 'none' } });
  assert.equal(await run([...s.args, '--paid'], s.deps), 2);
  assert.equal(s.calls.length, 0);
});

test('the dry run also says the most a row can cost', async () => {
  const s = await setup([row('a')]);
  await run(s.args, s.deps);
  assert.match(s.lines.join('\n'), /Most one row can cost: \$0\.\d+ \(held back before each row/);
});

test('a paid run is refused without --ledger, so the spend already made is never left out', async () => {
  const s = await setup([row('a')]);
  const args = ['--rows', s.files.rows, '--prices', s.files.prices, '--paid'];
  assert.equal(await run(args, s.deps), 2);
  assert.match(s.lines.join('\n'), /--ledger/);
  assert.equal(s.calls.length, 0);
});

test('a dry run without --ledger says the spend so far is not known, and writes no ledger', async () => {
  const s = await setup([row('a')]);
  assert.equal(await run(['--rows', s.files.rows, '--prices', s.files.prices], s.deps), 0);
  assert.match(s.lines.join('\n'), /Spent so far: not known \(give --ledger <file>\)/);
  await assert.rejects(readFile(s.files.rows.replace(/\.json$/, '.spend.json')));
});

test('a crash while saving leaves the old ledger whole and readable', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'fact-rows-save-'));
  const path = join(dir, 'spend.json');
  await writeFile(path, '{"spent_usd":1}\n');
  const crash = async (target, text) => {
    await writeFile(target, text.slice(0, 5));
    throw new Error('power cut');
  };
  await assert.rejects(saveJson(path, { spent_usd: 2 }, { writeFile: crash }), /power cut/);
  assert.deepEqual(JSON.parse(await readFile(path, 'utf8')), { spent_usd: 1 });
});

test('a normal save replaces the file and leaves no temporary file behind', async () => {
  const dir = await mkdtemp(join(tmpdir(), 'fact-rows-save-'));
  const path = join(dir, 'spend.json');
  await writeFile(path, '{"spent_usd":1}\n');
  await saveJson(path, { spent_usd: 2 });
  assert.deepEqual(JSON.parse(await readFile(path, 'utf8')), { spent_usd: 2 });
  assert.deepEqual(await readdir(dir), ['spend.json']);
});

test('--provider runs one model only, says the row still needs the other, and leaves it draft', async () => {
  const s = await setup([row('a')]);
  const code = await run([...s.args, '--paid', '--provider', 'openai'], s.deps);
  assert.equal(code, 0);
  assert.deepEqual(s.calls, ['openai']);
  const { rows } = await json(s.files.rows);
  assert.deepEqual(
    rows[0].verification.checks.map((c) => c.name),
    ['model-fact-check:openai'],
  );
  assert.equal(rows[0].verification.status, 'draft');
  assert.match(s.lines.join('\n'), /1 of the 2 checks/);
  assert.deepEqual((await json(s.files.ledger)).runs[0].tools, ['openai:m-o']);
});

test('--provider later runs just the missing check and keeps the first', async () => {
  const s = await setup([row('a')]);
  await run([...s.args, '--paid', '--provider', 'openai'], s.deps);
  await run([...s.args, '--paid', '--provider', 'openai'], s.deps);
  await run([...s.args, '--paid', '--provider', 'gemini'], s.deps);
  assert.deepEqual(s.calls, ['openai', 'gemini']);
  const { rows } = await json(s.files.rows);
  assert.deepEqual(
    rows[0].verification.checks.map((c) => c.name),
    ['model-fact-check:openai', 'model-fact-check:gemini'],
  );
});

test('--provider refuses a model that is not one of the two checkers, before any call', async () => {
  const s = await setup([row('a')]);
  assert.equal(await run([...s.args, '--paid', '--provider', 'anthropic'], s.deps), 2);
  assert.match(s.lines.join('\n'), /--provider must be openai or gemini/);
  assert.equal(s.calls.length, 0);
});

test('a dry run with --provider estimates that model only', async () => {
  const s = await setup([row('a')]);
  assert.equal(await run([...s.args, '--provider', 'openai'], s.deps), 0);
  const text = s.lines.join('\n');
  assert.match(text, /for openai:m-o \(a guess\)/);
  assert.equal(s.calls.length, 0);
});
