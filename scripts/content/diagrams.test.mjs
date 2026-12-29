// The diagram builder, its drawing helper and the rules a diagram keeps (docs/DIAGRAMS.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { diagramProblems } from '../../packages/core/src/diagram.ts';
import { changes, drawAll, loadSets, withDiagramRef } from './diagrams/build.mjs';
import { diagramErrors, pairErrors } from './diagrams/rules.mjs';
import { direction, drawing, fit, polar } from './diagrams/svg.mjs';
import { loadContent } from './validate.mjs';
import { citation, draft, verified } from './test-helpers.mjs';

test('every diagram in content/ is exactly as its set draws it, and its questions point at it', async () => {
  assert.deepEqual([...(await changes()).keys()], [], 'run pnpm content:diagrams');
});

test('everything the helper draws keeps to the rules', () => {
  const d = drawing(200);
  const [a, b, c] = [
    [40, 160],
    [200, 160],
    [40, 40],
  ];
  d.polygon([a, b, c]).rightAngle(a, b, c).angle(b, c, a).ticks(a, b, 2).parallel(a, b);
  d.arrow(a, b).arrow(a, b, 'd-accent').sector(a, 30, 0, 270).arc(a, 30, 10, 60).dot(a);
  d.polyline([a, b]).circle(a, 5).ellipse(a, 5, 3).rect(a, 5, 3).line(a, b, 'd-dash');
  d.label(a, 'x < 9 & y').beside(a, b, '8 cm').beside(a, c, '6 cm').beside(c, a, '6 cm');
  d.inAngle(b, c, a, '35°', { ask: true }).label(b, '0', { small: true, anchor: 'end' });
  assert.deepEqual(diagramProblems(String(d)), []);
  assert.match(String(d), /x &lt; 9 &amp; y/);
});

test('a drawing refuses a point that is not a number', () => {
  assert.throws(() => drawing(100).dot([NaN, 1]), /not a number in a drawing/);
});

test('directions go anticlockwise from the right, with y going down the page', () => {
  const [x, y] = polar([100, 100], 10, 90);
  assert.ok(Math.abs(x - 100) < 1e-9 && Math.abs(y - 90) < 1e-9);
  assert.equal(direction([0, 0], [0, -5]), 90);
});

test('a shape fitted to a box keeps its proportions and is centred in it', () => {
  const box = { x: 10, y: 10, width: 100, height: 100 };
  const corners = [
    [0, 0],
    [4, 0],
    [4, 2],
  ];
  assert.deepEqual(fit(corners, box), [
    [10, 35],
    [110, 35],
    [110, 85],
  ]);
});

const item = {
  id: 'demo-0001',
  type: 'numeric',
  prompt: 'Two sides are 6 cm and 8 cm. Work out the third.',
  answer: { value: '10' },
  citations: [citation(), citation(), citation({ supports: ['answer'] })],
  verification: draft(),
};
const entry = {
  for: ['demo-0001'],
  generator: 'scripts/content/diagrams/sets/demo.mjs',
  height: 100,
  data: { side: 6 },
  alt: 'A line 6 cm long.',
  draw: (d, { side }) => d.line([10, 50], [100, 50]).label([50, 30], `${side} cm`),
};
const contentWith = (diagrams = [], file = 'items/demo/a.json') => ({
  items: [{ file, data: item }],
  diagrams: diagrams.map((data) => ({ file: 'diagrams/demo/a.json', data })),
});

test('a diagram is filed by its question, with the sources of what the question asks', () => {
  const [drawn] = drawAll([entry], contentWith());
  assert.equal(drawn.file, 'diagrams/demo/demo-0001-diagram.json');
  assert.deepEqual(drawn.data.citations, [citation({ supports: ['diagram'] })]);
  assert.deepEqual(drawn.data.verification, draft());
  assert.deepEqual(diagramErrors(drawn.data), []);
});

test('an unchanged diagram keeps its checks; a changed one starts again as a new version', () => {
  const [{ data }] = drawAll([entry], contentWith());
  const released = { ...data, verification: verified() };
  const [same] = drawAll([entry], contentWith([released]));
  assert.deepEqual(same.data.verification, verified());
  const [moved] = drawAll([{ ...entry, data: { side: 7 } }], contentWith([released]));
  assert.deepEqual(moved.data.verification, { status: 'draft', version: 2, checks: [] });
  const [redrawn] = drawAll([{ ...entry, data: { side: 7 } }], contentWith([data]));
  assert.equal(redrawn.data.verification.version, 1);
});

test('a diagram for a question that does not exist, or that a template writes, is refused', () => {
  assert.throws(() => drawAll([{ ...entry, for: ['nope'] }], contentWith()), /nope does not exist/);
  const templated = contentWith([], 'items/demo/templated/a.json');
  assert.throws(() => drawAll([entry], templated), /written by a template/);
});

