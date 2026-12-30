// GCSE Physics understanding questions written by hand (S8): space.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { AWAITING_APPROVAL } from './awaiting-approval.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = { 'gcse-physics-10-1-2': 4, 'gcse-physics-10-1-3': 4, 'gcse-physics-10-2-1': 5 };
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics space set has thirteen draft questions, each with a hint and explanation', () => {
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
test('every quote in the physics space set is one already checked in the DfE document', () => {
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

test('multiple choice in the physics space set does not give the answer away', () => {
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

test('no two physics space questions open the same way', () => {
  const openings = setItems().map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, openings.length, openings.join('\n'));
});

test('every learning point in the space set has at least three questions', () => {
  const points = {};
  for (const i of setItems()) points[i.learning_point] = (points[i.learning_point] ?? 0) + 1;
  assert.equal(Object.keys(points).length, 3);
  for (const [point, n] of Object.entries(points)) assert.ok(n >= 3, `${point}: ${n}`);
});

// The DfE lines name these ideas but do not state them, so each is a definition for the owner's
// individual approval (decision 0008). Any change to the words must fail here.
const DEFINITIONS = {
  'gcse-physics-result-circular-orbits':
    'In a circular orbit, the force of gravity on the orbiting object acts towards the centre of the orbit, at right angles to the direction in which the object is moving. This force changes the direction of the velocity, but not the speed. The effect of gravity is stronger closer to the body being orbited, so an object in a stable circular orbit with a smaller radius moves faster, and one in a stable circular orbit with a larger radius moves more slowly.',
  'gcse-physics-result-life-of-a-stable-star':
    'The Sun formed when gravity pulled a cloud of dust and gas together. As the cloud collapsed, it became denser and hotter, until it was hot enough for hydrogen nuclei to fuse to make helium. The energy from fusion tends to make a star expand, and gravity tends to make it collapse. The star is stable while these two effects balance. If the effect of fusion becomes weaker than the effect of gravity, the star contracts.',
  'gcse-physics-result-red-shift-and-the-big-bang':
    'Red-shift is an increase in the wavelength of light from an object that is moving away from us. The faster a galaxy is moving away, the greater its red-shift. Light from distant galaxies is red-shifted, and the further away a galaxy is, the faster it is moving away. This is evidence that the universe is expanding. The Big Bang model says that the universe began in a very small, hot and dense state, and has been expanding ever since.',
};

test('the three space definitions keep the words the owner approved', () => {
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
  'gcse-physics-10-1-2-0101': ['gcse-physics-result-circular-orbits'],
  'gcse-physics-10-1-2-0102': ['gcse-physics-result-circular-orbits'],
  'gcse-physics-10-1-2-0103': ['gcse-physics-result-circular-orbits'],
  'gcse-physics-10-1-2-0104': ['gcse-physics-result-circular-orbits'],
  'gcse-physics-10-1-3-0101': [],
  'gcse-physics-10-1-3-0102': [],
  'gcse-physics-10-1-3-0103': ['gcse-physics-result-life-of-a-stable-star'],
  'gcse-physics-10-1-3-0104': ['gcse-physics-result-life-of-a-stable-star'],
  'gcse-physics-10-2-1-0101': ['gcse-physics-result-red-shift-and-the-big-bang'],
  'gcse-physics-10-2-1-0102': ['gcse-physics-result-red-shift-and-the-big-bang'],
  'gcse-physics-10-2-1-0103': ['gcse-physics-result-red-shift-and-the-big-bang'],
  'gcse-physics-10-2-1-0104': ['gcse-physics-result-red-shift-and-the-big-bang'],
  'gcse-physics-10-2-1-0105': ['gcse-physics-result-red-shift-and-the-big-bang'],
};

test('every space question says what it rests on', () => {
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
  'gcse-physics-10-1-2-0101': [1, 'velocity'],
  'gcse-physics-10-1-2-0102': [
    1,
    'Satellite A, because the effect of gravity is stronger closer to the Earth.',
  ],
  'gcse-physics-10-1-2-0103': [1, "Towards the star, at right angles to the planet's motion"],
  'gcse-physics-10-1-2-0104': [1, 'lower'],
  'gcse-physics-10-1-3-0101': [1, 'gravity'],
  'gcse-physics-10-1-3-0102': [
    1,
    'Gravity pulling inwards and the pressure of hot gas and radiation pushing outwards',
  ],
  'gcse-physics-10-1-3-0103': [1, 'It had to collapse and become hotter.'],
  'gcse-physics-10-1-3-0104': [1, 'contracts'],
  'gcse-physics-10-2-1-0101': [1, 'longer'],
  'gcse-physics-10-2-1-0102': [1, 'Galaxy P is moving away from us faster than galaxy Q.'],
  'gcse-physics-10-2-1-0103': [1, 'Y'],
  'gcse-physics-10-2-1-0104': [1, 'The most distant galaxies are moving away from us the fastest.'],
  'gcse-physics-10-2-1-0105': [1, 'smaller'],
};

test('every physics space question keeps its marks and its right answer', () => {
  const found = Object.fromEntries(
    setItems().map((i) => {
      const { option, value, accepted } = i.answer;
      return [i.id, [i.marks, option === undefined ? (value ?? accepted[0]) : i.options[option]]];
    }),
  );
  assert.deepEqual(found, KEYS);
});

test('no question in the space set needs a calculation', () => {
  assert.ok(setItems().every((i) => i.type !== 'numeric'));
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-physics-10-1-2-0101': '5b3fe7e4199e',
  'gcse-physics-10-1-2-0102': '28b4e02b066a',
  'gcse-physics-10-1-2-0103': '56d9d09fc756',
  'gcse-physics-10-1-2-0104': '9b2c69227eda',
  'gcse-physics-10-1-3-0101': 'b167ccb5155b',
  'gcse-physics-10-1-3-0102': 'c35e75863a9f',
  'gcse-physics-10-1-3-0103': 'f45be7ce8f83',
  'gcse-physics-10-1-3-0104': 'a8274d41004e',
  'gcse-physics-10-2-1-0101': '0ce84b833dc3',
  'gcse-physics-10-2-1-0102': 'f8e120f032fa',
  'gcse-physics-10-2-1-0103': 'fca1337b18a9',
  'gcse-physics-10-2-1-0104': 'b31d2a96ce2d',
  'gcse-physics-10-2-1-0105': '171bd81ebb20',
};

test('every physics space question keeps its agreed wording and mark scheme', () => {
  assert.deepEqual(Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)])), WORDING);
});

test('the physics space mark schemes add up, and every sum written out is right', () => {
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
