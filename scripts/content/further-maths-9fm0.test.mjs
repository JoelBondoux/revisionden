// Checks the real A-Level Further Maths topic tree (Pearson Edexcel 9FM0, compulsory core only).
// Structure and quotes come from the DfE subject content (Open Government Licence), never from a
// Pearson document (docs/research/pearson-terms-2026-11.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent, mathsChecks } from './validate.mjs';
import { blindAnswerPrompt, MODE_EXAMPLES } from '../verify/blind-answer.mjs';
import { createPythonChecker } from './maths-engine.mjs';

const CONTENT = join(dirname(fileURLToPath(import.meta.url)), '../../content');
const content = await loadContent(CONTENT);
const tree = content.topicTrees.find((t) => t.data.id === 'alevel-further-maths-edexcel-9fm0');
const subject = content.subjects.find((s) => s.data.id === 'alevel-further-maths');

const DFE_URL =
  'https://assets.publishing.service.gov.uk/media/5a8185ebe5274a2e8ab54725/GCE_AS_and_A_level_subject_content_for_further_mathematics_with_appendices.pdf';

// Content statements per section of the prescribed core (DFE-00707-2014, sections A to I).
const STATEMENTS = { A: 1, B: 11, C: 8, D: 6, E: 6, F: 5, G: 3, H: 5, I: 9 };
const SPEC_REFS = Object.entries(STATEMENTS).flatMap(([section, n]) =>
  Array.from({ length: n }, (_, i) => `${section}${i + 1}`),
);
// C6 and F5 each hold two statements under one code, so each has two quotes.
const TWO_STATEMENTS = new Set(['C6', 'F5']);

function leaves(nodes, depth = 1, found = []) {
  for (const node of nodes ?? []) {
    if (node.children) leaves(node.children, depth + 1, found);
    else found.push({ node, depth });
  }
  return found;
}
const treeLeaves = leaves(tree?.data.topics);

test('the A-Level Further Maths subject offers Pearson Edexcel 9FM0', () => {
  assert.ok(subject, 'content/subjects should hold alevel-further-maths');
  assert.equal(subject.data.name, 'Further Maths');
  assert.equal(subject.data.level, 'A-Level');
  assert.deepEqual(subject.data.boards, [{ board: 'edexcel', spec_code: '9FM0' }]);
});

test('the 9FM0 tree exists, links to the subject and says it holds the core only', () => {
  assert.ok(tree, 'content/topic-trees should hold alevel-further-maths-edexcel-9fm0');
  assert.equal(tree.data.subject, 'alevel-further-maths');
  assert.equal(tree.data.board, 'edexcel');
  assert.equal(tree.data.specification.code, '9FM0');
  assert.match(tree.data.notes, /core/i);
  assert.match(tree.data.notes, /optional papers .* in scope, owner 2026-12-01, after Core Pure/i);
});

test('the 9FM0 tree has one strand per section of the prescribed core, in order', () => {
  assert.deepEqual(
    tree.data.topics.map((strand) => strand.children.length),
    Object.values(STATEMENTS),
  );
});

test('every statement of the prescribed core appears exactly once', () => {
  const refs = treeLeaves.flatMap(({ node }) => node.spec_ref);
  assert.deepEqual([...refs].sort(), [...SPEC_REFS].sort());
});

test('every 9FM0 leaf quotes the DfE subject content at a checkable location', () => {
  for (const { node } of treeLeaves) {
    const [code] = node.spec_ref;
    assert.equal(node.citations.length, TWO_STATEMENTS.has(code) ? 2 : 1, node.id);
    for (const c of node.citations) {
      assert.equal(c.source_type, 'dfe_subject_content', node.id);
      assert.equal(c.publisher, 'DfE', node.id);
      assert.equal(c.url, DFE_URL, node.id);
      assert.ok(c.quote && c.retrieved_at && c.sha256, `${node.id} needs a quote and a hash`);
      assert.ok(c.location.includes(`content statement ${code} `), `${node.id}: ${c.location}`);
      assert.match(c.location, /\(page \d+\)$/, node.id);
      assert.deepEqual(c.supports, ['topic'], node.id);
    }
  }
});

