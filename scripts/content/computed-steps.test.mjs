// Codex on train #923 (thread 4924689514): the schema refuses model steps on the computed
// methods whose steps would reach the engine with no expected answer (which it refuses: "could
// not check: 'expected'"), but the typed vector line and plane (F47) were missing from that list.
// A guard keeps every such method on it. Made-up items.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createValidators } from './schemas.mjs';
import { readFileSync } from 'node:fs';
import {
  ENGINE_COMPUTED_METHODS,
  ENGINE_SOLUTION_METHODS,
} from '../../packages/core/src/live-expected.ts';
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
const line = {
  ...base,
  id: 'cs-l-1',
  type: 'worked_maths',
  prompt: 'Find a vector equation of the line.',
  answer: { expression: 'r = [[1], [2], [3]] + t*[[2], [0], [-1]]' },
  verify: {
    method: 'line_equation',
    line: 'a + t*(b - a)',
    where: { a: '[[1], [2], [3]]', b: '[[3], [2], [2]]' },
  },
};

const errorsFor = (item) => {
  const { item: validate } = createValidators();
  return validate(item) ? [] : validate.errors;
};

test('every computed method that is not a solutions method refuses model steps', () => {
  // Their steps would reach the engine with no expected answer, which it refuses. A solutions
  // method sends its solutions as the steps' expected answer, so it may keep steps.
  const schema = JSON.parse(readFileSync('content/schemas/item.schema.json', 'utf8'));
  const worked = schema.$defs.worked_maths;
  const noSteps = new Set(
    worked.allOf.find((rule) => rule.then?.not?.required?.includes('steps')).if.properties.verify
      .properties.method.enum,
  );
  const methods = worked.properties.verify.oneOf
    .map((variant) => variant.properties?.method?.const)
    .filter(Boolean);
  const missing = methods.filter(
    (m) =>
      ENGINE_COMPUTED_METHODS.includes(m) &&
      !ENGINE_SOLUTION_METHODS.includes(m) &&
      !noSteps.has(m),
  );
  assert.deepEqual(missing, []);
});

test('the schema refuses model steps on a typed vector line or plane', () => {
  assert.deepEqual(errorsFor(line), [], 'without steps the line item is valid');
  assert.notDeepEqual(
    errorsFor({
      ...line,
      steps: ['r = a + t*(b - a)', 'r = [[1], [2], [3]] + t*[[2], [0], [-1]]'],
    }),
    [],
  );
  const plane = {
    ...line,
    id: 'cs-p-1',
    answer: { expression: '2x + 3y - z = 5' },
    verify: { method: 'plane_equation', plane: '2x + 3y - z = 5' },
  };
  assert.deepEqual(errorsFor(plane), []);
  assert.notDeepEqual(
    errorsFor({ ...plane, steps: ['2(x - 1) + 3(y - 1) - z = 0', '2x + 3y - z = 5'] }),
    [],
  );
});
