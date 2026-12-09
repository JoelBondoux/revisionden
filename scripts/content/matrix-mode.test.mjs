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

// Multiple choice worked out by the engine (lead ruling 2026-12-01): each option carries claims,
// and the engine must prove the keyed option and prove every other option wrong.
const choice = {
  ...base,
  id: 'fm-m-6',
  type: 'multiple_choice',
  prompt: 'Which 2 × 2 matrix represents a reflection in the x-axis?',
  options: [
    'rows (-1, 0) and (0, 1)',
    'rows (1, 0) and (0, -1)',
    'rows (0, 1) and (1, 0)',
    'rows (-1, 0) and (0, -1)',
  ],
  answer: { option: 1 },
  verify: {
    mode: 'matrix',
    where: { M: 'reflection(0)' },
    options: [
      ['[[-1, 0], [0, 1]] = M'],
      ['[[1, 0], [0, -1]] = M'],
      ['[[0, 1], [1, 0]] = M'],
      ['[[-1, 0], [0, -1]] = M'],
    ],
  },
};

test('a multiple-choice item with matrix claims is sent to the engine as matrix_choice', () => {
  assert.deepEqual(mathsChecks([choice]), [
    {
      id: 'fm-m-6',
      kind: 'matrix_choice',
      where: { M: 'reflection(0)' },
      options: choice.verify.options,
      answer: 1,
    },
  ]);
  const plain = { ...choice };
  delete plain.verify;
  assert.deepEqual(mathsChecks([plain]), []); // ordinary multiple choice is still not sent
});

test('the schema accepts matrix claims on multiple choice, and nothing else there', () => {
  assert.deepEqual(errorsFor(choice), []);
  const without = { ...choice, verify: { mode: 'matrix', options: choice.verify.options } };
  assert.deepEqual(errorsFor(without), []);
  for (const verify of [
    { mode: 'complex', options: choice.verify.options },
    { options: choice.verify.options },
    { mode: 'matrix' },
    { mode: 'matrix', options: [] },
    { mode: 'matrix', options: [['1 = 1'], []] },
    { mode: 'matrix', options: [['1 = 1'], '1 = 2'] },
    { mode: 'matrix', options: choice.verify.options, expression: 'det([[1]])' },
    { mode: 'matrix', options: choice.verify.options, where: { AB: '[[1]]' } },
    { mode: 'matrix', options: choice.verify.options, where: { A: 5 } },
  ]) {
    assert.notDeepEqual(errorsFor({ ...choice, verify }), [], JSON.stringify(verify));
  }
});

test('claims must cover every option, and the item must say the engine checked it', async () => {
  const { validateContent } = await import('./validate.mjs');
  const content = (item) => ({
    subjects: [],
    topicTrees: [],
    items: [{ file: 'f.json', data: item }],
    markSchemes: [],
    diagrams: [],
  });
  const messages = async (item) =>
    (await validateContent(content(item), { checkMaths: null })).map((e) => e.message);
  const short = {
    ...choice,
    verify: { ...choice.verify, options: choice.verify.options.slice(1) },
  };
  assert.ok((await messages(short)).some((m) => /claims for each of the 4 options/.test(m)));
  // A verify block with no claims at all is reported by the schema, before any code reads the claims:
  // the validator must never crash on it.
  for (const verify of [
    { mode: 'matrix' },
    { mode: 'matrix', options: null },
    { mode: 'matrix', options: 'x' },
  ]) {
    const found = await messages({ ...choice, verify });
    assert.ok(found.length > 0, JSON.stringify(verify));
  }
  const unsigned = { ...choice, checked_by: ['author'] };
  assert.ok((await messages(unsigned)).some((m) => /checked_by must include maths-engine/.test(m)));
});

test('the Python engine proves the keyed option and refuses any other key', async () => {
  const check = createPythonChecker({ python: process.env.MATHS_PYTHON ?? 'python3' });
  const keys = [0, 1, 2, 3].map((option) => ({
    ...choice,
    id: `fm-m-key-${option}`,
    answer: { option },
  }));
  const results = await check(mathsChecks(keys));
  assert.deepEqual(
    results.map((r) => r.ok),
    [false, true, false, false],
  );
  const twoRight = {
    ...choice,
    id: 'fm-m-7',
    verify: {
      ...choice.verify,
      options: [...choice.verify.options.slice(0, 3), ['stretch(1, -1) = M']],
    },
  };
  const [result] = await check(mathsChecks([twoRight]));
  assert.equal(result.ok, false);
  assert.match(result.error, /option 4 is not proved wrong/);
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
