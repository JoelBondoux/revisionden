// GCSE Physics understanding questions written by hand (S8): physics energy transfers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-1-2-1': 3,
  'gcse-physics-1-2-2': 3,
  'gcse-physics-1-2-3': 6,
  'gcse-physics-1-2-4': 3,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics energy transfers set has fifteen draft questions, every quote found and every sum checked', () => {
  const counts = {};
  for (const i of setItems()) {
    counts[i.topic] = (counts[i.topic] ?? 0) + 1;
    const passed = (name) =>
      i.verification.checks.some((c) => c.name === name && c.result === 'pass');
    assert.equal(i.verification.status, 'draft', i.id);
    if (i.type === 'multiple_choice') assert.equal(i.marks, 1, i.id);
    assert.ok(passed('quote-check'), `${i.id}: quote-check`);
    assert.ok(passed('human-approval'), `${i.id}: human-approval`);
    if (i.type === 'numeric') assert.ok(passed('maths-engine'), `${i.id}: maths-engine`);
    assert.ok(i.hint && i.explanation && i.learning_point, i.id);
  }
  assert.deepEqual(counts, COUNTS);
});

test('multiple choice in the physics energy transfers set does not give the answer away', () => {
  const items = setItems();
  const choice = items.filter((i) => i.type === 'multiple_choice');
  assert.ok(choice.length > 0 && choice.length <= items.length / 2, 'at most half');
  const positions = [0, 0, 0, 0];
  for (const i of choice) {
    assert.equal(i.options.length, 4, i.id);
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

test('the insulation questions keep to what the source says: insulation and heat loss', () => {
  const items = setItems().filter((i) =>
    i.citations.some((c) => c.url.endsWith('/iwi-guidance.pdf')),
  );
  assert.equal(items.length, 3);
  for (const i of items) {
    assert.match(i.prompt, /insulation/i, i.id);
    assert.doesNotMatch(JSON.stringify([i.prompt, i.options, i.explanation]), /cooling/, i.id);
    assert.ok(
      i.citations.some((c) => c.quote === 'leading to locally increased heat loss'),
      i.id,
    );
  }
});

test('the dissipation question gives enough letters to rule out "degraded"', () => {
  const item = setItems().find((i) => i.id === 'gcse-physics-1-2-2-0102');
  assert.match(item.prompt, /beginning with "diss"/);
  assert.ok(!item.answer.accepted.includes('degraded'));
});

test('the mark schemes allow the other valid method', () => {
  const scheme = (id) => setItems().find((i) => i.id === id).mark_scheme;
  assert.ok(scheme('gcse-physics-1-2-4-0103').includes('M1 for 36 − 8 (or 48 − 20)'));
  assert.ok(scheme('gcse-physics-1-2-3-0105').includes('M1 for 45 − 18 (or 45 × 50 and 18 × 50)'));
});

test('the wording the owner asked for on 2026-12-23 is in place', () => {
  const item = (id) => setItems().find((i) => i.id === `gcse-physics-${id}`);
  const starts = {
    '1-2-1-0101':
      'A hot metal spoon is dropped into cold water in a sealed container. No energy enters or leaves the container, and neither the container nor any air inside takes in energy.',
    '1-2-3-0102': 'A wall of a heated house is covered with one kind of insulation.',
    '1-2-3-0103':
      'Two insulation boards of equal thickness are fitted side by side on the wall of a heated house.',
  };
  for (const [id, start] of Object.entries(starts))
    assert.ok(item(id).prompt.startsWith(`${start} `), id);
  assert.equal(item('1-2-3-0106').options[3], 'Filling the gaps with metal strips');
  const lamp = item('1-2-4-0103');
  assert.match(lamp.prompt, /its efficiency is 0\.60\./);
  assert.match(lamp.explanation, /12 ÷ 0\.60 = 20 J/);
  assert.ok(lamp.mark_scheme.includes('M1 for 12 ÷ 0.60'));
});

// Marks for every question, with the right option or the number. A changed key must fail here.
const KEYS = {
  'gcse-physics-1-2-1-0101': [
    1,
    "It increases by exactly the same amount as the spoon's energy decreases.",
  ],
  'gcse-physics-1-2-1-0102': [1],
  'gcse-physics-1-2-1-0103': [
    1,
    'The tea is not a closed system: it transfers energy to its surroundings.',
  ],
  'gcse-physics-1-2-2-0101': [1, 'It has been dissipated, so it is stored in less useful ways.'],
  'gcse-physics-1-2-2-0102': [1],
  'gcse-physics-1-2-2-0103': [2, '260'],
  'gcse-physics-1-2-3-0101': [1, 'It reduces the unwanted energy transfer as the chain moves.'],
  'gcse-physics-1-2-3-0102': [
    1,
    'Heat loss is greater at the patch than through the insulation around it.',
  ],
  'gcse-physics-1-2-3-0103': [1],
  'gcse-physics-1-2-3-0104': [1],
  'gcse-physics-1-2-3-0105': [2, '1350'],
  'gcse-physics-1-2-3-0106': [1, 'Filling the gaps with the same insulation as the boards'],
  'gcse-physics-1-2-4-0101': [3, '0.75'],
  'gcse-physics-1-2-4-0102': [1, 'Wasting less energy while the useful output stays the same'],
  'gcse-physics-1-2-4-0103': [4, '28'],
};

test('every energy transfers question keeps its marks and its right answer', () => {
  const found = Object.fromEntries(
    setItems().map((i) => {
      const key = i.type === 'multiple_choice' ? i.options[i.answer.option] : i.answer.value;
      return [i.id, key === undefined ? [i.marks] : [i.marks, key]];
    }),
  );
  assert.deepEqual(found, KEYS);
});

test('the lubrication questions say what rests on the meaning of the word', () => {
  for (const id of ['gcse-physics-1-2-3-0101', 'gcse-physics-1-2-3-0104']) {
    const { notes } = setItems()
      .find((i) => i.id === id)
      .verification.checks.find((c) => c.name === 'grounded-writing');
    assert.doesNotMatch(notes, /Every fact/, id);
    assert.match(notes, /ordinary meaning of the word/, id);
  }
});

test('the metal strips question cites the source on higher thermal conductivity', () => {
  const item = setItems().find((i) => i.id === 'gcse-physics-1-2-3-0106');
  assert.ok(
    item.citations.some(
      (c) => c.quote === 'has higher thermal conductivity than the adjacent insulation',
    ),
  );
});
