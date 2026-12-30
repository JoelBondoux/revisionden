// GCSE Physics understanding questions written by hand (S8): compressing gases.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = { 'gcse-physics-8-3-1': 3, 'gcse-physics-8-3-2': 3, 'gcse-physics-8-3-3': 3 };
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics compressing gases set has nine draft questions, each with a hint and explanation', () => {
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
test('every quote in the physics compressing gases set is one already checked in the DfE document', () => {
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

test('multiple choice in the physics compressing gases set does not give the answer away', () => {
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

test('no two physics compressing gases questions open the same way', () => {
  const openings = setItems().map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, openings.length, openings.join('\n'));
});

test('every learning point in the compressing gases set has at least three questions', () => {
  const points = {};
  for (const i of setItems()) points[i.learning_point] = (points[i.learning_point] ?? 0) + 1;
  assert.equal(Object.keys(points).length, 3);
  for (const [point, n] of Object.entries(points)) assert.ok(n >= 3, `${point}: ${n}`);
});

// The DfE lines name these ideas but do not state them, so each is a definition for the owner's
// individual approval (decision 0008). Any change to the words must fail here.
const DEFINITIONS = {
  'gcse-physics-result-compressing-gases':
    'The particles of a gas are far apart, with empty space between them, so a gas can be compressed into a smaller volume. At constant temperature, increasing the pressure on a fixed amount of gas makes its volume smaller, and reducing the pressure on it makes its volume larger. The particles of a gas collide with any surface they meet. Together, these collisions produce a net force at right angles to the surface.',
  'gcse-physics-result-gas-volume-and-pressure':
    'When a fixed amount of gas expands at constant temperature, the average speed of its particles stays the same. The particles are more spread out, so fewer of them hit each square metre of the walls every second. The average force on each square metre of the walls is smaller, so the pressure decreases. Making the volume smaller at constant temperature has the opposite effect, so the pressure increases.',
  'gcse-physics-result-doing-work-on-a-gas':
    'Work is done on a gas when a force compresses it. This transfers energy to the gas, so the internal energy of the gas increases and its temperature can rise. For example, when the handle of a bicycle pump is pushed in quickly, the force on the piston does work on the air inside the pump, and the air gets hotter. If no energy is transferred by heating, the increase in the internal energy of the gas is equal to the work done on it.',
};

test('the three compressing gases definitions keep the words the owner approved', () => {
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
  'gcse-physics-8-3-1-0101': ['gcse-physics-result-compressing-gases'],
  'gcse-physics-8-3-1-0102': ['gcse-physics-result-compressing-gases'],
  'gcse-physics-8-3-1-0103': ['gcse-physics-result-compressing-gases'],
  'gcse-physics-8-3-2-0101': ['gcse-physics-result-gas-volume-and-pressure'],
  'gcse-physics-8-3-2-0102': ['gcse-physics-result-gas-volume-and-pressure'],
  'gcse-physics-8-3-2-0103': ['gcse-physics-result-gas-volume-and-pressure'],
  'gcse-physics-8-3-3-0101': ['gcse-physics-result-doing-work-on-a-gas'],
  'gcse-physics-8-3-3-0102': [
    'gcse-physics-result-doing-work-on-a-gas',
    'gcse-physics-result-work-done',
  ],
  'gcse-physics-8-3-3-0103': ['gcse-physics-result-doing-work-on-a-gas'],
};

test('every compressing gases question says what it rests on', () => {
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
  'gcse-physics-8-3-1-0101': [1, 'The particles of a gas are far apart, with space between them.'],
  'gcse-physics-8-3-1-0102': [1, '90'],
  'gcse-physics-8-3-1-0103': [1, 'increase'],
  'gcse-physics-8-3-2-0101': [1, 'The particles hit each part of the walls less often.'],
  'gcse-physics-8-3-2-0102': [1, 'decrease'],
  'gcse-physics-8-3-2-0103': [1, 'stay the same'],
  'gcse-physics-8-3-3-0101': [1, 'Work is done on the air, so its internal energy increases.'],
  'gcse-physics-8-3-3-0102': [3, '30'],
  'gcse-physics-8-3-3-0103': [1, 'A force pushes the piston inwards and compresses the gas.'],
};

test('every physics compressing gases question keeps its marks and its right answer', () => {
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

const SUMS = { 'gcse-physics-8-3-3-0102': ([force, distance]) => force * distance };

test('the figures in each physics compressing gases question give its answer', () => {
  const numeric = setItems().filter((i) => i.type === 'numeric');
  assert.deepEqual(numeric.map((i) => i.id).sort(), Object.keys(SUMS));
  for (const i of numeric) {
    const result = SUMS[i.id](numbers(i.prompt));
    assert.ok(Math.abs(result - Number(i.answer.value)) < 1e-9, `${i.id}: ${result}`);
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-physics-8-3-1-0101': 'f0f1b55b898c',
  'gcse-physics-8-3-1-0102': 'a6f1bd6c8b1f',
  'gcse-physics-8-3-1-0103': 'a771fa685b9c',
  'gcse-physics-8-3-2-0101': '51dd75d239f2',
  'gcse-physics-8-3-2-0102': '53aa42bee226',
  'gcse-physics-8-3-2-0103': 'c9c78a39aeba',
  'gcse-physics-8-3-3-0101': '21b03c46efa5',
  'gcse-physics-8-3-3-0102': 'a6fe35a7d195',
  'gcse-physics-8-3-3-0103': 'd689da522279',
};

test('every physics compressing gases question keeps its agreed wording and mark scheme', () => {
  assert.deepEqual(Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)])), WORDING);
});

test('the physics compressing gases mark schemes add up, and every sum written out is right', () => {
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
