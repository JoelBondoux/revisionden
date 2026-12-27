// GCSE Physics understanding questions written by hand (S8): forces and Newton's laws.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const DFE_SINGLE =
  'https://assets.publishing.service.gov.uk/media/5cd2b951ed915d50c208b4d5/GCSE_single_science_updated_May_2019.pdf';

// Physics set 3 (S8): forces and Newton's laws. The DfE document names Newton's first and third
// laws but does not state them, so each is a definition (decision 0008) in the words the owner
// approved on 2026-12-23. Only the lead records that approval.
const NEWTON = {
  'gcse-physics-result-newton-first-law':
    'An object stays at rest, or keeps moving at a steady speed in a straight line, unless a resultant force acts on it.',
  'gcse-physics-result-newton-third-law':
    'When two objects interact, the forces they exert on each other are equal in size, opposite in direction and of the same type.',
};

test("Newton's first and third laws are definitions in the owner's approved words", () => {
  const { results } = content.standardResults.find((r) => r.data.subject === 'gcse-physics').data;
  assert.deepEqual(
    results.filter((r) => r.route !== 'quote').map((r) => r.id),
    ['gcse-physics-result-deceleration', ...Object.keys(NEWTON)],
  );
  for (const [id, statement] of Object.entries(NEWTON)) {
    const r = results.find((x) => x.id === id);
    assert.equal(r.statement, statement);
    assert.equal(r.route, 'definition', id);
    assert.equal(r.needs_human_approval, true, id);
    assert.ok(r.verification.checks.some((c) => c.name === 'quote-check' && c.result === 'pass'));
    assert.equal(r.verification.status, 'verified', id);
    const approval = r.verification.checks.find((c) => c.name === 'human-approval');
    assert.equal(approval?.result, 'pass', id);
    assert.equal(approval?.tool, 'human:owner', id);
    assert.equal(r.citations[0].url, DFE_SINGLE, id);
    assert.match(r.citations[0].quote, /Newton’s (First|Third) Law/, id);
  }
});

const PHYSICS_FORCES = {
  'gcse-physics-2-1-1': 3,
  'gcse-physics-2-1-4': 3,
  'gcse-physics-3-2-1': 3,
  'gcse-physics-3-2-3': 3,
  'gcse-physics-3-2-4': 3,
};
const physicsForceItems = () =>
  content.items
    .flatMap((f) => (Array.isArray(f.data) ? f.data : [f.data]))
    .filter((i) => i.topic in PHYSICS_FORCES && !i.template);

test('the physics forces set has 15 draft questions, every quote found and every sum checked', () => {
  const counts = {};
  for (const i of physicsForceItems()) {
    counts[i.topic] = (counts[i.topic] ?? 0) + 1;
    const passed = (name) =>
      i.verification.checks.some((c) => c.name === name && c.result === 'pass');
    assert.equal(i.verification.status, 'draft', i.id);
    if (i.type === 'multiple_choice') assert.equal(i.marks, 1, i.id);
    assert.ok(passed('quote-check'), `${i.id}: quote-check`);
    assert.ok(passed('human-approval'), `${i.id}: human-approval`);
    if (i.type === 'numeric') assert.ok(passed('maths-engine'), `${i.id}: maths-engine`);
  }
  assert.deepEqual(counts, PHYSICS_FORCES);
});

