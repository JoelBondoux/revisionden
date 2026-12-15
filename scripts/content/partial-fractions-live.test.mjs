// F48: a partial-fractions item is marked live with the engine's partial_fractions form (S6
// #910), so the model answer is right and the fraction copied unchanged is not. Made-up item.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { liveAnswerChecks } from './validate.mjs';
import { createPythonChecker } from './maths-engine.mjs';

const item = {
  id: 'pf-live-1',
  type: 'worked_maths',
  answer: { expression: '2/(x - 1) + 3/(x + 2)' },
  verify: { method: 'partial_fractions', expression: '(5x + 1)/((x - 1)(x + 2))' },
};

test('the live check asks for partial-fraction form against the question’s fraction', () => {
  assert.deepEqual(liveAnswerChecks([item]), [
    {
      id: 'pf-live-1#live',
      kind: 'working',
      lines: ['2/(x - 1) + 3/(x + 2)'],
      live: { euler: true, real: true },
      expected: {
        expression: '(5x + 1)/((x - 1)(x + 2))',
        form: 'partial_fractions',
        euler: true,
        real: true,
      },
    },
  ]);
});

test('the engine marks the split answer right live and the unsplit fraction wrong', async () => {
  const check = createPythonChecker({ python: process.env.MATHS_PYTHON ?? 'python3' });
  const [live] = liveAnswerChecks([item]);
  const results = await check([
    live,
    { ...live, id: 'pf-live-1#unsplit', lines: ['(5x + 1)/((x - 1)(x + 2))'] },
    { ...live, id: 'pf-live-1#wrong', lines: ['3/(x - 1) + 2/(x + 2)'] },
  ]);
  assert.deepEqual(
    results.map((r) => [r.id, r.ok]),
    [
      ['pf-live-1#live', true],
      ['pf-live-1#unsplit', false],
      ['pf-live-1#wrong', false],
    ],
  );
});
