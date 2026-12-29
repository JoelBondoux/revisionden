// Owner ruling 2026-12-29: a bearing is asked for and shown with three figures (035°). Typing 35 is
// still right, with a note. A bearing answer says so with answer.bearing. Made-up items.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadContent, validateContent } from './validate.mjs';
import { createValidators } from './schemas.mjs';
import { citation, draft } from './test-helpers.mjs';

const item = {
  id: 'bearing-v-1',
  topic: 'gcse-maths-h-g15',
  type: 'numeric',
  difficulty: 1,
  marks: 1,
  prompt:
    'The bearing of Q from P is 220°. Work out the bearing of P from Q. Give your answer as a three-figure bearing.',
  answer: { value: '40', unit: '°', bearing: true },
  verify: { expression: '220 - 180' },
  source_ref: 'Test reference',
  checked_by: ['maths-engine'],
  citations: [citation()],
  verification: draft(),
};
const withAnswer = (answer, prompt = item.prompt) => ({ ...item, prompt, answer });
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
  )
    .map((e) => e.message)
    .filter((m) => /bearing/.test(m));

test('the schema accepts answer.bearing, only as true', () => {
  const { item: validate } = createValidators();
  assert.ok(validate(item), JSON.stringify(validate.errors));
  assert.ok(!validate(withAnswer({ ...item.answer, bearing: false })));
});

test('a bearing is a whole number of degrees from 0 to 360', async () => {
  assert.deepEqual(await messages(item), []);
  for (const answer of [
    { value: '361', unit: '°', bearing: true },
    { value: '-40', unit: '°', bearing: true },
    { value: '040', unit: '°', bearing: true },
    { value: '40', unit: 'km', bearing: true },
    { value: '40', bearing: true },
  ]) {
    assert.equal((await messages(withAnswer(answer))).length, 1, JSON.stringify(answer));
  }
});

test('a question whose answer needs a leading zero asks for three figures', async () => {
  const plain = 'The bearing of Q from P is 220°. Work out the bearing of P from Q.';
  assert.match((await messages(withAnswer(item.answer, plain)))[0], /three figures/);
  const wide = { value: '250', unit: '°', bearing: true };
  assert.deepEqual(await messages(withAnswer(wide, plain)), []);
});

test('a question that asks for a bearing says so in its answer', async () => {
  const plain = { value: '250', unit: '°' };
  for (const prompt of [
    'Work out the bearing of P from Q.',
    'A ship sails due west. What is its bearing?',
  ]) {
    assert.match((await messages(withAnswer(plain, prompt)))[0], /set answer\.bearing/, prompt);
  }
  const length = 'A ship sails 7 km on a bearing of 050°. Work out how far north it is.';
  assert.deepEqual(await messages(withAnswer({ value: '4.5', unit: 'km' }, length)), []);
});

test('the bearings questions in the bank ask for and store bearings this way', async () => {
  const { items } = await loadContent(new URL('../../content/', import.meta.url).pathname);
  const back = items.map((i) => i.data).find((i) => i.id === 'gcse-maths-h-g15-0102');
  assert.equal(back.answer.bearing, true);
  assert.match(back.prompt, /three-figure bearing/);
});
