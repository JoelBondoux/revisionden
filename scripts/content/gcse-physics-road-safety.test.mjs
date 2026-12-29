// GCSE Physics understanding questions written by hand (S8): physics road safety.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-3-3-1': 3,
  'gcse-physics-3-3-2': 3,
  'gcse-physics-3-3-3': 6,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics road safety set has twelve draft questions, every quote found and every sum checked', () => {
  const counts = {};
  for (const i of setItems()) {
    counts[i.topic] = (counts[i.topic] ?? 0) + 1;
    const passed = (name) =>
      i.verification.checks.some((c) => c.name === name && c.result === 'pass');
    assert.equal(i.verification.status, 'draft', i.id);
    assert.ok(passed('quote-check'), `${i.id}: quote-check`);
    assert.ok(passed('human-approval'), `${i.id}: human-approval`);
    if (i.type === 'numeric') assert.ok(passed('maths-engine'), `${i.id}: maths-engine`);
    assert.ok(i.hint && i.explanation && i.learning_point, i.id);
  }
  assert.deepEqual(counts, COUNTS);
});

test('multiple choice in the physics road safety set does not give the answer away', () => {
  const items = setItems();
  const choice = items.filter((i) => i.type === 'multiple_choice');
  assert.ok(choice.length > 0 && choice.length <= items.length / 2, 'at most half');
  const positions = [0, 0, 0, 0];
  for (const i of choice) {
    assert.equal(i.options.length, 4, i.id);
    assert.equal(i.marks, 1, `${i.id}: multiple choice is worth 1 mark`);
    positions[i.answer.option] += 1;
    const right = i.options[i.answer.option].length;
    const wrong = i.options.filter((_, n) => n !== i.answer.option).map((o) => o.length);
    assert.ok(right <= Math.max(...wrong) + 8, `${i.id}: the right option stands out as longest`);
    assert.ok(right >= Math.min(...wrong) - 8, `${i.id}: the right option stands out as shortest`);
  }
  assert.ok(
    Math.max(...positions) <= Math.ceil(choice.length / 4),
    `answer positions ${positions}`,
  );
});

// A student may use another correct method, so the mark scheme names it.
const OTHER_METHODS = [
  ['gcse-physics-3-3-1-0101', 'M1 for 0.24 = 0.5 × 10 × t² (or t² = 2 × 0.24 ÷ 10)'],
  ['gcse-physics-3-3-1-0101', 'M1 for 0.24 ÷ 5 (or 0.48 ÷ 10)'],
  ['gcse-physics-3-3-3-0103', 'M1 for 16 ÷ 0.080 (or 16 ÷ 8.0)'],
  ['gcse-physics-3-3-3-0103', 'A1 for 200 (or 2)'],
  ['gcse-physics-3-3-3-0105', 'M1 for 0.5 × 1200 × 20² (or 20² ÷ (2 × 40), or 40 ÷ 10)'],
  ['gcse-physics-3-3-3-0105', 'A1 for 240 000 (or 5, or 4)'],
  ['gcse-physics-3-3-3-0105', 'M1 for 240 000 ÷ 40 (or 1200 × 5, or 1200 × 20 ÷ 4)'],
  ['gcse-physics-3-3-3-0106', 'M1 for 7000 ÷ 70 (or 70 × 25)'],
  ['gcse-physics-3-3-3-0106', 'A1 for 100 (or 1750)'],
  ['gcse-physics-3-3-3-0106', 'M1 for 25 ÷ 100 (or 1750 ÷ 7000)'],
];

test('the mark schemes allow the other valid method', () => {
  for (const [id, line] of OTHER_METHODS) {
    const { mark_scheme: scheme } = setItems().find((i) => i.id === id);
    assert.ok(scheme.includes(line), `${id}: ${line}`);
  }
});

// Owner, 2026-12-23: the values in one question are given to the same number of significant figures.
// "20" can be 1 or 2, so a value has a range, and the ranges must overlap. Counts, times of day and
// "1 hour" or "1 minute" (exact) are left out.
const UNIT = String.raw`(?:m\/s²|m\/s|km\/h|N\/kg|N\/m|N m|TWh|kg|km|cm|mm|m|s|seconds|N|J|V|A)(?![A-Za-z/])`;
const figures = (number) => {
  const digits = number.replaceAll(' ', '').replace(/^0?\./, '').replace(/^0+/, '');
  const most = digits.replace('.', '').length;
  return [number.includes('.') ? most : digits.replace(/0+$/, '').length, most];
};
test('physics road safety: the values in a question match in significant figures', () => {
  const official = new Set([]);
  for (const i of setItems().filter((q) => !official.has(q.id))) {
    const words = [i.prompt, ...(i.options?.[0]?.match(/^About/) ? [] : (i.options ?? []))].join(
      ' ',
    );
    const ranges = [...words.matchAll(new RegExp(String.raw`(\d[\d ]*(?:\.\d+)?) ${UNIT}`, 'g'))]
      .filter((m) => Number(m[1].replaceAll(' ', '')) !== 0)
      .map((m) => figures(m[1]));
    if (!ranges.length) continue;
    const least = Math.max(...ranges.map((r) => r[0]));
    const most = Math.min(...ranges.map((r) => r[1]));
    assert.ok(least <= most, `${i.id}: ${words}`);
  }
});