test('pointing a question at its diagram changes one line of its file, however often it runs', () => {
  const text =
    '[\n  {\n    "id": "a",\n    "prompt": "One?",\n    "hint": "h"\n  },\n' +
    '  {\n    "id": "b",\n    "front": "Two?",\n    "hint": "h"\n  }\n]\n';
  const once = withDiagramRef(text, 'b', 'b-diagram');
  assert.equal(JSON.parse(once)[1].diagram_ref, 'b-diagram');
  assert.equal(JSON.parse(once)[0].diagram_ref, undefined);
  assert.equal(once.split('\n').length, text.split('\n').length + 1);
  assert.equal(withDiagramRef(once, 'b', 'b-diagram'), once);
  assert.equal(JSON.parse(withDiagramRef(once, 'b', 'c'))[1].diagram_ref, 'c');
  assert.throws(() => withDiagramRef(text, 'z', 'z-diagram'), /z is not in the file/);
});

test('a file that is out of date is found and rewritten', async () => {
  const root = await mkdtemp(join(tmpdir(), 'diagrams-'));
  await mkdir(join(root, 'items/demo'), { recursive: true });
  await writeFile(join(root, 'items/demo/a.json'), JSON.stringify([item], null, 2));
  const changed = await changes(root, [entry]);
  assert.deepEqual(
    [...changed.keys()],
    ['diagrams/demo/demo-0001-diagram.json', 'items/demo/a.json'],
  );
  for (const [file, text] of changed) {
    await mkdir(join(root, file, '..'), { recursive: true });
    await writeFile(join(root, file), text);
  }
  assert.equal((await changes(root, [entry])).size, 0);
});

const drawn = drawAll([entry], contentWith())[0].data;
const labelled = (text, how) => ({
  ...drawn,
  svg: String(drawing(100).label([50, 50], text, how)),
});

test('a diagram may not give the answer away, in a label or in its words', () => {
  assert.deepEqual(pairErrors(item, drawn), []);
  assert.match(pairErrors(item, labelled('10 cm')).join(), /shows the answer \(10\) in a label/);
  assert.match(
    pairErrors(item, { ...drawn, alt: 'The third side is 10.' }).join(),
    /gives the answer \(10\) in its alt/,
  );
  // Another number, a number along a scale, and one the question itself says are all fine.
  assert.deepEqual(pairErrors(item, labelled('110 or 10.5')), []);
  assert.deepEqual(pairErrors(item, labelled('10', { small: true })), []);
  assert.deepEqual(pairErrors({ ...item, prompt: 'Is it 10 cm?' }, labelled('10 cm')), []);
});

test('the right option, an accepted answer and the back of a card count as answers too', () => {
  const choice = { ...item, type: 'multiple_choice', options: ['a kite', 'a square'] };
  const shape = { ...drawn, alt: 'A square.' };
  assert.equal(pairErrors({ ...choice, answer: { option: 1 } }, shape).length, 1);
  assert.equal(pairErrors({ ...choice, answer: { option: 0 } }, shape).length, 0);
  const typed = { ...item, type: 'short_answer', answer: { accepted: ['(3, 4)'] } };
  assert.equal(pairErrors(typed, { ...drawn, alt: 'A point at (3, 4).' }).length, 1);
  const card = { ...item, type: 'flashcard', prompt: undefined, front: 'What?', back: 'a square' };
  assert.equal(pairErrors(card, shape).length, 1);
});

test('a released question needs a released diagram, and no question may use a withdrawn one', () => {
  const released = { ...item, verification: verified() };
  assert.match(pairErrors(released, drawn).join(), /needs a verified diagram/);
  assert.deepEqual(pairErrors(released, { ...drawn, verification: verified() }), []);
  for (const status of ['quarantined', 'retired']) {
    const withdrawn = { ...drawn, verification: { ...draft(), status } };
    assert.match(pairErrors(item, withdrawn).join(), new RegExp(`is ${status}`));
  }
});

test('a drawing that breaks the rules or has too many words is refused', () => {
  const bad = { ...drawn, svg: '<svg><script/></svg>', alt: 'a'.repeat(401) };
  assert.match(diagramErrors(bad).join('; '), /script is not allowed.*alt is longer than 400/);
});

test('every number labelled on a maths diagram is one the question gives', async () => {
  const root = join(import.meta.dirname, '../../content');
  const { items } = await loadContent(root);
  const maths = (await loadSets()).filter((d) => /\/maths-[^/]+$/.test(d.generator));
  const numbers = (text) => text.match(/\d+(?:\.\d+)?/g) ?? [];
  assert.ok(maths.length > 0);
  for (const { for: ids, height, data, draw } of maths) {
    const d = drawing(height);
    draw(d, data);
    const labels = [...String(d).matchAll(/<text class="d-label[^>]*>([^<]*)</g)].map((m) => m[1]);
    for (const id of ids) {
      const given = new Set(numbers(items.find((i) => i.data.id === id).data.prompt));
      for (const n of labels.flatMap(numbers)) assert.ok(given.has(n), `${id}: label ${n}`);
    }
  }
});

test('every set gives each of its diagrams what the builder needs', async () => {
  for (const d of await loadSets()) {
    assert.ok(d.for.length && d.height && d.data && d.alt && d.draw, d.generator);
  }
});