test('no Pearson document is cited or quoted in the 9FM0 tree', () => {
  for (const { node } of treeLeaves) {
    for (const c of node.citations) {
      assert.doesNotMatch(`${c.publisher} ${c.url}`, /pearson|edexcel/i, node.id);
    }
  }
});

test('the 9FM0 tree records no personal data about who chose the board', () => {
  assert.match(tree.data.notes, /A-Level target boards \(owner, 2026-11-27\)/);
});

test('the 9FM0 tree stays draft', () => {
  assert.equal(tree.data.verification.status, 'draft');
});

// Items (draft). Every quote is DfE; answers the maths engine cannot read yet are recorded in
// docs/sourcing/alevel-further-maths-edexcel-9fm0.md.
const items = content.items.filter(({ data }) => data.topic.startsWith('alevel-fm-core-'));
const leafIds = new Set(treeLeaves.map(({ node }) => node.id));
const strandOf = (id) => id.replace(/^alevel-fm-core-([a-i])\d+$/, '$1').toUpperCase();

test('every Further Maths item links to a 9FM0 leaf, stays draft and has a hint and an explanation', () => {
  assert.ok(items.length >= 243, `only ${items.length} items`);
  for (const { data } of items) {
    assert.ok(leafIds.has(data.topic), `${data.id} -> ${data.topic}`);
    assert.equal(data.verification.status, 'draft', data.id);
    assert.ok(data.hint && data.explanation, `${data.id} needs a hint and an explanation`);
    assert.ok(data.learning_point?.startsWith(`${data.topic}-lp-`), `${data.id} learning point`);
    assert.ok(data.expected_seconds, `${data.id} needs expected_seconds`);
  }
});

test('every Further Maths item quotes only the DfE subject content, never a Pearson document', () => {
  for (const { data } of items) {
    for (const c of data.citations) {
      assert.equal(c.source_type, 'dfe_subject_content', data.id);
      assert.equal(c.url, DFE_URL, data.id);
      assert.ok(c.quote && c.retrieved_at && c.sha256, `${data.id} needs a quote and a hash`);
    }
    assert.doesNotMatch(JSON.stringify(data), /pearson\.com/i, data.id);
  }
});

test('every Further Maths learning point has at least 3 items', () => {
  const counts = new Map();
  for (const { data } of items) {
    counts.set(data.learning_point, (counts.get(data.learning_point) ?? 0) + 1);
  }
  for (const [point, n] of counts) assert.ok(n >= 3, `${point} has only ${n} items`);
});

test('every complex numbers (B) and matrices (C) topic has items, and so do roots of polynomials (D1, D2)', () => {
  const covered = new Set(items.map(({ data }) => data.topic));
  for (const { node } of treeLeaves) {
    if (['B', 'C'].includes(strandOf(node.id)))
      assert.ok(covered.has(node.id), `${node.id} has no items`);
  }
  for (const id of ['alevel-fm-core-d1', 'alevel-fm-core-d2'])
    assert.ok(covered.has(id), `${id} has no items`);
});

test('every further calculus (E), further vectors (F), polar coordinates (G), hyperbolic functions (H) and differential equations (I) topic has items', () => {
  const covered = new Set(items.map(({ data }) => data.topic));
  for (const { node } of treeLeaves) {
    if (['E', 'F', 'G', 'H', 'I'].includes(strandOf(node.id)))
      assert.ok(covered.has(node.id), `${node.id} has no items`);
  }
});

const vectors = () =>
  items.filter(({ data }) => strandOf(data.topic) === 'F').map(({ data }) => data);

test('every further vectors (F) item is worked out by the engine', () => {
  const all = vectors();
  assert.ok(all.length >= 71, `only ${all.length} strand F items`);
  for (const data of all) {
    // A number, or a multiple choice whose every option carries claims the engine decides.
    assert.ok(['numeric', 'multiple_choice'].includes(data.type), data.id);
    assert.ok(data.verify, `${data.id} has no verify block`);
    // Vectors are column matrices; a number built only from the question's own numbers (an
    // angle, a distance) is an ordinary expression.
    assert.ok([undefined, 'matrix'].includes(data.verify.mode), data.id);
  }
});

const hyperbolic = () =>
  items.filter(({ data }) => strandOf(data.topic) === 'H').map(({ data }) => data);

