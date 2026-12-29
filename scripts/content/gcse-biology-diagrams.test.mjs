// The GCSE Biology diagrams, beyond the rules every diagram keeps (diagrams.test.mjs): they fit a
// phone, name what a textbook drawing would, never say the answer, and keep the owner's corrections
// of 2026-12-29 (nucleus, "?" and leaf colours).
import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { loadContent } from './validate.mjs';
import { drawAll, loadSets } from './diagrams/build.mjs';

const content = await loadContent(fileURLToPath(new URL('../../content', import.meta.url)));
const items = new Map(content.items.map(({ data }) => [data.id, data]));
const sets = (await loadSets()).filter((s) => s.generator.endsWith('/science-biology.mjs'));
const built = new Map(
  drawAll(sets, content).map(({ data, items: [first] }) => [
    first.id.replace('gcse-biology-', ''),
    { ...data, item: items.get(first.id) },
  ]),
);
const texts = (svg) => [...svg.matchAll(/<text\b[^>]*>(.*?)<\/text>/g)].map((m) => m[1]);

const STRUCTURES = {
  '2-1-1-0102': ['partially permeable', 'membrane', 'solute', 'water'],
  '2-4-2-0102': ['root hair', 'cell wall', 'vacuole', 'nucleus', 'soil particle'],
  '2-4-3-0102': ['pore', 'epidermal cell', 'chloroplast', 'nucleus'],
  '3-2-8-0103': ['bacteria', 'clear area', 'mint extract', 'water'],
  '4-1-2-0103': ['sensory neurone', 'motor neurone', 'spinal cord', 'receptor', 'muscle'],
  '4-1-4-0102': ['cornea', 'iris', 'lens', 'retina', 'optic nerve'],
  '5-1-1-0103': ['green part', 'white part', 'vein'],
};

test('there is one drawing for each chosen question, naming what a textbook would', () => {
  assert.deepEqual([...built.keys()].sort(), Object.keys(STRUCTURES).sort());
  for (const [id, wanted] of Object.entries(STRUCTURES)) {
    const labels = texts(built.get(id).svg).join(' '); // a long label may run over two lines
    for (const name of wanted) assert.ok(labels.includes(name), `${id} has no "${name}" label`);
  }
});

test('no drawing is taller than 200, so a phone never shrinks its labels', () => {
  for (const [id, { svg }] of built) {
    assert.ok(Number(/viewBox="0 0 320 (\d+)"/.exec(svg)[1]) <= 200, id);
  }
});

test('not even a small label says an answer the question leaves out', () => {
  for (const [id, { svg, alt, item }] of built) {
    const { answer, options = [], prompt } = item;
    const shown = [...texts(svg), alt].join(' \n ').toLowerCase();
    for (const word of [...(answer.accepted ?? []), options[answer.option]].filter(Boolean)) {
      if (prompt.toLowerCase().includes(word.toLowerCase())) continue;
      assert.ok(!shown.includes(word.toLowerCase()), `${id} gives away "${word}"`);
    }
  }
});

test('the reflex arc does not name the grey matter (owner, 2026-12-29)', () => {
  const { svg, alt } = built.get('4-1-2-0103');
  assert.doesNotMatch(svg + alt, /grey matter/);
});

test('the leaf is drawn in green and white, and chloroplasts are green', () => {
  const leaf = built.get('5-1-1-0103').svg;
  assert.match(leaf, /<path class="d-white"/);
  assert.match(leaf, /<path class="d-green"/);
  assert.equal(built.get('2-4-3-0102').svg.match(/<path class="d-green"/g).length, 10);
});

test("the root hair cell's nucleus is clear of its wall and its vacuole", () => {
  const { nucleus, vacuole, cell } = built.get('2-4-2-0102').data;
  assert.ok(nucleus.ry >= 7 && nucleus.rx >= 9);
  assert.ok(nucleus.y - nucleus.ry >= vacuole.bottom + 2);
  assert.ok(nucleus.y + nucleus.ry <= cell.bottom - 7);
});

test('the "?" on the reflex arc is on the same side as the neurone it asks about, and near it', () => {
  const { ask, relay, middle } = built.get('4-1-2-0103').data;
  assert.ok(ask[0] < middle && relay[0] < middle);
  assert.ok(Math.hypot(ask[0] - relay[0], ask[1] - relay[1]) < 45);
});
