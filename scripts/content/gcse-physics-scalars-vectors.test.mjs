// GCSE Physics understanding questions written by hand (S8): physics scalars and vectors.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-3-1-1': 3,
  'gcse-physics-3-1-3': 3,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics scalars and vectors set has six draft questions, every quote found and every sum checked', () => {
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

test('multiple choice in the physics scalars and vectors set does not give the answer away', () => {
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
  assert.ok(Math.max(...positions) <= 1, `answer positions ${positions}`);
});

// The DfE document names the vector-scalar distinction but does not define it, so it is a
// definition (decision 0008) in the owner's exact words. Only the lead records the sign-off.
const DEFINITION = 'gcse-physics-result-scalars-and-vectors';

test("scalars and vectors are defined in the owner's exact words", () => {
  const { results } = content.standardResults.find((r) => r.data.subject === 'gcse-physics').data;
  const r = results.find((x) => x.id === DEFINITION);
  assert.ok(r, DEFINITION);
  assert.equal(
    r.statement,
    'A scalar quantity has magnitude (size) only. A vector quantity has both magnitude and direction. Distance and speed are scalars. Displacement and velocity are vectors.',
  );
  assert.equal(r.route, 'definition');
  assert.equal(r.needs_human_approval, true);
  assert.ok(r.verification.checks.some((c) => c.name === 'quote-check' && c.result === 'pass'));
  assert.match(r.citations[0].quote, /vector-scalar distinction/);
  assert.equal(r.verification.status, 'verified');
  const approval = r.verification.checks.find((c) => c.name === 'human-approval');
  assert.equal(approval?.result, 'pass');
  assert.equal(approval?.tool, 'human:owner');
});

test('every question on scalars and vectors relies on that definition', () => {
  const items = setItems().filter((i) => i.topic === 'gcse-physics-3-1-1');
  assert.equal(items.length, 3);
  for (const i of items) assert.ok(i.relies_on?.includes(DEFINITION), i.id);
});

// A student may use another correct method, so the mark scheme names it.
const OTHER_METHODS = [['gcse-physics-3-1-1-0103', 'M1 for 120 + 50 or 120 − 50 (or 2 × 50)']];

test('the mark schemes allow the other valid method', () => {
  for (const [id, line] of OTHER_METHODS) {
    const { mark_scheme: scheme } = setItems().find((i) => i.id === id);
    assert.ok(scheme.includes(line), `${id}: ${line}`);
  }
});

// Owner, 2026-12-23: the values in one question are given to the same number of significant figures.
// "20" can be 1 or 2, so a value has a range, and the ranges must overlap. Counts, times of day and
// "1 hour" or "1 minute" (exact) are left out.
const UNIT = String.raw`(?:m\/s²|km\/s|m\/s|km\/h|N\/kg|N\/m|N m|TWh|kg|km|cm|mm|m|s|seconds|N|J|V|A)(?![A-Za-z/])`;
const figures = (number) => {
  const digits = number.replaceAll(' ', '').replace(/^0?\./, '').replace(/^0+/, '');
  const most = digits.replace('.', '').length;
  return [number.includes('.') ? most : digits.replace(/0+$/, '').length, most];
};
test('physics scalars and vectors: the values in a question match in significant figures', () => {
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

// The DfE line on circular orbits says "(qualitative only)", so no question on it is a calculation.
test('no circular orbit question asks for a calculation', () => {
  const items = setItems().filter((i) => i.topic === 'gcse-physics-3-1-3');
  assert.equal(items.length, 3);
  for (const i of items) {
    assert.match(i.citations[0].quote, /\(qualitative only\)/, i.id);
    if (i.verify) assert.equal(i.verify.expression, i.answer.value, i.id);
  }
});

// Owner, 2026-12-29: a compass has no meaning in space, so nothing in orbit is "north".
test('no circular orbit question gives a compass direction', () => {
  for (const i of setItems().filter((q) => q.topic === 'gcse-physics-3-1-3')) {
    const words = [i.prompt, i.hint, i.explanation, ...(i.answer.accepted ?? [])].join(' ');
    assert.doesNotMatch(words, /\b(north|south|east|west)\w*/i, i.id);
  }
});

// Marks for every question, with the right option or the number. A changed key must fail here.
const SCALARS_AND_VECTORS_KEYS = {
  'gcse-physics-3-1-1-0101': [1, 'Displacement and velocity'],
  'gcse-physics-3-1-1-0102': [1, 'Their speeds are the same but their velocities are different.'],
  'gcse-physics-3-1-1-0103': [2, '100'],
  'gcse-physics-3-1-3-0101': [1, 'It changes, because the direction of motion keeps changing.'],
  'gcse-physics-3-1-3-0102': [1],
  'gcse-physics-3-1-3-0103': [1, '3'],
};

test('every physics scalars and vectors question keeps its marks and its right answer', () => {
  const found = Object.fromEntries(
    setItems().map((i) => {
      const key = i.type === 'multiple_choice' ? i.options[i.answer.option] : i.answer.value;
      return [i.id, key === undefined ? [i.marks] : [i.marks, key]];
    }),
  );
  assert.deepEqual(found, SCALARS_AND_VECTORS_KEYS);
});

// The prompt's own figures must give the answer, so a slip in either one fails here. Left out:
// questions with no figures to work from (counting forces, a typical value to recall).
const SCALARS_AND_VECTORS_SUMS = {
  'gcse-physics-3-1-1-0103': ([out, back]) => out + back - (out - back),
  'gcse-physics-3-1-3-0103': ([speed]) => speed,
};

test('the figures in each physics scalars and vectors question give its answer', () => {
  const numbers = (text) =>
    [...text.matchAll(/\d+(?: \d{3}(?!\d))*(?:\.\d+)?/g)].map((m) =>
      Number(m[0].replaceAll(' ', '')),
    );
  const items = setItems();
  for (const [id, work] of Object.entries(SCALARS_AND_VECTORS_SUMS)) {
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
    'gcse-physics-3-1-1-0101',
    'gcse-physics-3-1-1-0102',
    'gcse-physics-3-1-1-0103',
  ]) {
    const { citations } = setItems().find((i) => i.id === id);
    for (const c of citations) assert.deepEqual(c.supports, ['question'], id);
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const SCALARS_AND_VECTORS_WORDING = {
  'gcse-physics-3-1-1-0101': '29bbc46b3dc4',
  'gcse-physics-3-1-1-0102': '74a875c71d74',
  'gcse-physics-3-1-1-0103': '07a5b7f06c97',
  'gcse-physics-3-1-3-0101': '4bc4944cf9fc',
  'gcse-physics-3-1-3-0102': '16ddf8acc866',
  'gcse-physics-3-1-3-0103': '19c27152bf7c',
};

test('every physics scalars and vectors question keeps its agreed wording and mark scheme', () => {
  const found = Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)]));
  assert.deepEqual(found, SCALARS_AND_VECTORS_WORDING);
});

test('the physics scalars and vectors mark schemes add up, and every sum written out is right', () => {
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

// Owner, 2026-12-29: the reworded orbit questions were approved after that date's change, so the
// approval on each must be newer than the rewording, not the one of 2026-12-27.
test('the two reworded orbit questions carry an approval of the new wording', () => {
  for (const id of ['gcse-physics-3-1-3-0102', 'gcse-physics-3-1-3-0103']) {
    const { checks } = setItems().find((i) => i.id === id).verification;
    const at = (name) => checks.find((c) => c.name === name)?.at;
    assert.ok(at('human-approval') > at('grounded-writing'), id);
  }
});
