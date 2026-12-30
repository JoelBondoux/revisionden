// GCSE Computing set 1 (OCR J277 1.2.3 and 1.2.4): units, file sizes, binary, hexadecimal, shifts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { short, testComputingSet } from './gcse-computing-set.mjs';

/** Numbers and bit patterns in a question, in order, without their thousands commas. */
const read = (text) =>
  [...text.matchAll(/\b[01]{8}\b|\b\d[\d,]*(?:\.\d+)?/g)].map((m) => m[0].replaceAll(',', ''));
const bits = (n) => n.toString(2).padStart(8, '0');
const denary = (b) => parseInt(b, 2);

// Every answer worked out again from the figures in the question.
const WORKED = {
  '1-2-3-a-0101': ([gb]) => gb * 1000,
  '1-2-3-a-0102': ([size, , kb]) => size / 8 / kb,
  '1-2-3-a-0103': (_, i) => {
    const bytes = { bits: 1 / 8, KB: 1e3, MB: 1e6, GB: 1e9 };
    const size = (o) => Number(read(o)[0]) * bytes[o.split(' ')[1]];
    return i.options.toSorted((a, b) => size(b) - size(a))[0];
  },
  '1-2-3-b-0101': ([w, h, depth]) => (w * h * depth) / 8,
  '1-2-3-b-0102': ([seconds, rate, depth, , kb]) => (seconds * rate * depth) / 8 / kb,
  '1-2-3-b-0103': ([n, characters, size, , kb]) => (n * characters * size) / 8 / kb,
  '1-2-4-a-0101': ([b]) => denary(b),
  '1-2-4-a-0102': ([n]) => bits(Number(n)),
  '1-2-4-a-0103': ([n]) => 2 ** n - 1,
  '1-2-4-b-0101': ([a, b]) => bits(denary(a) + denary(b)),
  '1-2-4-b-0102': ([a, , b]) =>
    `Yes. The total is ${denary(a) + denary(b)}, and 8 bits can hold numbers up to ${2 ** 8 - 1}.`,
  '1-2-4-b-0103': ([, total, one]) => bits(denary(total) - denary(one)),
  '1-2-4-c-0101': ([n]) => Number(n).toString(16).toUpperCase(),
  '1-2-4-c-0102': ([b]) => denary(b).toString(16).toUpperCase(),
  '1-2-4-c-0103': () => 0xff - 0xc8,
  '1-2-4-d-0101': ([b, places]) => bits(denary(b) << places),
  '1-2-4-d-0102': ([places]) => 2 ** places,
  '1-2-4-d-0103': ([before, , places, after]) => {
    assert.equal(denary(before) >> places, denary(after));
    return 'Two bits move off the right-hand end and are lost.';
  },
};

const items = testComputingSet({
  leaves: ['1-2-3-a', '1-2-3-b', '1-2-4-a', '1-2-4-b', '1-2-4-c', '1-2-4-d'],
  worked: Object.fromEntries(
    Object.entries(WORKED).map(([id, work]) => [id, (i) => work(read(i.prompt), i)]),
  ),
  choices: 3,
  sums: 20,
  wording: {
    '1-2-3-a-0101': '105d86eaf99b',
    '1-2-3-a-0102': '00a2be50ab13',
    '1-2-3-a-0103': '94fea67f404c',
    '1-2-3-b-0101': 'b156eb324b71',
    '1-2-3-b-0102': 'f0278056c7ac',
    '1-2-3-b-0103': 'de821ef695e1',
    '1-2-4-a-0101': '24c7c004dbfb',
    '1-2-4-a-0102': '0286f5b69911',
    '1-2-4-a-0103': '322e6a069617',
    '1-2-4-b-0101': 'a19c507698ef',
    '1-2-4-b-0102': '1914266c37eb',
    '1-2-4-b-0103': '8a67ae7fd24d',
    '1-2-4-c-0101': '6f9282e27f00',
    '1-2-4-c-0102': '73bb568fa676',
    '1-2-4-c-0103': '3e8d0b8c46ea',
    '1-2-4-d-0101': '5a0e5bec5ae2',
    '1-2-4-d-0102': '884567c9a7d7',
    '1-2-4-d-0103': 'de72ae700297',
  },
});

test('the two routes the owner asked for are in the mark schemes', () => {
  const scheme = (id) => items.find((i) => short(i.id) === id).mark_scheme.join('\n');
  assert.match(scheme('1-2-3-b-0102'), /or 8,000 × 20 × 2 = 320,000 bytes/);
  assert.match(scheme('1-2-4-c-0103'), /or FF − C8 = 37 in hex/);
  assert.equal((0xff - 0xc8).toString(16), '37');
});