test('hyperbolic answers (H) are worked out by the engine from the question, not typed in', () => {
  const worked = hyperbolic().filter((data) => data.type !== 'multiple_choice');
  assert.ok(worked.length >= 67, `only ${worked.length} engine-worked strand H items`);
  for (const data of worked) {
    // Solutions, derivatives and integrals come from the engine's own methods; a number comes
    // from one of those methods or from an expression the engine evaluates.
    if (data.type === 'worked_maths')
      assert.ok(
        ['solve', 'derivative', 'derivative_roots', 'integral'].includes(data.verify.method),
        data.id,
      );
    else assert.ok(data.verify.method || data.verify.expression, data.id);
    // Real answers only: no complex, matrix or roots mode.
    assert.equal(data.verify.mode, undefined, data.id);
  }
});

const calculus = () =>
  items.filter(({ data }) => strandOf(data.topic) === 'E').map(({ data }) => data);

test('further calculus answers (E) all come from the engine differentiating or integrating', () => {
  const all = calculus();
  assert.ok(all.length >= 52, `only ${all.length} strand E items`);
  for (const data of all) {
    assert.ok(['numeric', 'worked_maths'].includes(data.type), data.id);
    assert.equal(data.verify.mode, undefined, data.id);
    assert.ok(['derivative', 'integral'].includes(data.verify.method), data.id);
    if (data.topic === 'alevel-fm-core-e1') {
      // Improper integrals: the engine integrates the function between the limits as asked
      // (an infinite limit, or a limit where the function has no value). No typed-in value.
      assert.equal(data.verify.method, 'integral', data.id);
      assert.equal(data.verify.expression, undefined, data.id);
      assert.ok(data.verify.lower !== undefined && data.verify.upper !== undefined, data.id);
      for (const record of data.verification.checks)
        assert.doesNotMatch(
          record.notes,
          /does not (take the limit|integrate)|cannot take a limit/,
          data.id,
        );
    }
  }
});

const differential = () =>
  items.filter(({ data }) => strandOf(data.topic) === 'I').map(({ data }) => data);

test('first order differential equations (I1 to I3) are checked by substituting the answer', () => {
  const worked = differential().filter((data) => data.type !== 'multiple_choice');
  assert.ok(worked.length >= 40, `only ${worked.length} engine-worked strand I items`);
  for (const data of worked.filter((d) => /-i[123]$/.test(d.topic))) {
    // The engine substitutes the typed solution into dy/dx = rhs, and checks the given point or
    // that a general solution has exactly one arbitrary constant.
    assert.equal(data.type, 'worked_maths', data.id);
    assert.equal(data.verify.method, 'differential_equation', data.id);
    // A solution is naturally typed as "y = ...": the answer names its subject so that is read.
    // (An integrating factor is not y, so those four items name none.)
    if (!data.learning_point.endsWith('-lp-find-the-integrating-factor'))
      assert.equal(data.answer.subject, data.verify.dependent ?? 'y', data.id);
  }
});

test('typed second order and coupled solutions (I4 to I9) are put into the equation by the engine', () => {
  const typed = differential().filter(
    (data) => data.type === 'worked_maths' && /-i[4-9]$/.test(data.topic) && data.answer.expression,
  );
  assert.ok(typed.length >= 19, `only ${typed.length} typed solutions in I4 to I9`);
  for (const data of typed) {
    // No typed-in value: the engine substitutes the answer and counts the arbitrary constants,
    // or checks the two conditions (or starting values) fix exactly this solution.
    const method = data.topic.endsWith('-i9') ? 'coupled_equations' : 'second_order_equation';
    assert.equal(data.verify.method, method, data.id);
    assert.equal(data.verify.expression, undefined, data.id);
  }
  for (const topic of ['i4', 'i5', 'i7', 'i8', 'i9'])
    assert.ok(
      typed.some((data) => data.topic === `alevel-fm-core-${topic}`),
      `no typed solution in ${topic}`,
    );
});

const polar = () =>
  items.filter(({ data }) => strandOf(data.topic) === 'G').map(({ data }) => data);

