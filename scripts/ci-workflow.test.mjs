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

test('the maths engine tests run in parallel, with the tests that time themselves alone after (G23)', () => {
  // 12-17 minutes one at a time on CI; about 8-9 in parallel (#871). A test that asserts how
  // long something took can fail when other workers share the CPU (an 8 s check failed its 30 s
  // limit on #871), so scripts/maths-timed-tests.py lists them and they run alone after.
  const python = job('python');
  const list = python.match(
    /^ {8}run: python \.\.\/\.\.\/scripts\/maths-timed-tests\.py tests > "\$RUNNER_TEMP\/timed\.txt"$/m,
  );
  assert.ok(list, 'one step lists the tests that time themselves');
  const parallel = python.match(
    /^ {6}- run: python -m pytest -q -n auto \$\(sed 's\/\^\/--deselect=\/' "\$RUNNER_TEMP\/timed\.txt"\)$/m,
  );
  assert.ok(parallel, 'the parallel step leaves them out');
  const alone = python.match(
    /^ {6}- run: python -m pytest -q --cov-append \$\(cat "\$RUNNER_TEMP\/timed\.txt"\)$/m,
  );
  assert.ok(alone, 'a second step runs them alone and adds to the same coverage');
  const order = [list, parallel, alone].map((m) => python.indexOf(m[0]));
  assert.deepEqual(
    [...order].sort((a, b) => a - b),
    order,
    'list, then parallel, then alone',
  );
  const deps = readFileSync(
    new URL('../services/maths/requirements-dev.txt', import.meta.url),
    'utf8',
  );
  assert.match(deps, /^pytest-xdist==\d+\.\d+\.\d+$/m);
});
