// GCSE Physics understanding questions written by hand (S8): physics road estimates.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-3-4-5': 3,
  'gcse-physics-3-4-6': 3,
  'gcse-physics-3-4-7': 3,
  'gcse-physics-3-4-8': 3,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics road estimates set has twelve draft questions, every quote found and every sum checked', () => {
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

test('multiple choice in the physics road estimates set does not give the answer away', () => {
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
  ['gcse-physics-3-4-5-0102', 'B1 for 24 and 8 (or 16)'],
  [
    'gcse-physics-3-4-5-0102',
    'M1 for 30² ÷ (2 × 5.0) or 10² ÷ (2 × 5.0) (or (30² − 10²) ÷ (2 × 5.0), or 0.5 × 30 × 6)',
  ],
  ['gcse-physics-3-4-6-0101', 'M1 for 50 ÷ 10 (or 1.6 ÷ 10)'],
  ['gcse-physics-3-4-6-0101', 'M1 for 5 × 1.6 (or 50 × 0.16)'],
  ['gcse-physics-3-4-6-0103', 'M1 for 5.0 − 2.0 (or 5.0 × g − 2.0 × g)'],
  ['gcse-physics-3-4-7-0102', 'M1 for 1200 × 16 ÷ 8.0 (or 1500 ÷ 1200)'],
  ['gcse-physics-3-4-7-0102', 'M1 for 2400 ÷ 1500 (or 8.0 × 1.25, or 1500 × 16 ÷ 2400)'],
  ['gcse-physics-3-4-7-0103', 'M1 for 6 ÷ 2 = 3 times as great (or 3000 × 6)'],
  ['gcse-physics-3-4-8-0102', 'M1 for 2 × 200 × 0.64 (or 200 × 0.64 ÷ 0.5, or 2 × 0.64 ÷ 200)'],
  ['gcse-physics-3-4-8-0102', 'A1 for 256 (or t = 0.08 s)'],
  ['gcse-physics-3-4-8-0103', 'M1 for 40 000 ÷ 1000 (or 40 000 × 0.15)'],
  ['gcse-physics-3-4-8-0103', 'M1 for 40 × 0.15 (or 6000 ÷ 1000)'],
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
test('physics road estimates: the values in a question match in significant figures', () => {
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
const ROAD_ESTIMATES_KEYS = {
  'gcse-physics-3-4-5-0101': [1, 'It becomes 4 times as great.'],
  'gcse-physics-3-4-5-0102': [4, '96'],
  'gcse-physics-3-4-5-0103': [2, '15'],
  'gcse-physics-3-4-6-0101': [3, '8'],
  'gcse-physics-3-4-6-0102': [1, 'X has the same weight as Y'],
  'gcse-physics-3-4-6-0103': [3, '9'],
  'gcse-physics-3-4-7-0101': [1, 'It becomes a quarter as big.'],
  'gcse-physics-3-4-7-0102': [3, '10'],
  'gcse-physics-3-4-7-0103': [2, '9000'],
  'gcse-physics-3-4-8-0101': [1, 'From 20 m/s, in 0.10 s'],
  'gcse-physics-3-4-8-0102': [3, '16'],
  'gcse-physics-3-4-8-0103': [3, '6'],
};

test('every physics road estimates question keeps its marks and its right answer', () => {
  const found = Object.fromEntries(
    setItems().map((i) => {
      const key = i.type === 'multiple_choice' ? i.options[i.answer.option] : i.answer.value;
      return [i.id, key === undefined ? [i.marks] : [i.marks, key]];
    }),
  );
  assert.deepEqual(found, ROAD_ESTIMATES_KEYS);
});

// The prompt's own figures must give the answer, so a slip in either one fails here. Left out:
// questions with no figures to work from (changes given as doubled or halved).
const ROAD_ESTIMATES_SUMS = {
  'gcse-physics-3-4-5-0102': ([v1, v2, t, a]) => (v2 - v1) * t + (v2 ** 2 - v1 ** 2) / (2 * a),
  'gcse-physics-3-4-5-0103': ([v1, d, v2]) => v2 * (d / v1),
  'gcse-physics-3-4-6-0101': ([w, earth, moon]) => (w / earth) * moon,
  'gcse-physics-3-4-6-0103': ([m1, extra, m2]) => extra / (m1 - m2),
  'gcse-physics-3-4-7-0102': ([m1, t, v, m2]) => v / ((m1 * v) / t / m2),
  'gcse-physics-3-4-7-0103': ([t1, f, t2]) => (f * t1) / t2,
  'gcse-physics-3-4-8-0101': (_, options) => {
    const sizes = options.map((o) => {
      const [v, t] = o.match(/\d+(?:\.\d+)?/g).map(Number);
      return v / t;
    });
    return sizes.indexOf(Math.max(...sizes));
  },
  'gcse-physics-3-4-8-0102': ([d, a]) => Math.sqrt(2 * a * d),
  'gcse-physics-3-4-8-0103': ([m, f, t]) => (f / m) * t,
};

test('the figures in each physics road estimates question give its answer', () => {
  const numbers = (text) =>
    [...text.matchAll(/\d+(?: \d{3}(?!\d))*(?:\.\d+)?/g)].map((m) =>
      Number(m[0].replaceAll(' ', '')),
    );
  const items = setItems();
  for (const [id, work] of Object.entries(ROAD_ESTIMATES_SUMS)) {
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

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const ROAD_ESTIMATES_WORDING = {
  'gcse-physics-3-4-5-0101': 'e243213a2387',
  'gcse-physics-3-4-5-0102': 'b5a8e7731860',
  'gcse-physics-3-4-5-0103': '5b4512bd42ab',
  'gcse-physics-3-4-6-0101': '747b32bf0261',
  'gcse-physics-3-4-6-0102': 'bcd51f538842',
  'gcse-physics-3-4-6-0103': '118d55b754e1',
  'gcse-physics-3-4-7-0101': '98b47a975186',
  'gcse-physics-3-4-7-0102': '624b4fb8cdf9',
  'gcse-physics-3-4-7-0103': 'd404cb92a71d',
  'gcse-physics-3-4-8-0101': 'dd85f492c2ba',
  'gcse-physics-3-4-8-0102': '2269b2b46e33',
  'gcse-physics-3-4-8-0103': '6be46e483d29',
};

test('every physics road estimates question keeps its agreed wording and mark scheme', () => {
  const found = Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)]));
  assert.deepEqual(found, ROAD_ESTIMATES_WORDING);
});

test('the physics road estimates mark schemes add up, and every sum written out is right', () => {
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

// The owner's rule: no two questions may feel the same, here or in the forces and motion sets.
test('no two physics forces and motion questions open the same way as a road estimates question', () => {
  const opening = (i) => i.prompt.split(' ').slice(0, 4).join(' ');
  const others = content.items
    .map(({ data }) => data)
    .filter((i) => /^gcse-physics-[23]-/.test(i.topic) && !i.template);
  assert.ok(others.length > setItems().length);
  for (const i of setItems())
    assert.deepEqual(
      others.filter((o) => opening(o) === opening(i)).map((o) => o.id),
      [i.id],
      opening(i),
    );
});

// A pupil who only copies a number from the question must not score.
test('no physics road estimates answer is a number already in its question', () => {
  for (const i of setItems().filter((q) => q.type === 'numeric')) {
    const given = [...i.prompt.matchAll(/\d+(?: \d{3}(?!\d))*(?:\.\d+)?/g)].map((m) =>
      Number(m[0].replaceAll(' ', '')),
    );
    assert.ok(!given.includes(Number(i.answer.value)), `${i.id}: ${i.answer.value}`);
  }
});

// A pupil who picks the fastest crash, or the one with the shortest time, must not score by luck.
test('the crash with the largest deceleration is neither the fastest nor the shortest', () => {
  const { options, answer } = setItems().find((i) => i.id === 'gcse-physics-3-4-8-0101');
  const crashes = options.map((o) => o.match(/\d+(?:\.\d+)?/g).map(Number));
  assert.ok(crashes.length === 4 && crashes.every((c) => c.length === 2));
  const [speeds, times] = [0, 1].map((n) => crashes.map((c) => c[n]));
  assert.notEqual(answer.option, speeds.indexOf(Math.max(...speeds)));
  assert.notEqual(answer.option, times.indexOf(Math.min(...times)));
});
