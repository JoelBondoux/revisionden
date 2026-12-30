// GCSE Physics understanding questions written by hand (S8): waves in matter.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { AWAITING_APPROVAL } from './awaiting-approval.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-4-1-1': 5,
  'gcse-physics-4-1-2': 4,
  'gcse-physics-4-1-3': 4,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics waves in matter set has thirteen draft questions, each with a hint and explanation', () => {
  const counts = {};
  for (const i of setItems()) {
    counts[i.topic] = (counts[i.topic] ?? 0) + 1;
    assert.equal(i.verification.status, 'draft', i.id);
    assert.equal(
      i.verification.checks.some((c) => c.name === 'human-approval' && c.result === 'pass'),
      !AWAITING_APPROVAL.has(i.id),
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
test('every quote in the physics waves in matter set is one already checked in the DfE document', () => {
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

test('multiple choice in the physics waves in matter set does not give the answer away', () => {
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

test('no two physics waves in matter questions open the same way', () => {
  const openings = setItems().map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, openings.length, openings.join('\n'));
});

// The DfE lines name these ideas but do not define them, so each is a definition for the owner's
// individual approval (decision 0008). Any change to the words must fail here.
const DEFINITIONS = {
  'gcse-physics-result-wave-quantities':
    'The amplitude of a wave is the greatest distance a point on the wave moves from its rest position. The wavelength is the distance from a point on one wave to the same point on the next wave. The frequency is the number of waves passing a point each second. The period is the time one complete wave takes to pass a point, so period equals 1 divided by frequency.',
  'gcse-physics-result-transverse-and-longitudinal':
    'In a transverse wave, the oscillations are at right angles to the direction in which the wave transfers energy. In a longitudinal wave, the oscillations are parallel to the direction in which the wave transfers energy. Longitudinal waves have compressions, where the particles are closest together, and rarefactions, where they are furthest apart.',
};

test('the two wave definitions keep the words the owner approved', () => {
  const { results } = content.standardResults.find((r) => r.data.subject === 'gcse-physics').data;
  for (const [id, statement] of Object.entries(DEFINITIONS)) {
    const r = results.find((x) => x.id === id);
    assert.equal(r?.statement, statement, id);
    assert.equal(r.route, 'definition');
    assert.equal(r.needs_human_approval, true);
    const passed = (name) =>
      r.verification.checks.some((c) => c.name === name && c.result === 'pass');
    assert.ok(passed('human-approval'), id);
    // Approved, but not verified until the quote checker has read the DfE document.
    assert.equal(r.verification.status, passed('quote-check') ? 'verified' : 'draft', id);
  }
});

test('a waves question that rests on a definition says so, and cites its DfE line for the question only', () => {
  const items = setItems().filter((i) => i.topic !== 'gcse-physics-4-1-3');
  assert.equal(items.length, 9);
  for (const i of items) {
    assert.ok(
      i.relies_on?.some((r) => r in DEFINITIONS),
      i.id,
    );
    assert.deepEqual(i.citations[0].supports, ['question'], i.id);
    const { notes } = i.verification.checks.find((c) => c.name === 'grounded-writing');
    assert.match(notes, /definition result in relies_on \(decision 0008\)/, i.id);
  }
});

// Marks for every question, with the right option, word or number. A changed key must fail here.
const KEYS = {
  'gcse-physics-4-1-1-0101': [1, '0.3'],
  'gcse-physics-4-1-1-0102': [2, '1.5'],
  'gcse-physics-4-1-1-0103': [2, '2.5'],
  'gcse-physics-4-1-1-0104': [2, '250'],
  'gcse-physics-4-1-1-0105': [1, 'The amplitude stays the same and the period decreases.'],
  'gcse-physics-4-1-2-0101': [
    1,
    'It is longitudinal, because the coils move parallel to the direction of wave travel.',
  ],
  'gcse-physics-4-1-2-0102': [1, 'east and west'],
  'gcse-physics-4-1-2-0103': [1, 'compression'],
  'gcse-physics-4-1-2-0104': [1, 'longitudinal'],
  'gcse-physics-4-1-3-0101': [1, 'The cork bobs up and down but stays in the same area.'],
  'gcse-physics-4-1-3-0102': [3, '340'],
  'gcse-physics-4-1-3-0103': [3, '0.25'],
  'gcse-physics-4-1-3-0104': [1, 'The sound wave, but not the air itself'],
};

test('every physics waves in matter question keeps its marks and its right answer', () => {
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

const SUMS = {
  'gcse-physics-4-1-1-0101': ([height]) => height / 2,
  // Five crests have four wavelengths between them.
  'gcse-physics-4-1-1-0102': ([length]) => length / 4,
  'gcse-physics-4-1-1-0103': ([waves, time]) => time / waves,
  'gcse-physics-4-1-1-0104': ([period]) => 1 / period,
  // The clap travels to the wall and back.
  'gcse-physics-4-1-3-0102': ([distance, time]) => (2 * distance) / time,
  'gcse-physics-4-1-3-0103': ([waves, length, frequency]) => (length / waves) * frequency,
};

test('the figures in each physics waves in matter question give its answer', () => {
  const numeric = setItems().filter((i) => i.type === 'numeric');
  assert.deepEqual(numeric.map((i) => i.id).sort(), Object.keys(SUMS));
  for (const i of numeric) {
    const result = SUMS[i.id](numbers(i.prompt));
    assert.ok(Math.abs(result - Number(i.answer.value)) < 1e-9, `${i.id}: ${result}`);
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-physics-4-1-1-0101': '7d6de27b972b',
  'gcse-physics-4-1-1-0102': '621ed8a64ff2',
  'gcse-physics-4-1-1-0103': '12eb00b6e756',
  'gcse-physics-4-1-1-0104': '5ca3e94111bd',
  'gcse-physics-4-1-1-0105': 'f11bbaa504e9',
  'gcse-physics-4-1-2-0101': '0aab7624e086',
  'gcse-physics-4-1-2-0102': 'c24e7ea2042d',
  'gcse-physics-4-1-2-0103': '4c13dcc10eb1',
  'gcse-physics-4-1-2-0104': '12ac3e717c1c',
  'gcse-physics-4-1-3-0101': '95bed435532c',
  'gcse-physics-4-1-3-0102': 'c879c0ab1f88',
  'gcse-physics-4-1-3-0103': 'e72e5622fe6f',
  'gcse-physics-4-1-3-0104': 'fca3dc512864',
};

test('every physics waves in matter question keeps its agreed wording and mark scheme', () => {
  assert.deepEqual(Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)])), WORDING);
});

test('the physics waves in matter mark schemes add up, and every sum written out is right', () => {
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
