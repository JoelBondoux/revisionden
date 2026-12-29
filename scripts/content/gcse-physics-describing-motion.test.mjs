// GCSE Physics understanding questions written by hand (S8): physics describing motion.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-3-1-2': 6,
  'gcse-physics-3-1-4': 3,
  'gcse-physics-3-4-1': 3,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics describing motion set has twelve draft questions, every quote found and every sum checked', () => {
  const counts = {};
  for (const i of setItems()) {
    counts[i.topic] = (counts[i.topic] ?? 0) + 1;
    const passed = (name) =>
      i.verification.checks.some((c) => c.name === name && c.result === 'pass');
    assert.equal(i.verification.status, 'draft', i.id);
    assert.ok(passed('quote-check'), `${i.id}: quote-check`);
    if (i.type === 'numeric') assert.ok(passed('maths-engine'), `${i.id}: maths-engine`);
    assert.ok(i.hint && i.explanation && i.learning_point, i.id);
  }
  assert.deepEqual(counts, COUNTS);
});

test('the owner has approved every physics describing motion question', () => {
  for (const i of setItems()) {
    const approvals = i.verification.checks.filter((c) => c.name === 'human-approval');
    assert.deepEqual(
      approvals.map((c) => [c.tool, c.result]),
      [['human:owner', 'pass']],
      i.id,
    );
  }
});

test('multiple choice in the physics describing motion set does not give the answer away', () => {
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
    Math.min(...positions) >= 1 && Math.max(...positions) <= 2,
    `answer positions ${positions}`,
  );
});

