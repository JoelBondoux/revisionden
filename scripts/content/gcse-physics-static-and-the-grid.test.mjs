// GCSE Physics understanding questions written by hand (S8): static electricity and the grid.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = {
  'gcse-physics-6-4-2': 3,
  'gcse-physics-6-4-3': 4,
  'gcse-physics-6-5-1': 4,
  'gcse-physics-6-5-2': 4,
};
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics static electricity and the grid set has fifteen draft questions, each with a hint and explanation', () => {
  const counts = {};
  for (const i of setItems()) {
    counts[i.topic] = (counts[i.topic] ?? 0) + 1;
    assert.equal(i.verification.status, 'draft', i.id);
    assert.ok(
      i.verification.checks.some((c) => c.name === 'human-approval' && c.result === 'pass'),
      `${i.id}: human-approval`,
    );
    if (i.type === 'numeric')
      assert.ok(
        i.verification.checks.some((c) => c.name === 'maths-engine' && c.result === 'pass'),
        `${i.id}: maths-engine`,
      );
    assert.ok(i.hint && i.explanation && i.learning_point, i.id);
  }
  assert.deepEqual(counts, COUNTS);
});

// Each quote must be word for word one already found in the DfE document: the topic's own line in
// the topic tree, or the quote of an approved equation.
test('every quote in the physics static electricity and the grid set is one already checked in the DfE document', () => {
  const checked = new Set();
  const collect = (node) => {
    if (Array.isArray(node)) node.forEach(collect);
    else if (node && typeof node === 'object') {
      if (node.quote)
        checked.add(JSON.stringify([node.url, node.sha256, node.location, node.quote]));
      Object.values(node).forEach(collect);
    }
  };
  collect(content.topicTrees.filter((t) => t.data.id === 'gcse-physics-aqa'));
  collect(content.standardResults.filter((r) => r.data.subject === 'gcse-physics'));
  assert.ok(checked.size > 0);
  for (const i of setItems())
    for (const c of i.citations)
      assert.ok(
        checked.has(JSON.stringify([c.url, c.sha256, c.location, c.quote])),
        `${i.id}: ${c.quote}`,
      );
});

test('multiple choice in the physics static electricity and the grid set does not give the answer away', () => {
  const items = setItems();
  const choice = items.filter((i) => i.type === 'multiple_choice');
  assert.ok(choice.length > 0 && choice.length <= items.length / 2, 'at most half');
  const positions = [0, 0, 0, 0];
  let longest = 0;
  for (const i of choice) {
    assert.equal(i.options.length, 4, i.id);
    assert.equal(i.marks, 1, `${i.id}: multiple choice is worth 1 mark`);
    positions[i.answer.option] += 1;
    const right = i.options[i.answer.option].length;
    const wrong = i.options.filter((_, n) => n !== i.answer.option).map((o) => o.length);
    assert.ok(right <= Math.max(...wrong) + 8, `${i.id}: the right option stands out as longest`);
    assert.ok(right >= Math.min(...wrong) - 8, `${i.id}: the right option stands out as shortest`);
    if (right > Math.max(...wrong)) longest += 1;
  }
  assert.ok(longest <= choice.length / 4, `the right option is the longest in ${longest}`);
  assert.ok(
    Math.min(...positions) >= 1 && Math.max(...positions) <= 2,
    `answer positions ${positions}`,
  );
});

test('no two physics static electricity and the grid questions open the same way', () => {
  const openings = setItems().map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, openings.length, openings.join('\n'));
});

test('every learning point in the static electricity and the grid set has at least three questions', () => {
  const points = {};
  for (const i of setItems()) points[i.learning_point] = (points[i.learning_point] ?? 0) + 1;
  assert.equal(Object.keys(points).length, 4);
  for (const [point, n] of Object.entries(points)) assert.ok(n >= 3, `${point}: ${n}`);
});

