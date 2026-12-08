// Complex mode (workstream S7): an item opts in with verify.mode: "complex". Only then does the
// maths engine read i as the imaginary unit; every other item is sent exactly as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mathsChecks, modeErrors } from './validate.mjs';
import { createValidators } from './schemas.mjs';
import { citation, draft } from './test-helpers.mjs';

const base = {
  topic: 'alevel-fm-core-b2',
  difficulty: 2,
  marks: 1,
  source_ref: 'DfE B2',
  checked_by: ['maths-engine'],
  citations: [citation()],
  verification: draft(),
};
const numeric = {
  ...base,
  id: 'fm-n-1',
  type: 'numeric',
  prompt: 'Find |3 + 4i|.',
  answer: { value: '5' },
  verify: { expression: 'abs(3 + 4i)', mode: 'complex' },
};
const rounded = {
  ...base,
  id: 'fm-n-2',
  type: 'numeric',
  prompt: 'Find arg(3 + 4i) to 3 significant figures.',
  answer: { value: '0.927', significant_figures: 3 },
  verify: { expression: 'arg(3 + 4i)', mode: 'complex' },
};
const expression = {
  ...base,
  id: 'fm-w-1',
  type: 'worked_maths',
  prompt: 'Find (3 + 4i)/(1 - 2i) in the form a + bi.',
  answer: { expression: '-1 + 2i' },
  verify: {
    method: 'expression',
    expression: '(3 + 4i)/(1 - 2i)',
    mode: 'complex',
    form: 'cartesian',
  },
};
const solve = {
  ...base,
  id: 'fm-w-2',
  type: 'worked_maths',
  prompt: 'Solve z^2 + 4z + 13 = 0.',
  answer: { solutions: ['-2 + 3i', '-2 - 3i'] },
  verify: { method: 'solve', equation: 'z^2 + 4z + 13 = 0', variable: 'z', mode: 'complex' },
};

const errorsFor = (item) => {
  const { item: validate } = createValidators();
  return validate(item) ? [] : validate.errors;
};

test('a numeric item in complex mode is sent to the engine as complex_value', () => {
  assert.deepEqual(mathsChecks([numeric, rounded]), [
    { id: 'fm-n-1', kind: 'complex_value', expression: 'abs(3 + 4i)', answer: '5' },
    {
      id: 'fm-n-2',
      kind: 'complex_value',
      expression: 'arg(3 + 4i)',
      answer: '0.927',
      significant_figures: 3,
    },
  ]);
});

test('a worked item in complex mode is sent as complex_expression or complex_solve', () => {
  assert.deepEqual(mathsChecks([expression, solve]), [
    {
      id: 'fm-w-1',
      kind: 'complex_expression',
      expression: '(3 + 4i)/(1 - 2i)',
      answer: '-1 + 2i',
      form: 'cartesian',
    },
    {
      id: 'fm-w-2',
      kind: 'complex_solve',
      equation: 'z^2 + 4z + 13 = 0',
      variable: 'z',
      solutions: ['-2 + 3i', '-2 - 3i'],
    },
  ]);
});

test('a complex solve item may ask for every root in one form', () => {
  const [check] = mathsChecks([{ ...solve, verify: { ...solve.verify, form: 'cartesian' } }]);
  assert.equal(check.form, 'cartesian');
});

test('items that do not opt in are sent exactly as before, with i an ordinary letter', () => {
  const real = {
    ...base,
    id: 'gcse-i',
    type: 'worked_maths',
    prompt: 'Solve 2i + 6 = 0 for i.',
    answer: { solutions: ['-3'] },
    verify: { method: 'solve', equation: '2i + 6 = 0', variable: 'i' },
  };
  const plain = { ...numeric, id: 'gcse-n', verify: { expression: 'sqrt(3^2 + 4^2)' } };
  assert.deepEqual(mathsChecks([real, plain]), [
    { id: 'gcse-i', kind: 'solve', equation: '2i + 6 = 0', variable: 'i', solutions: ['-3'] },
    { id: 'gcse-n', kind: 'value', expression: 'sqrt(3^2 + 4^2)', answer: '5' },
  ]);
});

test('the schema accepts the complex opt-in on numeric and worked maths items', () => {
  for (const item of [numeric, rounded, expression, solve]) {
    assert.deepEqual(errorsFor(item), [], item.id);
  }
});

