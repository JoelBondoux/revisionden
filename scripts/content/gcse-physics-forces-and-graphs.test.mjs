// GCSE Physics understanding questions written by hand (S8): forces and graphs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { AWAITING_APPROVAL } from './awaiting-approval.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = { 'gcse-physics-2-1-3': 5, 'gcse-physics-3-4-3': 5 };
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics forces and graphs set has ten draft questions, each with a hint and explanation', () => {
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
test('every quote in the physics forces and graphs set is one already checked in the DfE document', () => {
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

test('multiple choice in the physics forces and graphs set does not give the answer away', () => {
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

test('no two physics forces and graphs questions open the same way', () => {
  const openings = setItems().map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, openings.length, openings.join('\n'));
});

test('every learning point in the forces and graphs set has at least three questions', () => {
  const points = {};
  for (const i of setItems()) points[i.learning_point] = (points[i.learning_point] ?? 0) + 1;
  assert.equal(Object.keys(points).length, 2);
  for (const [point, n] of Object.entries(points)) assert.ok(n >= 3, `${point}: ${n}`);
});

// The DfE lines name these ideas but do not state them, so each is a definition for the owner's
// individual approval (decision 0008). Any change to the words must fail here.
const DEFINITIONS = {
  'gcse-physics-result-free-body-diagrams':
    'A free body diagram shows one object on its own, with an arrow for each force that acts on it. Each arrow points in the direction of its force, and a longer arrow shows a larger force. The resultant force is the single force that has the same effect as all the forces on the object acting together. When two forces act in opposite directions along the same line, the resultant force is in the direction of the larger one. When the forces are balanced, the resultant force is zero.',
  'gcse-physics-result-area-under-a-velocity-time-graph':
    'On a velocity-time graph, the area between the line and the time axis represents displacement. When an object moves in a straight line without changing direction, this is equal to the distance it travels. The area can be found by splitting it into rectangles and triangles.',
};

test('the two forces and graphs definitions keep the words the owner approved', () => {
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
  'gcse-physics-2-1-3-0101': ['gcse-physics-result-free-body-diagrams'],
  'gcse-physics-2-1-3-0102': ['gcse-physics-result-free-body-diagrams'],
  'gcse-physics-2-1-3-0103': ['gcse-physics-result-free-body-diagrams'],
  'gcse-physics-2-1-3-0104': [
    'gcse-physics-result-free-body-diagrams',
    'gcse-physics-result-force-mass-acceleration',
  ],
  'gcse-physics-2-1-3-0105': ['gcse-physics-result-free-body-diagrams'],
  'gcse-physics-3-4-3-0101': ['gcse-physics-result-area-under-a-velocity-time-graph'],
  'gcse-physics-3-4-3-0102': ['gcse-physics-result-area-under-a-velocity-time-graph'],
  'gcse-physics-3-4-3-0103': ['gcse-physics-result-area-under-a-velocity-time-graph'],
  'gcse-physics-3-4-3-0104': ['gcse-physics-result-area-under-a-velocity-time-graph'],
  'gcse-physics-3-4-3-0105': ['gcse-physics-result-area-under-a-velocity-time-graph'],
};

test('every forces and graphs question says what it rests on', () => {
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
  'gcse-physics-2-1-3-0101': [1, 'Only the forces that act on the book'],
  'gcse-physics-2-1-3-0102': [1, 'downwards'],
  'gcse-physics-2-1-3-0103': [1, 'zero'],
  'gcse-physics-2-1-3-0104': [1, 'The resultant force is backwards, so it is slowing down.'],
  'gcse-physics-2-1-3-0105': [1, 'two'],
  'gcse-physics-3-4-3-0101': [1, 'The displacement of the object'],
  'gcse-physics-3-4-3-0102': [3, '40'],
  'gcse-physics-3-4-3-0103': [4, '84'],
  'gcse-physics-3-4-3-0104': [1, 'P'],
  'gcse-physics-3-4-3-0105': [1, 'It increases, because the object keeps moving forwards.'],
};

test('every physics forces and graphs question keeps its marks and its right answer', () => {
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
  'gcse-physics-3-4-3-0102': ([, , top, time]) => 0.5 * time * top,
  'gcse-physics-3-4-3-0103': ([speed, , turn, , end]) => speed * turn + 0.5 * (end - turn) * speed,
};

test('the figures in each physics forces and graphs question give its answer', () => {
  const numeric = setItems().filter((i) => i.type === 'numeric');
  assert.deepEqual(numeric.map((i) => i.id).sort(), Object.keys(SUMS));
  for (const i of numeric) {
    const result = SUMS[i.id](numbers(i.prompt));
    assert.ok(Math.abs(result - Number(i.answer.value)) < 1e-9, `${i.id}: ${result}`);
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-physics-2-1-3-0101': '41be225715f8',
  'gcse-physics-2-1-3-0102': 'c1353caa9dc4',
  'gcse-physics-2-1-3-0103': 'f0fe08cf0f94',
  'gcse-physics-2-1-3-0104': '271b682ad672',
  'gcse-physics-2-1-3-0105': 'f066e51381cf',
  'gcse-physics-3-4-3-0101': '0b4fde880d80',
  'gcse-physics-3-4-3-0102': '6db5555fa4c4',
  'gcse-physics-3-4-3-0103': '0f887efd8814',
  'gcse-physics-3-4-3-0104': 'af2f90cbbfb8',
  'gcse-physics-3-4-3-0105': '664bbec23257',
};

test('every physics forces and graphs question keeps its agreed wording and mark scheme', () => {
  assert.deepEqual(Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)])), WORDING);
});

test('the physics forces and graphs mark schemes add up, and every sum written out is right', () => {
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
