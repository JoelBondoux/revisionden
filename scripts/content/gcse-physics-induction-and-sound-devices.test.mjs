// GCSE Physics understanding questions written by hand (S8): induction and sound devices.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { schemeMarks, wordingOf, writtenSums } from './gcse-physics-wording.mjs';
import { loadContent } from './validate.mjs';

const content = await loadContent(join(dirname(fileURLToPath(import.meta.url)), '../../content'));
const COUNTS = { 'gcse-physics-7-3-1': 7, 'gcse-physics-7-4-1': 4 };
const setItems = () =>
  content.items.map(({ data }) => data).filter((i) => i.topic in COUNTS && !i.template);

test('the physics induction and sound devices set has eleven draft questions, each with a hint and explanation', () => {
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
test('every quote in the physics induction and sound devices set is one already checked in the DfE document', () => {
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

test('multiple choice in the physics induction and sound devices set does not give the answer away', () => {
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

test('no two physics induction and sound devices questions open the same way', () => {
  const openings = setItems().map((i) => i.prompt.split(' ').slice(0, 4).join(' '));
  assert.equal(new Set(openings).size, openings.length, openings.join('\n'));
});

test('every learning point in the induction and sound devices set has at least three questions', () => {
  const points = {};
  for (const i of setItems()) points[i.learning_point] = (points[i.learning_point] ?? 0) + 1;
  assert.equal(Object.keys(points).length, 3);
  for (const [point, n] of Object.entries(points)) assert.ok(n >= 3, `${point}: ${n}`);
});

// The DfE lines name these ideas but do not state them, so each is a definition for the owner's
// individual approval (decision 0008). Any change to the words must fail here.
const DEFINITIONS = {
  'gcse-physics-result-induced-potential-difference':
    'When the magnetic field around a conductor changes, or a conductor moves across magnetic field lines, a potential difference is induced across the ends of the conductor. If the conductor is part of a complete circuit, the induced potential difference drives a current. The magnetic field of this current opposes the change that caused it. The induced potential difference is larger when the change is faster. It reverses when the direction of the change is reversed.',
  'gcse-physics-result-alternators-and-dynamos':
    'In an alternator, a coil turns in a magnetic field, so a potential difference is induced across the coil. Each side of the coil crosses the magnetic field in one direction and then, half a turn later, in the opposite direction. This makes the induced potential difference alternate, so an alternator generates an alternating current (a.c.). A dynamo uses a split-ring commutator to swap over the connections every half turn, so the current it supplies always flows in the same direction (d.c.). Turning the coil faster increases the maximum induced potential difference.',
  'gcse-physics-result-microphones-and-loudspeakers':
    'In a moving-coil microphone, the pressure variations in sound waves make a diaphragm vibrate. The diaphragm moves a coil in a magnetic field, so a changing potential difference is induced across the coil. In a complete circuit, this makes a current that varies in the same pattern as the sound. Loudspeakers and headphones do the reverse. A varying current in a coil in a magnetic field makes a varying force on the coil. The coil makes a cone or diaphragm vibrate, which makes pressure variations in the air: sound waves. The sound has the same frequency as the alternating current.',
};

test('the three induction and sound devices definitions keep the words the owner approved', () => {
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
  'gcse-physics-7-3-1-0101': ['gcse-physics-result-induced-potential-difference'],
  'gcse-physics-7-3-1-0102': ['gcse-physics-result-induced-potential-difference'],
  'gcse-physics-7-3-1-0103': [
    'gcse-physics-result-induced-potential-difference',
    'gcse-physics-result-magnets',
  ],
  'gcse-physics-7-3-1-0104': ['gcse-physics-result-alternators-and-dynamos'],
  'gcse-physics-7-3-1-0105': ['gcse-physics-result-alternators-and-dynamos'],
  'gcse-physics-7-3-1-0106': ['gcse-physics-result-alternators-and-dynamos'],
  'gcse-physics-7-3-1-0107': ['gcse-physics-result-alternators-and-dynamos'],
  'gcse-physics-7-4-1-0101': ['gcse-physics-result-microphones-and-loudspeakers'],
  'gcse-physics-7-4-1-0102': ['gcse-physics-result-microphones-and-loudspeakers'],
  'gcse-physics-7-4-1-0103': [
    'gcse-physics-result-microphones-and-loudspeakers',
    'gcse-physics-result-motor-effect',
  ],
  'gcse-physics-7-4-1-0104': ['gcse-physics-result-microphones-and-loudspeakers'],
};

test('every induction and sound devices question says what it rests on', () => {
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
  'gcse-physics-7-3-1-0101': [1, 'Pulling the magnet quickly out of the coil'],
  'gcse-physics-7-3-1-0102': [1, 'left'],
  'gcse-physics-7-3-1-0103': [1, 'A north pole, which repels the magnet'],
  'gcse-physics-7-3-1-0104': [1, 'alternating'],
  'gcse-physics-7-3-1-0105': [
    1,
    'Each side of the coil crosses the field one way, then the other.',
  ],
  'gcse-physics-7-3-1-0106': [1, 'increase'],
  'gcse-physics-7-3-1-0107': [1, 'direct'],
  'gcse-physics-7-4-1-0101': [1, 'The diaphragm vibrates, the coil moves, a p.d. is induced'],
  'gcse-physics-7-4-1-0102': [1, 'loudspeaker'],
  'gcse-physics-7-4-1-0103': [1, 'The force on the coil reverses each time the current reverses.'],
  'gcse-physics-7-4-1-0104': [1, '440'],
};

test('every physics induction and sound devices question keeps its marks and its right answer', () => {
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

const SUMS = { 'gcse-physics-7-4-1-0104': ([frequency]) => frequency };

test('the figures in each physics induction and sound devices question give its answer', () => {
  const numeric = setItems().filter((i) => i.type === 'numeric');
  assert.deepEqual(numeric.map((i) => i.id).sort(), Object.keys(SUMS));
  for (const i of numeric) {
    const result = SUMS[i.id](numbers(i.prompt));
    assert.ok(Math.abs(result - Number(i.answer.value)) < 1e-9, `${i.id}: ${result}`);
  }
});

// The wording and mark scheme the owner reads. Any edit fails here until it is agreed.
const WORDING = {
  'gcse-physics-7-3-1-0101': 'e320725014ce',
  'gcse-physics-7-3-1-0102': 'f4e03147e5d2',
  'gcse-physics-7-3-1-0103': 'e4693e04c5f3',
  'gcse-physics-7-3-1-0104': 'c8c2bff81633',
  'gcse-physics-7-3-1-0105': 'd7e168b874fd',
  'gcse-physics-7-3-1-0106': 'af0c16c09eb5',
  'gcse-physics-7-3-1-0107': 'cc8b28211270',
  'gcse-physics-7-4-1-0101': '3957302639eb',
  'gcse-physics-7-4-1-0102': 'c4086827451c',
  'gcse-physics-7-4-1-0103': '12e26010d1e5',
  'gcse-physics-7-4-1-0104': '9f8be8535369',
};

test('every physics induction and sound devices question keeps its agreed wording and mark scheme', () => {
  assert.deepEqual(Object.fromEntries(setItems().map((i) => [i.id, wordingOf(i)])), WORDING);
});

test('the physics induction and sound devices mark schemes add up, and every sum written out is right', () => {
  let sums = 0;
  for (const i of setItems()) {
    if (i.mark_scheme) assert.equal(schemeMarks(i.mark_scheme), i.marks, i.id);
    for (const { sum, right } of [i.explanation, ...(i.mark_scheme ?? [])].flatMap(writtenSums)) {
      assert.ok(right, `${i.id}: ${sum}`);
      sums += 1;
    }
  }
  assert.equal(sums, 0);
});
