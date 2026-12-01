// Series mode (workstream S7): an item opts in with verify.domain: "series". Only then does the
// maths engine read sum(term, index, from, to), maclaurin(f, x, n) and factorial(n); every other
// item is sent as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mathsChecks } from './validate.mjs';
import { createValidators } from './schemas.mjs';
import { createPythonChecker } from './maths-engine.mjs';
import { citation, draft } from './test-helpers.mjs';

const base = {
  topic: 'alevel-fm-core-d3',
  difficulty: 2,
  marks: 1,
  source_ref: 'DfE D3',
  checked_by: ['maths-engine'],
  citations: [citation()],
  verification: draft(),
};
const total = {
  ...base,
  id: 'fm-s-1',
  type: 'numeric',
  prompt: 'Find the sum of the squares of the whole numbers from 1 to 20.',
  answer: { value: '2870' },
  verify: { expression: 'sum(r^2, r, 1, 20)', domain: 'series' },
};
const formula = {
  ...base,
  id: 'fm-s-2',
  type: 'worked_maths',
  prompt: 'Find the sum of r(r + 1) from r = 1 to n. Give your answer in factorised form.',
  answer: { expression: 'n(n + 1)(n + 2)/3' },
  verify: {
    method: 'expression',
    expression: 'sum(r(r + 1), r, 1, n)',
    domain: 'series',
    form: 'factorised',
  },
  steps: ['n(n + 1)(2n + 1)/6 + n(n + 1)/2', 'n(n + 1)(2n + 4)/6', 'n(n + 1)(n + 2)/3'],
};
const fractions = {
  ...base,
  id: 'fm-s-3',
  type: 'worked_maths',
  prompt: 'Express 1/(r(r + 1)) in partial fractions.',
  answer: { expression: '1/r - 1/(r + 1)' },
  verify: {
    method: 'expression',
    expression: '1/(r(r + 1))',
    domain: 'series',
    form: 'partial_fractions',
  },
};
const maclaurin = {
  ...base,
  id: 'fm-s-4',
  type: 'worked_maths',
  prompt: 'Find the Maclaurin series of e^(2x) up to and including the term in x^3.',
  answer: { expression: '1 + 2x + 2x^2 + 4x^3/3' },
  verify: { method: 'expression', expression: 'maclaurin(exp(2x), x, 3)', domain: 'series' },
};

const errorsFor = (item) => {
  const { item: validate } = createValidators();
  return validate(item) ? [] : validate.errors;
};

test('series items are sent to the engine as series kinds, with steps as series working', () => {
  assert.deepEqual(mathsChecks([total, formula, fractions, maclaurin]), [
    { id: 'fm-s-1', kind: 'series_value', expression: 'sum(r^2, r, 1, 20)', answer: '2870' },
    {
      id: 'fm-s-2',
      kind: 'series_expression',
      expression: 'sum(r(r + 1), r, 1, n)',
      answer: 'n(n + 1)(n + 2)/3',
      form: 'factorised',
    },
    {
      id: 'fm-s-2#steps',
      kind: 'working',
      lines: formula.steps,
      expected: { domain: 'series', expression: 'sum(r(r + 1), r, 1, n)', form: 'factorised' },
    },
    {
      id: 'fm-s-3',
      kind: 'series_expression',
      expression: '1/(r(r + 1))',
      answer: '1/r - 1/(r + 1)',
      form: 'partial_fractions',
    },
    {
      id: 'fm-s-4',
      kind: 'series_expression',
      expression: 'maclaurin(exp(2x), x, 3)',
      answer: '1 + 2x + 2x^2 + 4x^3/3',
    },
  ]);
});

test('a rounded series value carries its accuracy to the engine', () => {
  const rounded = {
    ...total,
    id: 'fm-s-5',
    prompt: 'Find the sum of 1/r from r = 1 to 4, correct to 2 decimal places.',
    answer: { value: '2.08', decimal_places: 2 },
    verify: { expression: 'sum(1/r, r, 1, 4)', domain: 'series' },
  };
  assert.deepEqual(mathsChecks([rounded]), [
    {
      id: 'fm-s-5',
      kind: 'series_value',
      expression: 'sum(1/r, r, 1, 4)',
      answer: '2.08',
      decimal_places: 2,
    },
  ]);
});

test('the schema accepts the series opt-in and its three forms', () => {
  for (const item of [total, formula, fractions, maclaurin])
    assert.deepEqual(errorsFor(item), [], item.id);
  const expanded = { ...formula, verify: { ...formula.verify, form: 'expanded' } };
  assert.deepEqual(errorsFor(expanded), []);
});

test('the schema refuses other forms with the series opt-in, and partial fractions without it', () => {
  const complexForm = { ...formula, verify: { ...formula.verify, form: 'cartesian' } };
  assert.notDeepEqual(errorsFor(complexForm), []);
  const noDomain = { ...fractions, verify: { ...fractions.verify } };
  delete noDomain.verify.domain;
  assert.notDeepEqual(errorsFor(noDomain), []);
  const matrix = { ...fractions, verify: { ...fractions.verify, domain: 'matrix' } };
  assert.notDeepEqual(errorsFor(matrix), []);
  const solve = {
    ...formula,
    answer: { solutions: ['1'] },
    verify: { method: 'solve', equation: 'n = 1', domain: 'series' },
  };
  assert.notDeepEqual(errorsFor(solve), []);
});

test('the Python engine confirms right series answers and rejects wrong ones', async () => {
  const check = createPythonChecker({ python: process.env.MATHS_PYTHON ?? 'python3' });
  const wrong = { ...total, id: 'fm-s-6', answer: { value: '2871' } };
  const notFactorised = {
    ...formula,
    id: 'fm-s-7',
    answer: { expression: '(n^3 + 3n^2 + 2n)/3' },
    steps: undefined,
  };
  const notSplit = { ...fractions, id: 'fm-s-8', answer: { expression: '1/(r(r + 1))' } };
  const badSteps = { ...formula, id: 'fm-s-9', steps: ['n(n + 1)(2n + 1)/6', 'n(n + 1)(n + 2)/3'] };
  const repeats = {
    ...maclaurin,
    id: 'fm-s-10',
    answer: { expression: 'maclaurin(exp(2x), x, 3)' },
  };
  const results = await check(
    mathsChecks([
      total,
      formula,
      fractions,
      maclaurin,
      wrong,
      notFactorised,
      notSplit,
      badSteps,
      repeats,
    ]),
  );
  assert.deepEqual(
    results.map((r) => [r.id, r.ok]),
    [
      ['fm-s-1', true],
      ['fm-s-2', true],
      ['fm-s-2#steps', true],
      ['fm-s-3', true],
      ['fm-s-4', true],
      ['fm-s-6', false],
      ['fm-s-7', false],
      ['fm-s-8', false],
      ['fm-s-9', true],
      ['fm-s-9#steps', false],
      ['fm-s-10', false],
    ],
  );
});
