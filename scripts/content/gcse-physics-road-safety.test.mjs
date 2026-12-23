// GCSE Physics understanding questions written by hand (S8): physics road safety.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-3-3-1': 3,
  'gcse-physics-3-3-2': 3,
  'gcse-physics-3-3-3': 6,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics road safety set has twelve draft questions, every quote found and every sum checked', () => {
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

test('multiple choice in the physics road safety set does not give the answer away', () => {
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
  ['gcse-physics-3-3-1-0101', 'M1 for 0.2 = 0.5 × 10 × t² (or t² = 2 × 0.2 ÷ 10)'],
  ['gcse-physics-3-3-1-0101', 'M1 for 0.2 ÷ 5 (or 0.4 ÷ 10)'],
  ['gcse-physics-3-3-3-0102', 'M1 for 14 ÷ 0.1 (or 5 × 14)'],
  ['gcse-physics-3-3-3-0102', 'A1 for 140 (or 70)'],
  ['gcse-physics-3-3-3-0103', 'M1 for 16 ÷ 0.08 (or 16 ÷ 8)'],
  ['gcse-physics-3-3-3-0103', 'A1 for 200 (or 2)'],
  ['gcse-physics-3-3-3-0105', 'M1 for 0.5 × 1200 × 20² (or 20² ÷ (2 × 40))'],
  ['gcse-physics-3-3-3-0105', 'A1 for 240 000 (or 5)'],
  ['gcse-physics-3-3-3-0105', 'M1 for 240 000 ÷ 40 (or 1200 × 5)'],
  ['gcse-physics-3-3-3-0106', 'M1 for 7000 ÷ 70 (or 70 × 25)'],
  ['gcse-physics-3-3-3-0106', 'A1 for 100 (or 1750)'],
  ['gcse-physics-3-3-3-0106', 'M1 for 25 ÷ 100 (or 1750 ÷ 7000)'],
];

test('the mark schemes allow the other valid method', () => {
  for (const [id, line] of OTHER_METHODS) {
    const { mark_scheme: scheme } = setItems().find((i) => i.id === id);
    assert.ok(scheme.includes(line), `${id}: ${line}`);
  }
});