// The DfE lines name these ideas but do not state them, so each is a definition for the owner's
// individual approval (decision 0008). Any change to the words must fail here.
const DEFINITIONS = {
  'gcse-physics-result-domestic-devices':
    'A household device transfers energy electrically, either from the mains supply or from the chemical energy store of a battery. An electric motor transfers this energy usefully to the kinetic energy store of the parts it turns. A heating device, such as a kettle, transfers it usefully to the thermal energy store of whatever it heats. In every device, some energy is also dissipated to the surroundings.',
  'gcse-physics-result-efficient-transmission':
    'A current heats the cables it passes through, so energy is dissipated to the surroundings. For the same power, a higher potential difference means a smaller current. A smaller current in the same cables dissipates less energy each second. In the national grid, step-up transformers increase the potential difference before the power is sent along the transmission cables. Step-down transformers then decrease it to a safer value for homes.',
  'gcse-physics-result-static-electricity':
    'When two uncharged insulators are rubbed together, electrons can move from one to the other. Electrons have a negative charge. The object that gains electrons becomes negatively charged, and the object that loses electrons becomes positively charged. The protons do not move from one object to the other. Two objects with the same type of charge repel each other, and two objects with opposite types of charge attract each other, even when they are not touching. A spark happens when charge jumps through the air between a charged object and another object.',
  'gcse-physics-result-electric-fields':
    'A charged object has an electric field around it. Another charged object placed in the field experiences a force, even though the two objects are not touching. The direction of the field at any point is the direction of the force on a positive charge placed there, so the field points away from a positively charged object and towards a negatively charged object. The field is stronger closer to the charged object, and stronger when the object has more charge. If the field in the air between two objects becomes strong enough, a spark jumps between them.',
};

test('the four static electricity and the grid definitions keep the words the owner approved', () => {
  const { results } = content.standardResults.find((r) => r.data.subject === 'gcse-physics').data;
  for (const [id, statement] of Object.entries(DEFINITIONS)) {
    const r = results.find((x) => x.id === id);
    assert.equal(r?.statement, statement, id);
    assert.equal(r.route, 'definition');
    assert.equal(r.needs_human_approval, true);
    const passed = (name) =>
      r.verification.checks.some((c) => c.name === name && c.result === 'pass');
    assert.ok(passed('human-approval'), id);
    // Approved, but not verified until the quote checker has read the DfE document.
    assert.equal(r.verification.status, passed('quote-check') ? 'verified' : 'draft', id);
  }
});

// What each question rests on. Where the list is empty, the DfE line itself states the answer.
const RESTS_ON = {
  'gcse-physics-6-4-2-0101': ['gcse-physics-result-domestic-devices'],
  'gcse-physics-6-4-2-0102': ['gcse-physics-result-domestic-devices'],
  'gcse-physics-6-4-2-0103': ['gcse-physics-result-domestic-devices'],
  'gcse-physics-6-4-3-0101': ['gcse-physics-result-efficient-transmission'],
  'gcse-physics-6-4-3-0102': ['gcse-physics-result-efficient-transmission'],
  'gcse-physics-6-4-3-0103': [
    'gcse-physics-result-efficient-transmission',
    'gcse-physics-result-electrical-power',
  ],
  'gcse-physics-6-4-3-0104': [
    'gcse-physics-result-efficient-transmission',
    'gcse-physics-result-electrical-power',
  ],
  'gcse-physics-6-5-1-0101': ['gcse-physics-result-static-electricity'],
  'gcse-physics-6-5-1-0102': ['gcse-physics-result-static-electricity'],
  'gcse-physics-6-5-1-0103': ['gcse-physics-result-static-electricity'],
  'gcse-physics-6-5-1-0104': ['gcse-physics-result-static-electricity'],
  'gcse-physics-6-5-2-0101': ['gcse-physics-result-electric-fields'],
  'gcse-physics-6-5-2-0102': ['gcse-physics-result-electric-fields'],
  'gcse-physics-6-5-2-0103': ['gcse-physics-result-electric-fields'],
  'gcse-physics-6-5-2-0104': ['gcse-physics-result-electric-fields'],
};

test('every static electricity and the grid question says what it rests on', () => {
  for (const i of setItems()) {
    const rests = RESTS_ON[i.id];
    assert.deepEqual(i.relies_on ?? [], rests, i.id);
    const supports = rests.length ? ['question'] : ['question', 'answer'];
    assert.deepEqual(i.citations[0].supports, supports, i.id);
    if (!rests.some((r) => r in DEFINITIONS)) continue;
    const { notes } = i.verification.checks.find((c) => c.name === 'grounded-writing');
    assert.match(notes, /definition result in relies_on \(decision 0008\)/, i.id);
  }
});

