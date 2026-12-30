// GCSE Physics understanding questions written by hand (S8): magnetic fields and motors.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-7-1-2': 3,
  'gcse-physics-7-1-3': 3,
  'gcse-physics-7-2-1': 3,
  'gcse-physics-7-2-2': 3,
  'gcse-physics-7-2-5': 3,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics magnetic fields and motors set has fifteen draft questions, each with a hint and explanation', () => {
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
test('every quote in the physics magnetic fields and motors set is one already checked in the DfE document', () => {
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

test('multiple choice in the physics magnetic fields and motors set does not give the answer away', () => {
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

test('no two physics magnetic fields and motors questions open the same way', () => {
  const openings = setItems().map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, openings.length, openings.join('\n'));
});

test('every learning point in the magnetic fields and motors set has at least three questions', () => {
  const points = {};
  for (const i of setItems()) points[i.learning_point] = (points[i.learning_point] ?? 0) + 1;
  assert.equal(Object.keys(points).length, 5);
  for (const [point, n] of Object.entries(points)) assert.ok(n >= 3, `${point}: ${n}`);
});

// The DfE lines name these ideas but do not state them, so each is a definition for the owner's
// individual approval (decision 0008). Any change to the words must fail here.
const DEFINITIONS = {
  'gcse-physics-result-magnetic-fields':
    'A magnet has a magnetic field around it, where another magnet or a magnetic material experiences a force. The direction of the field at any point is the direction of the force on a north pole placed there. Outside a bar magnet, the field lines point from the north pole to the south pole. The field is stronger where the field lines are closer together. The field of a bar magnet is strongest close to its poles, and gets weaker further away from the magnet.',
  'gcse-physics-result-compasses-and-the-earth':
    "The needle of a compass is a small magnet that is free to turn, so it lines up with the magnetic field around it. When there are no magnets or electric currents nearby, the north pole of the needle points roughly north at most places on the Earth. This shows that the Earth has a magnetic field. The pattern of the Earth's field is similar to that of a bar magnet, which is evidence that the Earth's core is magnetic.",
  'gcse-physics-result-field-around-a-wire':
    'A current in a wire creates a magnetic field around the wire. A compass can show this: when the current is switched on, the needle of a compass held near the wire can turn to a new direction. The field lines around a long straight wire are circles with the wire at their centre. The right-hand grip rule gives the direction of the field: if the thumb of the right hand points in the direction of the current, the curled fingers show the direction of the field. Reversing the current reverses the direction of the field.',
  'gcse-physics-result-solenoids':
    'The magnetic field around a straight wire is stronger when the current is larger, and stronger closer to the wire. A solenoid is a long coil of wire. When there is a current in a solenoid, the magnetic fields of all the turns add together, so the field inside the solenoid is strong and almost the same strength and direction everywhere except near the ends. Outside the solenoid, the field has a similar shape to the field of a bar magnet. Putting an iron core inside the solenoid makes its magnetic field stronger.',
  'gcse-physics-result-electric-motors':
    'A simple electric motor has a coil of wire that carries a current in a magnetic field. The current flows in opposite directions in the two opposite sides of the coil, so the forces on these two sides act in opposite directions. The two forces make the coil turn. In a direct current motor, a split-ring commutator reverses the current in the coil every half turn, so the coil keeps turning in the same direction. Reversing either the supply connections or the magnetic field makes the motor turn the other way.',
};

test('the five magnetic fields and motors definitions keep the words the owner approved', () => {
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
  'gcse-physics-7-1-2-0101': ['gcse-physics-result-magnetic-fields'],
  'gcse-physics-7-1-2-0102': ['gcse-physics-result-magnetic-fields'],
  'gcse-physics-7-1-2-0103': ['gcse-physics-result-magnetic-fields'],
  'gcse-physics-7-1-3-0101': ['gcse-physics-result-compasses-and-the-earth'],
  'gcse-physics-7-1-3-0102': ['gcse-physics-result-compasses-and-the-earth'],
  'gcse-physics-7-1-3-0103': ['gcse-physics-result-compasses-and-the-earth'],
  'gcse-physics-7-2-1-0101': ['gcse-physics-result-field-around-a-wire'],
  'gcse-physics-7-2-1-0102': ['gcse-physics-result-field-around-a-wire'],
  'gcse-physics-7-2-1-0103': ['gcse-physics-result-field-around-a-wire'],
  'gcse-physics-7-2-2-0101': ['gcse-physics-result-solenoids'],
  'gcse-physics-7-2-2-0102': ['gcse-physics-result-solenoids'],
  'gcse-physics-7-2-2-0103': ['gcse-physics-result-solenoids'],
  'gcse-physics-7-2-5-0101': ['gcse-physics-result-electric-motors'],
  'gcse-physics-7-2-5-0102': ['gcse-physics-result-electric-motors'],
  'gcse-physics-7-2-5-0103': ['gcse-physics-result-electric-motors'],
};

test('every magnetic fields and motors question says what it rests on', () => {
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
  'gcse-physics-7-1-2-0101': [1, 'X'],
  'gcse-physics-7-1-2-0102': [1, 'From the north pole to the south pole'],
  'gcse-physics-7-1-2-0103': [1, 'Close to either end of the magnet'],
  'gcse-physics-7-1-3-0101': [1, 'magnetic'],
  'gcse-physics-7-1-3-0102': [1, 'The Earth has a magnetic core.'],
  'gcse-physics-7-1-3-0103': [1, 'north'],
  'gcse-physics-7-2-1-0101': [1, 'Hold a compass near the wire and see if the needle turns.'],
  'gcse-physics-7-2-1-0102': [1, 'circles'],
  'gcse-physics-7-2-1-0103': [1, 'anticlockwise'],
  'gcse-physics-7-2-2-0101': [1, '2 cm from a wire carrying 6 A'],
  'gcse-physics-7-2-2-0102': [1, 'solenoid'],
  'gcse-physics-7-2-2-0103': [1, 'The magnetic fields of all its turns add together.'],
  'gcse-physics-7-2-5-0101': [1, 'The current flows in opposite directions in the two sides.'],
  'gcse-physics-7-2-5-0102': [1, 'current'],
  'gcse-physics-7-2-5-0103': [1, 'anticlockwise'],
};

test('every physics magnetic fields and motors question keeps its marks and its right answer', () => {
  const found = Object.fromEntries(
    setItems().map((i) => {
      const { option, value, accepted } = i.answer;
      return [i.id, [i.marks, option === undefined ? (value ?? accepted[0]) : i.options[option]]];
    }),
  );
  assert.deepEqual(found, KEYS);
});

test('no question in the magnetic fields and motors set needs a calculation', () => {
  assert.ok(setItems().every((i) => i.type !== 'numeric'));
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-physics-7-1-2-0101': 'c7c7337ff958',
  'gcse-physics-7-1-2-0102': '53d23b66ed3e',
  'gcse-physics-7-1-2-0103': '2cd9b9840f3c',
  'gcse-physics-7-1-3-0101': 'dea2267c89ae',
  'gcse-physics-7-1-3-0102': 'b3e35337db59',
  'gcse-physics-7-1-3-0103': 'e14dc3e30a79',
  'gcse-physics-7-2-1-0101': '909bad71384d',
  'gcse-physics-7-2-1-0102': '4180663640d9',
  'gcse-physics-7-2-1-0103': '0b2fc8dbc5f7',
  'gcse-physics-7-2-2-0101': '1751426f3ea7',
  'gcse-physics-7-2-2-0102': 'a7921205d3ab',
  'gcse-physics-7-2-2-0103': '09fa83df043e',
  'gcse-physics-7-2-5-0101': 'b3b9a3b4cd3f',
  'gcse-physics-7-2-5-0102': '44ea928c9207',
  'gcse-physics-7-2-5-0103': '503b9cd690c1',
};

test('every physics magnetic fields and motors question keeps its agreed wording and mark scheme', () => {
  assert.deepEqual(Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)])), WORDING);
});

test('the physics magnetic fields and motors mark schemes add up, and every sum written out is right', () => {
  let sums = 0;
  for (const i of setItems()) {
    if (i.mark_scheme) assert.equal(schemeMarks(i.mark_scheme), i.marks, i.id);
    for (const { sum, right } of [i.explanation, ...(i.mark_scheme ?? [])].flatMap(writtenSums)) {
      assert.ok(right, `${i.id}: ${sum}`);
      sums += 1;
    }
  }
  assert.equal(sums, 0);
});