test("every question on Newton's first or third law relies on the approved wording of that law", () => {
  const items = physicsForceItems();
  const on = (leaf) => items.filter((i) => i.topic === `gcse-physics-${leaf}`);
  assert.equal(on('3-2-1').length + on('3-2-4').length, 6);
  for (const i of on('3-2-1'))
    assert.ok(i.relies_on?.includes('gcse-physics-result-newton-first-law'), i.id);
  for (const i of on('3-2-4'))
    assert.ok(i.relies_on?.includes('gcse-physics-result-newton-third-law'), i.id);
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
test('physics forces: the values in a question match in significant figures', () => {
  const official = new Set([]);
  for (const i of physicsForceItems().filter((q) => !official.has(q.id))) {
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
const FORCES_KEYS = {
  'gcse-physics-2-1-1-0101': [1, '2'],
  'gcse-physics-2-1-1-0102': [1, "The Moon's gravity pulls on the Earth."],
  'gcse-physics-2-1-1-0103': [1],
  'gcse-physics-2-1-4-0101': [1, "The student's pull down and the hook's pull up"],
  'gcse-physics-2-1-4-0102': [1, '3'],
  'gcse-physics-2-1-4-0103': [1, 'Push both ends towards each other'],
  'gcse-physics-3-2-1-0101': [1, '900'],
  'gcse-physics-3-2-1-0102': [
    1,
    'A resultant force acted in the opposite direction to its motion.',
  ],
  'gcse-physics-3-2-1-0103': [1, 'Yes, because its direction of motion is changing'],
  'gcse-physics-3-2-3-0101': [1, 'The inertial mass of Q is twice that of P.'],
  'gcse-physics-3-2-3-0102': [3, '2'],
  'gcse-physics-3-2-3-0103': [1, 'Object Z'],
  'gcse-physics-3-2-4-0101': [1, 'The pull of the basket down on the chain'],
  'gcse-physics-3-2-4-0102': [2, '700'],
  'gcse-physics-3-2-4-0103': [1, '40'],
};

test('every physics forces question keeps its marks and its right answer', () => {
  const found = Object.fromEntries(
    physicsForceItems().map((i) => {
      const key = i.type === 'multiple_choice' ? i.options[i.answer.option] : i.answer.value;
      return [i.id, key === undefined ? [i.marks] : [i.marks, key]];
    }),
  );
  assert.deepEqual(found, FORCES_KEYS);
});

// The prompt's own figures must give the answer, so a slip in either one fails here. Left out:
// questions with no figures to work from (counting forces, a typical value to recall).
const largest = (values) => values.indexOf(Math.max(...values));
const FORCES_SUMS = {
  'gcse-physics-3-2-1-0101': ([v]) => v,
  'gcse-physics-3-2-3-0102': ([f, a1, a2]) => f / a2 - f / a1,
  'gcse-physics-3-2-3-0103': (n) => largest([n[0] / n[1], n[2] / n[3], n[4] / n[5], n[6] / n[7]]),
  'gcse-physics-3-2-4-0102': ([person, bag]) => person + bag,
  'gcse-physics-3-2-4-0103': ([push]) => push,
};

test('the figures in each physics forces question give its answer', () => {
  const numbers = (text) =>
    [...text.matchAll(/\d+(?: \d{3}(?!\d))*(?:\.\d+)?/g)].map((m) =>
      Number(m[0].replaceAll(' ', '')),
    );
  const items = physicsForceItems();
  for (const [id, work] of Object.entries(FORCES_SUMS)) {
    const item = items.find((i) => i.id === id);
    const result = work(numbers(item.prompt), item.options);
    if (item.type === 'multiple_choice') assert.equal(result, item.answer.option, id);
    else if (item.type === 'short_answer') assert.equal(result, item.answer.accepted[0], id);
    else assert.ok(Math.abs(result - Number(item.answer.value)) < 1e-6, `${id}: ${result}`);
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const FORCES_WORDING = {
  'gcse-physics-2-1-1-0101': 'a1731ec95fa0',
  'gcse-physics-2-1-1-0102': '236b12b747b4',
  'gcse-physics-2-1-1-0103': '9bddce97c9d8',
  'gcse-physics-2-1-4-0101': '5346049bde39',
  'gcse-physics-2-1-4-0102': '893211c1f8ce',
  'gcse-physics-2-1-4-0103': '06197363d1e4',
  'gcse-physics-3-2-1-0101': '91f1d73bf1db',
  'gcse-physics-3-2-1-0102': '7ed5826eadd9',
  'gcse-physics-3-2-1-0103': '57ecd12abd1e',
  'gcse-physics-3-2-3-0101': 'd8bedba6315b',
  'gcse-physics-3-2-3-0102': '59691f7bb6dd',
  'gcse-physics-3-2-3-0103': 'ef9bc25c1126',
  'gcse-physics-3-2-4-0101': '56691d7c6c63',
  'gcse-physics-3-2-4-0102': 'fda51c978dec',
  'gcse-physics-3-2-4-0103': '1d61301213f8',
};

test('every physics forces question keeps its agreed wording and mark scheme', () => {
  const found = Object.fromEntries(physicsForceItems().map((i) => [i.id, wordingOf(i)]));
  assert.deepEqual(found, FORCES_WORDING);
});

test('the physics forces mark schemes add up, and every sum written out is right', () => {
  let sums = 0;
  for (const i of physicsForceItems()) {
    if (i.mark_scheme) assert.equal(schemeMarks(i.mark_scheme), i.marks, i.id);
    for (const { sum, right } of [i.explanation, ...(i.mark_scheme ?? [])].flatMap(writtenSums)) {
      assert.ok(right, `${i.id}: ${sum}`);
      sums += 1;
    }
  }
  assert.ok(sums > 0);
});

test('the Newton questions say the law comes from the approved definition, not from the quote', () => {
  const laws = physicsForceItems().filter((i) => /-3-2-[14]$/.test(i.topic));
  assert.equal(laws.length, 6);
  for (const i of laws) {
    for (const c of i.citations.filter((x) => /Newton’s (First|Third) Law/.test(x.quote)))
      assert.deepEqual(c.supports, ['question'], i.id);
    const { notes } = i.verification.checks.find((c) => c.name === 'grounded-writing');
    assert.doesNotMatch(notes, /Every fact/, i.id);
    assert.match(notes, /definition result in relies_on \(decision 0008\)/, i.id);
  }
});

test('the counting questions say the engine checks the sum, not the count', () => {
  for (const id of ['gcse-physics-2-1-1-0101', 'gcse-physics-2-1-4-0102']) {
    const { verification } = physicsForceItems().find((i) => i.id === id);
    const { notes } = verification.checks.find((c) => c.name === 'maths-engine');
    assert.match(notes, /confirms the arithmetic only, not the count/, id);
  }
});

test('the ice hockey question cites friction and the resistance of air', () => {
  const { citations } = physicsForceItems().find((i) => i.id === 'gcse-physics-3-2-1-0102');
  const quotes = citations.map((c) => c.quote).join('\n');
  assert.match(quotes, /friction between surfaces/);
  assert.match(quotes, /resistance to motion of air/);
});