test('the schema refuses any other mode', () => {
  const bad = { ...numeric, verify: { ...numeric.verify, mode: 'real' } };
  assert.notDeepEqual(errorsFor(bad), []);
});

// One field, one meaning (lead, 2026-12-01): verify.mode switches the engine's mode; verify.domain
// is a set of values (the interval an inverse or an integral is meant on) and nothing else.
test('a mode written in verify.domain is refused, on every kind of item, with a message that says where it goes', () => {
  for (const item of [numeric, rounded, expression, solve]) {
    const { mode, ...rest } = item.verify;
    const old = { ...item, verify: { ...rest, domain: mode } };
    assert.notDeepEqual(errorsFor(old), [], item.id);
    assert.deepEqual(modeErrors(old), [
      'verify.domain is a set of values, not a mode: write verify.mode: "complex"',
    ]);
    assert.deepEqual(modeErrors(item), [], item.id);
    // The engine is not asked to read it in complex mode either.
    assert.ok(!mathsChecks([old]).some((check) => check.kind.startsWith('complex')), item.id);
  }
});

test('verify.domain as a set of values is not a mode and is left alone', () => {
  const interval = {
    type: 'worked_maths',
    verify: { method: 'integral', function: '1/x', domain: ['0', null] },
  };
  assert.deepEqual(modeErrors(interval), []);
  assert.deepEqual(modeErrors({ type: 'numeric', verify: { expression: '1 + 1' } }), []);
  assert.deepEqual(modeErrors({ type: 'multiple_choice' }), []);
});

test('the schema refuses a complex form on an item that has not opted in', () => {
  const withoutDomain = {
    method: 'expression',
    expression: '(3 + 4i)/(1 - 2i)',
    form: 'cartesian',
  };
  assert.notDeepEqual(errorsFor({ ...expression, verify: withoutDomain }), []);
});

test('a complex item may carry a model solution, which is checked line by line in complex mode', () => {
  const withSteps = {
    ...solve,
    steps: ['z^2 + 4z + 13 = 0', '(z + 2)^2 = -9', 'z = -2 + 3i or z = -2 - 3i'],
  };
  assert.deepEqual(errorsFor(withSteps), []);
  assert.deepEqual(mathsChecks([withSteps])[1], {
    id: 'fm-w-2#steps',
    kind: 'working',
    lines: withSteps.steps,
    expected: { mode: 'complex', solutions: ['-2 + 3i', '-2 - 3i'] },
  });
  const worked = { ...expression, steps: ['(3 + 4i)/(1 - 2i)', '(-5 + 10i)/5', '-1 + 2i'] };
  assert.deepEqual(mathsChecks([worked])[1].expected, {
    mode: 'complex',
    expression: '(3 + 4i)/(1 - 2i)',
    form: 'cartesian',
  });
});

test('the schema refuses the factorised or expanded forms together with the complex opt-in', () => {
  const bad = { ...expression, verify: { ...expression.verify, form: 'factorised' } };
  assert.notDeepEqual(errorsFor(bad), []);
});

test('the Python engine confirms right complex answers and rejects wrong ones', async () => {
  const { createPythonChecker } = await import('./maths-engine.mjs');
  const check = createPythonChecker({ python: process.env.MATHS_PYTHON ?? 'python3' });
  const wrongRoot = { ...solve, id: 'fm-w-3', answer: { solutions: ['-2 + 3i', '2 - 3i'] } };
  const wrongForm = { ...expression, id: 'fm-w-4', answer: { expression: '(-5 + 10i)/5' } };
  const goodSteps = {
    ...solve,
    id: 'fm-w-5',
    steps: ['z^2 + 4z + 13 = 0', '(z + 2)^2 = -9', 'z = -2 + 3i or z = -2 - 3i'],
  };
  const badSteps = { ...goodSteps, id: 'fm-w-6', steps: ['z^2 + 4z + 13 = 0', 'z = -2 + 3i'] };
  const results = await check(
    mathsChecks([numeric, rounded, expression, solve, wrongRoot, wrongForm, goodSteps, badSteps]),
  );
  assert.deepEqual(
    results.map((r) => [r.id, r.ok]),
    [
      ['fm-n-1', true],
      ['fm-n-2', true],
      ['fm-w-1', true],
      ['fm-w-2', true],
      ['fm-w-3', false],
      ['fm-w-4', false],
      ['fm-w-5', true],
      ['fm-w-5#steps', true],
      ['fm-w-6', true],
      ['fm-w-6#steps', false],
    ],
  );
});