test('polar answers (G) are numbers the engine works out, and areas are integrated by the engine', () => {
  const worked = polar().filter((data) => data.type !== 'multiple_choice');
  assert.ok(worked.length >= 32, `only ${worked.length} engine-worked strand G items`);
  for (const data of worked) {
    assert.equal(data.type, 'numeric', data.id);
    assert.equal(data.verify.mode, undefined, data.id);
  }
  // An area is half the integral of r squared: the engine integrates, no antiderivative is typed.
  for (const data of worked.filter((d) => d.topic === 'alevel-fm-core-g3')) {
    assert.equal(data.verify.method, 'integral', data.id);
    assert.match(data.verify.function, /^\(1\/2\)\*\(.+\)\^2/, data.id);
  }
});

// A hint written with √ and ² gives the answer away as surely as one written with sqrt and ^2.
const plain = (text) =>
  text
    .replaceAll('√', 'sqrt')
    .replaceAll('²', '^2')
    .replaceAll('³', '^3')
    .replaceAll('⁴', '^4')
    .replace(/[\s*()]/g, '')
    .toLowerCase();

test('a further calculus hint (E) promises an inverse tangent only when the answer has one', () => {
  for (const data of calculus()) {
    if (
      data.answer.expression === undefined ||
      !/gives a logarithm and an inverse tangent/.test(data.hint ?? '')
    )
      continue;
    assert.match(data.answer.expression, /arctan/, `${data.id}: ${data.hint}`);
  }
});

test('no further calculus hint (E) contains the expression the question asks for', () => {
  for (const data of calculus()) {
    if (data.answer.expression === undefined || !data.hint) continue;
    assert.ok(
      !plain(data.hint).includes(plain(data.answer.expression)),
      `${data.id}: ${data.hint}`,
    );
  }
});

test('the engine refuses a wrong answer to every typed calculus, vectors, polar, hyperbolic and differential equations item', async () => {
  const wrong = [...calculus(), ...vectors(), ...polar(), ...hyperbolic(), ...differential()]
    .filter((data) => data.type !== 'multiple_choice')
    .map((data) => {
      const answer = { ...data.answer };
      if (answer.value !== undefined) answer.value = `${answer.value} + 1/8`;
      // Twice a general solution of an equation with 0 on the right is still its general solution,
      // so those answers are changed by adding 1 (none of these equations has a zero constant term).
      const linear = ['second_order_equation', 'coupled_equations'].includes(data.verify.method);
      if (answer.expression !== undefined)
        answer.expression = linear ? `(${answer.expression}) + 1` : `2*(${answer.expression})`;
      if (answer.solutions !== undefined) answer.solutions = answer.solutions.slice(1).concat('7');
      // A changed number is no longer in the form or rounding the question asked for.
      for (const key of ['form', 'significant_figures', 'decimal_places']) delete answer[key];
      return { ...data, answer };
    });
  const check = createPythonChecker({ python: process.env.MATHS_PYTHON ?? 'python3' });
  const results = await check(mathsChecks(wrong));
  assert.equal(results.length, wrong.length);
  assert.deepEqual(
    results.filter((result) => result.ok).map((result) => result.id),
    [],
  );
});

