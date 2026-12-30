// GCSE Physics understanding questions written by hand (S8): light and the spectrum.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-5-1-1': 3,
  'gcse-physics-5-2-1': 3,
  'gcse-physics-5-2-3': 3,
  'gcse-physics-5-6-1': 3,
  'gcse-physics-5-6-2': 3,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics light and the spectrum set has fifteen draft questions, each with a hint and explanation', () => {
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
test('every quote in the physics light and the spectrum set is one already checked in the DfE document', () => {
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

test('multiple choice in the physics light and the spectrum set does not give the answer away', () => {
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

test('no two physics light and the spectrum questions open the same way', () => {
  const openings = setItems().map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, openings.length, openings.join('\n'));
});

test('every learning point in the light and the spectrum set has at least three questions', () => {
  const points = {};
  for (const i of setItems()) points[i.learning_point] = (points[i.learning_point] ?? 0) + 1;
  assert.equal(Object.keys(points).length, 5);
  for (const [point, n] of Object.entries(points)) assert.ok(n >= 3, `${point}: ${n}`);
});

// The DfE lines name these ideas but do not state them, so each is a definition for the owner's
// individual approval (decision 0008). Any change to the words must fail here.
const DEFINITIONS = {
  'gcse-physics-result-light-as-a-wave':
    'Light is an electromagnetic wave. Like all electromagnetic waves, it is transverse and does not need a material to travel through, so it can travel through a vacuum. In a vacuum, all electromagnetic waves travel at the same speed, about 300 000 000 m/s. Sound is not an electromagnetic wave. It is caused by vibrating particles, so it cannot travel through a vacuum.',
  'gcse-physics-result-wavelength-and-materials':
    'How well a material absorbs, transmits, refracts or reflects electromagnetic waves can depend on their wavelength. For example, a brick wall can transmit some radio waves but does not transmit visible light. When a wave passes into a material where it travels more slowly, its frequency stays the same and its wavelength becomes shorter. If the wave meets the boundary at an angle to the normal, it also changes direction. This is refraction. In glass, violet light travels slightly more slowly than red light, so violet light changes direction more. This is why a prism can split white light into colours.',
  'gcse-physics-result-radiation-from-atoms-and-nuclei':
    'When electrons in an atom move between energy levels, the atom can emit or absorb electromagnetic waves such as visible light, ultra-violet waves and X-rays. Changes in the nucleus of an atom can emit gamma rays. A bigger change in energy gives radiation with a higher frequency. Changes in a nucleus usually involve much more energy than changes in the outer electrons of an atom, so gamma rays have much higher frequencies than visible light.',
  'gcse-physics-result-drawing-ray-diagrams':
    'In a ray diagram, each ray is a straight line with an arrow that shows its direction. At the point where a ray meets a surface, draw the normal as a dashed line at right angles to the surface, and measure the angles from it. When a ray passes through a glass block with parallel sides, it bends towards the normal as it enters and away from the normal as it leaves. The ray that leaves is parallel to the ray that entered, but is shifted to one side.',
};

test('the four light and the spectrum definitions keep the words the owner approved', () => {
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
  'gcse-physics-5-1-1-0101': ['gcse-physics-result-light-as-a-wave'],
  'gcse-physics-5-1-1-0102': ['gcse-physics-result-light-as-a-wave'],
  'gcse-physics-5-1-1-0103': ['gcse-physics-result-light-as-a-wave'],
  'gcse-physics-5-2-1-0101': [
    'gcse-physics-result-wavelength-and-materials',
    'gcse-physics-result-wave-speed',
  ],
  'gcse-physics-5-2-1-0102': ['gcse-physics-result-wavelength-and-materials'],
  'gcse-physics-5-2-1-0103': ['gcse-physics-result-wavelength-and-materials'],
  'gcse-physics-5-2-3-0101': ['gcse-physics-result-radiation-from-atoms-and-nuclei'],
  'gcse-physics-5-2-3-0102': ['gcse-physics-result-radiation-from-atoms-and-nuclei'],
  'gcse-physics-5-2-3-0103': ['gcse-physics-result-radiation-from-atoms-and-nuclei'],
  'gcse-physics-5-6-1-0101': ['gcse-physics-result-wave-speed'],
  'gcse-physics-5-6-1-0102': ['gcse-physics-result-wave-speed'],
  'gcse-physics-5-6-1-0103': [
    'gcse-physics-result-wave-speed',
    'gcse-physics-result-light-as-a-wave',
  ],
  'gcse-physics-5-6-2-0101': [
    'gcse-physics-result-drawing-ray-diagrams',
    'gcse-physics-result-reflection-and-refraction',
  ],
  'gcse-physics-5-6-2-0102': [
    'gcse-physics-result-drawing-ray-diagrams',
    'gcse-physics-result-reflection-and-refraction',
  ],
  'gcse-physics-5-6-2-0103': ['gcse-physics-result-drawing-ray-diagrams'],
};

test('every light and the spectrum question says what it rests on', () => {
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
  'gcse-physics-5-1-1-0101': [1, 'electromagnetic waves'],
  'gcse-physics-5-1-1-0102': [1, 'Light does not need a material to travel through.'],
  'gcse-physics-5-1-1-0103': [1, 'transverse'],
  'gcse-physics-5-2-1-0101': [1, 'it gets shorter'],
  'gcse-physics-5-2-1-0102': [
    1,
    'Colours with different wavelengths travel at different speeds in glass.',
  ],
  'gcse-physics-5-2-1-0103': [1, 'It affects waves of different wavelengths differently.'],
  'gcse-physics-5-2-3-0101': [1, 'gamma rays'],
  'gcse-physics-5-2-3-0102': [1, 'Electrons move to lower energy levels.'],
  'gcse-physics-5-2-3-0103': [1, 'They involve much more energy.'],
  'gcse-physics-5-6-1-0101': [2, '3'],
  'gcse-physics-5-6-1-0102': [3, '200'],
  'gcse-physics-5-6-1-0103': [1, 'it decreases'],
  'gcse-physics-5-6-2-0101': [1, 'At right angles to the surface of the mirror'],
  'gcse-physics-5-6-2-0102': [3, '60'],
  'gcse-physics-5-6-2-0103': [1, 'Parallel to the ray that entered, but shifted to one side'],
};

test('every physics light and the spectrum question keeps its marks and its right answer', () => {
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
  'gcse-physics-5-6-1-0101': ([frequency, speed]) => speed / frequency,
  'gcse-physics-5-6-1-0102': ([wavelength, speed, , mega]) => speed / wavelength / mega,
  'gcse-physics-5-6-2-0102': ([between, incidence]) => between - incidence,
};

test('the figures in each physics light and the spectrum question give its answer', () => {
  const numeric = setItems().filter((i) => i.type === 'numeric');
  assert.deepEqual(numeric.map((i) => i.id).sort(), Object.keys(SUMS));
  for (const i of numeric) {
    const result = SUMS[i.id](numbers(i.prompt));
    assert.ok(Math.abs(result - Number(i.answer.value)) < 1e-9, `${i.id}: ${result}`);
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-physics-5-1-1-0101': '3e391bb092ff',
  'gcse-physics-5-1-1-0102': '532c9fb59b34',
  'gcse-physics-5-1-1-0103': '4e340da6fc00',
  'gcse-physics-5-2-1-0101': 'c98494f13b18',
  'gcse-physics-5-2-1-0102': 'c2b1936a62b1',
  'gcse-physics-5-2-1-0103': 'c44cb13bb3f9',
  'gcse-physics-5-2-3-0101': 'b0870622f2fe',
  'gcse-physics-5-2-3-0102': '0deacc29ab25',
  'gcse-physics-5-2-3-0103': '4ddde98e677f',
  'gcse-physics-5-6-1-0101': '76372a5e60a7',
  'gcse-physics-5-6-1-0102': 'b2e219f3ca0d',
  'gcse-physics-5-6-1-0103': '218aea101e64',
  'gcse-physics-5-6-2-0101': '371a431a0f6e',
  'gcse-physics-5-6-2-0102': '03e55005ec9a',
  'gcse-physics-5-6-2-0103': 'e8f829f7e006',
};

test('every physics light and the spectrum question keeps its agreed wording and mark scheme', () => {
  assert.deepEqual(Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)])), WORDING);
});

test('the physics light and the spectrum mark schemes add up, and every sum written out is right', () => {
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