// Marks for every question, with the right option or the number. A changed key must fail here.
const ROAD_SAFETY_KEYS = {
  'gcse-physics-3-3-1-0101': [3, '0.22'],
  'gcse-physics-3-3-1-0102': [2, '0.25'],
  'gcse-physics-3-3-1-0103': [1],
  'gcse-physics-3-3-2-0101': [3, '52'],
  'gcse-physics-3-3-2-0102': [1, '72 m'],
  'gcse-physics-3-3-2-0103': [1],
  'gcse-physics-3-3-3-0101': [1, "The passenger's deceleration is smaller."],
  'gcse-physics-3-3-3-0102': [1, 'It carries on forwards at its original speed.'],
  'gcse-physics-3-3-3-0103': [3, '25'],
  'gcse-physics-3-3-3-0104': [1, 'About 40 000 N'],
  'gcse-physics-3-3-3-0105': [4, '6000'],
  'gcse-physics-3-3-3-0106': [4, '0.25'],
};

test('every physics road safety question keeps its marks and its right answer', () => {
  const found = Object.fromEntries(
    setItems().map((i) => {
      const key = i.type === 'multiple_choice' ? i.options[i.answer.option] : i.answer.value;
      return [i.id, key === undefined ? [i.marks] : [i.marks, key]];
    }),
  );
  assert.deepEqual(found, ROAD_SAFETY_KEYS);
});

// The prompt's own figures must give the answer, so a slip in either one fails here. Left out:
// questions with no figures to work from (alcohol, the seat belt and the loose bag).
// The option nearest the worked value, each size of number compared as a ratio.
const closest = (value, options, sizes = {}) => {
  const gaps = options.map((option) => {
    const [, number, unit] = /(\d[\d ]*(?:\.\d+)?) (\S+?),?(?: |$)/.exec(option);
    return Math.abs(Math.log((Number(number.replaceAll(' ', '')) * (sizes[unit] ?? 1)) / value));
  });
  return gaps.indexOf(Math.min(...gaps));
};
const ROAD_SAFETY_SUMS = {
  'gcse-physics-3-3-1-0101': ([d, half, g]) => Number(Math.sqrt(d / (half * g)).toPrecision(2)),
  'gcse-physics-3-3-1-0102': ([a, b, , c, d]) => (a + b + c + d) / 4,
  'gcse-physics-3-3-1-0103': ([priya, sam]) => (priya < sam ? 'Priya' : 'Sam'),
  'gcse-physics-3-3-2-0101': ([v, t, braking]) => v * t + braking,
  'gcse-physics-3-3-2-0102': ([dry], options) => closest(2 * dry, options),
  'gcse-physics-3-3-3-0103': ([braking, v, t]) => v / t / braking,
  'gcse-physics-3-3-3-0104': ([m, v, t], options) => closest((m * v) / t, options),
  'gcse-physics-3-3-3-0105': ([m, v, d]) => (0.5 * m * v ** 2) / d,
  'gcse-physics-3-3-3-0106': ([m, v, f]) => v / (f / m),
};

test('the figures in each physics road safety question give its answer', () => {
  const numbers = (text) =>
    [...text.matchAll(/\d+(?: \d{3}(?!\d))*(?:\.\d+)?/g)].map((m) =>
      Number(m[0].replaceAll(' ', '')),
    );
  const items = setItems();
  for (const [id, work] of Object.entries(ROAD_SAFETY_SUMS)) {
    const item = items.find((i) => i.id === id);
    const result = work(numbers(item.prompt), item.options);
    if (item.type === 'multiple_choice') assert.equal(result, item.answer.option, id);
    else if (item.type === 'short_answer') assert.equal(result, item.answer.accepted[0], id);
    else assert.ok(Math.abs(result - Number(item.answer.value)) < 1e-6, `${id}: ${result}`);
  }
});

const DEFINITIONS = new Set(
  content.standardResults
    .flatMap((f) => f.data.results)
    .filter((r) => r.route === 'definition')
    .map((r) => r.id),
);

