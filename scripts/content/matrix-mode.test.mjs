// Matrices (workstream S7): an item opts in with verify.mode: "matrix". Only then does the maths
// engine read square brackets as a matrix written by rows; every other item is sent as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { liveAnswerChecks, mathsChecks } from './validate.mjs';
import { createValidators } from './schemas.mjs';
import { createPythonChecker } from './maths-engine.mjs';
import { citation, draft } from './test-helpers.mjs';

const base = {
  topic: 'alevel-fm-core-c1',
  difficulty: 2,
  marks: 1,
  source_ref: 'DfE C1',
  checked_by: ['maths-engine'],
  citations: [citation()],
  verification: draft(),
};
const determinant = {
  ...base,
  id: 'fm-m-1',
  type: 'numeric',
  prompt: 'Find the determinant.',
  answer: { value: '10' },
  verify: { expression: 'det([[3, 2], [1, 4]])', mode: 'matrix' },
};
const product = {
  ...base,
  id: 'fm-m-2',
  type: 'worked_maths',
  prompt: 'Find AB.',
  answer: { expression: '[[10, -1], [20, -1]]' },
  verify: {
    method: 'expression',
    expression: '[[1, 2], [3, 4]] * [[0, 1], [5, -1]]',
    mode: 'matrix',
  },
};
const inverse = {
  ...base,
  id: 'fm-m-3',
  type: 'worked_maths',
  prompt: 'Find the inverse.',
  answer: { expression: '[[3, -1], [-5, 2]]' },
  verify: { method: 'expression', expression: '[[2, 1], [5, 3]]^-1', mode: 'matrix' },
  steps: ['[[2, 1], [5, 3]]^-1', '(1/1)[[3, -1], [-5, 2]]', '[[3, -1], [-5, 2]]'],
};

const errorsFor = (item) => {
  const { item: validate } = createValidators();
  return validate(item) ? [] : validate.errors;
};

test('matrix items are sent to the engine as matrix_value, with steps as matrix working', () => {
  assert.deepEqual(mathsChecks([determinant, product, inverse]), [
    { id: 'fm-m-1', kind: 'matrix_value', expression: 'det([[3, 2], [1, 4]])', answer: '10' },
    {
      id: 'fm-m-2',
      kind: 'matrix_value',
      expression: '[[1, 2], [3, 4]] * [[0, 1], [5, -1]]',
      answer: '[[10, -1], [20, -1]]',
    },
    {
      id: 'fm-m-3',
      kind: 'matrix_value',
      expression: '[[2, 1], [5, 3]]^-1',
      answer: '[[3, -1], [-5, 2]]',
    },
    {
      id: 'fm-m-3#steps',
      kind: 'working',
      lines: inverse.steps,
      expected: { mode: 'matrix', expression: '[[2, 1], [5, 3]]^-1' },
    },
  ]);
});

test('the schema accepts the matrix opt-in on numeric and worked expression items', () => {
  for (const item of [determinant, product, inverse])
    assert.deepEqual(errorsFor(item), [], item.id);
});

test('the schema refuses a form, or the solve method, with the matrix opt-in', () => {
  const withForm = { ...product, verify: { ...product.verify, form: 'cartesian' } };
  assert.notDeepEqual(errorsFor(withForm), []);
  const expanded = { ...product, verify: { ...product.verify, form: 'expanded' } };
  assert.notDeepEqual(errorsFor(expanded), []);
  const solve = {
    ...product,
    answer: { solutions: ['1'] },
    verify: { method: 'solve', equation: 'x = 1', mode: 'matrix' },
  };
  assert.notDeepEqual(errorsFor(solve), []);
});

test('the Python engine confirms right matrix answers and rejects wrong ones', async () => {
  const check = createPythonChecker({ python: process.env.MATHS_PYTHON ?? 'python3' });
  const wrong = { ...product, id: 'fm-m-4', answer: { expression: '[[3, 4], [2, 6]]' } };
  const badSteps = { ...inverse, id: 'fm-m-5', steps: ['[[2, 1], [5, 3]]^-1', '[[3, 1], [5, 2]]'] };
  const results = await check(mathsChecks([determinant, product, inverse, wrong, badSteps]));
  assert.deepEqual(
    results.map((r) => [r.id, r.ok]),
    [
      ['fm-m-1', true],
      ['fm-m-2', true],
      ['fm-m-3', true],
      ['fm-m-3#steps', true],
      ['fm-m-4', false],
      ['fm-m-5', true],
      ['fm-m-5#steps', false],
    ],
  );
});

test('a worked matrix item gets the live check in matrix mode, and the real engine passes its own answer', async () => {
  // The model answer typed as one line must pass the check a learner's answer gets, in the same
  // mode: the ordinary reader refuses square brackets.
  const live = liveAnswerChecks([product, inverse]);
  assert.deepEqual(live[0], {
    id: 'fm-m-2#live',
    kind: 'working',
    lines: ['[[10, -1], [20, -1]]'],
    live: { mode: 'matrix' },
    expected: { expression: '[[10, -1], [20, -1]]', mode: 'matrix' },
  });
  const check = createPythonChecker({ python: process.env.MATHS_PYTHON ?? 'python3' });
  const results = await check(live);
  assert.deepEqual(
    results.map((r) => [r.id, r.ok]),
    [
      ['fm-m-2#live', true],
      ['fm-m-3#live', true],
    ],
  );
});