// A student may use another correct method, so the mark scheme names it.
const OTHER_METHODS = [
  ['gcse-physics-3-1-4-0101', 'M1 for (2.8 + 3.1 + 3.1) ÷ 3 (or 3 × 1.5)'],
  ['gcse-physics-3-1-4-0101', 'M1 for 1.5 ÷ 3 (or 4.5 ÷ 9)'],
  ['gcse-physics-3-1-2-0102', 'M1 for 40 ÷ 2.0 (or 2.0 × a free fall value from 9.6 to 10)'],
  ['gcse-physics-3-4-1-0101', 'M1 for 54000 ÷ 3600 (or 0.3 ÷ 54)'],
  ['gcse-physics-3-4-1-0101', 'M1 for 300 ÷ 15 (or 0.3 ÷ 54 × 3600)'],
  ['gcse-physics-3-4-1-0102', 'M1 for 3600 ÷ 30 (or 45 ÷ 30)'],
  ['gcse-physics-3-4-1-0102', 'M1 for 45 × 120 (or 1.5 × 3600)'],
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
test('physics describing motion: the values in a question match in significant figures', () => {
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

// The owner's rule: no two questions may feel the same. Only one question asks which of four things
// is fastest, and no two open with the same four words.
test('no two physics motion questions feel the same', () => {
  const motion = content.items
    .map(({ data }) => data)
    .filter((i) => /^gcse-physics-3-(1-[1-4]|4-1)$/.test(i.topic) && !i.template);
  const openings = motion.map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, motion.length, openings.join('\n'));
  const rank = motion.filter((i) => /fastest|has the greatest/.test(i.prompt)).map((i) => i.id);
  assert.deepEqual(rank, ['gcse-physics-3-4-1-0103']);
});

// Pupils must recall the acceleration in free fall, so no question may give it away.
test('no typical value question states the acceleration in free fall before it is answered', () => {
  const items = setItems().filter((i) => i.topic === 'gcse-physics-3-1-2');
  assert.equal(items.length, 6);
  for (const i of items)
    for (const text of [i.prompt, i.hint, ...(i.options ?? [])])
      assert.doesNotMatch(text, /(?<![\d.])(9\.[6-9]\d*|10(\.0+)?) ?(m\/s²|m\/s\^2|N\/kg)/, i.id);
});

test('any accepted value of free fall gives the same roller coaster answer', () => {
  const item = setItems().find((i) => i.id === 'gcse-physics-3-1-2-0102');
  for (const freeFall of [9.6, 9.8, 9.81, 10])
    assert.equal(String(Math.round(40 / 2 / freeFall)), item.answer.value);
  assert.match(item.prompt, /to the nearest whole number/);
});

// Marks for every question, with the right option or the number. A changed key must fail here.
const DESCRIBING_MOTION_KEYS = {
  'gcse-physics-3-1-2-0101': [1, 'About 3 m/s²'],
  'gcse-physics-3-1-2-0102': [2, '2'],
  'gcse-physics-3-1-2-0103': [1, '9.8'],
  'gcse-physics-3-1-2-0104': [1, 'About 1.6 km'],
  'gcse-physics-3-1-2-0105': [1, '5.6'],
  'gcse-physics-3-1-2-0106': [1],
  'gcse-physics-3-1-4-0101': [3, '0.5'],
  'gcse-physics-3-1-4-0102': [1, 'From 10 s to 20 s'],
  'gcse-physics-3-1-4-0103': [4, '0.5'],
  'gcse-physics-3-4-1-0101': [3, '20'],
  'gcse-physics-3-4-1-0102': [3, '5.4'],
  'gcse-physics-3-4-1-0103': [1, 'One that travels 1.5 km in 1 minute'],
};

test('every physics describing motion question keeps its marks and its right answer', () => {
  const found = Object.fromEntries(
    setItems().map((i) => {
      const key = i.type === 'multiple_choice' ? i.options[i.answer.option] : i.answer.value;
      return [i.id, key === undefined ? [i.marks] : [i.marks, key]];
    }),
  );
  assert.deepEqual(found, DESCRIBING_MOTION_KEYS);
});

// The prompt's own figures must give the answer, so a slip in either one fails here. Left out:
// questions with no figures to work from (counting forces, a typical value to recall).
const largest = (values) => values.indexOf(Math.max(...values));
// The option nearest the worked value, each size of number compared as a ratio.
const closest = (value, options, sizes = {}) => {
  const gaps = options.map((option) => {
    const [, number, unit] = /(\d[\d ]*(?:\.\d+)?) (\S+?),?(?: |$)/.exec(option);
    return Math.abs(Math.log((Number(number.replaceAll(' ', '')) * (sizes[unit] ?? 1)) / value));
  });
  return gaps.indexOf(Math.min(...gaps));
};
const DESCRIBING_MOTION_SUMS = {
  'gcse-physics-3-1-2-0101': ([t, v], options) => closest(v / t, options),
  'gcse-physics-3-1-2-0102': ([v, t]) => Math.round(v / t / 9.8),
  'gcse-physics-3-1-2-0104': ([minutes], options) =>
    closest((1.3 * minutes * 60) / 1000, options, { km: 1, m: 0.001 }),
  'gcse-physics-3-1-2-0106': ([t, p, q, r]) =>
    ['P', 'Q', 'R'][[p, q, r].findIndex((d) => d / t >= 4.5 && d / t <= 6.7)],
  'gcse-physics-3-1-4-0101': ([d, a, b, c]) => d / ((a + b + c) / 3),
  'gcse-physics-3-1-4-0102': (n) => largest([n[4] - n[2], n[6] - n[4], n[8] - n[6], n[10] - n[8]]),
  'gcse-physics-3-1-4-0103': ([card, t1, gap, t2]) => (card / t2 - card / t1) / gap,
  'gcse-physics-3-4-1-0101': ([v, d]) => d / ((v * 1000) / 3600),
  'gcse-physics-3-4-1-0102': ([mm, s, hours]) => (mm * ((hours * 3600) / s)) / 1000,
};

test('the figures in each physics describing motion question give its answer', () => {
  const numbers = (text) =>
    [...text.matchAll(/\d+(?: \d{3}(?!\d))*(?:\.\d+)?/g)].map((m) =>
      Number(m[0].replaceAll(' ', '')),
    );
  const items = setItems();
  for (const [id, work] of Object.entries(DESCRIBING_MOTION_SUMS)) {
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
  for (const id of ['gcse-physics-3-4-1-0102']) {
    const { citations } = setItems().find((i) => i.id === id);
    for (const c of citations) assert.deepEqual(c.supports, ['question'], id);
  }
});

test('the typical value questions say what the engine did not check', () => {
  for (const id of ['gcse-physics-3-1-2-0103', 'gcse-physics-3-1-2-0105']) {
    const { verification } = setItems().find((i) => i.id === id);
    assert.match(
      verification.checks.find((c) => c.name === 'maths-engine').notes,
      /The engine confirms only/,
      id,
    );
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const DESCRIBING_MOTION_WORDING = {
  'gcse-physics-3-1-2-0101': 'aacb7674c41b',
  'gcse-physics-3-1-2-0102': 'a014e1138a4b',
  'gcse-physics-3-1-2-0103': '55f5d2551ac3',
  'gcse-physics-3-1-2-0104': 'b46af31d89e9',
  'gcse-physics-3-1-2-0105': '1b3d04613a75',
  'gcse-physics-3-1-2-0106': '0e99b6ffcb03',
  'gcse-physics-3-1-4-0101': 'ae8a471125d7',
  'gcse-physics-3-1-4-0102': '7255d0c26eec',
  'gcse-physics-3-1-4-0103': 'ff82e61bff18',
  'gcse-physics-3-4-1-0101': '1a4504fd8ced',
  'gcse-physics-3-4-1-0102': '8dd9fbddb0fa',
  'gcse-physics-3-4-1-0103': '48ca7089071a',
};

test('every physics describing motion question keeps its agreed wording and mark scheme', () => {
  const found = Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)]));
  assert.deepEqual(found, DESCRIBING_MOTION_WORDING);
});

test('the physics describing motion mark schemes add up, and every sum written out is right', () => {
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
