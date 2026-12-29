// GCSE Physics understanding questions written by hand (S8): electromagnetic waves.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-5-1-2': 4,
  'gcse-physics-5-1-3': 4,
  'gcse-physics-5-2-2': 3,
  'gcse-physics-5-2-4': 3,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics electromagnetic waves set has fourteen draft questions, each with a hint and explanation', () => {
  const counts = {};
  for (const i of setItems()) {
    counts[i.topic] = (counts[i.topic] ?? 0) + 1;
    assert.equal(i.verification.status, 'draft', i.id);
    assert.ok(
      i.verification.checks.some((c) => c.name === 'human-approval' && c.result === 'pass'),
      `${i.id}: human-approval`,
    );
    if (i.type === 'numeric')
      assert.ok(
        i.verification.checks.some((c) => c.name === 'maths-engine' && c.result === 'pass'),
        `${i.id}: maths-engine`,
      );
    assert.ok(i.hint && i.explanation && i.learning_point, i.id);
  }
  assert.deepEqual(counts, COUNTS);
});

// Each quote must be word for word one already found in the DfE document: the topic's own line in
// the topic tree, or the quote of an approved equation.
test('every quote in the physics electromagnetic waves set is one already checked in the DfE document', () => {
  const checked = new Set();
  const collect = (node) => {
    if (Array.isArray(node)) node.forEach(collect);
    else if (node && typeof node === 'object') {
      if (node.quote)
        checked.add(JSON.stringify([node.url, node.sha256, node.location, node.quote]));
      Object.values(node).forEach(collect);
    }
  };
  collect(content.topicTrees.filter((t) => t.data.id === 'gcse-physics-aqa'));
  collect(content.standardResults.filter((r) => r.data.subject === 'gcse-physics'));
  assert.ok(checked.size > 0);
  for (const i of setItems())
    for (const c of i.citations)
      assert.ok(
        checked.has(JSON.stringify([c.url, c.sha256, c.location, c.quote])),
        `${i.id}: ${c.quote}`,
      );
});

test('multiple choice in the physics electromagnetic waves set does not give the answer away', () => {
  const items = setItems();
  const choice = items.filter((i) => i.type === 'multiple_choice');
  assert.ok(choice.length > 0 && choice.length <= items.length / 2, 'at most half');
  const positions = [0, 0, 0, 0];
  let longest = 0;
  for (const i of choice) {
    assert.equal(i.options.length, 4, i.id);
    assert.equal(i.marks, 1, `${i.id}: multiple choice is worth 1 mark`);
    positions[i.answer.option] += 1;
    const right = i.options[i.answer.option].length;
    const wrong = i.options.filter((_, n) => n !== i.answer.option).map((o) => o.length);
    assert.ok(right <= Math.max(...wrong) + 8, `${i.id}: the right option stands out as longest`);
    assert.ok(right >= Math.min(...wrong) - 8, `${i.id}: the right option stands out as shortest`);
    if (right > Math.max(...wrong)) longest += 1;
  }
  assert.ok(longest <= choice.length / 4, `the right option is the longest in ${longest}`);
  assert.ok(
    Math.min(...positions) >= 1 && Math.max(...positions) <= 2,
    `answer positions ${positions}`,
  );
});

test('no two physics electromagnetic waves questions open the same way', () => {
  const openings = setItems().map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, openings.length, openings.join('\n'));
});

// Warming and burns can also come from the other groups, so a question on hazards must point to
// one answer by wavelength or frequency, never by asking only which group is harmful.
test('every hazard question can be settled by wavelength or frequency', () => {
  const items = setItems().filter((i) => i.topic === 'gcse-physics-5-2-4');
  assert.equal(items.length, 3);
  for (const i of items) assert.match(i.prompt, /wavelength|frequenc/, i.id);
});

