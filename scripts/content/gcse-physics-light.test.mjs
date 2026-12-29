// GCSE Physics understanding questions written by hand (S8): light, colour and radiation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-5-3-1': 6,
  'gcse-physics-5-4-1': 4,
  'gcse-physics-5-5-1': 3,
  'gcse-physics-5-5-2': 4,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics light, colour and radiation set has seventeen draft questions, each with a hint and explanation', () => {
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
test('every quote in the physics light, colour and radiation set is one already checked in the DfE document', () => {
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

test('multiple choice in the physics light, colour and radiation set does not give the answer away', () => {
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

test('no two physics light, colour and radiation questions open the same way', () => {
  const openings = setItems().map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, openings.length, openings.join('\n'));
});

test('every learning point in the light, colour and radiation set has at least three questions', () => {
  const points = {};
  for (const i of setItems()) points[i.learning_point] = (points[i.learning_point] ?? 0) + 1;
  assert.equal(Object.keys(points).length, 5);
  for (const [point, n] of Object.entries(points)) assert.ok(n >= 3, `${point}: ${n}`);
});

// The DfE lines name these ideas but do not state them, so each is a definition for the owner's
// individual approval (decision 0008). Any change to the words must fail here.
const DEFINITIONS = {
  'gcse-physics-result-reflection-and-refraction':
    'The normal is a line at right angles to a surface, drawn where a ray of light meets it. Angles of incidence, reflection and refraction are measured from the normal. When a ray is reflected, the angle of reflection equals the angle of incidence. When a ray passes into a material where light travels more slowly, it bends towards the normal. When it passes into a material where light travels faster, it bends away from the normal. A ray travelling along the normal does not bend.',
  'gcse-physics-result-convex-and-concave-lenses':
    'A convex lens brings rays of light that are parallel to its axis together at its principal focus. A concave lens spreads these rays out, so that they seem to come from its principal focus. The focal length is the distance from the centre of the lens to the principal focus. Rays of light meet at a real image, so it can be shown on a screen. They only seem to come from a virtual image. A convex lens forms a real image of an object further away than the focal length, and a virtual image of an object closer than the focal length. A concave lens always forms a virtual image of an object.',
  'gcse-physics-result-colour-of-objects':
    'White light is a mixture of all the colours of visible light. The colour of an object that light cannot pass through depends on which colours it reflects and which it absorbs. An object that reflects no light looks black. A colour filter transmits (lets through) some colours and absorbs the others. In specular reflection, a smooth surface reflects parallel rays in a single direction. In scattering, light is sent in many different directions, for example by a rough surface.',
  'gcse-physics-result-radiation-and-temperature':
    'The hotter a body is, the more radiation it emits each second, and the shorter the wavelength at which this radiation is most intense. When energy is transferred to and from a body only by radiation, its temperature rises if it absorbs radiation faster than it emits it, falls if it emits radiation faster than it absorbs it, and stays constant if the two rates are equal.',
};

test('the four light and radiation definitions keep the words the owner approved', () => {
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

test('a light or radiation question that rests on a definition says so, and cites its DfE line for the question only', () => {
  // The DfE line itself states that all bodies emit radiation, which answers 5-5-1-0101.
  const items = setItems().filter((i) => i.id !== 'gcse-physics-5-5-1-0101');
  assert.equal(items.length, 16);
  for (const i of items) {
    assert.ok(
      i.relies_on?.some((r) => r in DEFINITIONS),
      i.id,
    );
    assert.deepEqual(i.citations[0].supports, ['question'], i.id);
    const { notes } = i.verification.checks.find((c) => c.name === 'grounded-writing');
    assert.match(notes, /definition result in relies_on \(decision 0008\)/, i.id);
  }
});

// Marks for every question, with the right option, word or number. A changed key must fail here.
const KEYS = {
  'gcse-physics-5-3-1-0101': [2, '55'],
  'gcse-physics-5-3-1-0102': [1, '25°'],
  'gcse-physics-5-3-1-0103': [1, 'away from the normal'],
  'gcse-physics-5-3-1-0104': [1, 'They spread out and seem to come from the principal focus.'],
  'gcse-physics-5-3-1-0105': [1, 'virtual'],
  'gcse-physics-5-3-1-0106': [1, 'convex'],
  'gcse-physics-5-4-1-0101': [1, 'black'],
  'gcse-physics-5-4-1-0102': [1, 'It transmits green light and absorbs the other colours.'],
  'gcse-physics-5-4-1-0103': [1, 'The paper scatters the light, but the mirror does not.'],
  'gcse-physics-5-4-1-0104': [1, 'specular'],
  'gcse-physics-5-5-1-0101': [1, 'Both of them, because all objects emit radiation'],
  'gcse-physics-5-5-1-0102': [1, 'It is more intense, and strongest at a shorter wavelength.'],
  'gcse-physics-5-5-1-0103': [1, 'X'],
  'gcse-physics-5-5-2-0101': [3, '8400'],
  'gcse-physics-5-5-2-0102': [1, 'The rock now emits radiation as fast as it absorbs it.'],
  'gcse-physics-5-5-2-0103': [1, 'It rises until the two rates are equal again.'],
  'gcse-physics-5-5-2-0104': [1, 'it falls'],
};

test('every physics light, colour and radiation question keeps its marks and its right answer', () => {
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
  // The normal is at 90° to the mirror.
  'gcse-physics-5-3-1-0101': ([angle]) => 90 - angle,
  'gcse-physics-5-5-2-0101': ([absorbed, emitted, time]) => (absorbed - emitted) * time,
};

test('the figures in each physics light, colour and radiation question give its answer', () => {
  const numeric = setItems().filter((i) => i.type === 'numeric');
  assert.deepEqual(numeric.map((i) => i.id).sort(), Object.keys(SUMS));
  for (const i of numeric) {
    const result = SUMS[i.id](numbers(i.prompt));
    assert.ok(Math.abs(result - Number(i.answer.value)) < 1e-9, `${i.id}: ${result}`);
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-physics-5-3-1-0101': '5f8a525c18ef',
  'gcse-physics-5-3-1-0102': '641a755583bf',
  'gcse-physics-5-3-1-0103': '7daa84d262e0',
  'gcse-physics-5-3-1-0104': 'aef607e9c044',
  'gcse-physics-5-3-1-0105': '8bbda1c93c7b',
  'gcse-physics-5-3-1-0106': '9a972e218fed',
  'gcse-physics-5-4-1-0101': 'b9336878715f',
  'gcse-physics-5-4-1-0102': '91faea4ac0a7',
  'gcse-physics-5-4-1-0103': '810659c5650c',
  'gcse-physics-5-4-1-0104': '4207521b5daf',
  'gcse-physics-5-5-1-0101': '74e7c29d8c45',
  'gcse-physics-5-5-1-0102': 'bf8379d3ce41',
  'gcse-physics-5-5-1-0103': '7f7cf2e43c41',
  'gcse-physics-5-5-2-0101': '4322fb026b38',
  'gcse-physics-5-5-2-0102': 'd59c196f6db1',
  'gcse-physics-5-5-2-0103': 'a518ce3e73f6',
  'gcse-physics-5-5-2-0104': '9d5727d0d25e',
};

test('every physics light, colour and radiation question keeps its agreed wording and mark scheme', () => {
  assert.deepEqual(Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)])), WORDING);
});

test('the physics light, colour and radiation mark schemes add up, and every sum written out is right', () => {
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
