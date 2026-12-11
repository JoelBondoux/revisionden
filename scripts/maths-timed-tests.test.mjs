import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Tests that time themselves run alone in CI, after the parallel run (G23): under parallel load
// a check that takes 8 s alone took 36 s and failed its 30 s limit (#871).
const script = new URL('./maths-timed-tests.py', import.meta.url).pathname;

function timed(files) {
  const root = mkdtempSync(join(tmpdir(), 'timed-'));
  mkdirSync(join(root, 'tests'));
  for (const [name, text] of Object.entries(files)) writeFileSync(join(root, 'tests', name), text);
  return execFileSync('python3', [script, 'tests'], { cwd: root, encoding: 'utf8' })
    .split('\n')
    .filter(Boolean);
}

test('a test that reads the clock or waits with a time limit is listed by its node id (G23)', () => {
  const ids = timed({
    'test_a.py': [
      'import time',
      'def test_fast():',
      '    start = time.monotonic()',
      '    assert time.monotonic() - start < 1',
      'def test_plain():',
      '    assert 1 + 1 == 2',
      'def test_waits(queue):',
      '    queue.get(timeout=5)',
      'def test_counter():',
      '    assert time.perf_counter() > 0',
      '',
    ].join('\n'),
  });
  assert.deepEqual(ids, [
    'tests/test_a.py::test_counter',
    'tests/test_a.py::test_fast',
    'tests/test_a.py::test_waits',
  ]);
});

test('a file whose helpers or fixtures use the clock is listed whole (G23)', () => {
  const ids = timed({
    'test_b.py': [
      'import time',
      'def nap(seconds):',
      '    time.sleep(seconds)',
      'def test_uses_nap():',
      '    nap(0.1)',
      'def test_other():',
      '    assert True',
      '',
    ].join('\n'),
    'test_c.py': 'def test_plain():\n    assert True\n',
  });
  assert.deepEqual(ids, ['tests/test_b.py']);
});

test('a test whose name starts with a listed name is listed too, as --deselect matches by prefix (G23)', () => {
  const ids = timed({
    'test_d.py': [
      'import time',
      'def test_limit():',
      '    assert time.time() > 0',
      'def test_limit_message():',
      '    assert True',
      'def test_other():',
      '    assert True',
      '',
    ].join('\n'),
  });
  assert.deepEqual(ids, ['tests/test_d.py::test_limit', 'tests/test_d.py::test_limit_message']);
});

test('the real maths engine tests list both budget files whole (G23)', () => {
  const out = execFileSync('python3', [script, 'tests'], {
    cwd: new URL('../services/maths/', import.meta.url),
    encoding: 'utf8',
  });
  const ids = out.split('\n').filter(Boolean);
  assert.ok(ids.includes('tests/test_budget.py'), 'test_budget.py');
  assert.ok(ids.includes('tests/test_budget_api.py'), 'test_budget_api.py');
  assert.ok(
    ids.includes(
      'tests/test_sequences.py::test_work_that_grows_without_limit_is_refused_before_it_runs_away',
    ),
  );
});