test('roots of polynomials (D1, D2) are all worked out by the engine from the coefficients', () => {
  const roots = items.filter(({ data }) => strandOf(data.topic) === 'D').map(({ data }) => data);
  assert.ok(roots.length >= 28, `only ${roots.length} strand D items`);
  for (const data of roots) {
    assert.ok(['numeric', 'worked_maths'].includes(data.type), data.id);
    assert.equal(data.verify.mode, 'roots', data.id);
    // The engine uses the relations between roots and coefficients; no answer is typed in.
    assert.match(data.verify.expression, /^(roots|transformed)\(/, data.id);
  }
  // A new equation is asked for as an equation, so any non-zero multiple of it is accepted.
  for (const data of roots.filter((d) => d.topic === 'alevel-fm-core-d2'))
    assert.match(data.verify.expression, /^transformed\(.* = 0$/, data.id);
});

// An item is engine-worked when the maths engine derives its answer: numeric and worked maths, and
// multiple choice that carries engine claims for every option (lead ruling 2026-12-01).
const engineWorked = (data) =>
  ['numeric', 'worked_maths'].includes(data.type) ||
  (data.type === 'multiple_choice' && data.verify !== undefined);

test('answers are engine-worked, and typed complex, matrix or roots answers go through their own mode', () => {
  const worked = items.filter(({ data }) => engineWorked(data));
  assert.ok(worked.length >= 207, `only ${worked.length} engine-worked items`);
  const mode = { B: 'complex', C: 'matrix', D: 'roots' };
  for (const { data } of items) {
    // A typed answer such as "7 - 2i" is never left to the text matcher.
    assert.notEqual(data.type, 'short_answer', data.id);
    // A complex answer or root set, or a matrix, is worked maths in its own mode; a real value
    // stays numeric.
    // An auxiliary equation (strand I) may have complex roots, so its roots are read in complex
    // mode; every other strand has one mode, or none.
    if (data.type === 'worked_maths' && strandOf(data.topic) === 'I')
      assert.ok([undefined, 'complex'].includes(data.verify.mode), data.id);
    else if (data.type === 'worked_maths')
      assert.equal(data.verify.mode, mode[strandOf(data.topic)], data.id);
    if (data.type === 'multiple_choice' && data.verify) {
      // Every option carries its claims, so the engine proves the key and disproves the rest.
      assert.equal(data.verify.mode, 'matrix', data.id);
      assert.equal(data.verify.options.length, data.options.length, data.id);
    }
    if (engineWorked(data)) {
      assert.ok(data.checked_by.includes('maths-engine'), data.id);
      assert.ok(
        data.verification.checks.some((c) => c.name === 'maths-engine' && c.result === 'pass'),
        `${data.id} has no maths-engine record`,
      );
    } else {
      // Nothing claims the engine checked an item it did not work out.
      assert.ok(!data.checked_by.includes('maths-engine'), data.id);
      assert.ok(!data.verification.checks.some((c) => c.name === 'maths-engine'), data.id);
    }
  }
});

test('the items the engine cannot work out are multiple choice and listed for review', () => {
  const unchecked = items
    .filter(({ data }) => !engineWorked(data))
    .map(({ data }) => ({
      type: data.type,
      strand: strandOf(data.topic),
      id: data.id.replace('alevel-fm-', '').toUpperCase(),
    }));
  assert.ok(unchecked.every((u) => u.type === 'multiple_choice'));
  // Strand C: only questions about what a fact means are left (conceptual, lead 2026-12-01).
  const cap = { B: 32, C: 6, G: 8, H: 13, I: 21 };
  for (const [strand, most] of Object.entries(cap)) {
    const n = unchecked.filter((u) => u.strand === strand).length;
    assert.ok(n <= most, `${n} strand ${strand} items are not engine-worked`);
  }
  assert.ok(unchecked.every((u) => u.strand in cap));
  const record = readFileSync(
    join(
      dirname(fileURLToPath(import.meta.url)),
      '../../docs/sourcing/alevel-further-maths-edexcel-9fm0.md',
    ),
    'utf8',
  );
  const section = (heading) => record.slice(record.indexOf(heading));
  for (const { id, strand } of unchecked) {
    const heading = {
      B: 'Not engine-checked: 32',
      C: 'Not engine-worked: 6 multiple-choice items',
      G: 'Not engine-checked: 8 multiple-choice items (strand G)',
      H: 'Not engine-checked: 13 multiple-choice items (strand H)',
      I: 'Not engine-checked: 21 multiple-choice items (strand I)',
    }[strand];
    assert.ok(record.includes(heading), `the sourcing record has no "${heading}" list`);
    const listed = section(heading);
    assert.ok(
      listed.includes(id),
      `${id} is not listed in the sourcing record as not engine-worked`,
    );
  }
});

test('the engine proves the key of every engine-worked multiple-choice item and refuses every other key', async () => {
  const choices = items
    .map(({ data }) => data)
    .filter((data) => data.type === 'multiple_choice' && data.verify);
  assert.ok(choices.length >= 41, `only ${choices.length} engine-worked multiple-choice items`);
  const variants = choices.flatMap((item) =>
    item.options.map((_, option) => ({ ...item, id: `${item.id}@${option}`, answer: { option } })),
  );
  const check = createPythonChecker({ python: process.env.MATHS_PYTHON ?? 'python3' });
  const results = await check(mathsChecks(variants));
  assert.equal(results.length, variants.length);
  const wrong = [];
  for (const [index, result] of results.entries()) {
    const [id, option] = result.id.split('@');
    const keyed = choices.find((item) => item.id === id).answer.option === Number(option);
    if (result.ok !== keyed) wrong.push(`${variants[index].id}: ${result.error ?? 'passed'}`);
  }
  assert.deepEqual(wrong, []);
});

test('Further Maths items for the optional papers do not exist yet', () => {
  for (const { file } of items) {
    assert.match(file, /items\/alevel-further-maths\//, file);
  }
});

test('docs/WORKSTREAMS.md has exactly one S7 row', () => {
  const table = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), '../../docs/WORKSTREAMS.md'),
    'utf8',
  );
  assert.equal(table.split('\n').filter((line) => line.startsWith('| S7 ')).length, 1);
});

