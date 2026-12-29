// GCSE Physics understanding questions written by hand (S8): pressure and particles.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-2-3-2': 3,
  'gcse-physics-2-3-3': 5,
  'gcse-physics-8-2-2': 4,
  'gcse-physics-8-2-3': 3,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics pressure and particles set has fifteen draft questions, each with a hint and explanation', () => {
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
test('every quote in the physics pressure and particles set is one already checked in the DfE document', () => {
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

test('multiple choice in the physics pressure and particles set does not give the answer away', () => {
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

test('no two physics pressure and particles questions open the same way', () => {
  const openings = setItems().map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, openings.length, openings.join('\n'));
});

test('every learning point in the pressure and particles set has at least three questions', () => {
  const points = {};
  for (const i of setItems()) points[i.learning_point] = (points[i.learning_point] ?? 0) + 1;
  assert.equal(Object.keys(points).length, 4);
  for (const [point, n] of Object.entries(points)) assert.ok(n >= 3, `${point}: ${n}`);
});

// The DfE lines name these ideas but do not state them, so each is a definition for the owner's
// individual approval (decision 0008). Any change to the words must fail here.
const DEFINITIONS = {
  'gcse-physics-result-atmospheric-pressure':
    "The Earth's atmosphere is a layer of air that is thin compared with the size of the Earth. Atmospheric pressure is caused by air molecules colliding with surfaces. The higher you go, the less dense the air is and the less air there is above you, so the weight of the air above you is smaller. This is why atmospheric pressure decreases as height increases.",
  'gcse-physics-result-liquid-pressure-and-floating':
    'The pressure in a liquid increases with depth, because there is a greater weight of liquid above. At the same depth, the pressure is greater in a denser liquid. The pressure at the bottom of an object in a liquid is greater than the pressure at its top, so the liquid exerts a resultant upwards force on it, called upthrust. When an object floats at rest, the upthrust is equal to its weight. An object sinks if its weight is greater than the upthrust on it when it is completely under the surface.',
  'gcse-physics-result-heat-capacity-and-latent-heat':
    'The specific heat capacity of a substance is the energy needed to raise the temperature of 1 kg of the substance by 1 °C. The specific latent heat of a substance is the energy needed to change the state of 1 kg of the substance with no change in temperature.',
  'gcse-physics-result-gas-temperature-and-pressure':
    'The molecules of a gas are always moving in random directions. The higher the temperature of the gas, the faster its molecules move on average. The pressure of the gas is caused by its molecules colliding with the walls of the container. When a fixed amount of gas is heated at constant volume, its molecules hit the walls harder and more often, so the pressure increases.',
};

test('the four pressure and particles definitions keep the words the owner approved', () => {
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
  'gcse-physics-2-3-2-0101': ['gcse-physics-result-atmospheric-pressure'],
  'gcse-physics-2-3-2-0102': ['gcse-physics-result-atmospheric-pressure'],
  'gcse-physics-2-3-2-0103': ['gcse-physics-result-atmospheric-pressure'],
  'gcse-physics-2-3-3-0101': ['gcse-physics-result-liquid-pressure-and-floating'],
  'gcse-physics-2-3-3-0102': ['gcse-physics-result-liquid-pressure-and-floating'],
  'gcse-physics-2-3-3-0103': ['gcse-physics-result-liquid-pressure-and-floating'],
  'gcse-physics-2-3-3-0104': ['gcse-physics-result-liquid-pressure-and-floating'],
  'gcse-physics-2-3-3-0105': ['gcse-physics-result-liquid-pressure-and-floating'],
  'gcse-physics-8-2-2-0101': ['gcse-physics-result-heat-capacity-and-latent-heat'],
  'gcse-physics-8-2-2-0102': ['gcse-physics-result-heat-capacity-and-latent-heat'],
  'gcse-physics-8-2-2-0103': [
    'gcse-physics-result-specific-heat-capacity',
    'gcse-physics-result-heat-capacity-and-latent-heat',
  ],
  'gcse-physics-8-2-2-0104': ['gcse-physics-result-heat-capacity-and-latent-heat'],
  'gcse-physics-8-2-3-0101': ['gcse-physics-result-gas-temperature-and-pressure'],
  'gcse-physics-8-2-3-0102': ['gcse-physics-result-gas-temperature-and-pressure'],
  'gcse-physics-8-2-3-0103': ['gcse-physics-result-gas-temperature-and-pressure'],
};

test('every pressure and particles question says what it rests on', () => {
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
  'gcse-physics-2-3-2-0101': [1, 'There is less air above the climber, so its weight is smaller.'],
  'gcse-physics-2-3-2-0102': [1, 'expands'],
  'gcse-physics-2-3-2-0103': [1, 'Air molecules collide with the glass and push on it.'],
  'gcse-physics-2-3-3-0101': [1, 'bottom'],
  'gcse-physics-2-3-3-0102': [1, 'sea'],
  'gcse-physics-2-3-3-0103': [1, 'The upthrust is equal to the weight.'],
  'gcse-physics-2-3-3-0104': [1, 'The pressure is greater at the bottom than at the top.'],
  'gcse-physics-2-3-3-0105': [2, '3'],
  'gcse-physics-8-2-2-0101': [1, 'specific latent heat'],
  'gcse-physics-8-2-2-0102': [1, 'The energy needed to heat 1 kg of it by 1 °C'],
  'gcse-physics-8-2-2-0103': [2, '900'],
  'gcse-physics-8-2-2-0104': [1, 'It changes its state but does not raise its temperature.'],
  'gcse-physics-8-2-3-0101': [1, 'The molecules move faster, so they hit the walls harder.'],
  'gcse-physics-8-2-3-0102': [1, 'decreases'],
  'gcse-physics-8-2-3-0103': [1, 'increases'],
};

test('every physics pressure and particles question keeps its marks and its right answer', () => {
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
  'gcse-physics-2-3-3-0105': ([air, water]) => air - water,
  'gcse-physics-8-2-2-0103': ([energy, mass, rise]) => energy / (mass * rise),
};

test('the figures in each physics pressure and particles question give its answer', () => {
  const numeric = setItems().filter((i) => i.type === 'numeric');
  assert.deepEqual(numeric.map((i) => i.id).sort(), Object.keys(SUMS));
  for (const i of numeric) {
    const result = SUMS[i.id](numbers(i.prompt));
    assert.ok(Math.abs(result - Number(i.answer.value)) < 1e-9, `${i.id}: ${result}`);
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-physics-2-3-2-0101': '83ad9702695f',
  'gcse-physics-2-3-2-0102': 'a7583d011281',
  'gcse-physics-2-3-2-0103': '8d12d3ff684c',
  'gcse-physics-2-3-3-0101': '0d61a79b20c8',
  'gcse-physics-2-3-3-0102': '9fa52e8e92fe',
  'gcse-physics-2-3-3-0103': '7b18c233e2c6',
  'gcse-physics-2-3-3-0104': '3fd664d3816e',
  'gcse-physics-2-3-3-0105': 'a0310151ad68',
  'gcse-physics-8-2-2-0101': '4ae80a548544',
  'gcse-physics-8-2-2-0102': '690d4e909995',
  'gcse-physics-8-2-2-0103': 'd960a3ca6205',
  'gcse-physics-8-2-2-0104': '7e351fc11302',
  'gcse-physics-8-2-3-0101': '185af3788be6',
  'gcse-physics-8-2-3-0102': '40858e40bd09',
  'gcse-physics-8-2-3-0103': 'bbdf2ef30a37',
};

test('every physics pressure and particles question keeps its agreed wording and mark scheme', () => {
  assert.deepEqual(Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)])), WORDING);
});

test('the physics pressure and particles mark schemes add up, and every sum written out is right', () => {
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
