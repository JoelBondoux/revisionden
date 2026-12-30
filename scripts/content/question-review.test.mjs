// Faults found by the review of the question bank on 2026-12-30, so that they cannot come back.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadContent } from './validate.mjs';

const content = await loadContent('content');
const items = content.items.map(({ data }) => data);
const byId = new Map(items.map((i) => [i.id, i]));
const get = (id) => byId.get(id) ?? assert.fail(`${id} is missing`);
const scheme = (id) => get(id).mark_scheme.join(' | ');

const NOT_ACCEPTED = {
  'gcse-fr-vowels-nasals-0201': ['j’ai', "j'ai"],
  'gcse-fr-adjectives-agreement-0101': ['chat noir'],
  'gcse-biology-1-2-4-0102': ['root meristem'],
  'gcse-biology-1-3-3-0102': ['lactic', 'it is lactic'],
  'gcse-biology-2-3-1-0102': ['aorta', 'the aorta'],
  'gcse-biology-2-3-1-0103': ['heart valves'],
  'gcse-biology-2-4-2-0102': ['area', 'the area'],
  'gcse-chemistry-4-1-3-0101': ['activation'],
  'gcse-chemistry-4-2-1-0101': ['oil', 'crude'],
  'gcse-physics-2-1-1-0103': ['static', "it's static", 'static electricity', 'static force'],
};

test('loose or wrong typed answers are not in the answer lists', () => {
  for (const [id, wrong] of Object.entries(NOT_ACCEPTED))
    for (const typed of wrong)
      assert.ok(!get(id).answer.accepted.includes(typed), `${id}: ${typed}`);
});

test('the reduced ion can be typed as its formula or its name', () => {
  const { prompt, answer } = get('gcse-chemistry-3-6-2-0103');
  const { accepted } = answer;
  for (const typed of ['Fe2+', 'Fe²⁺', 'Fe+2', 'iron(II) ion', 'iron(II) ions'])
    assert.ok(accepted.includes(typed), typed);
  for (const typed of ['iron ion', 'iron ions']) assert.ok(!accepted.includes(typed), typed);
  assert.match(prompt, /Name it or give its formula\.$/);
});

test('the stable Sun question says what the outward pressure is and what keeps it up', () => {
  const { options, answer, explanation } = get('gcse-physics-10-1-3-0102');
  assert.match(options[answer.option], /pressure of hot gas and radiation pushing outwards/);
  assert.match(explanation, /Fusion releases energy that keeps the gas very hot/);
  assert.ok(!options.join().includes('pressure from fusion'));
});

test('the Newton-Raphson question says that the formula would divide by zero', () => {
  assert.match(get('alevel-maths-i2-0111').explanation, /would involve division by zero/);
});

test('the test marks question asks for the boundary in the model, not for a mark', () => {
  const { prompt } = get('alevel-maths-n3-0105');
  assert.match(prompt, /model's upper three-standard-deviation boundary/);
  assert.doesNotMatch(prompt, /highest mark/);
});

test('the comb question still takes electric, electrical and electrostatic', () => {
  const { accepted } = get('gcse-physics-2-1-1-0103').answer;
  for (const typed of ['electrostatic', 'electric', 'electrical', 'electric force'])
    assert.ok(accepted.includes(typed), typed);
});

const NOT_IN_HINT = {
  'gcse-fr-vowels-nasals-0201': /faire/,
  'gcse-fr-consonants-liaison-0303': /Afrique|Belgique/,
  'gcse-chemistry-3-3-2-0101': /smallest/,
  'gcse-chemistry-3-3-2-0102': /hydroxide/i,
  'gcse-chemistry-3-3-5-0101': /atoms/,
  'gcse-chemistry-9-4-1-0103': /[Ff]ilter/,
  'gcse-physics-2-1-3-0105': /pulls the lamp down/,
  'gcse-physics-6-3-1-0103': /changing direction/,
  'alevel-fm-c2-0007': /can be zero/,
  'alevel-fm-c4-0001': /both entries 0/,
  'alevel-fm-h2-0016': /cosh 0/,
};

test('hints do not give the answer away or say something untrue', () => {
  for (const [id, words] of Object.entries(NOT_IN_HINT))
    assert.doesNotMatch(get(id).hint, words, id);
  for (const i of items.filter((x) => x.id.startsWith('alevel-maths-c3-01')))
    if (/Give the equation only/.test(i.prompt))
      assert.doesNotMatch(i.hint, /which values x/, i.id);
});

test('every Further Maths question worth 2 marks or more says how the marks are earned', () => {
  const missing = items.filter(
    (i) => i.id.startsWith('alevel-fm-') && i.marks >= 2 && !i.mark_scheme?.length,
  );
  assert.deepEqual(
    missing.map((i) => i.id),
    [],
  );
});

test('a Further Maths mark scheme only names a method that works for that equation', () => {
  // These have both x and y in a sum on the right-hand side, so the variables cannot be separated.
  for (const id of ['i1-0005', 'i1-0006', 'i1-0007', 'i1-0008', 'i2-0001', 'i2-0002', 'i2-0003'])
    assert.doesNotMatch(scheme(`alevel-fm-${id}`), /separating/, id);
  assert.doesNotMatch(scheme('alevel-fm-i2-0005'), /integrating factor/);
  for (let n = 1; n <= 4; n++) assert.match(scheme(`alevel-fm-i1-000${n}`), /integrating factor/);
  // One term to integrate: there is no "each part".
  for (let n = 1; n <= 7; n++) assert.doesNotMatch(scheme(`alevel-fm-e6-000${n}`), /each part/);
  // The angle between two lines or two planes is never an arcsin of the ratio.
  for (let n = 4; n <= 9; n++) assert.doesNotMatch(scheme(`alevel-fm-f3-000${n}`), /arcsin/);
  for (const n of ['10', '11', '12']) assert.match(scheme(`alevel-fm-f3-00${n}`), /90° - arccos/);
});

test('a question whose exact decimal is marked strictly asks for an exact decimal', () => {
  const ids = ['n1-0105', 'n1-0107', 'n1-0108', 'n1-0110', 'n1-0112', 'o1-0106', 'o2-0102'];
  for (const id of ids) assert.match(get(`alevel-maths-${id}`).prompt, /exact decimal\.$/, id);
});

test('an answer that never ends as a decimal is asked for as a fraction', () => {
  for (const id of ['e2-0004', 'e6-0008', 'e6-0009', 'e6-0010', 'g3-0006', 'g3-0007', 'g3-0008']) {
    const i = get(`alevel-fm-${id}`);
    assert.match(i.prompt, /Give your answer as a fraction\.$/, id);
    assert.equal(i.answer.form, 'fraction', id);
  }
});
