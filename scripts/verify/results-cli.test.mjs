import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from './results-cli.mjs';

const pass = (name, tool = 'tool') => ({
  name,
  result: 'pass',
  tool,
  tool_version: '1',
  at: '2026-12-01T12:00:00Z',
});

function fixture() {
  const root = mkdtempSync(join(tmpdir(), 'results-cli-'));
  mkdirSync(join(root, 'standard-results'));
  mkdirSync(join(root, 'items'));
  const r = {
    id: 'gcse-maths-result-circle-area',
    statement: 'The area of a circle of radius r is π r².',
    ask: 'What is the area of a circle?',
    route: 'quote',
    citations: [
      {
        source_type: 'specification',
        publisher: 'Department for Education',
        title: 'GCSE mathematics subject content',
        url: 'https://www.gov.uk/x',
        location: 'G17',
        quote: 'area of a circle = π r 2',
        supports: ['answer'],
      },
    ],
    verification: {
      status: 'draft',
      version: 1,
      checks: [pass('grounded-writing', 'anthropic:claude'), pass('quote-check')],
    },
  };
  writeFileSync(
    join(root, 'standard-results', 'gcse-maths.json'),
    JSON.stringify({ subject: 'gcse-maths', results: [r] }, null, 2),
  );
  writeFileSync(join(root, 'items', 'a.json'), JSON.stringify([]));
  return root;
}

const provider = {
  provider: 'openai',
  model: 'm',
  async complete() {
    return {
      output: { states: true, added: [], confidence: 'high', reason: 'ok' },
      modelVersion: 'm-1',
    };
  },
};

test('--check runs the two-run check on draft quote results and --write records it', async () => {
  const root = fixture();
  const lines = [];
  const code = await run(['--content', root, '--check', 'openai', '--write'], {
    out: (l) => lines.push(l),
    err: (l) => lines.push(l),
    providerFor: () => provider,
    now: () => new Date('2026-12-01T13:00:00Z'),
  });
  assert.equal(code, 0, lines.join('\n'));
  assert.match(lines.join('\n'), /pass {2}gcse-maths-result-circle-area {2}quote-states-result/);
  const saved = JSON.parse(readFileSync(join(root, 'standard-results', 'gcse-maths.json'), 'utf8'));
  const check = saved.results[0].verification.checks.find((c) => c.name === 'quote-states-result');
  assert.equal(check.result, 'pass');
});

test('--list prints the sign-off list', async () => {
  const lines = [];
  const code = await run(['--content', fixture(), '--list'], { out: (l) => lines.push(l) });
  assert.equal(code, 0);
  assert.match(lines.join('\n'), /^# Standard results for sign-off/);
});

test('--engine proves draft engine results and --write records the maths-engine check', async () => {
  const root = fixture();
  const file = join(root, 'standard-results', 'gcse-maths.json');
  const data = JSON.parse(readFileSync(file, 'utf8'));
  data.results[0] = {
    ...data.results[0],
    route: 'engine',
    engine: { kind: 'identity', equation: 'a + b = b + a' },
  };
  writeFileSync(file, JSON.stringify(data, null, 2));
  const lines = [];
  const code = await run(['--content', root, '--engine', '--write'], {
    out: (l) => lines.push(l),
    err: (l) => lines.push(l),
    maths: async (checks) => checks.map((c) => ({ id: c.id, ok: true })),
    engineVersion: 'sympy test',
    now: () => new Date('2026-12-01T13:00:00Z'),
  });
  assert.equal(code, 0, lines.join('\n'));
  const saved = JSON.parse(readFileSync(file, 'utf8'));
  const check = saved.results[0].verification.checks.find((c) => c.name === 'maths-engine');
  assert.equal(check.result, 'pass');
  assert.equal(check.tool_version, 'sympy test');
});

test('it needs --check or --list', async () => {
  const lines = [];
  assert.equal(await run([], { err: (l) => lines.push(l) }), 2);
  assert.match(lines.join('\n'), /--check <provider>, --engine or --list/);
});