test('the blind-answer instructions never hand the model the keyed answer of an item', () => {
  // The notation examples in the instructions (complex, matrix and roots modes) must not be the
  // answer the model is supposed to work out for itself.
  const squash = (text) => String(text).replace(/\s+/g, '');
  const given = [];
  for (const { data } of items) {
    const examples = MODE_EXAMPLES[data.verify?.mode];
    if (!examples) continue;
    // The examples really are what the model is shown for this item.
    if (data.type === 'worked_maths')
      for (const example of examples) assert.ok(blindAnswerPrompt(data).prompt.includes(example));
    const keys = data.answer.solutions ?? [data.answer.expression ?? data.answer.value];
    for (const key of keys)
      if (examples.some((example) => squash(example) === squash(key)))
        given.push(`${data.id}: ${key}`);
  }
  assert.deepEqual(given, []);
});

// Declaration pass (lead ruling 2026-12-11, decision 0009): a standard result an item rests on is
// declared once in content/standard-results/alevel-further-maths.json and named in relies_on.
// Which results a learning point uses is recorded in further-maths-relies.json.
const here = dirname(fileURLToPath(import.meta.url));
const readJson = (path) => JSON.parse(readFileSync(join(here, path), 'utf8'));

test('every Further Maths item names the standard results its learning point rests on', () => {
  const relies = readJson('further-maths-relies.json');
  const results = readJson('../../content/standard-results/alevel-further-maths.json').results;
  const known = new Set(results.map((r) => r.id));
  const used = new Set();
  for (const { data } of items) {
    const point = data.learning_point.replace('alevel-fm-core-', '');
    // A new learning point must say which results it rests on before its items can be written.
    assert.ok(relies[point], `${point} is not in further-maths-relies.json`);
    assert.deepEqual(data.relies_on, relies[point], data.id);
    for (const id of data.relies_on) {
      assert.ok(known.has(id), `${data.id} relies on unknown result ${id}`);
      used.add(id);
    }
  }
  // Nothing is declared that no item uses.
  assert.deepEqual(
    results.map((r) => r.id).filter((id) => !used.has(id)),
    [],
  );
});

test('Further Maths standard results are proved by the engine where the route says so, and none is verified yet', () => {
  const { subject, results } = readJson('../../content/standard-results/alevel-further-maths.json');
  assert.equal(subject, 'alevel-further-maths');
  assert.ok(results.length >= 67, `only ${results.length} results`);
  for (const r of results) {
    const passed = (name) =>
      r.verification.checks.some((c) => c.name === name && c.result === 'pass');
    if (r.route === 'engine') assert.ok(passed('maths-engine'), `${r.id} has no engine proof`);
    if (r.route === 'quote') assert.ok(passed('quote-check'), `${r.id} has no quote check`);
    if (r.route === 'definition') assert.equal(r.needs_human_approval, true, r.id);
    // The owner has not signed the list, and no model check has been run.
    assert.equal(r.verification.status, 'draft', r.id);
    assert.ok(!r.verification.checks.some((c) => c.name === 'human-approval'), r.id);
    // Pearson is never quoted.
    for (const c of r.citations ?? [])
      assert.match(c.url, /^https:\/\/assets\.publishing\.service\.gov\.uk\//);
  }
});
