import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const workflow = readFileSync(new URL('../.github/workflows/ci.yml', import.meta.url), 'utf8');

function job(name) {
  const start = workflow.search(new RegExp(`^ {2}${name}:$`, 'm'));
  assert.notEqual(start, -1, `ci.yml has a "${name}" job`);
  const rest = workflow.slice(start + 1);
  const next = rest.search(/^ {2}[a-z0-9-]+:$/m);
  return next === -1 ? rest : rest.slice(0, next);
}

test('content validation runs the whole-bank exact check (units, equations, sheets) (G16)', () => {
  const content = job('content');
  assert.match(content, /run: pnpm content:exact-check\s*$/m);
  assert.doesNotMatch(content, /content:exact-check[^\n]*--write/, 'CI must never rewrite content');
});

test('the maths engine tests run in parallel, with the timing tests on their own after (G23)', () => {
  // 12-17 minutes one at a time on CI; about 8-9 in parallel (#871). The budget tests time real
  // seconds (stopped within 1-2 s), and one failed once in about 23 runs with twice as many
  // workers as cores, so they run alone and add to the same coverage report.
  const python = job('python');
  const timing = ['tests/test_budget.py', 'tests/test_budget_api.py'];
  const parallel = python.match(/^ {6}- run: python -m pytest -q -n auto (.*)$/m);
  assert.ok(parallel, 'one pytest step runs with -n auto');
  for (const file of timing) assert.ok(parallel[1].includes(`--ignore=${file}`), `skips ${file}`);
  const alone = python.match(/^ {6}- run: python -m pytest -q --cov-append (.*)$/m);
  assert.ok(alone, 'a second pytest step adds to the same coverage');
  assert.deepEqual(alone[1].split(' '), timing);
  assert.ok(python.indexOf(parallel[0]) < python.indexOf(alone[0]), 'the timing tests run after');
  const deps = readFileSync(
    new URL('../services/maths/requirements-dev.txt', import.meta.url),
    'utf8',
  );
  assert.match(deps, /^pytest-xdist==\d+\.\d+\.\d+$/m);
});