test('a question that rests on a definition result says so, and claims no more for its quote', () => {
  const items = setItems().filter((i) => i.relies_on?.some((r) => DEFINITIONS.has(r)));
  for (const i of items) {
    const { notes } = i.verification.checks.find((c) => c.name === 'grounded-writing');
    assert.doesNotMatch(notes, /Every fact/, i.id);
    assert.match(notes, /definition result in relies_on \(decision 0008\)/, i.id);
  }
});

test('a DfE line that only names the topic is cited for the question, not the answer', () => {
  for (const id of [
    'gcse-physics-3-3-1-0101',
    'gcse-physics-3-3-1-0102',
    'gcse-physics-3-3-1-0103',
  ]) {
    const { citations } = setItems().find((i) => i.id === id);
    for (const c of citations) assert.deepEqual(c.supports, ['question'], id);
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const ROAD_SAFETY_WORDING = {
  'gcse-physics-3-3-1-0101': '7888fef3a1ae',
  'gcse-physics-3-3-1-0102': '0ada2086bbd9',
  'gcse-physics-3-3-1-0103': '295bb0c0a31a',
  'gcse-physics-3-3-2-0101': '7613ce736e95',
  'gcse-physics-3-3-2-0102': '9a85037b48eb',
  'gcse-physics-3-3-2-0103': '58661a7e7afa',
  'gcse-physics-3-3-3-0101': '0ef2a9ab3905',
  'gcse-physics-3-3-3-0102': 'd0cfd01f554f',
  'gcse-physics-3-3-3-0103': 'ac847acbdd7f',
  'gcse-physics-3-3-3-0104': 'e45f86a1d30b',
  'gcse-physics-3-3-3-0105': '1c43d199144d',
  'gcse-physics-3-3-3-0106': '67801712d6e3',
};

test('every physics road safety question keeps its agreed wording and mark scheme', () => {
  const found = Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)]));
  assert.deepEqual(found, ROAD_SAFETY_WORDING);
});

test('the physics road safety mark schemes add up, and every sum written out is right', () => {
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

// The owner's rule: no two questions may feel the same, here or in the motion sets before it.
test('no two physics motion or road safety questions open the same way', () => {
  const items = content.items
    .map(({ data }) => data)
    .filter((i) => /^gcse-physics-3-(1-[1-4]|3-[1-3]|4-1)$/.test(i.topic) && !i.template);
  assert.ok(items.length > setItems().length);
  const openings = items.map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, items.length, openings.join('\n'));
});

// The app shows the first accepted answer, so it must be a word the question offers.
test('the alcohol question shows its answer in the words it asks for', () => {
  const { answer, prompt } = setItems().find((i) => i.id === 'gcse-physics-3-3-2-0103');
  assert.equal(answer.accepted[0], 'increases');
  assert.ok(answer.accepted.includes('increase'));
  assert.match(prompt, /Answer increases, decreases or stays the same\./);
});

test('the wet road question gives the Highway Code rule it uses', () => {
  const { prompt, hint } = setItems().find((i) => i.id === 'gcse-physics-3-3-2-0102');
  assert.equal(
    prompt,
    'The Highway Code says that in wet weather, stopping distances will be at least double those on dry roads. At a certain speed, a car needs 36 m to stop on a dry road. What is the least distance it will need to stop at the same speed on a wet road?',
  );
  assert.equal(hint, 'Which words in the rule tell you how the two distances compare?');
});

// The wet road question gives the Highway Code rule itself, and no other question may.
test('no other physics road safety question gives away the wet road answer', () => {
  for (const i of setItems().filter((q) => q.id !== 'gcse-physics-3-3-2-0102'))
    assert.doesNotMatch(`${i.prompt} ${i.hint} ${i.options ?? ''}`, /wet|rain|double/i, i.id);
});

// The DfE's Higher part of 3.3.3 is estimating the forces, so no core question may ask for a force.
test('core questions on large decelerations never ask for the size of a force', () => {
  const core = setItems().filter((i) => i.learning_point === 'gcse-physics-3-3-3-lp-core');
  assert.equal(core.length, 3);
  for (const i of core)
    assert.doesNotMatch(`${i.prompt} ${i.options ?? ''} ${i.answer.unit ?? ''}`, /\bN\b/, i.id);
});

// A pupil who only copies a number from the question must not score.
test('no physics road safety answer is a number already in its question', () => {
  for (const i of setItems().filter((q) => q.type === 'numeric')) {
    const given = [...i.prompt.matchAll(/\d+(?: \d{3}(?!\d))*(?:\.\d+)?/g)].map((m) =>
      Number(m[0].replaceAll(' ', '')),
    );
    assert.ok(!given.includes(Number(i.answer.value)), `${i.id}: ${i.answer.value}`);
  }
});
