// GCSE Physics understanding questions written by hand (S8): radioactive decay.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-9-2-1': 3,
  'gcse-physics-9-2-2': 4,
  'gcse-physics-9-2-3': 3,
  'gcse-physics-9-2-4': 4,
  'gcse-physics-9-5-1': 4,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics radioactive decay set has eighteen draft questions, each with a hint and explanation', () => {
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
test('every quote in the physics radioactive decay set is one already checked in the DfE document', () => {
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

test('multiple choice in the physics radioactive decay set does not give the answer away', () => {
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

test('no two physics radioactive decay questions open the same way', () => {
  const openings = setItems().map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, openings.length, openings.join('\n'));
});

test('every learning point in the radioactive decay set has at least three questions', () => {
  const points = {};
  for (const i of setItems()) points[i.learning_point] = (points[i.learning_point] ?? 0) + 1;
  assert.equal(Object.keys(points).length, 5);
  for (const [point, n] of Object.entries(points)) assert.ok(n >= 3, `${point}: ${n}`);
});

// The DfE lines name these ideas but do not state them, so each is a definition for the owner's
// individual approval (decision 0008). Any change to the words must fail here.
const DEFINITIONS = {
  'gcse-physics-result-electrons-and-radiation':
    'The electrons in an atom are at different distances from the nucleus, in energy levels. The levels further from the nucleus have more energy. When an atom absorbs electromagnetic radiation, an electron can move to a higher energy level, further from the nucleus. When an electron moves to a lower energy level, closer to the nucleus, the atom emits electromagnetic radiation.',
  'gcse-physics-result-nuclear-emissions':
    'An alpha particle is made of two protons and two neutrons, the same as a helium nucleus. When a nucleus emits one, its mass number falls by 4 and its atomic number falls by 2. A beta particle is a fast-moving electron. It is emitted when a neutron in the nucleus changes into a proton, so the mass number stays the same and the atomic number rises by 1. When a nucleus emits a neutron, its mass number falls by 1 and its atomic number stays the same. When a nucleus emits only a gamma ray, neither number changes.',
  'gcse-physics-result-balancing-decay-equations':
    'In an equation for radioactive decay, the total of the mass numbers is the same on both sides, and so is the total charge. An alpha particle has a mass number of 4 and a charge of +2. A beta particle has a mass number of 0 and a charge of −1. A gamma ray has a mass number of 0 and a charge of 0.',
  'gcse-physics-result-half-life-and-randomness':
    'Radioactive decay is random. Nobody can predict which nucleus will decay next, or when a particular nucleus will decay. Every nucleus of the same isotope has the same chance of decaying in a given time, however long it has already existed. In a sample with a very large number of these nuclei, about half of them decay in each half-life. The half-life is the time it takes for the number of nuclei of the isotope in a sample to halve.',
};

test('the four radioactive decay definitions keep the words the owner approved', () => {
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
  'gcse-physics-9-2-1-0101': ['gcse-physics-result-electrons-and-radiation'],
  'gcse-physics-9-2-1-0102': ['gcse-physics-result-electrons-and-radiation'],
  'gcse-physics-9-2-1-0103': ['gcse-physics-result-electrons-and-radiation'],
  'gcse-physics-9-2-2-0101': ['gcse-physics-result-nuclear-emissions'],
  'gcse-physics-9-2-2-0102': ['gcse-physics-result-nuclear-emissions'],
  'gcse-physics-9-2-2-0103': ['gcse-physics-result-nuclear-emissions'],
  'gcse-physics-9-2-2-0104': ['gcse-physics-result-nuclear-emissions'],
  'gcse-physics-9-2-3-0101': ['gcse-physics-result-nuclear-emissions'],
  'gcse-physics-9-2-3-0102': [
    'gcse-physics-result-nuclear-emissions',
    'gcse-physics-result-balancing-decay-equations',
  ],
  'gcse-physics-9-2-3-0103': [
    'gcse-physics-result-nuclear-emissions',
    'gcse-physics-result-balancing-decay-equations',
  ],
  'gcse-physics-9-2-4-0101': ['gcse-physics-result-half-life-and-randomness'],
  'gcse-physics-9-2-4-0102': ['gcse-physics-result-half-life-and-randomness'],
  'gcse-physics-9-2-4-0103': ['gcse-physics-result-half-life-and-randomness'],
  'gcse-physics-9-2-4-0104': ['gcse-physics-result-half-life-and-randomness'],
  'gcse-physics-9-5-1-0101': [
    'gcse-physics-result-nuclear-emissions',
    'gcse-physics-result-balancing-decay-equations',
  ],
  'gcse-physics-9-5-1-0102': [
    'gcse-physics-result-nuclear-emissions',
    'gcse-physics-result-balancing-decay-equations',
  ],
  'gcse-physics-9-5-1-0103': ['gcse-physics-result-balancing-decay-equations'],
  'gcse-physics-9-5-1-0104': [
    'gcse-physics-result-nuclear-emissions',
    'gcse-physics-result-balancing-decay-equations',
  ],
};

test('every radioactive decay question says what it rests on', () => {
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
  'gcse-physics-9-2-1-0101': [1, 'further away'],
  'gcse-physics-9-2-1-0102': [1, 'The atom emits electromagnetic radiation.'],
  'gcse-physics-9-2-1-0103': [1, 'They are at different distances from the nucleus.'],
  'gcse-physics-9-2-2-0101': [1, 'beta'],
  'gcse-physics-9-2-2-0102': [1, 'Two protons and two neutrons'],
  'gcse-physics-9-2-2-0103': [1, 'Neither the mass number nor the atomic number changes.'],
  'gcse-physics-9-2-2-0104': [1, 'stays the same'],
  'gcse-physics-9-2-3-0101': [1, 'helium'],
  'gcse-physics-9-2-3-0102': [1, 'Nitrogen-14, with an atomic number of 7'],
  'gcse-physics-9-2-3-0103': [1, 'alpha'],
  'gcse-physics-9-2-4-0101': [1, 'Nobody can predict when a particular nucleus will decay.'],
  'gcse-physics-9-2-4-0102': [2, '2000000'],
  'gcse-physics-9-2-4-0103': [1, 'the same'],
  'gcse-physics-9-2-4-0104': [
    1,
    'There are a huge number of nuclei, each with the same chance of decaying.',
  ],
  'gcse-physics-9-5-1-0101': [2, '222'],
  'gcse-physics-9-5-1-0102': [2, '39'],
  'gcse-physics-9-5-1-0103': [1, 'The total mass number and the total charge'],
  'gcse-physics-9-5-1-0104': [3, '90'],
};

test('every physics radioactive decay question keeps its marks and its right answer', () => {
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
  'gcse-physics-9-2-4-0102': ([life, nuclei, time]) => nuclei / 2 ** (time / life),
  'gcse-physics-9-5-1-0101': ([before]) => before - 4,
  'gcse-physics-9-5-1-0102': ([, atomic]) => atomic + 1,
  'gcse-physics-9-5-1-0104': ([, atomic]) => atomic - 2 + 1 + 1,
};

test('the figures in each physics radioactive decay question give its answer', () => {
  const numeric = setItems().filter((i) => i.type === 'numeric');
  assert.deepEqual(numeric.map((i) => i.id).sort(), Object.keys(SUMS));
  for (const i of numeric) {
    const result = SUMS[i.id](numbers(i.prompt));
    assert.ok(Math.abs(result - Number(i.answer.value)) < 1e-9, `${i.id}: ${result}`);
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-physics-9-2-1-0101': '58f165eb3bed',
  'gcse-physics-9-2-1-0102': '1cc6e24b7d99',
  'gcse-physics-9-2-1-0103': 'f6d3138e473a',
  'gcse-physics-9-2-2-0101': '9dd1c308c08f',
  'gcse-physics-9-2-2-0102': 'f64d7a570be8',
  'gcse-physics-9-2-2-0103': '472e7ba4497e',
  'gcse-physics-9-2-2-0104': '4c3e016b9650',
  'gcse-physics-9-2-3-0101': 'ed4e94c87b8d',
  'gcse-physics-9-2-3-0102': '33f7b95c6869',
  'gcse-physics-9-2-3-0103': '57aed84dc46d',
  'gcse-physics-9-2-4-0101': '3905e41fcb0d',
  'gcse-physics-9-2-4-0102': '4c791756eb68',
  'gcse-physics-9-2-4-0103': '1455e20f2e8e',
  'gcse-physics-9-2-4-0104': '9f24bb5b1dff',
  'gcse-physics-9-5-1-0101': '2732de86c3f9',
  'gcse-physics-9-5-1-0102': '2da275ecbff8',
  'gcse-physics-9-5-1-0103': 'b3ec323bd7f2',
  'gcse-physics-9-5-1-0104': '98ce033ccc4e',
};

test('every physics radioactive decay question keeps its agreed wording and mark scheme', () => {
  assert.deepEqual(Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)])), WORDING);
});

test('the physics radioactive decay mark schemes add up, and every sum written out is right', () => {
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
