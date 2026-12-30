// GCSE Physics understanding questions written by hand (S8): waves at boundaries.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-4-2-1': 3,
  'gcse-physics-4-2-2': 3,
  'gcse-physics-4-2-3': 4,
  'gcse-physics-4-3-2': 3,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics waves at boundaries set has thirteen draft questions, each with a hint and explanation', () => {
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
test('every quote in the physics waves at boundaries set is one already checked in the DfE document', () => {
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

test('multiple choice in the physics waves at boundaries set does not give the answer away', () => {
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

test('no two physics waves at boundaries questions open the same way', () => {
  const openings = setItems().map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, openings.length, openings.join('\n'));
});

test('every learning point in the waves at boundaries set has at least three questions', () => {
  const points = {};
  for (const i of setItems()) points[i.learning_point] = (points[i.learning_point] ?? 0) + 1;
  assert.equal(Object.keys(points).length, 4);
  for (const [point, n] of Object.entries(points)) assert.ok(n >= 3, `${point}: ${n}`);
});

// The DfE lines name these ideas but do not state them, so each is a definition for the owner's
// individual approval (decision 0008). Any change to the words must fail here.
const DEFINITIONS = {
  'gcse-physics-result-waves-at-boundaries':
    'When a wave reaches the boundary between two materials, it can be reflected, transmitted or absorbed. A reflected wave goes back into the first material. A transmitted wave passes into the second material and carries on through it. When a wave is absorbed, its energy is transferred to the material. More than one of these can happen at the same time, and the total energy stays the same.',
  'gcse-physics-result-sound-and-hearing':
    'When a sound wave in air reaches a solid, the changes in air pressure can make the solid vibrate. A vibrating solid can also make sound waves in the air around it. In the ear, sound waves make the eardrum vibrate. The vibrations pass through small bones to the inner ear, and this causes the sensation of sound. A solid object vibrates well only at some frequencies, so this process works only over a limited range of frequencies. The range of normal human hearing is from about 20 Hz to 20 000 Hz.',
  'gcse-physics-result-waves-for-detection':
    "Ultrasound is sound with a frequency above 20 000 Hz. It is partly reflected at a boundary between two different materials, such as two types of tissue in the body. The time taken for the reflections to return shows how far away each boundary is, and a computer can use this to make an image. In echo sounding, a pulse of sound is sent down through water and is reflected by the sea bed. The pulse travels down and back, so it travels twice the depth of the water. Earthquakes produce P-waves and S-waves. P-waves are longitudinal and can travel through solids and liquids. S-waves are transverse and cannot travel through a liquid. S-waves do not pass through the Earth's core, which is evidence that part of the core is liquid.",
  'gcse-physics-result-sound-changing-medium':
    'When a sound wave passes from one medium into another, its frequency stays the same. Its speed usually changes. Wave speed equals frequency multiplied by wavelength, so the wavelength changes in the same proportion as the speed. If the speed doubles, the wavelength doubles.',
};

test('the four waves at boundaries definitions keep the words the owner approved', () => {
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
  'gcse-physics-4-2-1-0101': ['gcse-physics-result-waves-at-boundaries'],
  'gcse-physics-4-2-1-0102': ['gcse-physics-result-waves-at-boundaries'],
  'gcse-physics-4-2-1-0103': ['gcse-physics-result-waves-at-boundaries'],
  'gcse-physics-4-2-2-0101': ['gcse-physics-result-sound-and-hearing'],
  'gcse-physics-4-2-2-0102': ['gcse-physics-result-sound-and-hearing'],
  'gcse-physics-4-2-2-0103': ['gcse-physics-result-sound-and-hearing'],
  'gcse-physics-4-2-3-0101': [
    'gcse-physics-result-waves-for-detection',
    'gcse-physics-result-distance-speed-time',
  ],
  'gcse-physics-4-2-3-0102': ['gcse-physics-result-waves-for-detection'],
  'gcse-physics-4-2-3-0103': ['gcse-physics-result-waves-for-detection'],
  'gcse-physics-4-2-3-0104': ['gcse-physics-result-waves-for-detection'],
  'gcse-physics-4-3-2-0101': ['gcse-physics-result-sound-changing-medium'],
  'gcse-physics-4-3-2-0102': [
    'gcse-physics-result-sound-changing-medium',
    'gcse-physics-result-wave-speed',
  ],
  'gcse-physics-4-3-2-0103': ['gcse-physics-result-sound-changing-medium'],
};

test('every waves at boundaries question says what it rests on', () => {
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
  'gcse-physics-4-2-1-0101': [1, 'reflected'],
  'gcse-physics-4-2-1-0102': [1, 'The glass becomes slightly warmer.'],
  'gcse-physics-4-2-1-0103': [2, '9'],
  'gcse-physics-4-2-2-0101': [1, 'the eardrum'],
  'gcse-physics-4-2-2-0102': [1, 'About 20 Hz to 20 000 Hz'],
  'gcse-physics-4-2-2-0103': [1, 'The parts of the ear do not vibrate well enough.'],
  'gcse-physics-4-2-3-0101': [3, '300'],
  'gcse-physics-4-2-3-0102': [1, 'P-waves'],
  'gcse-physics-4-2-3-0103': [1, 'Part of the core is liquid.'],
  'gcse-physics-4-2-3-0104': [1, 'It is partly reflected back to the detector.'],
  'gcse-physics-4-3-2-0101': [1, 'stays the same'],
  'gcse-physics-4-3-2-0102': [3, '3'],
  'gcse-physics-4-3-2-0103': [1, 'It becomes four times as long.'],
};

test('every physics waves at boundaries question keeps its marks and its right answer', () => {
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
  'gcse-physics-4-2-1-0103': ([total, reflected, transmitted]) => total - reflected - transmitted,
  'gcse-physics-4-2-3-0101': ([time, speed]) => (speed * time) / 2,
  'gcse-physics-4-3-2-0102': ([frequency, , water]) => water / frequency,
};

test('the figures in each physics waves at boundaries question give its answer', () => {
  const numeric = setItems().filter((i) => i.type === 'numeric');
  assert.deepEqual(numeric.map((i) => i.id).sort(), Object.keys(SUMS));
  for (const i of numeric) {
    const result = SUMS[i.id](numbers(i.prompt));
    assert.ok(Math.abs(result - Number(i.answer.value)) < 1e-9, `${i.id}: ${result}`);
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-physics-4-2-1-0101': '19f1a414bddf',
  'gcse-physics-4-2-1-0102': '9159955e896c',
  'gcse-physics-4-2-1-0103': 'a292e51ff4f9',
  'gcse-physics-4-2-2-0101': 'fb336b13a05a',
  'gcse-physics-4-2-2-0102': '56e7827a8ac8',
  'gcse-physics-4-2-2-0103': '5fd0df9e49df',
  'gcse-physics-4-2-3-0101': '1a4f9cc1c7ff',
  'gcse-physics-4-2-3-0102': '94feb7af926d',
  'gcse-physics-4-2-3-0103': 'f863c3c1783f',
  'gcse-physics-4-2-3-0104': 'c596a920d3e9',
  'gcse-physics-4-3-2-0101': 'd9cf34e4004b',
  'gcse-physics-4-3-2-0102': '7ad5fe31061e',
  'gcse-physics-4-3-2-0103': '7550e31784bf',
};

test('every physics waves at boundaries question keeps its agreed wording and mark scheme', () => {
  assert.deepEqual(Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)])), WORDING);
});

test('the physics waves at boundaries mark schemes add up, and every sum written out is right', () => {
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
