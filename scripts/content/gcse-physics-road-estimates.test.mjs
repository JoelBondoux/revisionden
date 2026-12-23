// GCSE Physics understanding questions written by hand (S8): physics road estimates.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-3-4-5': 3,
  'gcse-physics-3-4-6': 3,
  'gcse-physics-3-4-7': 3,
  'gcse-physics-3-4-8': 3,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics road estimates set has twelve draft questions, every quote found and every sum checked', () => {
  const counts = {};
  for (const i of setItems()) {
    counts[i.topic] = (counts[i.topic] ?? 0) + 1;
    const passed = (name) =>
      i.verification.checks.some((c) => c.name === name && c.result === 'pass');
    assert.equal(i.verification.status, 'draft', i.id);
    assert.ok(passed('quote-check'), `${i.id}: quote-check`);
    if (i.type === 'numeric') assert.ok(passed('maths-engine'), `${i.id}: maths-engine`);
    assert.ok(i.hint && i.explanation && i.learning_point, i.id);
  }
  assert.deepEqual(counts, COUNTS);
});

test('multiple choice in the physics road estimates set does not give the answer away', () => {
  const items = setItems();
  const choice = items.filter((i) => i.type === 'multiple_choice');
  assert.ok(choice.length > 0 && choice.length <= items.length / 2, 'at most half');
  const positions = [0, 0, 0, 0];
  for (const i of choice) {
    assert.equal(i.options.length, 4, i.id);
    assert.equal(i.marks, 1, `${i.id}: multiple choice is worth 1 mark`);
    positions[i.answer.option] += 1;
    const right = i.options[i.answer.option].length;
    const wrong = i.options.filter((_, n) => n !== i.answer.option).map((o) => o.length);
    assert.ok(right <= Math.max(...wrong) + 8, `${i.id}: the right option stands out as longest`);
    assert.ok(right >= Math.min(...wrong) - 8, `${i.id}: the right option stands out as shortest`);
  }
  assert.ok(
    Math.max(...positions) <= Math.ceil(choice.length / 4),
    `answer positions ${positions}`,
  );
});

// A student may use another correct method, so the mark scheme names it.
const OTHER_METHODS = [
  ['gcse-physics-3-4-5-0102', 'M1 for 30² ÷ (2 × 7.5) (or 0.5 × 30 × 4)'],
  ['gcse-physics-3-4-6-0101', 'M1 for 60 ÷ 10 (or 3.7 ÷ 10)'],
  ['gcse-physics-3-4-6-0101', 'M1 for 6 × 3.7 (or 60 × 0.37)'],
  ['gcse-physics-3-4-6-0103', 'M1 for 24 ÷ 8 (or 36 ÷ 24)'],
  ['gcse-physics-3-4-6-0103', 'M1 for 36 ÷ 3 (or 8 × 1.5)'],
  ['gcse-physics-3-4-7-0102', 'M1 for 1500 × 12 ÷ 8 (or 2250 ÷ 1500)'],
  ['gcse-physics-3-4-7-0102', 'M1 for 2250 ÷ 2250 (or 8 × 1.5)'],
  ['gcse-physics-3-4-7-0103', 'M1 for 6 ÷ 2 = 3 times as great (or 3000 × 6)'],
  ['gcse-physics-3-4-8-0102', 'M1 for 15² ÷ (2 × 0.75) (or 0.5 × 60 × 15²)'],
  ['gcse-physics-3-4-8-0102', 'A1 for 150 (or 6750)'],
  ['gcse-physics-3-4-8-0102', 'M1 for 60 × 150 (or 6750 ÷ 0.75)'],
  ['gcse-physics-3-4-8-0103', 'M1 for 40 000 ÷ 1000 (or 40 000 × 0.15)'],
  ['gcse-physics-3-4-8-0103', 'M1 for 40 × 0.15 (or 6000 ÷ 1000)'],
];

test('the mark schemes allow the other valid method', () => {
  for (const [id, line] of OTHER_METHODS) {
    const { mark_scheme: scheme } = setItems().find((i) => i.id === id);
    assert.ok(scheme.includes(line), `${id}: ${line}`);
  }
});