// Marks for every question, with the right option, word or number. A changed key must fail here.
const KEYS = {
  'gcse-physics-5-1-2-0101': [1, 'Both reach Earth at the same time.'],
  'gcse-physics-5-1-2-0102': [1, 'transverse'],
  'gcse-physics-5-1-2-0103': [2, '1500000'],
  'gcse-physics-5-1-2-0104': [1, 'The Sun is the source and the stone is the absorber.'],
  'gcse-physics-5-1-3-0101': [1, 'infra-red'],
  'gcse-physics-5-1-3-0102': [1, 'Ultra-violet'],
  'gcse-physics-5-1-3-0103': [1, 'red'],
  'gcse-physics-5-1-3-0104': [1, 'R'],
  'gcse-physics-5-2-2-0101': [1, 'oscillations'],
  'gcse-physics-5-2-2-0102': [1, 'Oscillations, then radio waves, then oscillations'],
  'gcse-physics-5-2-2-0103': [2, '200'],
  'gcse-physics-5-2-4-0101': [1, 'Ultra-violet, X-rays and gamma-rays'],
  'gcse-physics-5-2-4-0102': [1, 'X-rays'],
  'gcse-physics-5-2-4-0103': [1, 'ultra-violet'],
};

test('every physics electromagnetic waves question keeps its marks and its right answer', () => {
  const found = Object.fromEntries(
    setItems().map((i) => {
      const { option, value, accepted } = i.answer;
      return [i.id, [i.marks, option === undefined ? (value ?? accepted[0]) : i.options[option]]];
    }),
  );
  assert.deepEqual(found, KEYS);
});

const numbers = (text) =>
  [...text.matchAll(/\d+(?: \d{3}(?!\d))*(?:\.\d+)?/g)].map((m) =>
    Number(m[0].replaceAll(' ', '')),
  );

test('the figures in each physics electromagnetic waves question give its answer', () => {
  const find = (id) => setItems().find((i) => i.id === id);
  const pulse = find('gcse-physics-5-1-2-0103');
  const [t1, d1, t2] = numbers(pulse.prompt);
  assert.equal((d1 / t1) * t2, Number(pulse.answer.value));

  const aerial = find('gcse-physics-5-2-2-0103');
  const [f, v] = numbers(aerial.prompt);
  assert.equal(v / f, Number(aerial.answer.value));

  // Microwave, visible, X-ray is the order of rising frequency, so visible light is the middle one.
  const three = find('gcse-physics-5-1-3-0104');
  const digits = '⁰¹²³⁴⁵⁶⁷⁸⁹';
  const waves = [...three.prompt.matchAll(/([PQR]) is (\d) × 10([⁰¹²³⁴⁵⁶⁷⁸⁹]+) Hz/g)].map(
    ([, name, n, power]) => [
      name,
      n * 10 ** Number([...power].map((c) => digits.indexOf(c)).join('')),
    ],
  );
  assert.equal(waves.length, 3);
  assert.equal(waves.sort((a, b) => a[1] - b[1])[1][0], three.answer.accepted[0]);
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-physics-5-1-2-0101': '2eb091978240',
  'gcse-physics-5-1-2-0102': '453147971c57',
  'gcse-physics-5-1-2-0103': '51c979e9d457',
  'gcse-physics-5-1-2-0104': '051084cca843',
  'gcse-physics-5-1-3-0101': '4048bfe206f8',
  'gcse-physics-5-1-3-0102': 'f7300a27f1a1',
  'gcse-physics-5-1-3-0103': 'f6bcc529d156',
  'gcse-physics-5-1-3-0104': '03e4e17babfb',
  'gcse-physics-5-2-2-0101': 'a7874e5fdf21',
  'gcse-physics-5-2-2-0102': '4d9e12102935',
  'gcse-physics-5-2-2-0103': 'b21313350a62',
  'gcse-physics-5-2-4-0101': 'dcc3533d4fca',
  'gcse-physics-5-2-4-0102': '6ab846f1ac0e',
  'gcse-physics-5-2-4-0103': 'f763b85e80ee',
};

test('every physics electromagnetic waves question keeps its agreed wording and mark scheme', () => {
  assert.deepEqual(Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)])), WORDING);
});

test('the physics electromagnetic waves mark schemes add up, and every sum written out is right', () => {
  let sums = 0;
  for (const i of setItems()) {
    if (i.mark_scheme) assert.equal(schemeMarks(i.mark_scheme), i.marks, i.id);
    for (const { sum, right } of [i.explanation, ...(i.mark_scheme ?? [])].flatMap(writtenSums)) {
      assert.ok(right, `${i.id}: ${sum}`);
      sums += 1;
    }
  }
  assert.ok(sums > 0);
});
