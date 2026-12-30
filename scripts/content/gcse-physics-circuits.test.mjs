// GCSE Physics understanding questions written by hand (S8): circuits and mains.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { AWAITING_APPROVAL } from './awaiting-approval.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-6-2-1': 5,
  'gcse-physics-6-3-1': 4,
  'gcse-physics-6-3-2': 4,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics circuits and mains set has thirteen draft questions, each with a hint and explanation', () => {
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
test('every quote in the physics circuits and mains set is one already checked in the DfE document', () => {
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

test('multiple choice in the physics circuits and mains set does not give the answer away', () => {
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

test('no two physics circuits and mains questions open the same way', () => {
  const openings = setItems().map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, openings.length, openings.join('\n'));
});

test('every learning point in the circuits and mains set has at least three questions', () => {
  const points = {};
  for (const i of setItems()) points[i.learning_point] = (points[i.learning_point] ?? 0) + 1;
  assert.equal(Object.keys(points).length, 3);
  for (const [point, n] of Object.entries(points)) assert.ok(n >= 3, `${point}: ${n}`);
});

// The DfE lines name these ideas but do not state them, so each is a definition for the owner's
// individual approval (decision 0008). Any change to the words must fail here.
const DEFINITIONS = {
  'gcse-physics-result-series-and-parallel':
    'In a series circuit, the components are joined one after another in a single loop, so the same current passes through each of them. In a parallel circuit, the components are on separate branches, so the current splits between the branches. When two resistors are in series, the current has to pass through both, so the total resistance is greater than that of either resistor. When two resistors are in parallel, the current has an extra path, so the total resistance is less than that of either resistor.',
  'gcse-physics-result-direct-and-alternating':
    'A direct voltage always acts in the same direction, so it makes a current that always flows the same way (d.c.). An alternating voltage keeps reversing its direction, so the current keeps reversing too (a.c.). The frequency of an alternating supply is the number of complete cycles each second.',
  'gcse-physics-result-mains-wires':
    'The live wire carries the alternating potential difference from the supply. The neutral wire completes the circuit and is close to 0 V. The earth wire is a safety wire at 0 V, and carries a current only if there is a fault. The potential difference is about 230 V between the live and neutral wires, about 230 V between the live and earth wires, and close to 0 V between the neutral and earth wires. When a switch in the live wire is open, the part of the live wire between the supply and the switch is still at about 230 V. A person touching it could complete a circuit to the ground, so a current could pass through their body.',
};

test('the three circuits and mains definitions keep the words the owner approved', () => {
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

test('a circuits or mains question that rests on a definition says so', () => {
  // The DfE line itself gives the type, frequency and voltage of the UK supply.
  const items = setItems().filter((i) => i.id !== 'gcse-physics-6-3-1-0104');
  assert.equal(items.length, 12);
  for (const i of items) {
    assert.ok(
      i.relies_on?.some((r) => r in DEFINITIONS),
      i.id,
    );
    // Finding the time for one cycle also needs the 50 Hz that the DfE line states.
    const supports = i.id === 'gcse-physics-6-3-1-0101' ? ['question', 'answer'] : ['question'];
    assert.deepEqual(i.citations[0].supports, supports, i.id);
    const { notes } = i.verification.checks.find((c) => c.name === 'grounded-writing');
    assert.match(notes, /definition result in relies_on \(decision 0008\)/, i.id);
  }
});

// Marks for every question, with the right option, word or number. A changed key must fail here.
const KEYS = {
  'gcse-physics-6-2-1-0101': [1, 'parallel'],
  'gcse-physics-6-2-1-0102': [1, '8 Ω'],
  'gcse-physics-6-2-1-0103': [1, 'It increases, because there is an extra path for the current.'],
  'gcse-physics-6-2-1-0104': [2, '0.55'],
  'gcse-physics-6-2-1-0105': [1, 'dimmer'],
  'gcse-physics-6-3-1-0101': [3, '0.02'],
  'gcse-physics-6-3-1-0102': [1, 'It is an alternating supply, because it changes direction.'],
  'gcse-physics-6-3-1-0103': [1, 'direct'],
  'gcse-physics-6-3-1-0104': [1, 'Alternating, with a frequency of 50 Hz and about 230 V'],
  'gcse-physics-6-3-2-0101': [1, 'earth'],
  'gcse-physics-6-3-2-0102': [1, 'The neutral wire and the earth wire'],
  'gcse-physics-6-3-2-0103': [
    1,
    'That part is still at about 230 V, so a current could pass through you.',
  ],
  'gcse-physics-6-3-2-0104': [1, 'neutral'],
};

test('every physics circuits and mains question keeps its marks and its right answer', () => {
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
  'gcse-physics-6-2-1-0104': ([total, branch]) => total - branch,
  // The student recalls the 50 Hz, so the question gives no figures.
  'gcse-physics-6-3-1-0101': () => 1 / 50,
};

test('the figures in each physics circuits and mains question give its answer', () => {
  const numeric = setItems().filter((i) => i.type === 'numeric');
  assert.deepEqual(numeric.map((i) => i.id).sort(), Object.keys(SUMS));
  for (const i of numeric) {
    const result = SUMS[i.id](numbers(i.prompt));
    assert.ok(Math.abs(result - Number(i.answer.value)) < 1e-9, `${i.id}: ${result}`);
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-physics-6-2-1-0101': '195ef85a00fb',
  'gcse-physics-6-2-1-0102': '4422292429ef',
  'gcse-physics-6-2-1-0103': '0c3caae28ae2',
  'gcse-physics-6-2-1-0104': '1d20763903db',
  'gcse-physics-6-2-1-0105': '70a1f87db817',
  'gcse-physics-6-3-1-0101': '1cdc0199de1f',
  'gcse-physics-6-3-1-0102': 'da3da14afe5f',
  'gcse-physics-6-3-1-0103': '612259df49ea',
  'gcse-physics-6-3-1-0104': 'bab5c29bf66a',
  'gcse-physics-6-3-2-0101': '7f1efccd9c59',
  'gcse-physics-6-3-2-0102': '22a92440072b',
  'gcse-physics-6-3-2-0103': '962bb5846e27',
  'gcse-physics-6-3-2-0104': '4db68f15db16',
};

test('every physics circuits and mains question keeps its agreed wording and mark scheme', () => {
  assert.deepEqual(Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)])), WORDING);
});

test('the physics circuits and mains mark schemes add up, and every sum written out is right', () => {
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
