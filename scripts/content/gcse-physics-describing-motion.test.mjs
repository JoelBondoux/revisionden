// GCSE Physics understanding questions written by hand (S8): physics describing motion.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-3-1-1': 3,
  'gcse-physics-3-1-2': 6,
  'gcse-physics-3-1-3': 3,
  'gcse-physics-3-1-4': 3,
  'gcse-physics-3-4-1': 3,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics describing motion set has eighteen draft questions, every quote found and every sum checked', () => {
  const counts = {};
  for (const i of setItems()) {
    counts[i.topic] = (counts[i.topic] ?? 0) + 1;
    const passed = (name) =>
      i.verification.checks.some((c) => c.name === name && c.result === 'pass');
    assert.equal(i.verification.status, 'draft', i.id);
    assert.ok(!passed('human-approval'), i.id);
    assert.ok(passed('quote-check'), `${i.id}: quote-check`);
    if (i.type === 'numeric') assert.ok(passed('maths-engine'), `${i.id}: maths-engine`);
    assert.ok(i.hint && i.explanation && i.learning_point, i.id);
  }
  assert.deepEqual(counts, COUNTS);
});

test('multiple choice in the physics describing motion set does not give the answer away', () => {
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
    Math.min(...positions) >= 1 && Math.max(...positions) <= 2,
    `answer positions ${positions}`,
  );
});

// The DfE document names the vector-scalar distinction but does not define it, so it is a
// definition (decision 0008) in the owner's exact words. Only the lead records the sign-off.
const DEFINITION = 'gcse-physics-result-scalars-and-vectors';

test("scalars and vectors are defined in the owner's exact words", () => {
  const { results } = content.standardResults.find((r) => r.data.subject === 'gcse-physics').data;
  const r = results.find((x) => x.id === DEFINITION);
  assert.ok(r, DEFINITION);
  assert.equal(
    r.statement,
    'A scalar quantity has magnitude (size) only. A vector quantity has both magnitude and direction. Distance and speed are scalars. Displacement and velocity are vectors.',
  );
  assert.equal(r.route, 'definition');
  assert.equal(r.needs_human_approval, true);
  assert.ok(r.verification.checks.some((c) => c.name === 'quote-check' && c.result === 'pass'));
  assert.match(r.citations[0].quote, /vector-scalar distinction/);
});

test('every question on scalars and vectors relies on that definition', () => {
  const items = setItems().filter((i) => i.topic === 'gcse-physics-3-1-1');
  assert.equal(items.length, 3);
  for (const i of items) assert.ok(i.relies_on?.includes(DEFINITION), i.id);
});
