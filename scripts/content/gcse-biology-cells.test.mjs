import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-biology-1-1-1': 3,
  'gcse-biology-1-1-2': 3,
  'gcse-biology-1-2-1': 3,
  'gcse-biology-1-2-4': 3,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);
const rows = new Map(
  content.factTables.find((t) => t.data.subject === 'gcse-biology').data.rows.map((r) => [r.id, r]),
);

test('the biology cells set has twelve draft questions, every quote found and every sum checked', () => {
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

test('every biology cells question rests on fact rows the owner has approved', () => {
  const items = setItems();
  assert.equal(items.length, 12);
  for (const i of items) {
    assert.ok(i.relies_on_facts?.length, i.id);
    for (const id of i.relies_on_facts) {
      assert.equal(rows.get(id)?.verification.status, 'verified', `${i.id}: ${id}`);
      assert.ok(i.verification.relies_on_fact_hashes?.[id], `${i.id}: ${id} is not pinned`);
    }
    // The DfE line names the topic; the approved rows state the facts.
    for (const c of i.citations) assert.deepEqual(c.supports, ['question'], i.id);
  }
});

test('multiple choice in the biology cells set does not give the answer away', () => {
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
  assert.ok(Math.max(...positions) <= 2, `answer positions ${positions}`);
});

test('no biology cells hint contains the answer', () => {
  for (const i of setItems()) {
    const answers =
      i.type === 'multiple_choice'
        ? [i.options[i.answer.option]]
        : i.type === 'numeric'
          ? [i.answer.value]
          : i.answer.accepted;
    for (const a of answers) {
      assert.ok(!i.hint.toLowerCase().includes(a.toLowerCase()), `${i.id}: ${a}`);
    }
  }
});

// Marks for every question, with the right option or the number. A changed key must fail here.
const KEYS = {
  'gcse-biology-1-1-1-0101': [1, 'A bacterial cell'],
  'gcse-biology-1-1-1-0102': [1],
  'gcse-biology-1-1-1-0103': [1, 'Cell X needs more energy than cell Y.'],
  'gcse-biology-1-1-2-0101': [1, 'It has a higher resolution and a higher magnification.'],
  'gcse-biology-1-1-2-0102': [2, '600'],
  'gcse-biology-1-1-2-0103': [3, '2'],
  'gcse-biology-1-2-1-0101': [1, 'Replacing damaged skin cells'],
  'gcse-biology-1-2-1-0102': [1, '46'],
  'gcse-biology-1-2-1-0103': [2, '16'],
  'gcse-biology-1-2-4-0101': [1, 'They can form fewer types of cell.'],
  'gcse-biology-1-2-4-0102': [1],
  'gcse-biology-1-2-4-0103': [1],
};

test('every biology cells question keeps its marks and its right answer', () => {
  const found = Object.fromEntries(
    setItems().map((i) => {
      const key = i.type === 'multiple_choice' ? i.options[i.answer.option] : i.answer.value;
      return [i.id, key === undefined ? [i.marks] : [i.marks, key]];
    }),
  );
  assert.deepEqual(found, KEYS);
});

// The prompt's own figures must give the answer, so a slip in either one fails here.
const SUMS = {
  'gcse-biology-1-1-2-0102': ([image, real]) => image / real,
  'gcse-biology-1-1-2-0103': ([image, magnification, , perMm]) => (image / magnification) * perMm,
  'gcse-biology-1-2-1-0102': ([chromosomes]) => chromosomes,
  'gcse-biology-1-2-1-0103': ([rounds]) => 2 ** rounds,
};

test('the figures in each biology cells calculation give its answer', () => {
  const numbers = (text) =>
    [...text.matchAll(/\d+(?: \d{3}(?!\d))*(?:\.\d+)?/g)].map((m) =>
      Number(m[0].replaceAll(' ', '')),
    );
  const items = setItems().filter((i) => i.type === 'numeric');
  assert.deepEqual(items.map((i) => i.id).sort(), Object.keys(SUMS).sort());
  for (const i of items) {
    const result = SUMS[i.id](numbers(i.prompt));
    assert.ok(Math.abs(result - Number(i.answer.value)) < 1e-6, `${i.id}: ${result}`);
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-biology-1-1-1-0101': 'f8dff087d4a0',
  'gcse-biology-1-1-1-0102': 'a308c181248f',
  'gcse-biology-1-1-1-0103': '2b67d62ae9b4',
  'gcse-biology-1-1-2-0101': 'af1fc95cf533',
  'gcse-biology-1-1-2-0102': 'a597dd2f8dd6',
  'gcse-biology-1-1-2-0103': '0191fdde2e86',
  'gcse-biology-1-2-1-0101': '80c385de6c62',
  'gcse-biology-1-2-1-0102': '4cec4f8b1e3f',
  'gcse-biology-1-2-1-0103': '969d3856a654',
  'gcse-biology-1-2-4-0101': '3210a520f91c',
  'gcse-biology-1-2-4-0102': 'f60187dd3da5',
  'gcse-biology-1-2-4-0103': '2afcec361428',
};

test('every biology cells question keeps its agreed wording and mark scheme', () => {
  const found = Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)]));
  assert.deepEqual(found, WORDING);
});

test('the biology cells mark schemes add up, and every sum written out is right', () => {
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
