// GCSE Physics understanding questions written by hand (S8): density and changes of state.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = { 'gcse-physics-8-1-1': 4, 'gcse-physics-8-1-2': 4, 'gcse-physics-8-2-1': 4 };
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics density and changes of state set has twelve draft questions, each with a hint and explanation', () => {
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
test('every quote in the physics density and changes of state set is one already checked in the DfE document', () => {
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

test('multiple choice in the physics density and changes of state set does not give the answer away', () => {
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

test('no two physics density and changes of state questions open the same way', () => {
  const openings = setItems().map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, openings.length, openings.join('\n'));
});

test('every learning point in the density and changes of state set has at least three questions', () => {
  const points = {};
  for (const i of setItems()) points[i.learning_point] = (points[i.learning_point] ?? 0) + 1;
  assert.equal(Object.keys(points).length, 3);
  for (const [point, n] of Object.entries(points)) assert.ok(n >= 3, `${point}: ${n}`);
});

// The DfE lines name these ideas but do not state them, so each is a definition for the owner's
// individual approval (decision 0008). Any change to the words must fail here.
const DEFINITIONS = {
  'gcse-physics-result-density-and-states-of-matter':
    'The density of a substance is its mass per unit volume. The particles (atoms or molecules) in a solid or a liquid are close together, but the particles in a gas are much further apart. So the same mass of a substance takes up a much larger volume as a gas, and its density is much lower. Most substances are slightly denser as a solid than as a liquid, because their particles are packed more closely in the solid. Water is an exception: ice is less dense than liquid water, so ice floats on water.',
  'gcse-physics-result-changes-of-state':
    'Melting is a change from solid to liquid, and freezing is a change from liquid to solid. Evaporating is a change from liquid to gas, and condensing is a change from gas to liquid. Sublimating is a change from solid straight to gas. In a change of state, the number of particles stays the same, so the mass is conserved. A change of state is a physical change: no new substance is made, and the material has its original properties again if the change is reversed. A chemical change makes new substances.',
  'gcse-physics-result-heating-a-system':
    'The internal energy of a system is the total kinetic energy and potential energy of all its particles. Heating a system increases its internal energy. If the temperature rises, the average kinetic energy of the particles increases. While a pure substance is melting or boiling, its temperature stays the same. The energy supplied then increases the potential energy of the particles, because it is used to overcome the forces between them.',
};

test('the three density and changes of state definitions keep the words the owner approved', () => {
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
  'gcse-physics-8-1-1-0101': ['gcse-physics-result-density-and-states-of-matter'],
  'gcse-physics-8-1-1-0102': ['gcse-physics-result-density-and-states-of-matter'],
  'gcse-physics-8-1-1-0103': [
    'gcse-physics-result-density-and-states-of-matter',
    'gcse-physics-result-density',
  ],
  'gcse-physics-8-1-1-0104': ['gcse-physics-result-density-and-states-of-matter'],
  'gcse-physics-8-1-2-0101': ['gcse-physics-result-changes-of-state'],
  'gcse-physics-8-1-2-0102': ['gcse-physics-result-changes-of-state'],
  'gcse-physics-8-1-2-0103': ['gcse-physics-result-changes-of-state'],
  'gcse-physics-8-1-2-0104': ['gcse-physics-result-changes-of-state'],
  'gcse-physics-8-2-1-0101': ['gcse-physics-result-heating-a-system'],
  'gcse-physics-8-2-1-0102': ['gcse-physics-result-heating-a-system'],
  'gcse-physics-8-2-1-0103': ['gcse-physics-result-heating-a-system'],
  'gcse-physics-8-2-1-0104': ['gcse-physics-result-heating-a-system'],
};

test('every density and changes of state question says what it rests on', () => {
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
  'gcse-physics-8-1-1-0101': [1, 'Its particles are much further apart as a gas.'],
  'gcse-physics-8-1-1-0102': [1, 'density'],
  'gcse-physics-8-1-1-0103': [3, '1700'],
  'gcse-physics-8-1-1-0104': [1, 'liquid water'],
  'gcse-physics-8-1-2-0101': [1, '0.25'],
  'gcse-physics-8-1-2-0102': [1, 'sublimation'],
  'gcse-physics-8-1-2-0103': [1, 'The wax has its original properties when it is solid again.'],
  'gcse-physics-8-1-2-0104': [1, 'Condensing, and the mass stays the same'],
  'gcse-physics-8-2-1-0101': [1, 'The substance is melting, so its state is changing.'],
  'gcse-physics-8-2-1-0102': [1, 'increase'],
  'gcse-physics-8-2-1-0103': [
    1,
    'Its internal energy increases, but its temperature stays the same.',
  ],
  'gcse-physics-8-2-1-0104': [1, 'internal energy'],
};

test('every physics density and changes of state question keeps its marks and its right answer', () => {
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
  'gcse-physics-8-1-1-0103': ([mass, liquid, gas]) => mass / liquid / (mass / gas),
  'gcse-physics-8-1-2-0101': ([mass]) => mass,
};

test('the figures in each physics density and changes of state question give its answer', () => {
  const numeric = setItems().filter((i) => i.type === 'numeric');
  assert.deepEqual(numeric.map((i) => i.id).sort(), Object.keys(SUMS));
  for (const i of numeric) {
    const result = SUMS[i.id](numbers(i.prompt));
    assert.ok(Math.abs(result - Number(i.answer.value)) < 1e-9, `${i.id}: ${result}`);
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-physics-8-1-1-0101': '55e51f6bc658',
  'gcse-physics-8-1-1-0102': 'ed420ef9d367',
  'gcse-physics-8-1-1-0103': '9fdddf886f75',
  'gcse-physics-8-1-1-0104': '352c25281d17',
  'gcse-physics-8-1-2-0101': 'c9b383a65caf',
  'gcse-physics-8-1-2-0102': '1a826193eab0',
  'gcse-physics-8-1-2-0103': '5645ead2a7d0',
  'gcse-physics-8-1-2-0104': '08295becdb68',
  'gcse-physics-8-2-1-0101': '47d75bb8c62f',
  'gcse-physics-8-2-1-0102': 'efd3c57e24e0',
  'gcse-physics-8-2-1-0103': 'b2e45fd96dbb',
  'gcse-physics-8-2-1-0104': '78c3223932a7',
};

test('every physics density and changes of state question keeps its agreed wording and mark scheme', () => {
  assert.deepEqual(Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)])), WORDING);
});

test('the physics density and changes of state mark schemes add up, and every sum written out is right', () => {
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
