// GCSE Physics understanding questions written by hand (S8): atoms and radioactivity.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { AWAITING_APPROVAL } from './awaiting-approval.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-9-1-4': 4,
  'gcse-physics-9-2-5': 4,
  'gcse-physics-9-2-6': 3,
  'gcse-physics-9-5-2': 3,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics atoms and radioactivity set has fourteen draft questions, each with a hint and explanation', () => {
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
test('every quote in the physics atoms and radioactivity set is one already checked in the DfE document', () => {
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

test('multiple choice in the physics atoms and radioactivity set does not give the answer away', () => {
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

test('no two physics atoms and radioactivity questions open the same way', () => {
  const openings = setItems().map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, openings.length, openings.join('\n'));
});

test('every learning point in the atoms and radioactivity set has at least three questions', () => {
  const points = {};
  for (const i of setItems()) points[i.learning_point] = (points[i.learning_point] ?? 0) + 1;
  assert.equal(Object.keys(points).length, 4);
  for (const [point, n] of Object.entries(points)) assert.ok(n >= 3, `${point}: ${n}`);
});

// The DfE lines name these ideas but do not state them, so each is a definition for the owner's
// individual approval (decision 0008). Any change to the words must fail here.
const DEFINITIONS = {
  'gcse-physics-result-penetration-of-radiation':
    'Alpha particles are the least penetrating. They are stopped by a few centimetres of air or by a sheet of paper. Beta particles pass through paper but are stopped by a few millimetres of aluminium. Gamma rays are the most penetrating. They pass through paper and thin aluminium, and it takes thick lead or concrete to absorb most of them.',
  'gcse-physics-result-contamination-and-irradiation':
    'Irradiation is when an object is exposed to radiation from a source outside it. Exposure to alpha, beta or gamma radiation does not make the object radioactive, and it stops when the source is taken away. Contamination is when unwanted radioactive atoms get onto or into an object. The object is then exposed until the atoms are removed or have decayed. Outside the body, a source of alpha particles is a small hazard, because the particles are stopped by air or the outer layer of the skin. Inside the body it is a large hazard, because the particles are absorbed by nearby living cells and damage them.',
  'gcse-physics-result-half-life-and-activity':
    'The activity of a radioactive source is the number of nuclei that decay each second. It is measured in becquerels (Bq). The half-life is the time it takes for the activity of the source to fall to half of its starting value. After each further half-life, the activity halves again.',
};

test('the three atoms and radioactivity definitions keep the words the owner approved', () => {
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
  'gcse-physics-9-1-4-0101': [],
  'gcse-physics-9-1-4-0102': [],
  'gcse-physics-9-1-4-0103': [],
  'gcse-physics-9-1-4-0104': [],
  'gcse-physics-9-2-5-0101': ['gcse-physics-result-penetration-of-radiation'],
  'gcse-physics-9-2-5-0102': ['gcse-physics-result-penetration-of-radiation'],
  'gcse-physics-9-2-5-0103': ['gcse-physics-result-penetration-of-radiation'],
  'gcse-physics-9-2-5-0104': ['gcse-physics-result-penetration-of-radiation'],
  'gcse-physics-9-2-6-0101': ['gcse-physics-result-contamination-and-irradiation'],
  'gcse-physics-9-2-6-0102': ['gcse-physics-result-contamination-and-irradiation'],
  'gcse-physics-9-2-6-0103': ['gcse-physics-result-contamination-and-irradiation'],
  'gcse-physics-9-5-2-0101': ['gcse-physics-result-half-life-and-activity'],
  'gcse-physics-9-5-2-0102': ['gcse-physics-result-half-life-and-activity'],
  'gcse-physics-9-5-2-0103': ['gcse-physics-result-half-life-and-activity'],
};

test('every atoms and radioactivity question says what it rests on', () => {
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
  'gcse-physics-9-1-4-0101': [1, '6 protons and 6 neutrons; 6 protons and 8 neutrons'],
  'gcse-physics-9-1-4-0102': [1, 'neutron'],
  'gcse-physics-9-1-4-0103': [2, '35'],
  'gcse-physics-9-1-4-0104': [1, 'They all have the same number of protons.'],
  'gcse-physics-9-2-5-0101': [1, 'beta'],
  'gcse-physics-9-2-5-0102': [1, 'gamma'],
  'gcse-physics-9-2-5-0103': [1, 'Alpha particles are stopped by a few centimetres of air.'],
  'gcse-physics-9-2-5-0104': [1, 'Alpha and beta'],
  'gcse-physics-9-2-6-0101': [1, 'contamination'],
  'gcse-physics-9-2-6-0102': [1, 'No, because no radioactive atoms got onto them.'],
  'gcse-physics-9-2-6-0103': [
    1,
    'Inside the body, the alpha particles are absorbed by living cells.',
  ],
  'gcse-physics-9-5-2-0101': [3, '100'],
  'gcse-physics-9-5-2-0102': [1, '1 : 16'],
  'gcse-physics-9-5-2-0103': [3, '5'],
};

test('every physics atoms and radioactivity question keeps its marks and its right answer', () => {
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
  'gcse-physics-9-1-4-0103': ([protons, neutrons, fewer]) => protons + neutrons - fewer,
  'gcse-physics-9-5-2-0101': ([halfLife, start, time]) => start / 2 ** (time / halfLife),
  'gcse-physics-9-5-2-0103': ([time, start, end]) => time / Math.log2(start / end),
};

test('the figures in each physics atoms and radioactivity question give its answer', () => {
  const numeric = setItems().filter((i) => i.type === 'numeric');
  assert.deepEqual(numeric.map((i) => i.id).sort(), Object.keys(SUMS));
  for (const i of numeric) {
    const result = SUMS[i.id](numbers(i.prompt));
    assert.ok(Math.abs(result - Number(i.answer.value)) < 1e-9, `${i.id}: ${result}`);
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-physics-9-1-4-0101': 'a03f2359ac84',
  'gcse-physics-9-1-4-0102': 'a214a8890a5a',
  'gcse-physics-9-1-4-0103': '9fcc41c03717',
  'gcse-physics-9-1-4-0104': 'e2476515e66a',
  'gcse-physics-9-2-5-0101': '60ff6c533626',
  'gcse-physics-9-2-5-0102': 'd5c238a19403',
  'gcse-physics-9-2-5-0103': '4791aff63220',
  'gcse-physics-9-2-5-0104': 'd409b9597b71',
  'gcse-physics-9-2-6-0101': '29b7097b5220',
  'gcse-physics-9-2-6-0102': '5df7f475d46d',
  'gcse-physics-9-2-6-0103': '907c25bb563f',
  'gcse-physics-9-5-2-0101': 'f89b4ac60d34',
  'gcse-physics-9-5-2-0102': 'b7e77dc4c8c4',
  'gcse-physics-9-5-2-0103': '7b788d1f77c9',
};

test('every physics atoms and radioactivity question keeps its agreed wording and mark scheme', () => {
  assert.deepEqual(Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)])), WORDING);
});

test('the physics atoms and radioactivity mark schemes add up, and every sum written out is right', () => {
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
