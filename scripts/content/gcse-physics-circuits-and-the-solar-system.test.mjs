// GCSE Physics understanding questions written by hand (S8): circuits and the solar system.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = { 'gcse-physics-6-2-2': 4, 'gcse-physics-6-6-2': 4, 'gcse-physics-10-1-1': 4 };
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics circuits and the solar system set has twelve draft questions, each with a hint and explanation', () => {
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
test('every quote in the physics circuits and the solar system set is one already checked in the DfE document', () => {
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

test('multiple choice in the physics circuits and the solar system set does not give the answer away', () => {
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

test('no two physics circuits and the solar system questions open the same way', () => {
  const openings = setItems().map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, openings.length, openings.join('\n'));
});

test('every learning point in the circuits and the solar system set has at least three questions', () => {
  const points = {};
  for (const i of setItems()) points[i.learning_point] = (points[i.learning_point] ?? 0) + 1;
  assert.equal(Object.keys(points).length, 3);
  for (const [point, n] of Object.entries(points)) assert.ok(n >= 3, `${point}: ${n}`);
});

// The DfE lines name these ideas but do not state them, so each is a definition for the owner's
// individual approval (decision 0008). Any change to the words must fail here.
const DEFINITIONS = {
  'gcse-physics-result-series-circuits-and-components':
    'In a series circuit, the current is the same in every component. The potential differences across the components add up to the potential difference of the supply, and the total resistance is the sum of the separate resistances. An ammeter is connected in series, and a voltmeter is connected across a component, in parallel with it. The resistance of a thermistor falls when its temperature rises. The resistance of a light-dependent resistor (LDR) falls when the light on it gets brighter. A diode lets a current pass in one direction only.',
  'gcse-physics-result-graphs-of-components':
    'These graphs have the current on the vertical axis and the potential difference on the horizontal axis. For a resistor at a constant temperature, the graph is a straight line through the origin. The resistor is a linear component, and its resistance is constant. For a filament lamp, the graph is a curve that gets less steep as the potential difference increases. The filament gets hotter, so its resistance increases. For a diode, there is almost no current when the potential difference is in the reverse direction. In the forward direction, the current rises steeply once the potential difference is large enough. Filament lamps and diodes are non-linear components.',
  'gcse-physics-result-the-solar-system':
    'The Sun is a star at the centre of the solar system. Eight planets orbit it. In order from the Sun, they are Mercury, Venus, Earth, Mars, Jupiter, Saturn, Uranus and Neptune. The four planets closest to the Sun are small and rocky, and they take less time to orbit the Sun. The other four are much larger. Dwarf planets, such as Pluto, also orbit the Sun. A moon is a natural satellite that orbits a planet or a dwarf planet. An artificial satellite is made by people and launched into orbit, for example around the Earth.',
};

test('the three circuits and the solar system definitions keep the words the owner approved', () => {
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
  'gcse-physics-6-2-2-0101': [
    'gcse-physics-result-series-circuits-and-components',
    'gcse-physics-result-potential-difference',
  ],
  'gcse-physics-6-2-2-0102': ['gcse-physics-result-series-circuits-and-components'],
  'gcse-physics-6-2-2-0103': ['gcse-physics-result-series-circuits-and-components'],
  'gcse-physics-6-2-2-0104': ['gcse-physics-result-series-circuits-and-components'],
  'gcse-physics-6-6-2-0101': ['gcse-physics-result-graphs-of-components'],
  'gcse-physics-6-6-2-0102': ['gcse-physics-result-graphs-of-components'],
  'gcse-physics-6-6-2-0103': ['gcse-physics-result-graphs-of-components'],
  'gcse-physics-6-6-2-0104': [
    'gcse-physics-result-graphs-of-components',
    'gcse-physics-result-potential-difference',
  ],
  'gcse-physics-10-1-1-0101': ['gcse-physics-result-the-solar-system'],
  'gcse-physics-10-1-1-0102': ['gcse-physics-result-the-solar-system'],
  'gcse-physics-10-1-1-0103': ['gcse-physics-result-the-solar-system'],
  'gcse-physics-10-1-1-0104': ['gcse-physics-result-the-solar-system'],
};

test('every circuits and the solar system question says what it rests on', () => {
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
  'gcse-physics-6-2-2-0101': [3, '0.5'],
  'gcse-physics-6-2-2-0102': [2, '7.5'],
  'gcse-physics-6-2-2-0103': [1, 'It increases, because the resistance of the thermistor falls.'],
  'gcse-physics-6-2-2-0104': [1, 'a light-dependent resistor'],
  'gcse-physics-6-6-2-0101': [1, 'A straight line through the origin'],
  'gcse-physics-6-6-2-0102': [1, 'a diode'],
  'gcse-physics-6-6-2-0103': [1, 'The filament gets hotter, so its resistance increases.'],
  'gcse-physics-6-6-2-0104': [3, '7'],
  'gcse-physics-10-1-1-0101': [1, 'Mercury'],
  'gcse-physics-10-1-1-0102': [1, 'It is natural, but the satellite was made by people.'],
  'gcse-physics-10-1-1-0103': [1, 'They are smaller and take less time to orbit the Sun.'],
  'gcse-physics-10-1-1-0104': [1, 'a dwarf planet'],
};

test('every physics circuits and the solar system question keeps its marks and its right answer', () => {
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
  'gcse-physics-6-2-2-0101': ([supply, first, second]) => supply / (first + second),
  'gcse-physics-6-2-2-0102': ([supply, lamp]) => supply - lamp,
  'gcse-physics-6-6-2-0104': ([v1, i1, v2, i2]) => v2 / i2 - v1 / i1,
};

test('the figures in each physics circuits and the solar system question give its answer', () => {
  const numeric = setItems().filter((i) => i.type === 'numeric');
  assert.deepEqual(numeric.map((i) => i.id).sort(), Object.keys(SUMS));
  for (const i of numeric) {
    const result = SUMS[i.id](numbers(i.prompt));
    assert.ok(Math.abs(result - Number(i.answer.value)) < 1e-9, `${i.id}: ${result}`);
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-physics-6-2-2-0101': 'dc8be0498cd8',
  'gcse-physics-6-2-2-0102': '9fb4e0a255cc',
  'gcse-physics-6-2-2-0103': 'fb36d4412053',
  'gcse-physics-6-2-2-0104': '03f92b19bfea',
  'gcse-physics-6-6-2-0101': '5c1c39ee40ce',
  'gcse-physics-6-6-2-0102': 'ccbd6659657b',
  'gcse-physics-6-6-2-0103': '4279559061d0',
  'gcse-physics-6-6-2-0104': '655876f5be9c',
  'gcse-physics-10-1-1-0101': '75101d75572c',
  'gcse-physics-10-1-1-0102': '0a3a58b3ca57',
  'gcse-physics-10-1-1-0103': '0c2fe78cffa7',
  'gcse-physics-10-1-1-0104': '90da717f357b',
};

test('every physics circuits and the solar system question keeps its agreed wording and mark scheme', () => {
  assert.deepEqual(Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)])), WORDING);
});

test('the physics circuits and the solar system mark schemes add up, and every sum written out is right', () => {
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
