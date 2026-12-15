// F47: items wired to S6's vectors engine (#890). A matrix-mode item may name its vectors
// (verify.where), and a worked item may ask for a typed vector line (line_equation) or a plane
// (plane_equation). Made-up items.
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
  source_ref: 'Test reference',
  checked_by: ['maths-engine'],
  citations: [citation()],
  verification: draft(),
};
const where = { u: '[[1], [2], [2]]', v: '[[2], [-1], [2]]' };
const distance = {
  ...base,
  id: 'fm-v-1',
  type: 'numeric',
  prompt: 'Find |u - v|.',
  answer: { value: 'sqrt(10)' },
  verify: { expression: 'norm(u - v)', mode: 'matrix', where },
};
const difference = {
  ...base,
  id: 'fm-v-2',
  type: 'worked_maths',
  prompt: 'Find u - v.',
  answer: { expression: '[[-1], [3], [0]]' },
  verify: { method: 'expression', expression: 'u - v', mode: 'matrix', where },
  steps: ['[[1], [2], [2]] - [[2], [-1], [2]]', '[[-1], [3], [0]]'],
};
const line = {
  ...base,
  id: 'fm-v-3',
  type: 'worked_maths',
  prompt: 'Find a vector equation of the line through A and B.',
  answer: { expression: 'r = [[3], [2], [2]] + s*[[-4], [0], [2]]' },
  verify: {
    method: 'line_equation',
    line: 'a + t*(b - a)',
    where: { a: '[[1], [2], [3]]', b: '[[3], [2], [2]]' },
  },
};
const plane = {
  ...base,
  id: 'fm-v-4',
  type: 'worked_maths',
  prompt: 'Find an equation of the plane.',
  answer: { expression: '2x + 3y - z = 5' },
  verify: {
    method: 'plane_equation',
    normal: 'n',
    point: 'a',
    where: { n: '[[2], [3], [-1]]', a: '[[1], [1], [0]]' },
  },
};
const planeFromEquation = {
  ...base,
  id: 'fm-v-5',
  type: 'worked_maths',
  prompt: 'Write the plane another way.',
  answer: { expression: '4x + 6y = 2z + 10' },
  verify: { method: 'plane_equation', plane: '2x + 3y - z = 5' },
};

const errorsFor = (item) => {
  const { item: validate } = createValidators();
  return validate(item) ? [] : validate.errors;
};

test('named vectors go to the engine with the matrix value and its steps', () => {
  assert.deepEqual(mathsChecks([distance, difference]), [
    { id: 'fm-v-1', kind: 'matrix_value', expression: 'norm(u - v)', where, answer: 'sqrt(10)' },
    {
      id: 'fm-v-2',
      kind: 'matrix_value',
      expression: 'u - v',
      where,
      answer: '[[-1], [3], [0]]',
    },
    {
      id: 'fm-v-2#steps',
      kind: 'working',
      lines: difference.steps,
      expected: { mode: 'matrix', expression: 'u - v', where },
    },
  ]);
});

test('a typed line or plane goes to the engine under its own kind, with no live check', () => {
  assert.deepEqual(mathsChecks([line, plane, planeFromEquation]), [
    {
      id: 'fm-v-3',
      kind: 'line_equation',
      line: 'a + t*(b - a)',
      where: { a: '[[1], [2], [3]]', b: '[[3], [2], [2]]' },
      answer: 'r = [[3], [2], [2]] + s*[[-4], [0], [2]]',
    },
    {
      id: 'fm-v-4',
      kind: 'plane_equation',
      normal: 'n',
      point: 'a',
      where: { n: '[[2], [3], [-1]]', a: '[[1], [1], [0]]' },
      answer: '2x + 3y - z = 5',
    },
    { id: 'fm-v-5', kind: 'plane_equation', plane: '2x + 3y - z = 5', answer: '4x + 6y = 2z + 10' },
  ]);
  // The engine has no live route for these two kinds yet (S6 #890), so the app leaves a typed
  // answer unmarked and content checking sends no live check.
  assert.deepEqual(liveAnswerChecks([line, plane, planeFromEquation]), []);
});

test('live checks for matrix items send the mode, matching live marking', () => {
  assert.deepEqual(liveAnswerChecks([difference]), [
    {
      id: 'fm-v-2#live',
      kind: 'working',
      lines: ['[[-1], [3], [0]]'],
      live: { mode: 'matrix' },
      expected: { expression: '[[-1], [3], [0]]', mode: 'matrix' },
    },
  ]);
});

test('the schema accepts where with the matrix opt-in, and the line and plane methods', () => {
  for (const item of [distance, difference, line, plane, planeFromEquation])
    assert.deepEqual(errorsFor(item), [], item.id);
});

test('the schema refuses where without the matrix opt-in, and malformed lines and planes', () => {
  const noMode = { ...distance, verify: { expression: 'norm(u - v)', where } };
  const longName = { ...distance, verify: { ...distance.verify, where: { uv: '[[1]]' } } };
  const noLine = { ...line, verify: { method: 'line_equation' } };
  const twoLetters = { ...line, verify: { ...line.verify, parameter: 'st' } };
  const halfPlane = { ...plane, verify: { method: 'plane_equation', normal: 'n' } };
  const both = {
    ...planeFromEquation,
    verify: { ...planeFromEquation.verify, normal: 'n', point: 'a' },
  };
  for (const item of [noMode, longName, noLine, twoLetters, halfPlane, both])
    assert.notDeepEqual(errorsFor(item), [], JSON.stringify(item.verify));
});

test('the Python engine confirms right vector answers and rejects wrong ones', async () => {
  const check = createPythonChecker({ python: process.env.MATHS_PYTHON ?? 'python3' });
  const wrong = (item, answer) => ({ ...item, answer: { ...item.answer, ...answer } });
  const items = [distance, difference, line, plane, planeFromEquation];
  const results = await check(mathsChecks(items));
  assert.deepEqual(
    results.filter((r) => !r.ok),
    [],
  );
  const bad = await check(
    mathsChecks([
      wrong(distance, { value: '3' }),
      wrong(line, { expression: 'r = [[1], [2], [3]] + s*[[1], [0], [0]]' }),
      wrong(planeFromEquation, { expression: '2x + 3y + z = 5' }),
    ]),
  );
  assert.deepEqual(
    bad.map((r) => r.ok),
    [false, false, false],
  );
});
