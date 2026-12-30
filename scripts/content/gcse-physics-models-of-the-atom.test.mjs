// GCSE Physics understanding questions written by hand (S8): models of the atom.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-9-1-1': 3,
  'gcse-physics-9-1-2': 3,
  'gcse-physics-9-1-3': 4,
  'gcse-physics-9-1-5': 4,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics models of the atom set has fourteen draft questions, each with a hint and explanation', () => {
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
test('every quote in the physics models of the atom set is one already checked in the DfE document', () => {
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

test('multiple choice in the physics models of the atom set does not give the answer away', () => {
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

test('no two physics models of the atom questions open the same way', () => {
  const openings = setItems().map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, openings.length, openings.join('\n'));
});

test('every learning point in the models of the atom set has at least three questions', () => {
  const points = {};
  for (const i of setItems()) points[i.learning_point] = (points[i.learning_point] ?? 0) + 1;
  assert.equal(Object.keys(points).length, 4);
  for (const [point, n] of Object.entries(points)) assert.ok(n >= 3, `${point}: ${n}`);
});

// The DfE lines name these ideas but do not state them, so each is a definition for the owner's
// individual approval (decision 0008). Any change to the words must fail here.
const DEFINITIONS = {
  'gcse-physics-result-sizes-of-atoms':
    'A typical atom has a radius of about 1 × 10⁻¹⁰ m. The radius of its nucleus is about 1 × 10⁻¹⁴ m, so the atom is about 10 000 times larger than its nucleus. A small molecule, such as a water molecule, is made of only a few atoms, so its size has the same order of magnitude as the size of an atom.',
  'gcse-physics-result-atomic-models':
    'Atoms were once thought to be tiny spheres that could not be divided. The discovery of the electron led to the plum pudding model, in which an atom is a ball of positive charge with negative electrons embedded in it. In the alpha scattering experiment, alpha particles were fired at thin gold foil. Most of them went straight through, which showed that most of an atom is empty space. A very small number bounced back, which showed that the positive charge and most of the mass are concentrated in a tiny nucleus. This led to the nuclear model. Niels Bohr then suggested that electrons orbit the nucleus at specific distances. Later experiments showed that the nucleus contains protons and neutrons. Scientists change a model when new evidence does not fit it.',
  'gcse-physics-result-representing-isotopes':
    'The atomic number of an atom is the number of protons in its nucleus, so it shows the relative positive charge of the nucleus. The mass number is the total number of protons and neutrons in the nucleus. The number of neutrons is the mass number minus the atomic number. In a name such as carbon-14, the number is the mass number. Isotopes of an element have the same atomic number but different mass numbers, because they have the same number of protons and different numbers of neutrons.',
};

test('the three models of the atom definitions keep the words the owner approved', () => {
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
  'gcse-physics-9-1-1-0101': [],
  'gcse-physics-9-1-1-0102': [],
  'gcse-physics-9-1-1-0103': [],
  'gcse-physics-9-1-2-0101': ['gcse-physics-result-sizes-of-atoms'],
  'gcse-physics-9-1-2-0102': ['gcse-physics-result-sizes-of-atoms'],
  'gcse-physics-9-1-2-0103': ['gcse-physics-result-sizes-of-atoms'],
  'gcse-physics-9-1-3-0101': ['gcse-physics-result-atomic-models'],
  'gcse-physics-9-1-3-0102': ['gcse-physics-result-atomic-models'],
  'gcse-physics-9-1-3-0103': ['gcse-physics-result-atomic-models'],
  'gcse-physics-9-1-3-0104': ['gcse-physics-result-atomic-models'],
  'gcse-physics-9-1-5-0101': ['gcse-physics-result-representing-isotopes'],
  'gcse-physics-9-1-5-0102': ['gcse-physics-result-representing-isotopes'],
  'gcse-physics-9-1-5-0103': ['gcse-physics-result-representing-isotopes'],
  'gcse-physics-9-1-5-0104': ['gcse-physics-result-representing-isotopes'],
};

test('every models of the atom question says what it rests on', () => {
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
  'gcse-physics-9-1-1-0101': [1, 'positive'],
  'gcse-physics-9-1-1-0102': [1, 'Almost all of it is in the tiny nucleus.'],
  'gcse-physics-9-1-1-0103': [1, 'electrons'],
  'gcse-physics-9-1-2-0101': [1, '1 × 10⁻¹⁰ m'],
  'gcse-physics-9-1-2-0102': [2, '10000'],
  'gcse-physics-9-1-2-0103': [1, 'They have the same order of magnitude.'],
  'gcse-physics-9-1-3-0101': [1, 'plum pudding'],
  'gcse-physics-9-1-3-0102': [1, 'Most of the space inside an atom is empty.'],
  'gcse-physics-9-1-3-0103': [
    1,
    'It showed that positive charge and most of the mass are concentrated in a tiny nucleus.',
  ],
  'gcse-physics-9-1-3-0104': [1, 'neutrons'],
  'gcse-physics-9-1-5-0101': [2, '33'],
  'gcse-physics-9-1-5-0102': [1, 'Same atomic number, but different mass numbers'],
  'gcse-physics-9-1-5-0103': [1, 'atomic number'],
  'gcse-physics-9-1-5-0104': [1, 'It has 3 more neutrons than a uranium-235 nucleus.'],
};

test('every physics models of the atom question keeps its marks and its right answer', () => {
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
  'gcse-physics-9-1-2-0102': () => 10 ** 4,
  'gcse-physics-9-1-5-0101': ([mass, atomic]) => mass - atomic,
};

test('the figures in each physics models of the atom question give its answer', () => {
  const numeric = setItems().filter((i) => i.type === 'numeric');
  assert.deepEqual(numeric.map((i) => i.id).sort(), Object.keys(SUMS));
  for (const i of numeric) {
    const result = SUMS[i.id](numbers(i.prompt));
    assert.ok(Math.abs(result - Number(i.answer.value)) < 1e-9, `${i.id}: ${result}`);
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-physics-9-1-1-0101': '499150391e46',
  'gcse-physics-9-1-1-0102': 'aed809755ab0',
  'gcse-physics-9-1-1-0103': '05e461687f5a',
  'gcse-physics-9-1-2-0101': 'fadcc32e656b',
  'gcse-physics-9-1-2-0102': 'e5afbeb79575',
  'gcse-physics-9-1-2-0103': 'eb65fdeb28fb',
  'gcse-physics-9-1-3-0101': '29d23edc1b4a',
  'gcse-physics-9-1-3-0102': '608c8e086e67',
  'gcse-physics-9-1-3-0103': '469ce7305254',
  'gcse-physics-9-1-3-0104': '3086695730de',
  'gcse-physics-9-1-5-0101': '66613ecce07a',
  'gcse-physics-9-1-5-0102': 'fbc68d001fff',
  'gcse-physics-9-1-5-0103': '2b5e7fe21d08',
  'gcse-physics-9-1-5-0104': '6735657641a7',
};

test('every physics models of the atom question keeps its agreed wording and mark scheme', () => {
  assert.deepEqual(Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)])), WORDING);
});

test('the physics models of the atom mark schemes add up, and every sum written out is right', () => {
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
