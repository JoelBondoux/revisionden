// GCSE Physics understanding questions written by hand (S8): magnetism.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-7-1-1': 4,
  'gcse-physics-7-2-3': 4,
  'gcse-physics-7-3-2': 4,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics magnetism set has twelve draft questions, each with a hint and explanation', () => {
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
test('every quote in the physics magnetism set is one already checked in the DfE document', () => {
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

test('multiple choice in the physics magnetism set does not give the answer away', () => {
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

test('no two physics magnetism questions open the same way', () => {
  const openings = setItems().map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, openings.length, openings.join('\n'));
});

test('every learning point in the magnetism set has at least three questions', () => {
  const points = {};
  for (const i of setItems()) points[i.learning_point] = (points[i.learning_point] ?? 0) + 1;
  assert.equal(Object.keys(points).length, 3);
  for (const [point, n] of Object.entries(points)) assert.ok(n >= 3, `${point}: ${n}`);
});

// The DfE lines name these ideas but do not state them, so each is a definition for the owner's
// individual approval (decision 0008). Any change to the words must fail here.
const DEFINITIONS = {
  'gcse-physics-result-magnets':
    'Like magnetic poles repel each other, and unlike poles attract each other. A permanent magnet produces its own magnetic field. An induced magnet is a material that becomes a magnet when it is placed in a magnetic field, and loses most or all of its magnetism when it is taken out of the field. The force between a permanent magnet and an induced magnet is always attraction.',
  'gcse-physics-result-motor-effect':
    "When a wire carrying a current is at right angles to the magnetic field of a magnet, the magnet and the wire exert a force on each other. Fleming's left-hand rule gives the direction of the force on the wire. Hold the thumb, first finger and second finger of the left hand at right angles to each other. The first finger points in the direction of the magnetic field, from north to south. The second finger points in the direction of the current, from positive to negative. The thumb then points in the direction of the force. Reversing either the current or the magnetic field reverses the force.",
  'gcse-physics-result-transformers':
    'A transformer has a primary coil and a secondary coil wound on an iron core. An alternating current in the primary coil makes a changing magnetic field in the core. The changing field induces an alternating potential difference across the secondary coil. A steady direct current makes a magnetic field that does not change, so no potential difference is induced. A step-up transformer has more turns on the secondary coil than on the primary coil, and a step-down transformer has fewer.',
};

test('the three magnetism definitions keep the words the owner approved', () => {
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

test('every magnetism question says what it rests on, and cites its DfE line for the question only', () => {
  // These two follow from the approved transformer equation, not from a new definition.
  const fromEquation = ['gcse-physics-7-3-2-0102', 'gcse-physics-7-3-2-0104'];
  for (const i of setItems()) {
    assert.deepEqual(i.citations[0].supports, ['question'], i.id);
    if (fromEquation.includes(i.id)) {
      assert.deepEqual(i.relies_on, ['gcse-physics-result-transformer-turns'], i.id);
      continue;
    }
    assert.ok(
      i.relies_on?.some((r) => r in DEFINITIONS),
      i.id,
    );
    const { notes } = i.verification.checks.find((c) => c.name === 'grounded-writing');
    assert.match(notes, /definition result in relies_on \(decision 0008\)/, i.id);
  }
});

// Marks for every question, with the right option, word or number. A changed key must fail here.
const KEYS = {
  'gcse-physics-7-1-1-0101': [1, 'north'],
  'gcse-physics-7-1-1-0102': [1, 'It was an induced magnet, because it lost its magnetism.'],
  'gcse-physics-7-1-1-0103': [1, 'One end of the bar is repelled by a pole of the magnet.'],
  'gcse-physics-7-1-1-0104': [1, 'north'],
  'gcse-physics-7-2-3-0101': [1, 'current'],
  'gcse-physics-7-2-3-0102': [1, 'Towards the bottom of the page'],
  'gcse-physics-7-2-3-0103': [1, 'It stays the same, because each change reverses the force.'],
  'gcse-physics-7-2-3-0104': [1, 'upwards'],
  'gcse-physics-7-3-2-0101': [1, 'The magnetic field in the core does not change.'],
  'gcse-physics-7-3-2-0102': [2, '23'],
  'gcse-physics-7-3-2-0103': [1, 'step-up'],
  'gcse-physics-7-3-2-0104': [1, 'It doubles.'],
};

test('every physics magnetism question keeps its marks and its right answer', () => {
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
  'gcse-physics-7-3-2-0102': ([primary, secondary, voltage]) => (voltage * secondary) / primary,
};

test('the figures in each physics magnetism question give its answer', () => {
  const numeric = setItems().filter((i) => i.type === 'numeric');
  assert.deepEqual(numeric.map((i) => i.id).sort(), Object.keys(SUMS));
  for (const i of numeric) {
    const result = SUMS[i.id](numbers(i.prompt));
    assert.ok(Math.abs(result - Number(i.answer.value)) < 1e-9, `${i.id}: ${result}`);
  }
});

// Force = current × field, with x to the right, y up the page and z out of it.
test('the direction of the force in the page question is right', () => {
  const cross = ([a, b, c], [d, e, f]) => [b * f - c * e, c * d - a * f, a * e - b * d];
  const [x, y, z] = cross([0, 0, -1], [1, 0, 0]);
  assert.deepEqual([x + 0, y + 0, z + 0], [0, -1, 0], 'towards the bottom of the page');
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-physics-7-1-1-0101': 'ad685a22a362',
  'gcse-physics-7-1-1-0102': '1a29b7dc16fe',
  'gcse-physics-7-1-1-0103': '2c1d8f56e41c',
  'gcse-physics-7-1-1-0104': 'c4069ff21a12',
  'gcse-physics-7-2-3-0101': '48d4c04d7cfa',
  'gcse-physics-7-2-3-0102': 'e7aee31c7a7e',
  'gcse-physics-7-2-3-0103': '755169565759',
  'gcse-physics-7-2-3-0104': 'cd12e1e72cfe',
  'gcse-physics-7-3-2-0101': '37cb97592e5f',
  'gcse-physics-7-3-2-0102': '8e3eb1be7ec9',
  'gcse-physics-7-3-2-0103': '4388a37f3ef0',
  'gcse-physics-7-3-2-0104': 'dbf3ee1502aa',
};

test('every physics magnetism question keeps its agreed wording and mark scheme', () => {
  assert.deepEqual(Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)])), WORDING);
});

test('the physics magnetism mark schemes add up, and every sum written out is right', () => {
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
