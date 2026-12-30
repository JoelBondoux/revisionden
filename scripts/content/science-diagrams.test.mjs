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