// Marks for every question, with the right option, word or number. A changed key must fail here.
const KEYS = {
  'gcse-physics-6-4-2-0101': [1, 'chemical'],
  'gcse-physics-6-4-2-0102': [1, 'The kinetic store of the fan and the thermal store of the air'],
  'gcse-physics-6-4-2-0103': [1, 'fan'],
  'gcse-physics-6-4-3-0101': [1, 'The current is smaller, so less energy is wasted by heating.'],
  'gcse-physics-6-4-3-0102': [1, 'decrease'],
  'gcse-physics-6-4-3-0103': [3, '20'],
  'gcse-physics-6-4-3-0104': [1, 'It is divided by 100.'],
  'gcse-physics-6-5-1-0101': [1, 'negative'],
  'gcse-physics-6-5-1-0102': [1, 'Electrons have moved from the rod to the cloth.'],
  'gcse-physics-6-5-1-0103': [1, 'repel'],
  'gcse-physics-6-5-1-0104': [1, 'Charge jumps through the air between the finger and the handle.'],
  'gcse-physics-6-5-2-0101': [1, 'towards'],
  'gcse-physics-6-5-2-0102': [1, 'It gets weaker as you move away.'],
  'gcse-physics-6-5-2-0103': [
    1,
    "The foil is in the balloon's electric field, so a force acts on it.",
  ],
  'gcse-physics-6-5-2-0104': [1, 'stronger'],
};

test('every physics static electricity and the grid question keeps its marks and its right answer', () => {
  const found = Object.fromEntries(
    setItems().map((i) => {
      const { option, value, accepted } = i.answer;
      return [i.id, [i.marks, option === undefined ? (value ?? accepted[0]) : i.options[option]]];
    }),
  );
  assert.deepEqual(found, KEYS);
});

const numbers = (text) =>
  [...text.matchAll(/\d+(?: \d{3}(?!\d))*(?:\.\d+)?/g)].map((m) =>
    Number(m[0].replaceAll(' ', '')),
  );

const SUMS = { 'gcse-physics-6-4-3-0103': ([power, low, high]) => power / low / (power / high) };

test('the figures in each physics static electricity and the grid question give its answer', () => {
  const numeric = setItems().filter((i) => i.type === 'numeric');
  assert.deepEqual(numeric.map((i) => i.id).sort(), Object.keys(SUMS));
  for (const i of numeric) {
    const result = SUMS[i.id](numbers(i.prompt));
    assert.ok(Math.abs(result - Number(i.answer.value)) < 1e-9, `${i.id}: ${result}`);
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-physics-6-4-2-0101': 'e94df96aa404',
  'gcse-physics-6-4-2-0102': '4812dd12ba35',
  'gcse-physics-6-4-2-0103': '4850f2b8ae20',
  'gcse-physics-6-4-3-0101': 'af83f604b688',
  'gcse-physics-6-4-3-0102': '166da9fa2554',
  'gcse-physics-6-4-3-0103': '2a726ac2a261',
  'gcse-physics-6-4-3-0104': '96bdc61127b2',
  'gcse-physics-6-5-1-0101': '8c1322b28178',
  'gcse-physics-6-5-1-0102': '36de528f9891',
  'gcse-physics-6-5-1-0103': '2016073db11b',
  'gcse-physics-6-5-1-0104': '99e1a03b6e94',
  'gcse-physics-6-5-2-0101': '64cc7e26dc87',
  'gcse-physics-6-5-2-0102': '99325e8a5838',
  'gcse-physics-6-5-2-0103': '537a163214c0',
  'gcse-physics-6-5-2-0104': 'ca545fdb65d4',
};

test('every physics static electricity and the grid question keeps its agreed wording and mark scheme', () => {
  assert.deepEqual(Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)])), WORDING);
});

test('the physics static electricity and the grid mark schemes add up, and every sum written out is right', () => {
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

// Static electricity and electric fields are not in Combined Science; devices and the grid are.
test('the static and electric field topics are for separate Physics only, and the grid is for both', () => {
  const separate = {};
  const visit = (node) => {
    if (Array.isArray(node)) node.forEach(visit);
    else if (node && typeof node === 'object') {
      if (node.id in COUNTS) separate[node.id] = node.separate_only === true;
      Object.values(node).forEach(visit);
    }
  };
  visit(content.topicTrees.find((t) => t.data.id === 'gcse-physics-aqa').data);
  assert.deepEqual(separate, {
    'gcse-physics-6-4-2': false,
    'gcse-physics-6-4-3': false,
    'gcse-physics-6-5-1': true,
    'gcse-physics-6-5-2': true,
  });
});

test('the question on ten times the potential difference shows why the answer is 100, not 10', () => {
  const item = setItems().find((i) => i.id === 'gcse-physics-6-4-3-0104');
  assert.match(item.explanation, /P = I²R/);
});
