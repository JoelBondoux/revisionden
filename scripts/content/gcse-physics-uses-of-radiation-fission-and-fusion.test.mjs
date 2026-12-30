// GCSE Physics understanding questions written by hand (S8): uses of radiation, fission and fusion.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-9-3-1': 3,
  'gcse-physics-9-3-2': 3,
  'gcse-physics-9-4-1': 4,
  'gcse-physics-9-4-2': 4,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics uses of radiation, fission and fusion set has fourteen draft questions, each with a hint and explanation', () => {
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
test('every quote in the physics uses of radiation, fission and fusion set is one already checked in the DfE document', () => {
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

test('multiple choice in the physics uses of radiation, fission and fusion set does not give the answer away', () => {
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

test('no two physics uses of radiation, fission and fusion questions open the same way', () => {
  const openings = setItems().map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, openings.length, openings.join('\n'));
});

test('every learning point in the uses of radiation, fission and fusion set has at least three questions', () => {
  const points = {};
  for (const i of setItems()) points[i.learning_point] = (points[i.learning_point] ?? 0) + 1;
  assert.equal(Object.keys(points).length, 4);
  for (const [point, n] of Object.entries(points)) assert.ok(n >= 3, `${point}: ${n}`);
});

// The DfE lines name these ideas but do not state them, so each is a definition for the owner's
// individual approval (decision 0008). Any change to the words must fail here.
const DEFINITIONS = {
  'gcse-physics-result-half-life-and-hazard':
    'For the same number of unstable nuclei, a material with a short half-life has a higher activity than one with a long half-life. It is very hazardous at first, but its activity falls quickly. A material with a long half-life has a lower activity, but it stays radioactive for a very long time, so people and the environment must be protected from it for longer. The hazard also depends on the type of radiation and on whether the material is inside or outside the body.',
  'gcse-physics-result-radiation-in-medicine':
    'To explore organs inside the body, a small amount of a radioactive substance, called a tracer, is put into the body. A detector outside the body picks up the gamma rays that come out. Gamma rays are used because most of them can pass out through the body. The tracer should have a half-life long enough for the scan to be done, but short enough for its activity to fall soon afterwards. To destroy unwanted tissue, such as a tumour, a high dose of radiation is directed at it to kill its cells. The dose to the healthy tissue around it is kept as low as possible.',
  'gcse-physics-result-nuclear-fission':
    'Nuclear fission is the splitting of a large, unstable nucleus, such as uranium-235. The nucleus usually absorbs a neutron before it splits. It splits into two smaller nuclei and emits two or three neutrons and gamma rays. Energy is released, and most of it is transferred to the kinetic energy of the smaller nuclei and the neutrons. The neutrons can be absorbed by other uranium-235 nuclei, which then split and emit more neutrons. This is a chain reaction.',
  'gcse-physics-result-nuclear-fusion':
    'Nuclear fusion is the joining of two light nuclei to form a heavier nucleus. For example, hydrogen nuclei join to form helium nuclei in the Sun. The total mass after the fusion is slightly less than the total mass before it, because some of the mass is converted into the energy of radiation.',
};

test('the four uses of radiation, fission and fusion definitions keep the words the owner approved', () => {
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
  'gcse-physics-9-3-1-0101': ['gcse-physics-result-half-life-and-hazard'],
  'gcse-physics-9-3-1-0102': ['gcse-physics-result-half-life-and-hazard'],
  'gcse-physics-9-3-1-0103': ['gcse-physics-result-half-life-and-hazard'],
  'gcse-physics-9-3-2-0101': ['gcse-physics-result-radiation-in-medicine'],
  'gcse-physics-9-3-2-0102': [
    'gcse-physics-result-radiation-in-medicine',
    'gcse-physics-result-penetration-of-radiation',
  ],
  'gcse-physics-9-3-2-0103': ['gcse-physics-result-radiation-in-medicine'],
  'gcse-physics-9-4-1-0101': ['gcse-physics-result-nuclear-fission'],
  'gcse-physics-9-4-1-0102': ['gcse-physics-result-nuclear-fission'],
  'gcse-physics-9-4-1-0103': [
    'gcse-physics-result-nuclear-fission',
    'gcse-physics-result-balancing-decay-equations',
  ],
  'gcse-physics-9-4-1-0104': ['gcse-physics-result-nuclear-fission'],
  'gcse-physics-9-4-2-0101': ['gcse-physics-result-nuclear-fusion'],
  'gcse-physics-9-4-2-0102': ['gcse-physics-result-nuclear-fusion'],
  'gcse-physics-9-4-2-0103': ['gcse-physics-result-nuclear-fusion'],
  'gcse-physics-9-4-2-0104': ['gcse-physics-result-nuclear-fusion'],
};

test('every uses of radiation, fission and fusion question says what it rests on', () => {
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
  'gcse-physics-9-3-1-0101': [1, 'Sample P has the higher activity.'],
  'gcse-physics-9-3-1-0102': [1, 'Y'],
  'gcse-physics-9-3-1-0103': [1, 'Its activity falls very slowly as time passes.'],
  'gcse-physics-9-3-2-0101': [1, 'a tracer'],
  'gcse-physics-9-3-2-0102': [1, 'Gamma rays can pass out of the body to the detector.'],
  'gcse-physics-9-3-2-0103': [1, 'To give a lower dose to the healthy tissue around it'],
  'gcse-physics-9-4-1-0101': [1, 'fission'],
  'gcse-physics-9-4-1-0102': [1, 'a neutron'],
  'gcse-physics-9-4-1-0103': [3, '3'],
  'gcse-physics-9-4-1-0104': [1, 'The neutrons from the fission make other nuclei split.'],
  'gcse-physics-9-4-2-0101': [1, 'fusion'],
  'gcse-physics-9-4-2-0102': [1, 'less'],
  'gcse-physics-9-4-2-0103': [1, 'It has been converted into the energy of radiation.'],
  'gcse-physics-9-4-2-0104': [1, 'Hydrogen nuclei join to form a helium nucleus.'],
};

test('every physics uses of radiation, fission and fusion question keeps its marks and its right answer', () => {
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
  'gcse-physics-9-4-1-0103': ([uranium, barium, krypton]) => uranium + 1 - barium - krypton,
};

test('the figures in each physics uses of radiation, fission and fusion question give its answer', () => {
  const numeric = setItems().filter((i) => i.type === 'numeric');
  assert.deepEqual(numeric.map((i) => i.id).sort(), Object.keys(SUMS));
  for (const i of numeric) {
    const result = SUMS[i.id](numbers(i.prompt));
    assert.ok(Math.abs(result - Number(i.answer.value)) < 1e-9, `${i.id}: ${result}`);
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-physics-9-3-1-0101': '5f1066b752e2',
  'gcse-physics-9-3-1-0102': 'af33c83def24',
  'gcse-physics-9-3-1-0103': '06d4904f521f',
  'gcse-physics-9-3-2-0101': '4cbb0880112e',
  'gcse-physics-9-3-2-0102': '351cbd82444d',
  'gcse-physics-9-3-2-0103': '514190201bcf',
  'gcse-physics-9-4-1-0101': '0f542d76ba78',
  'gcse-physics-9-4-1-0102': '4114617349ea',
  'gcse-physics-9-4-1-0103': '5df61d1f66cc',
  'gcse-physics-9-4-1-0104': '923c00c5e734',
  'gcse-physics-9-4-2-0101': 'e0e4c5d7f66e',
  'gcse-physics-9-4-2-0102': 'bcedb79249ad',
  'gcse-physics-9-4-2-0103': '4f5a4fddee9c',
  'gcse-physics-9-4-2-0104': '16959314aadc',
};

test('every physics uses of radiation, fission and fusion question keeps its agreed wording and mark scheme', () => {
  assert.deepEqual(Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)])), WORDING);
});

test('the physics uses of radiation, fission and fusion mark schemes add up, and every sum written out is right', () => {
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
