// GCSE Physics understanding questions written by hand (S8): levers, vectors and motion graphs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = { 'gcse-physics-2-4-2': 4, 'gcse-physics-2-5-1': 4, 'gcse-physics-3-4-2': 5 };
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics levers, vectors and motion graphs set has thirteen draft questions, each with a hint and explanation', () => {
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
test('every quote in the physics levers, vectors and motion graphs set is one already checked in the DfE document', () => {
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

test('multiple choice in the physics levers, vectors and motion graphs set does not give the answer away', () => {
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

test('no two physics levers, vectors and motion graphs questions open the same way', () => {
  const openings = setItems().map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, openings.length, openings.join('\n'));
});

test('every learning point in the levers, vectors and motion graphs set has at least three questions', () => {
  const points = {};
  for (const i of setItems()) points[i.learning_point] = (points[i.learning_point] ?? 0) + 1;
  assert.equal(Object.keys(points).length, 3);
  for (const [point, n] of Object.entries(points)) assert.ok(n >= 3, `${point}: ${n}`);
});

// The DfE lines name these ideas but do not state them, so each is a definition for the owner's
// individual approval (decision 0008). Any change to the words must fail here.
const DEFINITIONS = {
  'gcse-physics-result-levers-and-gears':
    'A lever turns about a pivot. When a lever is balanced, the clockwise and anticlockwise moments about the pivot are equal, so a small force far from the pivot can balance a large force close to it. Gears are wheels with teeth that fit together. Where the teeth of two gears meet, each gear pushes on the other with a force of the same size, and the gears turn in opposite directions. In a larger gear, this force acts further from the centre, so the moment is larger, but the larger gear turns more slowly.',
  'gcse-physics-result-vector-diagrams':
    'In a scale drawing, each force is an arrow. The length of the arrow shows the size of the force, and the arrow points in the direction of the force. To add two forces, draw the second arrow from the tip of the first. The resultant force is the arrow from the start of the first arrow to the tip of the second. A single force can also be split into two components at right angles to each other. The force is the longest side of a right-angled triangle, and the components are the other two sides. When the forces on an object are in equilibrium, their arrows drawn tip to tail make a closed shape, because the resultant force is zero.',
  'gcse-physics-result-reading-motion-graphs':
    'On a distance-time graph, the gradient of the line is the speed. A steeper line shows a higher speed, a horizontal line shows that the object is not moving, and a line that curves upwards and gets steeper shows that the speed is increasing. On a velocity-time graph, the gradient of the line is the acceleration. A horizontal line shows a constant velocity, and a steeper line shows a larger acceleration.',
};

test('the three levers, vectors and motion graphs definitions keep the words the owner approved', () => {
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

// What each question rests on. Where the list is empty, the DfE line itself states the answer.
const RESTS_ON = {
  'gcse-physics-2-4-2-0101': ['gcse-physics-result-levers-and-gears', 'gcse-physics-result-moment'],
  'gcse-physics-2-4-2-0102': ['gcse-physics-result-levers-and-gears'],
  'gcse-physics-2-4-2-0103': ['gcse-physics-result-levers-and-gears'],
  'gcse-physics-2-4-2-0104': ['gcse-physics-result-levers-and-gears', 'gcse-physics-result-moment'],
  'gcse-physics-2-5-1-0101': ['gcse-physics-result-vector-diagrams'],
  'gcse-physics-2-5-1-0102': ['gcse-physics-result-vector-diagrams'],
  'gcse-physics-2-5-1-0103': ['gcse-physics-result-vector-diagrams'],
  'gcse-physics-2-5-1-0104': ['gcse-physics-result-vector-diagrams'],
  'gcse-physics-3-4-2-0101': ['gcse-physics-result-reading-motion-graphs'],
  'gcse-physics-3-4-2-0102': ['gcse-physics-result-reading-motion-graphs'],
  'gcse-physics-3-4-2-0103': ['gcse-physics-result-reading-motion-graphs'],
  'gcse-physics-3-4-2-0104': [
    'gcse-physics-result-reading-motion-graphs',
    'gcse-physics-result-acceleration',
  ],
  'gcse-physics-3-4-2-0105': ['gcse-physics-result-reading-motion-graphs'],
};

test('every levers, vectors and motion graphs question says what it rests on', () => {
  for (const i of setItems()) {
    const rests = RESTS_ON[i.id];
    assert.deepEqual(i.relies_on ?? [], rests, i.id);
    const supports = rests.length ? ['question'] : ['question', 'answer'];
    assert.deepEqual(i.citations[0].supports, supports, i.id);
    if (!rests.some((r) => r in DEFINITIONS)) continue;
    const { notes } = i.verification.checks.find((c) => c.name === 'grounded-writing');
    assert.match(notes, /definition result in relies_on \(decision 0008\)/, i.id);
  }
});

// Marks for every question, with the right option, word or number. A changed key must fail here.
const KEYS = {
  'gcse-physics-2-4-2-0101': [3, '50'],
  'gcse-physics-2-4-2-0102': [1, 'anticlockwise'],
  'gcse-physics-2-4-2-0103': [1, 'It turns more slowly, with a larger moment.'],
  'gcse-physics-2-4-2-0104': [3, '3'],
  'gcse-physics-2-5-1-0101': [2, '150'],
  'gcse-physics-2-5-1-0102': [2, '50'],
  'gcse-physics-2-5-1-0103': [3, '25'],
  'gcse-physics-2-5-1-0104': [1, 'A closed triangle with no gap'],
  'gcse-physics-3-4-2-0101': [1, 'The object is not moving.'],
  'gcse-physics-3-4-2-0102': [1, 'moving at a constant velocity'],
  'gcse-physics-3-4-2-0103': [2, '6'],
  'gcse-physics-3-4-2-0104': [2, '3'],
  'gcse-physics-3-4-2-0105': [1, 'Its speed is increasing.'],
};

test('every physics levers, vectors and motion graphs question keeps its marks and its right answer', () => {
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
  'gcse-physics-2-4-2-0101': ([load, near, far]) => (load * near) / far,
  'gcse-physics-2-4-2-0104': ([small, moment, large]) => (moment / small) * large,
  'gcse-physics-2-5-1-0101': ([, scale, length]) => scale * length,
  'gcse-physics-2-5-1-0102': ([a, b]) => Math.hypot(a, b),
  'gcse-physics-2-5-1-0103': ([force, across]) => Math.sqrt(force ** 2 - across ** 2),
  'gcse-physics-3-4-2-0103': ([t1, d1, t2, d2]) => (d2 - d1) / (t2 - t1),
  'gcse-physics-3-4-2-0104': ([before, start, after, end]) => (after - before) / (end - start),
};

test('the figures in each physics levers, vectors and motion graphs question give its answer', () => {
  const numeric = setItems().filter((i) => i.type === 'numeric');
  assert.deepEqual(numeric.map((i) => i.id).sort(), Object.keys(SUMS));
  for (const i of numeric) {
    const result = SUMS[i.id](numbers(i.prompt));
    assert.ok(Math.abs(result - Number(i.answer.value)) < 1e-9, `${i.id}: ${result}`);
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-physics-2-4-2-0101': '8778925d9c7b',
  'gcse-physics-2-4-2-0102': 'a9adcd586b0c',
  'gcse-physics-2-4-2-0103': '25ee072233a0',
  'gcse-physics-2-4-2-0104': 'fe38c263e2d4',
  'gcse-physics-2-5-1-0101': '7beacf13beac',
  'gcse-physics-2-5-1-0102': 'e3bd971c6780',
  'gcse-physics-2-5-1-0103': '69ec10a1724b',
  'gcse-physics-2-5-1-0104': '44457c02b474',
  'gcse-physics-3-4-2-0101': 'cb04f8038627',
  'gcse-physics-3-4-2-0102': '17ac5e162c78',
  'gcse-physics-3-4-2-0103': '1d54b20a962f',
  'gcse-physics-3-4-2-0104': '6fe5177fe0b7',
  'gcse-physics-3-4-2-0105': 'f40637252069',
};

test('every physics levers, vectors and motion graphs question keeps its agreed wording and mark scheme', () => {
  assert.deepEqual(Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)])), WORDING);
});

test('the physics levers, vectors and motion graphs mark schemes add up, and every sum written out is right', () => {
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
