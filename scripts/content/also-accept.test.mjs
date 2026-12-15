// F53 (owner ruling via the lead): a numeric answer may list other values also marked right, each
// with a short note ("the deceleration" stored as 4: −4 is also right). For now each listed value
// must be exactly the negative of the stored value. Made-up items.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateContent } from './validate.mjs';
import { createValidators } from './schemas.mjs';
import { citation, draft } from './test-helpers.mjs';

const note = 'A deceleration is usually given as a positive size.';
const item = {
  id: 'f53-v-1',
  topic: 'gcse-physics-3-4-4',
  type: 'numeric',
  difficulty: 2,
  marks: 1,
  prompt: 'A car slows from 20 m/s to 0 in 5 s. Calculate the deceleration.',
  answer: { value: '4', unit: 'm/s²', also_accept: [{ value: '-4', note }] },
  verify: { expression: '(20 - 0)/5' },
  source_ref: 'Test reference',
  checked_by: ['maths-engine'],
  citations: [citation()],
  verification: draft(),
};
const withAlso = (also_accept) => ({ ...item, answer: { ...item.answer, also_accept } });

const schemaErrors = (data) => {
  const { item: validate } = createValidators();
  return validate(data) ? [] : validate.errors;
};
const messages = async (data) =>
  (
    await validateContent(
      {
        subjects: [],
        topicTrees: [],
        items: [{ file: 'f.json', data }],
        markSchemes: [],
        diagrams: [],
      },
      { checkMaths: null },
    )
  ).map((e) => e.message);

test('the schema accepts also_accept with a value and a note', () => {
  assert.deepEqual(schemaErrors(item), []);
});

test('the schema refuses an empty list, a missing note and unknown fields', () => {
  for (const also of [[], [{ value: '-4' }], [{ value: '-4', note, score: 0.5 }]]) {
    assert.notDeepEqual(schemaErrors(withAlso(also)), [], JSON.stringify(also));
  }
});

test('the validator allows only the negative of the stored value, for now', async () => {
  assert.ok(!(await messages(item)).some((m) => /also_accept/.test(m)));
  for (const value of ['4', '-40', '0', '-4.0', '−4x']) {
    const found = await messages(withAlso([{ value, note }]));
    assert.ok(
      found.some((m) => /also_accept/.test(m)),
      `${value}: ${found.join(' | ')}`,
    );
  }
  const negative = {
    ...item,
    verify: { expression: '0 - 3' },
    answer: { value: '-3', also_accept: [{ value: '3', note }] },
  };
  assert.ok(!(await messages(negative)).some((m) => /also_accept/.test(m)));
});
