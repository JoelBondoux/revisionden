// Roots of polynomials (workstream S7): an item opts in with verify.domain: "roots". Only then
// does the maths engine read roots(p, x, expression) and transformed(p, x, m x + c, w); every other
// item is sent as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mathsChecks } from './validate.mjs';
import { createValidators } from './schemas.mjs';
import { createPythonChecker } from './maths-engine.mjs';
import { citation, draft } from './test-helpers.mjs';

const base = {
  topic: 'alevel-fm-core-d1',
  difficulty: 2,
  marks: 1,
  source_ref: 'DfE D1',
  checked_by: ['maths-engine'],
  citations: [citation()],
  verification: draft(),
};
const CUBIC = 'x^3 - 2x^2 + 5x - 7';
const sumOfSquares = {
  ...base,
  id: 'fm-r-1',
  type: 'numeric',
  prompt: 'The roots of x³ − 2x² + 5x − 7 = 0 are α, β and γ. Find the value of α² + β² + γ².',
  answer: { value: '-6' },
  verify: { expression: `roots(${CUBIC}, x, alpha^2 + beta^2 + gamma^2)`, domain: 'roots' },
};
const newEquation = {
  ...base,
  id: 'fm-r-2',
  type: 'worked_maths',
  prompt: 'Find the cubic equation in w whose roots are 2α, 2β and 2γ.',
  answer: { expression: 'w^3 - 4w^2 + 20w - 56 = 0' },
  verify: {
    method: 'expression',
    expression: `transformed(${CUBIC}, x, 2x, w) = 0`,
    domain: 'roots',
  },
  steps: ['(w/2)^3 - 2(w/2)^2 + 5(w/2) - 7 = 0', 'w^3 - 4w^2 + 20w - 56 = 0'],
};
const inLetters = {
  ...base,
  id: 'fm-r-3',
  type: 'worked_maths',
  prompt: 'The roots of x² + px + q = 0 are α and β. Find α² + β² in terms of p and q.',
  answer: { expression: 'p^2 - 2q' },
  verify: {
    method: 'expression',
    expression: 'roots(x^2 + p x + q, x, alpha^2 + beta^2)',
    domain: 'roots',
  },
};

const errorsFor = (item) => {
  const { item: validate } = createValidators();
  return validate(item) ? [] : validate.errors;
};

test('roots items are sent to the engine as roots kinds, with steps as roots working', () => {
  assert.deepEqual(mathsChecks([sumOfSquares, newEquation, inLetters]), [
    {
      id: 'fm-r-1',
      kind: 'roots_value',
      expression: `roots(${CUBIC}, x, alpha^2 + beta^2 + gamma^2)`,
      answer: '-6',
    },
    {
      id: 'fm-r-2',
      kind: 'roots_expression',
      expression: `transformed(${CUBIC}, x, 2x, w) = 0`,
      answer: 'w^3 - 4w^2 + 20w - 56 = 0',
    },
    {
      id: 'fm-r-2#steps',
      kind: 'working',
      lines: newEquation.steps,
      expected: { domain: 'roots', expression: `transformed(${CUBIC}, x, 2x, w) = 0` },
    },
    {
      id: 'fm-r-3',
      kind: 'roots_expression',
      expression: 'roots(x^2 + p x + q, x, alpha^2 + beta^2)',
      answer: 'p^2 - 2q',
    },
  ]);
});

test('the schema accepts the roots opt-in on numeric and worked expression items', () => {
  for (const item of [sumOfSquares, newEquation, inLetters])
    assert.deepEqual(errorsFor(item), [], item.id);
});

test('the schema refuses a form, or the solve method, with the roots opt-in', () => {
  const withForm = { ...inLetters, verify: { ...inLetters.verify, form: 'factorised' } };
  assert.notDeepEqual(errorsFor(withForm), []);
  const solve = {
    ...inLetters,
    answer: { solutions: ['1'] },
    verify: { method: 'solve', equation: 'x = 1', domain: 'roots' },
  };
  assert.notDeepEqual(errorsFor(solve), []);
});

test('the Python engine confirms right roots answers and rejects wrong ones', async () => {
  const check = createPythonChecker({ python: process.env.MATHS_PYTHON ?? 'python3' });
  const wrong = { ...sumOfSquares, id: 'fm-r-4', answer: { value: '6' } };
  const multiple = {
    ...newEquation,
    id: 'fm-r-5',
    answer: { expression: '2w^3 + 40w = 8w^2 + 112' },
    steps: undefined,
  };
  const wrongEquation = {
    ...newEquation,
    id: 'fm-r-6',
    answer: { expression: 'w^3 - 4w^2 + 20w + 56 = 0' },
    steps: ['(w/2)^3 - 2(w/2)^2 + 5(w/2) - 7 = 0', 'w^3 - 4w^2 + 20w + 56 = 0'],
  };
  const repeats = {
    ...inLetters,
    id: 'fm-r-7',
    answer: { expression: 'roots(x^2 + p x + q, x, alpha^2 + beta^2)' },
  };
  const results = await check(
    mathsChecks([sumOfSquares, newEquation, inLetters, wrong, multiple, wrongEquation, repeats]),
  );
  assert.deepEqual(
    results.map((r) => [r.id, r.ok]),
    [
      ['fm-r-1', true],
      ['fm-r-2', true],
      ['fm-r-2#steps', true],
      ['fm-r-3', true],
      ['fm-r-4', false],
      ['fm-r-5', true],
      ['fm-r-6', false],
      ['fm-r-6#steps', false],
      ['fm-r-7', false],
    ],
  );
});
