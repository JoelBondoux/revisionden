// The GCSE science diagrams, beyond the rules every diagram keeps (diagrams.test.mjs): the first
// set is all there, fits a phone without shrinking, and shows only what its question gives.
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadContent } from './validate.mjs';
import { diagramProblems } from '../../packages/core/src/diagram.ts';
import { drawAll, loadSets } from './diagrams/build.mjs';
import { waitingForTemplates } from './diagrams/sets/science-physics.mjs';
import { drawing } from './diagrams/svg.mjs';

const content = await loadContent(fileURLToPath(new URL('../../content', import.meta.url)));
const items = new Map(content.items.map(({ data }) => [data.id, data]));
const sets = (await loadSets()).filter((s) => s.generator.includes('/science-'));
const built = drawAll(sets, content).map(({ data, items: linked }) => ({
  ...data,
  item: items.get(linked[0].id),
}));

const texts = (svg) => [...svg.matchAll(/<text\b[^>]*>(.*?)<\/text>/g)].map((m) => m[1]);
const numbers = (s) => s.replace(/(\d) (?=\d{3}\b)/g, '$1').match(/\d+(\.\d+)?/g) ?? [];

test('the first set has a physics diagram for each chosen question', () => {
  const physics = built.filter((d) => d.id.startsWith('gcse-physics'));
  assert.ok(physics.length >= 5, `only ${physics.length} physics diagrams`);
});

test('science diagrams are no taller than 200, so a phone never shrinks their labels', () => {
  for (const d of built) {
    const height = Number(/viewBox="0 0 320 (\d+)"/.exec(d.svg)[1]);
    assert.ok(height <= 200, `${d.id} is ${height} high`);
  }
});

test('every number on a diagram is one the question gives', () => {
  for (const d of built) {
    const given = new Set(numbers(d.item.prompt));
    for (const n of numbers(texts(d.svg).join(' '))) {
      assert.ok(given.has(n), `${d.id} shows ${n}, which the question does not give`);
    }
  }
});

test('not even a small label says a worded answer the question leaves out', () => {
  for (const d of built) {
    const { answer, type, options, prompt } = d.item;
    const words = [
      ...(answer.accepted ?? []),
      ...(type === 'multiple_choice' ? [options[answer.option]] : []),
    ];
    const shown = [...texts(d.svg), d.alt].join(' \n ').toLowerCase();
    for (const word of words) {
      const pattern = new RegExp(
        `(?<![a-z0-9])${word.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-z0-9])`,
      );
      if (pattern.test(prompt.toLowerCase())) continue;
      assert.doesNotMatch(shown, pattern, `${d.id} gives away "${word}"`);
    }
  }
});

test('the drawings waiting for template questions already keep the rules', () => {
  for (const entry of waitingForTemplates) {
    const d = drawing(entry.height);
    entry.draw(d, entry.data);
    assert.deepEqual(diagramProblems(String(d)), []);
    assert.ok(entry.height <= 200 && entry.alt.length <= 400);
    const item = items.get(entry.for[0]);
    const given = new Set(numbers(item.prompt));
    for (const n of numbers(texts(String(d)).join(' ')))
      assert.ok(given.has(n), `${item.id}: ${n}`);
  }
});

// Owner, 2026-12-29: there is no north in space.
test('an orbit drawing has no compass, only the way the thing is moving', () => {
  const orbits = built.filter((d) => d.item.topic === 'gcse-physics-3-1-3');
  assert.equal(orbits.length, 2);
  for (const d of orbits) {
    assert.ok(!texts(d.svg).includes('N'), `${d.id} has a north arrow`);
    assert.doesNotMatch(d.alt, /north|compass/i, d.id);
  }
});

// Owner, 2026-12-29: carry on with diagrams where there should be some. Physics and chemistry
// questions where a textbook would draw the set-up; biology belongs to the lead session.
const SECOND_BATCH = {
  'gcse-physics': [
    '1-1-2-0101',
    '1-3-1-0101',
    '1-3-1-0103',
    '2-1-3-0102',
    '2-1-3-0103',
    '2-1-3-0104',
    '2-3-3-0101',
    '2-3-3-0105',
    '3-1-4-0103',
    '3-2-4-0101',
    '3-4-3-0102',
    '3-4-3-0103',
    '4-1-1-0101',
    '4-1-1-0102',
    '4-1-3-0102',
    '4-1-3-0103',
    '5-1-3-0101',
    '5-3-1-0101',
    '5-3-1-0102',
    '5-3-1-0104',
    '5-3-1-0105',
    '5-5-2-0101',
    '6-2-1-0102',
    '6-2-1-0103',
    '6-2-1-0104',
    '6-2-1-0105',
    '6-3-1-0102',
    '6-3-2-0103',
    '7-1-1-0101',
    '7-1-1-0104',
    '7-2-3-0102',
    '7-2-3-0104',
    '7-3-2-0102',
    '9-2-5-0102',
    '10-1-2-0102',
  ],
  'gcse-chemistry': [
    '1-1-3-0102',
    '2-4-2-0101',
    '3-2-1-0101',
    '3-2-1-0104',
    '3-4-1-0103',
    '3-5-2-0101',
    '3-5-2-0102',
    '3-5-4-0103',
    '5-1-5-0102',
    '7-1-5-0101',
    '7-1-5-0102',
    '7-2-2-0101',
  ],
};

test('each question chosen for the second batch has its diagram', () => {
  const missing = Object.entries(SECOND_BATCH)
    .flatMap(([subject, ids]) => ids.map((id) => `${subject}-${id}`))
    .filter((id) => !items.get(id)?.diagram_ref);
  assert.deepEqual(missing, []);
});

test('every science diagram says what it shows, in words short enough to be read aloud', () => {
  for (const d of built) assert.ok(d.alt.length >= 40 && d.alt.length <= 400, d.id);
});

const svgOf = (tail) => built.find((d) => d.id === `gcse-physics-${tail}-diagram`).svg;

test('the wave drawing marks its height between two dashed lines of the same length', () => {
  const ends = [
    ...svgOf('4-1-1-0101').matchAll(
      /<line class="d-dash" x1="([\d.]+)" y1="[\d.]+" x2="([\d.]+)"/g,
    ),
  ];
  assert.equal(ends.length, 2);
  assert.deepEqual(ends[0].slice(1), ends[1].slice(1));
});

test('the unknown end of a magnet is left unshaded, so its colour suggests no pole', () => {
  for (const tail of ['7-1-1-0101', '7-1-1-0104']) {
    const ends = [
      ...svgOf(tail).matchAll(/<rect class="([\w-]+)" x="[\d.]+" y="[\d.]+" width="40"/g),
    ];
    assert.deepEqual(ends.map((m) => m[1]).sort(), ['d-shape-2', 'd-white'], tail);
  }
});

test('the car diagram labels its two forces level with each other, above the car', () => {
  const heights = [...svgOf('2-1-3-0104').matchAll(/<text [^>]*y="([\d.]+)"[^>]*>[a-z]+ force</g)];
  assert.equal(heights.length, 2);
  assert.equal(heights[0][1], heights[1][1]);
});
