// GCSE Computing set 1 (OCR J277 1.2.3 and 1.2.4): units, file sizes, binary, hexadecimal, shifts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { AWAITING_APPROVAL } from './awaiting-approval.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const LEAVES = ['3-a', '3-b', '4-a', '4-b', '4-c', '4-d'].map((l) => `gcse-cs-ocr-1-2-${l}`);
const items = content.items.map(({ data }) => data).filter((i) => LEAVES.includes(i.topic));
const passed = (i, name) =>
  i.verification.checks.some((c) => c.name === name && c.result === 'pass');
const right = (i) =>
  i.type === 'multiple_choice'
    ? i.options[i.answer.option]
    : (i.answer.value ?? i.answer.accepted[0]);

/** Numbers and bit patterns in a question, in order, without their thousands commas. */
const read = (text) =>
  [...text.matchAll(/\b[01]{8}\b|\b\d[\d,]*(?:\.\d+)?/g)].map((m) => m[0].replaceAll(',', ''));
const bits = (n) => n.toString(2).padStart(8, '0');
const denary = (b) => parseInt(b, 2);

// Every answer worked out again from the figures in the question.
const WORKED = {
  '3-a-0101': ([gb]) => gb * 1000,
  '3-a-0102': ([size, , kb]) => size / 8 / kb,
  '3-a-0103': (_, i) => {
    const bytes = { bits: 1 / 8, KB: 1e3, MB: 1e6, GB: 1e9 };
    const size = (o) => Number(read(o)[0]) * bytes[o.split(' ')[1]];
    return i.options.toSorted((a, b) => size(b) - size(a))[0];
  },
  '3-b-0101': ([w, h, depth]) => (w * h * depth) / 8,
  '3-b-0102': ([seconds, rate, depth, , kb]) => (seconds * rate * depth) / 8 / kb,
  '3-b-0103': ([n, characters, size, , kb]) => (n * characters * size) / 8 / kb,
  '4-a-0101': ([b]) => denary(b),
  '4-a-0102': ([n]) => bits(Number(n)),
  '4-a-0103': ([n]) => 2 ** n - 1,
  '4-b-0101': ([a, b]) => bits(denary(a) + denary(b)),
  '4-b-0102': ([a, , b]) =>
    `Yes. The total is ${denary(a) + denary(b)}, and 8 bits can hold numbers up to ${2 ** 8 - 1}.`,
  '4-b-0103': ([, total, one]) => bits(denary(total) - denary(one)),
  '4-c-0101': ([n]) => Number(n).toString(16).toUpperCase(),
  '4-c-0102': ([b]) => denary(b).toString(16).toUpperCase(),
  '4-c-0103': () => 0xff - 0xc8,
  '4-d-0101': ([b, places]) => bits(denary(b) << places),
  '4-d-0102': ([places]) => 2 ** places,
  '4-d-0103': ([before, , places, after]) => {
    assert.equal(denary(before) >> places, denary(after));
    return 'Two bits move off the right-hand end and are lost.';
  },
};
const short = (id) => id.replace('gcse-cs-ocr-1-2-', '');

test('the set has three draft questions on each of six topics', () => {
  const count = Object.fromEntries(LEAVES.map((l) => [l, 0]));
  for (const i of items) {
    count[i.topic] += 1;
    assert.equal(i.verification.status, 'draft', i.id);
    assert.ok(i.hint && i.explanation && i.learning_point, i.id);
    assert.ok(passed(i, 'quote-check'), `${i.id}: quote-check`);
    assert.equal(passed(i, 'human-approval'), !AWAITING_APPROVAL.has(i.id), i.id);
    assert.equal(i.needs_human_approval, true, i.id);
    assert.ok(i.facts.length > 0, `${i.id}: names the facts it rests on`);
  }
  assert.deepEqual([...new Set(Object.values(count))], [3]);
});

test('every answer is right when worked out again from the question', () => {
  assert.deepEqual(items.map((i) => short(i.id)).sort(), Object.keys(WORKED).sort());
  for (const i of items) {
    assert.equal(String(WORKED[short(i.id)](read(i.prompt), i)), right(i), i.id);
  }
});

test('OCR is cited by location only and the DfE line is quoted', () => {
  for (const i of items) {
    const [ocr, dfe] = i.citations;
    assert.equal(i.citations.length, 2, i.id);
    assert.equal(ocr.source_type, 'location', i.id);
    assert.ok(!ocr.quote, i.id);
    assert.equal(dfe.source_type, 'dfe_subject_content', i.id);
    for (const c of i.citations) assert.deepEqual(c.supports, ['question'], i.id);
  }
});

test('multiple choice does not give the answer away, and no hint contains the answer', () => {
  const choice = items.filter((i) => i.type === 'multiple_choice');
  assert.equal(choice.length, 3);
  assert.equal(new Set(choice.map((i) => i.answer.option)).size, 3);
  for (const i of choice) {
    const wrong = i.options.filter((_, n) => n !== i.answer.option).map((o) => o.length);
    assert.equal(i.marks, 1, i.id);
    assert.ok(right(i).length <= Math.max(...wrong) + 8, i.id);
    assert.ok(right(i).length >= Math.min(...wrong) - 8, i.id);
  }
  for (const i of items) {
    const words = i.hint.replaceAll(',', '').split(/[\s.]+/);
    assert.ok(!words.includes(right(i)), i.id);
  }
});

test('mark schemes add up, and every sum written out is right', () => {
  let written = 0;
  for (const i of items) {
    if (i.marks > 1) assert.equal(schemeMarks(i.mark_scheme), i.marks, i.id);
    for (const line of [i.explanation, ...(i.mark_scheme ?? [])]) {
      for (const { sum, right: ok } of writtenSums(line.replace(/(?<=\d),(?=\d{3})/g, ''))) {
        assert.ok(ok, `${i.id}: ${sum}`);
        written += 1;
      }
    }
  }
  assert.ok(written >= 20, `only ${written} sums read`);
});

test('the two routes the owner asked for are in the mark schemes', () => {
  const scheme = (id) => items.find((i) => short(i.id) === id).mark_scheme.join('\n');
  assert.match(scheme('3-b-0102'), /or 8,000 × 20 × 2 = 320,000 bytes/);
  assert.match(scheme('4-c-0103'), /or FF − C8 = 37 in hex/);
  assert.equal((0xff - 0xc8).toString(16), '37');
});

// Any edit to the words or mark schemes the owner approved fails here.
test('every question keeps its approved wording', () => {
  const WORDING = {
    '3-a-0101': '105d86eaf99b',
    '3-a-0102': '00a2be50ab13',
    '3-a-0103': '94fea67f404c',
    '3-b-0101': 'b156eb324b71',
    '3-b-0102': 'f0278056c7ac',
    '3-b-0103': 'de821ef695e1',
    '4-a-0101': '24c7c004dbfb',
    '4-a-0102': '0286f5b69911',
    '4-a-0103': '322e6a069617',
    '4-b-0101': 'a19c507698ef',
    '4-b-0102': '1914266c37eb',
    '4-b-0103': '8a67ae7fd24d',
    '4-c-0101': '6f9282e27f00',
    '4-c-0102': '73bb568fa676',
    '4-c-0103': '3e8d0b8c46ea',
    '4-d-0101': '5a0e5bec5ae2',
    '4-d-0102': '884567c9a7d7',
    '4-d-0103': 'de72ae700297',
  };
  assert.deepEqual(Object.fromEntries(items.map((i) => [short(i.id), wordingOf(i)])), WORDING);
});
