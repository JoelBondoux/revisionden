// Checks the real A-Level Mathematics topic tree (Pearson Edexcel 9MA0).
// Quotes come only from the DfE subject content (Open Government Licence); no Pearson text.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './validate.mjs';

const CONTENT = join(dirname(fileURLToPath(import.meta.url)), '../../content');
const content = await loadContent(CONTENT);
const tree = content.topicTrees.find((t) => t.data.id === 'alevel-maths-edexcel-9ma0');
const subject = content.subjects.find((s) => s.data.id === 'alevel-maths');

const DFE_URL =
  'https://assets.publishing.service.gov.uk/media/5a7f273a40f0b62305b85670/GCE_AS_and_A_level_subject_content_for_mathematics_with_appendices.pdf';

// Content references per section of the DfE "Mathematics AS and A level content" (April 2016),
// "Detailed content statements": A1, B1 to B11, ... S1.
const STRANDS = {
  pure: { A: 1, B: 11, C: 4, D: 6, E: 9, F: 7, G: 6, H: 8, I: 4, J: 5 },
  statistics: { K: 1, L: 4, M: 3, N: 3, O: 3 },
  mechanics: { P: 1, Q: 5, R: 6, S: 1 },
};
const refsOf = (sections) =>
  Object.entries(sections).flatMap(([letter, n]) =>
    Array.from({ length: n }, (_, i) => `${letter}${i + 1}`),
  );
const DFE_REFS = Object.values(STRANDS).flatMap(refsOf);

function leaves(nodes, depth = 1, found = []) {
  for (const node of nodes) {
    if (node.children) leaves(node.children, depth + 1, found);
    else found.push({ node, depth });
  }
  return found;
}

test('the A-Level Maths subject offers Pearson Edexcel 9MA0', () => {
  assert.ok(subject, 'content/subjects should hold alevel-maths');
  assert.equal(subject.data.name, 'Maths');
  assert.equal(subject.data.level, 'A-Level');
  assert.deepEqual(subject.data.boards, [{ board: 'edexcel', spec_code: '9MA0' }]);
});

test('the 9MA0 tree exists, links to the subject and records the board choice', () => {
  assert.ok(tree, 'content/topic-trees should hold alevel-maths-edexcel-9ma0');
  assert.equal(tree.data.subject, 'alevel-maths');
  assert.equal(tree.data.board, 'edexcel');
  assert.equal(tree.data.specification.code, '9MA0');
  assert.ok(tree.data.notes.includes('A-Level target boards (owner, 2026-11-27)'));
});

test('the 9MA0 tree has Pure, Statistics and Mechanics strands, three levels deep', () => {
  assert.deepEqual(
    tree.data.topics.map((t) => t.id),
    ['alevel-maths-pure', 'alevel-maths-statistics', 'alevel-maths-mechanics'],
  );
  for (const { node, depth } of leaves(tree.data.topics)) {
    assert.equal(depth, 3, `${node.id} is at depth ${depth}`);
  }
});

test('every DfE content reference appears exactly once, under its own strand', () => {
  const refs = leaves(tree.data.topics).flatMap(({ node }) => node.spec_ref);
  assert.equal(refs.length, 88);
  assert.deepEqual([...refs].sort(), [...DFE_REFS].sort());
  for (const [strand, sections] of Object.entries(STRANDS)) {
    const top = tree.data.topics.find((t) => t.id === `alevel-maths-${strand}`);
    const found = leaves(top.children).flatMap(({ node }) => node.spec_ref);
    assert.deepEqual([...found].sort(), refsOf(sections).sort(), strand);
  }
});

test('every 9MA0 leaf is named after its reference and quotes the DfE content at a checkable location', () => {
  for (const { node } of leaves(tree.data.topics)) {
    const [ref] = node.spec_ref;
    assert.equal(node.id, `alevel-maths-${ref.toLowerCase()}`);
    assert.equal(node.citations.length, 1, node.id);
    const [c] = node.citations;
    assert.equal(c.source_type, 'dfe_subject_content', node.id);
    assert.equal(c.publisher, 'DfE', node.id);
    assert.equal(c.url, DFE_URL, node.id);
    assert.ok(c.quote && c.retrieved_at && c.sha256, `${node.id} has no quote`);
    assert.deepEqual(c.supports, ['topic'], node.id);
    assert.match(c.location, new RegExp(`content reference ${ref} \\(page \\d+\\)$`), node.id);
  }
});

test('no quote in the 9MA0 tree comes from a Pearson document', () => {
  for (const { node } of leaves(tree.data.topics)) {
    for (const c of node.citations) {
      const pearson = /pearson|edexcel/i.test(`${c.publisher} ${c.url} ${c.title}`);
      assert.ok(!(pearson && c.quote), `${node.id} quotes a Pearson document`);
    }
  }
});

test('the 9MA0 tree stays draft', () => {
  assert.equal(tree.data.verification.status, 'draft');
});

const items = content.items
  .map(({ data }) => data)
  .filter((d) => d.topic.startsWith('alevel-maths-'));
const count = (list, key) =>
  list.reduce((seen, d) => seen.set(key(d), (seen.get(key(d)) ?? 0) + 1), new Map());

test('every A-Level Maths item links to a 9MA0 leaf, stays draft and has a hint and an explanation', () => {
  const ids = new Set(leaves(tree.data.topics).map(({ node }) => node.id));
  assert.ok(items.length >= 100, `only ${items.length} items`);
  for (const d of items) {
    assert.ok(ids.has(d.topic), `${d.id} -> ${d.topic}`);
    assert.ok(d.id.startsWith(`${d.topic}-`), `${d.id} is not named after ${d.topic}`);
    assert.equal(d.verification.status, 'draft', d.id);
    assert.ok(d.hint && d.explanation, `${d.id} needs a hint and an explanation`);
  }
});

test('every A-Level Maths item quotes only the DfE content, at a page and with a hash', () => {
  for (const d of items) {
    for (const c of d.citations) {
      assert.equal(c.source_type, 'dfe_subject_content', d.id);
      assert.equal(c.url, DFE_URL, d.id);
      assert.ok(c.quote && c.retrieved_at && c.sha256, `${d.id} has no quote`);
      assert.match(c.location, /\(page \d+\)$/, d.id);
      assert.deepEqual(c.supports, ['question'], d.id);
    }
    // Nothing a student sees, and no citation, names or quotes the board.
    const shown = [d.prompt, d.options, d.hint, d.explanation, d.steps, d.source_ref, d.citations];
    assert.doesNotMatch(JSON.stringify(shown), /pearson|edexcel/i, `${d.id} names the board`);
  }
});

test('every A-Level Maths learning point has at least 3 items', () => {
  for (const d of items) {
    assert.ok(d.learning_point?.startsWith(`${d.topic}-lp-`), `${d.id} has no learning point`);
  }
  for (const [point, n] of count(items, (d) => d.learning_point)) {
    assert.ok(n >= 3, `${point} has ${n} item(s)`);
  }
});

test('algebra and functions (B1 to B11) has items for every content reference', () => {
  const perTopic = count(items, (d) => d.topic);
  for (let n = 1; n <= 11; n += 1) {
    assert.ok(perTopic.get(`alevel-maths-b${n}`) >= 6, `B${n} has too few items`);
  }
});

test('differentiation (G1 to G6) has items for every content reference', () => {
  const perTopic = count(items, (d) => d.topic);
  for (let n = 1; n <= 6; n += 1) {
    assert.ok(perTopic.get(`alevel-maths-g${n}`) >= 6, `G${n} has too few items`);
  }
});

test('function and partial fraction items are worked out by the engine from the question', () => {
  const methodOf = (d) => d.verify?.method;
  for (const d of items.filter((i) => /-b8-lp-(composite|inverse)/.test(i.learning_point))) {
    const want = d.learning_point.includes('composite') ? 'compose' : 'inverse';
    assert.equal(methodOf(d), want, d.id);
  }
  const b10 = items.filter((i) => i.topic === 'alevel-maths-b10');
  assert.equal(b10.length, 9);
  for (const d of b10) assert.equal(methodOf(d), 'partial_fractions', d.id);
});

test('no differentiation answer is checked against a derivative the writer wrote', () => {
  // Only these learning points compare with numbers taken straight from the question.
  const fromTheQuestion =
    /-lp-(gradient-of-a-chord|finding-the-constant-in-a-differential-equation)$/;
  const calculus = new Set([
    'derivative',
    'derivative_roots',
    'tangent',
    'implicit_derivative',
    'parametric_derivative',
  ]);
  const engineChecked = items.filter(
    (d) =>
      /^alevel-maths-g\d$/.test(d.topic) && (d.type === 'numeric' || d.type === 'worked_maths'),
  );
  assert.ok(engineChecked.length >= 54, `only ${engineChecked.length} items`);
  for (const d of engineChecked) {
    if (fromTheQuestion.test(d.learning_point)) continue;
    assert.ok(calculus.has(d.verify.method), `${d.id} uses ${d.verify.method ?? 'an expression'}`);
    const note = d.verification.checks.find((c) => c.name === 'grounded-writing').notes;
    assert.doesNotMatch(note, /cannot differentiate/, d.id);
  }
});

test('integration (H1 to H8) has items for every content reference', () => {
  const perTopic = count(items, (d) => d.topic);
  for (let n = 1; n <= 8; n += 1) {
    assert.ok(perTopic.get(`alevel-maths-h${n}`) >= 3, `H${n} has too few items`);
  }
});

test('every integration answer is worked out by the engine from the question', () => {
  // These evaluate a model that the question itself states in full.
  const fromTheQuestion = /-lp-using-a-solution$/;
  const methods = new Set(['integral', 'differential_equation']);
  const checked = items.filter(
    (d) =>
      /^alevel-maths-h\d$/.test(d.topic) && (d.type === 'numeric' || d.type === 'worked_maths'),
  );
  assert.ok(checked.length >= 40, `only ${checked.length} items`);
  for (const d of checked) {
    if (fromTheQuestion.test(d.learning_point)) continue;
    assert.ok(methods.has(d.verify.method), `${d.id} uses ${d.verify.method ?? 'an expression'}`);
  }
});

test('modulus items give the engine the equation as the question writes it', () => {
  const modulus = items.filter((d) => d.learning_point.endsWith('-lp-modulus-equations'));
  assert.equal(modulus.length, 3);
  for (const d of modulus) assert.match(d.verify.equation, /^\|.+\| = \d+$/, d.id);
});

test('coordinate geometry (C1 to C4) has items for every content reference', () => {
  const perTopic = count(items, (d) => d.topic);
  for (let n = 1; n <= 4; n += 1) {
    assert.ok(perTopic.get(`alevel-maths-c${n}`) >= 9, `C${n} has too few items`);
  }
});

test('every coordinate geometry answer is worked out by the engine from the question', () => {
  // These substitute into, or solve, an equation that the question itself states in full.
  const fromTheQuestion =
    /-lp-(points-on-a-parametric-curve|cartesian-to-parametric|position-at-a-time|times-from-the-model)$/;
  const methods = new Set(['line', 'circle', 'circle_tangent', 'intersection', 'cartesian']);
  const checked = items.filter(
    (d) =>
      /^alevel-maths-c\d$/.test(d.topic) && (d.type === 'numeric' || d.type === 'worked_maths'),
  );
  assert.ok(checked.length >= 50, `only ${checked.length} items`);
  for (const d of checked) {
    if (fromTheQuestion.test(d.learning_point)) continue;
    assert.ok(methods.has(d.verify.method), `${d.id} uses ${d.verify.method ?? 'an expression'}`);
  }
});

test('a Cartesian item for part of a curve asks for the equation only and explains which part', () => {
  const partial = items.filter((d) => d.verify?.x_range || d.verify?.y_range);
  assert.ok(partial.length >= 3, `only ${partial.length} items`);
  for (const d of partial) {
    assert.match(d.prompt, /Give the equation only/, d.id);
    assert.match(d.explanation, /[≤≥]/, d.id);
  }
});

test('sequences and series (D1 to D6) has items for every content reference', () => {
  const perTopic = count(items, (d) => d.topic);
  for (let n = 1; n <= 6; n += 1) {
    assert.ok(perTopic.get(`alevel-maths-d${n}`) >= 6, `D${n} has too few items`);
  }
});

test('every sequences and series answer is worked out by the engine from the question', () => {
  const methods = new Set([
    'binomial',
    'choose',
    'sequence',
    'series_sum',
    'arithmetic',
    'geometric',
  ]);
  const strand = items.filter((d) => /^alevel-maths-d\d$/.test(d.topic));
  const checked = strand.filter((d) => d.type === 'numeric' || d.type === 'worked_maths');
  assert.ok(checked.length >= 50, `only ${checked.length} items`);
  for (const d of checked) {
    assert.ok(methods.has(d.verify.method), `${d.id} uses ${d.verify.method ?? 'an expression'}`);
  }
  // A multiple choice item about how a sequence behaves carries an engine proof of it.
  for (const d of strand.filter((i) => i.type === 'multiple_choice')) {
    assert.ok(
      d.facts?.some((f) => f.engine?.kind === 'sequence' && f.engine.behaviour),
      `${d.id} has no engine proof of the behaviour`,
    );
  }
});

test('a sum to infinity or an approximation item states its condition', () => {
  const infinite = items.filter((d) => d.verify?.find === 'sum_to_infinity');
  assert.ok(infinite.length >= 3);
  for (const d of infinite) assert.match(d.explanation, /between -1 and 1/, d.id);
  const approximations = items.filter((d) => d.verify?.find === 'approximation');
  assert.ok(approximations.length >= 3);
  for (const d of approximations) {
    assert.match(d.prompt, /valid for \|x\| </, d.id);
    assert.match(d.explanation, /is inside \|x\| </, d.id);
  }
});

test('trigonometry (E1 to E9) has items for every content reference', () => {
  const perTopic = count(items, (d) => d.topic);
  for (let n = 1; n <= 9; n += 1) {
    assert.ok(perTopic.get(`alevel-maths-e${n}`) >= 3, `E${n} has too few items`);
  }
});

test('every trigonometry answer is worked out by the engine from the question', () => {
  const methods = new Set([
    'triangle',
    'sector',
    'trig_graph',
    'small_angle',
    'harmonic_form',
    'trig_solve',
  ]);
  // These ask for the value of an expression the question writes out; the engine evaluates it.
  const valueOfAnExpression = /-lp-(exact-values|reciprocal-functions|inverse-functions)$/;
  const strand = items.filter((d) => /^alevel-maths-e\d$/.test(d.topic));
  const checked = strand.filter((d) => d.type === 'numeric' || d.type === 'worked_maths');
  assert.ok(checked.length >= 50, `only ${checked.length} items`);
  for (const d of checked) {
    if (valueOfAnExpression.test(d.learning_point)) {
      assert.ok(d.verify.expression && !d.verify.method, `${d.id} is not a plain expression`);
      // The question writes π; the engine reads it typed as pi.
      const typed = d.prompt.replaceAll('π', 'pi');
      assert.ok(typed.includes(d.verify.expression), `${d.id} checks another expression`);
      continue;
    }
    assert.ok(methods.has(d.verify.method), `${d.id} uses ${d.verify.method ?? 'an expression'}`);
  }
  // A multiple choice item about an identity carries an engine proof of it.
  for (const d of strand.filter((i) => i.type === 'multiple_choice')) {
    assert.ok(
      d.facts?.some((f) => f.engine?.kind === 'identity'),
      `${d.id} has no engine proof of the identity`,
    );
  }
});

test('exponentials and logarithms (F1 to F7) has items for every content reference', () => {
  const perTopic = count(items, (d) => d.topic);
  for (let n = 1; n <= 7; n += 1) {
    assert.ok(perTopic.get(`alevel-maths-f${n}`) >= 9, `F${n} has too few items`);
  }
});

test('every exponentials and logarithms answer is checked by the engine', () => {
  const methods = new Set(['solve', 'derivative', 'inverse']);
  const strand = items.filter((d) => /^alevel-maths-f\d$/.test(d.topic));
  const checked = strand.filter((d) => d.type === 'numeric' || d.type === 'worked_maths');
  assert.ok(checked.length >= 50, `only ${checked.length} items`);
  for (const d of checked) {
    assert.ok(d.checked_by.includes('maths-engine'), d.id);
    // Either the engine works the answer out by a method, or it evaluates one expression.
    if (d.verify.method) assert.ok(methods.has(d.verify.method), `${d.id} uses ${d.verify.method}`);
    else assert.ok(d.verify.expression, `${d.id} has nothing for the engine to evaluate`);
    // An equation is solved over the real numbers: a logarithm of a negative number is no answer.
    if (d.verify.method === 'solve') assert.equal(d.verify.real, true, d.id);
  }
});

test('numerical methods (I1 to I4) has items for every content reference', () => {
  const perTopic = count(items, (d) => d.topic);
  for (let n = 1; n <= 4; n += 1) {
    assert.ok(perTopic.get(`alevel-maths-i${n}`) >= 4, `I${n} has too few items`);
  }
});

test('every numerical methods answer is worked out by the engine from the question', () => {
  const methods = new Set(['trapezium', 'newton_raphson', 'sequence', 'derivative']);
  const strand = items.filter((d) => /^alevel-maths-i\d$/.test(d.topic));
  const checked = strand.filter((d) => d.type === 'numeric');
  assert.ok(checked.length >= 18, `only ${checked.length} items`);
  for (const d of checked) {
    assert.ok(d.checked_by.includes('maths-engine'), d.id);
    // A value of the function, or an area of rectangles, is an expression of the question's numbers.
    if (!d.verify.method) assert.ok(d.verify.expression, `${d.id} has nothing to evaluate`);
    else assert.ok(methods.has(d.verify.method), `${d.id} uses ${d.verify.method}`);
  }
  // No trapezium, Newton-Raphson or iteration item carries a writer-supplied expression.
  for (const d of checked.filter((i) =>
    /-lp-(trapezium-rule|the-newton-raphson|using-an-iterative)/.test(i.learning_point),
  )) {
    assert.ok(d.verify.method, `${d.id} is not worked out by the engine`);
  }
});

test('a trigonometric equation item states its interval and the unit of the angle', () => {
  const solved = items.filter((d) => d.verify?.method === 'trig_solve');
  assert.ok(solved.length >= 15, `only ${solved.length} items`);
  for (const d of solved) {
    assert.match(d.prompt, /≤|</, `${d.id} states no interval`);
    assert.match(d.prompt, d.verify.unit === 'degrees' ? /°/ : /π|radians/, d.id);
  }
});

test('A-Level Maths standard results are engine proofs or definitions, and trigonometry items name them', () => {
  const file = content.standardResults.find(({ data }) => data.subject === 'alevel-maths');
  assert.ok(file, 'no content/standard-results/alevel-maths.json');
  const results = new Map(file.data.results.map((r) => [r.id, r]));
  assert.ok(results.size >= 20, `only ${results.size} results`);
  for (const r of results.values()) {
    assert.match(r.id, /^alevel-maths-result-/, r.id);
    // No paid check stands behind any of them: an engine proof, or a definition a person approves.
    assert.ok(['engine', 'definition'].includes(r.route), `${r.id} uses route ${r.route}`);
    if (r.route === 'engine') assert.ok(r.engine?.kind, `${r.id} has no engine proof`);
    else assert.equal(r.needs_human_approval, true, r.id);
    const shown = [r.statement, r.ask, r.engine, r.citations];
    assert.doesNotMatch(JSON.stringify(shown), /pearson|edexcel/i, `${r.id} names the board`);
  }
  const strand = items.filter((d) => /^alevel-maths-e\d$/.test(d.topic));
  const relying = strand.filter((d) => d.relies_on?.length);
  assert.ok(relying.length >= 45, `only ${relying.length} items rely on a standard result`);
  for (const d of relying) {
    for (const id of d.relies_on) assert.ok(results.has(id), `${d.id} relies on unknown ${id}`);
  }
  // Every result is used: none is declared for its own sake.
  const used = new Set(relying.flatMap((d) => d.relies_on));
  for (const id of results.keys()) assert.ok(used.has(id), `${id} backs no item`);
});

test('vectors (J1 to J5) has items for every content reference', () => {
  const perTopic = count(items, (d) => d.topic);
  for (let n = 1; n <= 5; n += 1) {
    assert.ok(perTopic.get(`alevel-maths-j${n}`) >= 8, `J${n} has too few items`);
  }
});

test('every vectors answer is worked out by the engine from the vectors in the question', () => {
  const strand = items.filter((d) => /^alevel-maths-j\d$/.test(d.topic));
  const numeric = strand.filter((d) => d.type === 'numeric');
  assert.ok(numeric.length >= 30, `only ${numeric.length} numeric items`);
  for (const d of numeric) {
    assert.ok(d.checked_by.includes('maths-engine'), d.id);
    assert.ok(d.verify.expression, `${d.id} has nothing for the engine to evaluate`);
    // A question about named vectors gives the engine those vectors, not the writer's arithmetic.
    if (d.verify.where) assert.equal(d.verify.mode, 'matrix', d.id);
  }
  // A choice between vectors is proved by the engine: the key true, every other option false.
  const proved = strand.filter((d) => d.type === 'multiple_choice' && d.verify?.options);
  assert.ok(proved.length >= 8, `only ${proved.length} engine-proved choices`);
  for (const d of proved) {
    assert.equal(d.verify.mode, 'matrix', d.id);
    assert.equal(d.verify.options.length, d.options.length, d.id);
    assert.ok(d.checked_by.includes('maths-engine'), d.id);
  }
  const unproved = strand.filter((d) => d.type === 'multiple_choice' && !d.verify?.options);
  assert.ok(unproved.length <= 3, `${unproved.length} choices have no engine proof`);
});

test('no two vectors items are built on the same vector', () => {
  // A learner should not meet the same vector twice (3i - 4j, then 3i - 4j again), nor a strand
  // of 3-4-5 triangles. Every vector an item gives the engine is collected, entry by entry.
  const strand = items.filter((d) => /^alevel-maths-j\d$/.test(d.topic));
  const shape = (text) => [...text.matchAll(/\[(-?[\d./]+)\]/g)].map((m) => m[1]).join(',');
  const seen = new Map();
  for (const d of strand) {
    const given = Object.values(d.verify?.where ?? {});
    for (const key of new Set(given.map(shape))) {
      assert.ok(
        !seen.has(key),
        `${d.id} and ${seen.get(key)} both use a vector with entries ${key}`,
      );
      seen.set(key, d.id);
    }
  }
  assert.ok(seen.size >= 40, `only ${seen.size} vectors collected`);
  // At most two items rest on a 3-4-5 triangle or a multiple of it.
  const pythagorean = strand.filter((d) => {
    const text = `${d.prompt} ${JSON.stringify(d.verify ?? {})}`;
    return (
      /\b(3i [-+] 4j|4i [-+] 3j|6i [-+] 8j|8i [-+] 6j)\b(?! [-+] \d*k)/.test(text) ||
      /\[\[-?3\], \[-?4\]\]|\[\[-?4\], \[-?3\]\]|\[\[-?6\], \[-?8\]\]/.test(text)
    );
  });
  assert.ok(pythagorean.length <= 2, `${pythagorean.map((d) => d.id)} all use a 3-4-5 triangle`);
});

test('the language of kinematics (Q1) has items, with at most one answer the engine does not check', () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-q1');
  assert.ok(leaf.length >= 9, `Q1 has only ${leaf.length} items`);
  const unproved = [];
  for (const d of leaf) {
    if (d.type === 'multiple_choice') {
      // A choice between numbers is proved: every claim of the key true, a claim of each other false.
      if (d.verify?.options) assert.equal(d.verify.options.length, d.options.length, d.id);
      else unproved.push(d.id);
    } else {
      assert.ok(d.verify.expression, `${d.id} has nothing for the engine to evaluate`);
    }
    assert.equal(d.checked_by.includes('maths-engine'), !unproved.includes(d.id), d.id);
    // A signed answer needs a stated positive direction, or positions on a stated axis.
    if (Number(d.answer.value) < 0) {
      assert.match(d.prompt, /as (the )?positive|position x = /, `${d.id} has no sign convention`);
    }
    assert.doesNotMatch(d.prompt, /\bthe deceleration\b/i, d.id);
  }
  assert.ok(unproved.length <= 1, `${unproved} are keyed by the writer alone`);
});

test('no language of kinematics item repeats the numbers of a GCSE Physics motion item, or of another', () => {
  const numbers = (d) =>
    [...d.prompt.matchAll(/(?<![\w.])\d+(?:\.\d+)?(?![\w²])/g)]
      .map((m) => m[0])
      .sort()
      .join(',');
  const gcse = content.items
    .map(({ data }) => data)
    .filter((d) => /^gcse-physics-3-4-4-t-/.test(d.id));
  assert.ok(gcse.length >= 80, `only ${gcse.length} GCSE Physics motion items found`);
  const seen = new Map(gcse.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-q1' && Boolean(d.verify));
  assert.ok(leaf.length >= 8, `only ${leaf.length} items with numbers`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

// A kinematics graph is described in words by its vertices (there is no drawn graph yet), written
// so that a renderer could draw them as given: (t, value) pairs, whole numbers or one decimal place.
const graphVertices = (d) =>
  [...d.prompt.matchAll(/\((-?\d+(?:\.\d+)?), (-?\d+(?:\.\d+)?)\)/g)].map((m) => [m[1], m[2]]);

test('kinematics graphs (Q2) has items, each a graph given by its vertices and checked by the engine', () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-q2');
  assert.ok(leaf.length >= 12, `Q2 has only ${leaf.length} items`);
  const graphs = new Map();
  for (const d of leaf) {
    assert.ok(d.checked_by.includes('maths-engine'), `${d.id} is not engine-checked`);
    if (d.type === 'multiple_choice') {
      assert.equal(d.verify?.options?.length, d.options.length, d.id);
    } else {
      assert.ok(d.verify.expression, `${d.id} has nothing for the engine to evaluate`);
    }
    assert.match(d.prompt, /(displacement|velocity)-time graph/, `${d.id} does not name its graph`);
    assert.match(d.prompt, /t is the time in seconds/, `${d.id} does not say what t is`);
    const vertices = graphVertices(d);
    assert.ok(vertices.length >= 3, `${d.id} gives only ${vertices.length} vertices`);
    assert.equal(vertices[0][0], '0', `${d.id} does not start at t = 0`);
    vertices.forEach(([t, y], i) => {
      for (const n of [t, y]) assert.match(n, /^-?\d+(\.\d)?$/, `${d.id} has the coordinate ${n}`);
      if (i > 0) assert.ok(Number(t) > Number(vertices[i - 1][0]), `${d.id} goes back in time`);
    });
    const key = `${/displacement-time/.test(d.prompt) ? 's' : 'v'}:${vertices.join(' ')}`;
    assert.ok(!graphs.has(key), `${d.id} uses the same graph as ${graphs.get(key)}`);
    graphs.set(key, d.id);
    assert.doesNotMatch(d.prompt, /\bthe deceleration\b/i, d.id);
  }
});

test('no kinematics graphs item repeats the numbers of a GCSE Physics motion item', () => {
  const numbers = (d) =>
    [...d.prompt.matchAll(/(?<![\w.])\d+(?:\.\d+)?(?![\w²])/g)]
      .map((m) => m[0])
      .sort()
      .join(',');
  const gcse = content.items
    .map(({ data }) => data)
    .filter((d) => /^gcse-physics-3-4-4-t-/.test(d.id));
  assert.ok(gcse.length >= 80, `only ${gcse.length} GCSE Physics motion items found`);
  const seen = new Map(gcse.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-q2');
  assert.ok(leaf.length >= 12, `only ${leaf.length} items`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test('constant acceleration formulae (Q3) has items, every answer checked by the engine', () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-q3');
  assert.ok(leaf.length >= 9, `Q3 has only ${leaf.length} items`);
  for (const d of leaf) {
    assert.ok(d.checked_by.includes('maths-engine'), `${d.id} is not engine-checked`);
    if (d.type === 'multiple_choice') {
      // A step of a derivation is proved as algebra: the key true, every other option false.
      assert.equal(d.verify?.options?.length, d.options.length, d.id);
    } else if (d.verify.method) {
      assert.equal(d.verify.method, 'solve', d.id);
      assert.equal(d.verify.real, true, d.id);
    } else {
      assert.ok(d.verify.expression, `${d.id} has nothing for the engine to evaluate`);
    }
    // g is given wherever it is needed, and its value limits the figures asked for.
    if (/gravity|vertically|dropped|falls/.test(d.prompt)) {
      assert.match(d.prompt, /g = 9\.8 m\/s²/, `${d.id} does not state g`);
      assert.equal(d.answer.significant_figures, 2, d.id);
    }
    // "The deceleration" may be answered with either sign (owner's ruling); these items ask for
    // an acceleration under a stated direction, where the sign is part of the answer.
    assert.doesNotMatch(d.prompt, /\bthe deceleration\b/i, d.id);
  }
});

test('no constant acceleration item repeats the numbers of a GCSE Physics motion item, or of another', () => {
  const numbers = (d) =>
    [...d.prompt.matchAll(/(?<![\w.])\d+(?:\.\d+)?(?![\w²])/g)]
      .map((m) => m[0])
      .sort()
      .join(',');
  const gcse = content.items
    .map(({ data }) => data)
    .filter((d) =>
      /^gcse-physics-3-4-4-t-(acceleration|uniform-acceleration|slowing-down|braking)/.test(d.id),
    );
  assert.ok(gcse.length >= 40, `only ${gcse.length} GCSE Physics motion items found`);
  const seen = new Map(gcse.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-q3' && d.type !== 'multiple_choice');
  assert.ok(leaf.length >= 8, `only ${leaf.length} numeric items`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test("the owner's review edits to the constant acceleration items (Q3) are kept", () => {
  const byId = (n) => items.find((d) => d.id === `alevel-maths-q3-${n}`);
  // A distance from two speeds needs the motion to be in one direction.
  assert.match(byId('0101').prompt, /without changing direction/);
  // A pair of times is displayed without units by the app, so the working states them.
  assert.match(byId('0108').explanation, /t = 3 s and t = 6 s/);
  // No two options of a choice are the same expression written differently.
  const area = byId('0111');
  assert.ok(!area.options.includes('ut + vt'), '"ut + vt" is "(u + v)t" again');
  assert.ok(area.options.includes('ut + ½vt'));
  assert.match(area.prompt, /v > u > 0/);
  assert.equal(area.options[area.answer.option], '½(u + v)t');
  assert.match(byId('0112').explanation, /Applying the factor of ½ twice to the first term/);
});

test('calculus in kinematics (Q4) has items, each worked out by the engine with its own calculus', () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-q4');
  assert.ok(leaf.length >= 12, `Q4 has only ${leaf.length} items`);
  // The engine differentiates, integrates or solves the question's own function of t. No answer
  // rests on a derivative or an integral that the writer worked out and handed over as arithmetic.
  const direct = ['derivative', 'integral', 'differential_equation', 'solve', 'derivative_roots'];
  const used = new Map(
    items
      .filter((d) => d.topic !== 'alevel-maths-q4' && d.verify)
      .map((d) => [d.verify.function ?? d.verify.rhs ?? d.verify.equation, d.id]),
  );
  for (const d of leaf) {
    assert.ok(d.checked_by.includes('maths-engine'), `${d.id} is not engine-checked`);
    assert.ok(direct.includes(d.verify?.method), `${d.id} is checked by ${d.verify?.method}`);
    assert.equal(d.verify.variable, 't', `${d.id} is not a function of t`);
    const given = d.verify.function ?? d.verify.rhs ?? d.verify.equation;
    assert.ok(!used.has(given), `${d.id} uses the same function (${given}) as ${used.get(given)}`);
    used.set(given, d.id);
    // A signed answer needs a stated positive direction.
    if (Number(d.answer.value) < 0) {
      assert.match(d.prompt, /positive/, `${d.id} has no sign convention`);
    }
    assert.doesNotMatch(d.prompt, /\bthe deceleration\b/i, d.id);
  }
});

test('no calculus in kinematics item repeats the numbers of a GCSE Physics motion item, or of another', () => {
  const numbers = (d) =>
    [...d.prompt.matchAll(/(?<![\w.])\d+(?:\.\d+)?(?![\w²])/g)]
      .map((m) => m[0])
      .sort()
      .join(',');
  const gcse = content.items
    .map(({ data }) => data)
    .filter((d) => /^gcse-physics-3-4-4-t-/.test(d.id));
  assert.ok(gcse.length >= 80, `only ${gcse.length} GCSE Physics motion items found`);
  const seen = new Map(gcse.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-q4');
  assert.ok(leaf.length >= 12, `only ${leaf.length} items`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test("the owner's review edits to the calculus in kinematics items (Q4) are kept", () => {
  const byId = (n) => items.find((d) => d.id === `alevel-maths-q4-${n}`);
  assert.match(
    byId('0110').prompt,
    /Find the displacement of P from its starting position during the first 3 seconds\.$/,
  );
  // The app shows a set of times without units, so the working states them in seconds.
  for (const n of ['0107', '0108', '0109']) {
    assert.match(
      byId(n).explanation,
      /t = \d s and t = \d s/,
      `q4-${n} gives its times without units`,
    );
  }
  assert.match(byId('0109').explanation, /t = 0 counts, because the question allows t ≥ 0\.$/);
});

test('projectiles (Q5) has items, each answer the value of an expression the engine evaluates', () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-q5');
  assert.ok(leaf.length >= 12, `Q5 has only ${leaf.length} items`);
  for (const d of leaf) {
    assert.ok(d.checked_by.includes('maths-engine'), `${d.id} is not engine-checked`);
    assert.notEqual(d.type, 'multiple_choice', `${d.id} is a choice`);
    assert.ok(d.verify?.expression, `${d.id} has nothing for the engine to evaluate`);
    // The model is stated, and the value of g limits the figures asked for.
    assert.match(d.prompt, /g = 9\.8 m\/s²/, `${d.id} does not state g`);
    assert.match(d.prompt, /air resistance/, `${d.id} does not say air resistance is ignored`);
    assert.equal(d.answer.significant_figures, 2, d.id);
    assert.match(
      d.prompt,
      /2 significant figures/,
      `${d.id} does not ask for 2 significant figures`,
    );
    // The engine reads angles in radians. Every angle in degrees in a question is converted inside
    // that item's own check, and an angle asked for is converted back.
    const degrees = [...d.prompt.matchAll(/(\d+(?:\.\d+)?)°/g)].map((m) => m[1]);
    for (const angle of degrees) {
      assert.ok(
        d.verify.expression.includes(`${angle}*pi/180`),
        `${d.id} gives ${angle}° but its check has no ${angle}*pi/180`,
      );
    }
    if (d.answer.unit === '°') {
      assert.ok(d.verify.expression.includes('*180/pi'), `${d.id} asks for an angle in radians`);
      assert.match(d.prompt, /(above|below) the horizontal/, `${d.id} has no angle convention`);
    } else {
      assert.ok(
        !d.verify.expression.includes('180/pi'),
        `${d.id} converts to degrees for no reason`,
      );
    }
    if (degrees.length) {
      assert.match(d.prompt, /(above|below) the horizontal/, `${d.id} has no angle convention`);
    }
    // A vector question says which way i and j point.
    if (/\di|\dj|[ij] component/.test(d.prompt)) {
      assert.match(
        d.prompt,
        /i is horizontal and j is vertically upwards/,
        `${d.id} does not define i and j`,
      );
    }
    assert.doesNotMatch(d.prompt, /\bthe deceleration\b/i, d.id);
  }
});

test('no projectiles item repeats the numbers of a GCSE Physics motion item, or of another', () => {
  const numbers = (d) =>
    [...d.prompt.matchAll(/(?<![\w.])\d+(?:\.\d+)?(?![\w²])/g)]
      .map((m) => m[0])
      .sort()
      .join(',');
  const gcse = content.items
    .map(({ data }) => data)
    .filter((d) => /^gcse-physics-3-4-4-t-/.test(d.id));
  assert.ok(gcse.length >= 80, `only ${gcse.length} GCSE Physics motion items found`);
  const seen = new Map(gcse.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-q5');
  assert.ok(leaf.length >= 12, `only ${leaf.length} items`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test("the owner's review edit to the projectiles items (Q5) is kept", () => {
  // After 2.5 s the particle of q5-0109 is below its point of projection, so that point is not on the ground.
  const d = items.find((x) => x.id === 'alevel-maths-q5-0109');
  assert.ok(
    d.prompt.startsWith(
      'A particle is projected from a point O, 20 m above level ground, with velocity (18i + 7j) m/s, where i is horizontal and j is vertically upwards.',
    ),
  );
});

test("forces and Newton's first law (R1) has items, with at most two keys the engine cannot check", () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-r1');
  assert.ok(leaf.length >= 9, `R1 has only ${leaf.length} items`);
  // What the first law says about the motion is a statement in words, which the engine cannot prove.
  // Those keys are the writer's, approved item by item by the owner, and there are at most two.
  const writerOnly = leaf.filter((d) => !d.checked_by.includes('maths-engine'));
  assert.ok(writerOnly.length <= 2, `${writerOnly.map((d) => d.id)} are keyed by the writer alone`);
  for (const d of leaf) {
    if (writerOnly.includes(d)) {
      assert.equal(d.type, 'multiple_choice', `${d.id} is a number the engine does not check`);
      assert.equal(new Set(d.options).size, d.options.length, `${d.id} repeats an option`);
      continue;
    }
    assert.ok(d.verify?.expression, `${d.id} has nothing for the engine to evaluate`);
    // Where the question names its unknown and gives the unit with it ("F N", "(ai + bj) N"), the
    // answer is the plain number, and an answer written as "F = 480" is accepted.
    const named = { 'alevel-maths-r1-0104': 'F', 'alevel-maths-r1-0106': 'b' }[d.id];
    assert.equal(d.answer.unit, named ? undefined : 'N', d.id);
    assert.equal(d.answer.subject, named, d.id);
    // A signed answer needs a stated positive direction; a vector item defines nothing new (i, j).
    if (Number(d.answer.value) < 0 && d.verify.mode !== 'matrix') {
      assert.match(d.prompt, /as (the )?positive/, `${d.id} has no sign convention`);
    }
  }
});

test('no first law item repeats the numbers of a GCSE Physics forces item, a vectors forces item, or another', () => {
  // The plain numbers of a question, and any forces it gives in terms of i and j.
  const numbers = (d) =>
    [
      ...[...d.prompt.matchAll(/(?<![\w.])\d+(?:\.\d+)?(?![\w²])/g)].map((m) => m[0]).sort(),
      ...[...d.prompt.matchAll(/\([^()]*\d[ij][^()]*\)/g)].map((m) => m[0]).sort(),
    ].join(',');
  const earlier = content.items
    .map(({ data }) => data)
    .filter((d) => /^gcse-physics-3-2-|^alevel-maths-j5-/.test(d.id));
  assert.ok(earlier.length >= 20, `only ${earlier.length} earlier forces items found`);
  const seen = new Map(earlier.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-r1' && Boolean(d.verify));
  assert.ok(leaf.length >= 7, `only ${leaf.length} items with numbers`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test("Newton's second law (R2) has items, each a value the engine works out from more than one force or step", () => {
  // The leaf's first file. Items r2-0113 onwards (forces that need resolving) have their own test.
  const leaf = items.filter((d) => d.topic === 'alevel-maths-r2' && Number(d.id.slice(-4)) <= 112);
  assert.ok(leaf.length >= 12, `R2 has only ${leaf.length} items`);
  for (const d of leaf) {
    assert.ok(d.checked_by.includes('maths-engine'), `${d.id} is not engine-checked`);
    assert.equal(d.type, 'numeric', `${d.id} is not a number`);
    assert.ok(d.verify?.expression, `${d.id} has nothing for the engine to evaluate`);
    assert.ok(['N', 'm/s²', 'm/s', 'm', 's'].includes(d.answer.unit), `${d.id} has no unit`);
    assert.match(d.prompt, /\d kg/, `${d.id} does not give a mass in kg`);
    // More than the one-force, one-step questions of GCSE Physics: the check combines forces,
    // or goes on to a second step.
    if (d.verify.mode === 'matrix') {
      assert.ok(Object.keys(d.verify.where).length >= 2, `${d.id} has a single force`);
    } else {
      assert.match(d.verify.expression, /[+-]/, `${d.id} has a single force and a single step`);
      assert.match(d.verify.expression, /[*/^]/, `${d.id} never uses the mass`);
    }
    // Weight and g belong to the next leaf.
    assert.doesNotMatch(d.prompt, /\bweight\b|g = 9\.8|gravity/i, `${d.id} brings in weight or g`);
    // A signed answer along a line needs a stated positive direction. A slowing body is asked for
    // its acceleration under that direction, or for the magnitude of its deceleration.
    if (Number(d.answer.value) < 0 && d.verify.mode !== 'matrix') {
      assert.match(d.prompt, /as (the )?positive/, `${d.id} has no sign convention`);
    }
    for (const m of d.prompt.matchAll(/deceleration/gi)) {
      assert.match(
        d.prompt.slice(0, m.index),
        /magnitude of (the|its) $/,
        `${d.id} asks for a bare deceleration`,
      );
    }
  }
});

test('no second law item repeats the numbers of a GCSE Physics forces item or an earlier A-Level one', () => {
  // The plain numbers of a question, and any forces it gives in terms of i and j.
  const numbers = (d) =>
    [
      ...[...d.prompt.matchAll(/(?<![\w.])\d+(?:\.\d+)?(?![\w²])/g)].map((m) => m[0]).sort(),
      ...[...d.prompt.matchAll(/\([^()]*\d[ij][^()]*\)/g)].map((m) => m[0]).sort(),
    ].join(',');
  const earlier = content.items
    .map(({ data }) => data)
    .filter((d) => /^gcse-physics-3-2-|^alevel-maths-(j5|q3|r1)-/.test(d.id));
  assert.ok(earlier.length >= 30, `only ${earlier.length} earlier items found`);
  const seen = new Map(earlier.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-r2' && Number(d.id.slice(-4)) <= 112);
  assert.ok(leaf.length >= 12, `only ${leaf.length} items`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test('weight and motion under gravity (R3) has items, each to the figures its value of g supports', () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-r3');
  assert.ok(leaf.length >= 12, `R3 has only ${leaf.length} items`);
  const used = new Set();
  for (const d of leaf) {
    assert.ok(d.checked_by.includes('maths-engine'), `${d.id} is not engine-checked`);
    assert.equal(d.type, 'numeric', `${d.id} is not a number`);
    assert.ok(d.verify?.expression, `${d.id} has nothing for the engine to evaluate`);
    assert.ok(
      ['N', 'kN', 'kg', 'm/s²', 'm/s', 's', 'm'].includes(d.answer.unit),
      `${d.id} has no unit`,
    );
    // The value of g is given, once, and it sets the figures asked for: 9.8 supports 2, 9.81 supports 3.
    const given = [...d.prompt.matchAll(/g = (9\.81?) m\/s²/g)].map((m) => m[1]);
    assert.equal(given.length, 1, `${d.id} states g ${given.length} times`);
    const figures = given[0] === '9.81' ? 3 : 2;
    used.add(given[0]);
    assert.equal(
      d.answer.significant_figures,
      figures,
      `${d.id} asks for the wrong number of figures`,
    );
    assert.match(d.prompt, new RegExp(`${figures} significant figures`), d.id);
    assert.ok(d.verify.expression.includes(given[0]), `${d.id} does not use its g in the check`);
    // More than W = mg in one step: the check converts a unit, combines forces or goes on a step.
    assert.match(d.verify.expression, /[+-]|1000/, `${d.id} is a single multiplication`);
    // A signed answer needs a stated positive direction; a slowing body is never asked for a bare deceleration.
    if (Number(d.answer.value) < 0) {
      assert.match(d.prompt, /as (the )?positive/, `${d.id} has no sign convention`);
    }
    for (const m of d.prompt.matchAll(/deceleration/gi)) {
      assert.match(
        d.prompt.slice(0, m.index),
        /magnitude of (the|its) $/,
        `${d.id} asks for a bare deceleration`,
      );
    }
  }
  assert.deepEqual([...used].sort(), ['9.8', '9.81'], 'both values of g are used on this leaf');
});

test('no weight item repeats the numbers of a GCSE Physics weight item or an earlier A-Level mechanics one', () => {
  const numbers = (d) =>
    [...d.prompt.matchAll(/(?<![\w.])\d+(?:\.\d+)?(?![\w²])/g)]
      .map((m) => m[0])
      .sort()
      .join(',');
  const earlier = content.items
    .map(({ data }) => data)
    .filter((d) => /^gcse-physics-(2-1-2|3-2-)|^alevel-maths-(q3|q5|r1|r2)-/.test(d.id));
  assert.ok(earlier.length >= 40, `only ${earlier.length} earlier items found`);
  const seen = new Map(earlier.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-r3');
  assert.ok(leaf.length >= 12, `only ${leaf.length} items`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test('a question that names its unknown declares it, so "k = 4" or "dy/dx = 3" is marked right', () => {
  // Numeric marking strips only a subject the item declares (packages/core/src/answer-format.ts).
  // A named unknown is a single letter or a derivative; f(4), log_2 32 and the like are values of
  // an expression, not names, and are left alone.
  const unknown = /[Ff]ind the value of (d\^2y\/dx\^2|d[A-Za-z]\/d[a-z]|[A-Za-zα-ω])(?![\w(^/])/;
  const undeclared = items
    .filter((d) => d.type === 'numeric')
    .map((d) => [d, d.prompt.match(unknown)?.[1]])
    .filter(([d, name]) => name && d.answer.subject !== name)
    .map(([d, name]) => `${d.id} (${name})`);
  assert.deepEqual(
    undeclared,
    [],
    `${undeclared.length} items name an unknown without declaring it`,
  );
});

test('friction (R6) has items on rough surfaces only, each to the figures its value of g supports', () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-r6');
  assert.ok(leaf.length >= 12, `R6 has only ${leaf.length} items`);
  const used = new Set();
  for (const d of leaf) {
    assert.ok(d.checked_by.includes('maths-engine'), `${d.id} is not engine-checked`);
    assert.equal(d.type, 'numeric', `${d.id} is not a number`);
    assert.ok(d.verify?.expression, `${d.id} has nothing for the engine to evaluate`);
    // Every item is about a rough surface: a smooth slope is not under this leaf's quote.
    assert.match(d.prompt, /\brough\b/, `${d.id} is not on a rough surface`);
    assert.doesNotMatch(d.prompt, /\bsmooth\b/, `${d.id} has a smooth surface`);
    assert.match(d.prompt, /coefficient of friction|friction/, `${d.id} does not mention friction`);
    // The body is said to be sliding, or to be on the point of it: never left for the reader to assume.
    assert.match(
      d.prompt,
      /slid(es|ing)|projected|on the point of|limiting equilibrium|without the \w+ moving/,
      `${d.id} does not say whether the body moves`,
    );
    // The value of g is given, once, and it sets the figures asked for: 9.8 supports 2, 9.81 supports 3.
    const given = [...d.prompt.matchAll(/g = (9\.81?) m\/s²/g)].map((m) => m[1]);
    assert.equal(given.length, 1, `${d.id} states g ${given.length} times`);
    const figures = given[0] === '9.81' ? 3 : 2;
    used.add(given[0]);
    assert.equal(
      d.answer.significant_figures,
      figures,
      `${d.id} asks for the wrong number of figures`,
    );
    assert.match(d.prompt, new RegExp(`correct to ${figures} significant figures`), d.id);
    assert.ok(d.verify.expression.includes(given[0]), `${d.id} does not use its g in the check`);
    // A named unknown (μ) is declared and has no unit; every other answer has a unit.
    const named = d.prompt.match(/[Ff]ind the value of ([A-Za-zα-ω])(?![\w(^/])/)?.[1];
    assert.equal(d.answer.subject, named, `${d.id} does not declare the unknown it names`);
    assert.equal(
      ['N', 'm/s²', 'm/s', 'm'].includes(d.answer.unit),
      !named,
      `${d.id} has the wrong unit`,
    );
    // A signed answer needs a stated positive direction; no bare deceleration is asked for.
    if (Number(d.answer.value) < 0) {
      assert.match(d.prompt, /as (the )?positive/, `${d.id} has no sign convention`);
    }
    for (const m of d.prompt.matchAll(/deceleration/gi)) {
      assert.match(
        d.prompt.slice(0, m.index),
        /magnitude of (the|its) $/,
        `${d.id}: bare deceleration`,
      );
    }
    // A body said to slide down a slope under friction alone really does: tan θ is more than μ.
    const slope = d.prompt.match(/inclined at (\d+)° to the horizontal/);
    const mu = d.prompt.match(/coefficient of friction[^.]* is (0\.\d+)/);
    if (slope && mu && /slid(es|ing) down/.test(d.prompt)) {
      assert.ok(
        Math.tan((Number(slope[1]) * Math.PI) / 180) > Number(mu[1]),
        `${d.id} would not slide down its slope`,
      );
    }
  }
  assert.deepEqual([...used].sort(), ['9.8', '9.81'], 'both values of g are used on this leaf');
  const slopes = leaf.filter((d) => /inclined at/.test(d.prompt)).length;
  assert.ok(slopes >= 5, `only ${slopes} items on a rough slope`);
});

test('no friction item (R6) repeats the numbers of a GCSE Physics forces item or an earlier A-Level one', () => {
  const numbers = (d) =>
    [...d.prompt.matchAll(/(?<![\w.])\d+(?:\.\d+)?(?![\w²])/g)]
      .map((m) => m[0])
      .filter((n) => n !== '9.8' && n !== '9.81')
      .sort()
      .join(',');
  const earlier = content.items
    .map(({ data }) => data)
    .filter((d) => /^gcse-physics-3-2-|^alevel-maths-(j5|q3|q5|r[1-5])-/.test(d.id));
  assert.ok(earlier.length >= 50, `only ${earlier.length} earlier items found`);
  const seen = new Map(earlier.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-r6');
  assert.ok(leaf.length >= 12, `only ${leaf.length} items`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test('moments (S1) has items in simple static settings, each engine-checked', () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-s1');
  assert.ok(leaf.length >= 12, `S1 has only ${leaf.length} items`);
  for (const d of leaf) {
    assert.ok(d.checked_by.includes('maths-engine'), `${d.id} is not engine-checked`);
    assert.equal(d.type, 'numeric', `${d.id} is not a number`);
    assert.ok(d.verify?.expression, `${d.id} has nothing for the engine to evaluate`);
    assert.ok(['N m', 'N', 'm', 'kg'].includes(d.answer.unit), `${d.id} has no unit`);
    // Simple static settings only: a light or uniform body, nothing moving, no friction or angles.
    assert.match(d.prompt, /\b(uniform|light)\b/, `${d.id} does not say uniform or light`);
    assert.doesNotMatch(
      d.prompt,
      /°|smooth|rough|friction|ladder|accelerat|non-uniform|centre of mass/,
      `${d.id} goes beyond a simple static setting`,
    );
    // A weight worked out from a mass needs g: given once, and it sets the figures asked for.
    const given = [...d.prompt.matchAll(/g = (9\.81?) m\/s²/g)].map((m) => m[1]);
    const usesG = /9\.81?(?!\d)/.test(d.verify.expression);
    assert.equal(given.length, usesG ? 1 : 0, `${d.id} states g ${given.length} times`);
    if (usesG) {
      const figures = given[0] === '9.81' ? 3 : 2;
      assert.ok(d.verify.expression.includes(given[0]), `${d.id} does not use its g in the check`);
      assert.equal(d.answer.significant_figures, figures, `${d.id}: wrong number of figures`);
      assert.match(d.prompt, new RegExp(`correct to ${figures} significant figures`), d.id);
    } else if (d.answer.significant_figures !== undefined) {
      assert.equal(d.answer.significant_figures, 3, d.id);
      assert.match(d.prompt, /correct to 3 significant figures/, d.id);
    }
    // A signed total moment needs its sense stated.
    if (Number(d.answer.value) < 0) {
      assert.match(d.prompt, /anticlockwise as positive/, `${d.id} has no sense convention`);
    }
    // Every position on a rod is measured from a named point.
    for (const m of d.prompt.matchAll(/\d m (from|to the (left|right) of)\s+(\w+)/g)) {
      assert.match(
        m[3],
        /^([A-Z]|the|this|it|that)$/,
        `${d.id}: "${m[0]}" is not from a named point`,
      );
    }
    if (/tilting/.test(d.learning_point)) {
      assert.match(
        d.prompt,
        /on the point of tilting about [A-Z]\b/,
        `${d.id} does not say it is about to tilt`,
      );
    }
  }
  const tilting = leaf.filter((d) => /tilting/.test(d.learning_point)).length;
  assert.ok(tilting >= 3, `only ${tilting} tilting items`);
  assert.ok(
    leaf.some((d) => d.answer.unit === 'N m' && Number(d.answer.value) < 0),
    'a signed moment',
  );
});

test('no moments item (S1) repeats the numbers of a GCSE Physics moments item or an earlier A-Level mechanics one', () => {
  const numbers = (d) =>
    [...d.prompt.matchAll(/(?<![\w.])\d+(?:\.\d+)?(?![\w²])/g)]
      .map((m) => m[0])
      .filter((n) => n !== '9.8' && n !== '9.81')
      .sort()
      .join(',');
  const earlier = content.items
    .map(({ data }) => data)
    .filter((d) => /^gcse-physics-2-4-1-|^alevel-maths-(q\d|r\d)-/.test(d.id));
  assert.ok(earlier.length >= 60, `only ${earlier.length} earlier items found`);
  assert.ok(
    earlier.some((d) => /^gcse-physics-2-4-1-/.test(d.id)),
    'no GCSE Physics moments items found',
  );
  const seen = new Map(earlier.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-s1');
  assert.ok(leaf.length >= 12, `only ${leaf.length} items`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test("the owner's review edit to the moments items (S1) is kept", () => {
  const d = items.find((x) => x.id === 'alevel-maths-s1-0104');
  assert.ok(
    d.prompt.includes(
      'On one side of P, downward forces of 40 N and 25 N act at distances of 0.6 m and 1.4 m from P, respectively.',
    ),
  );
});

test('resultant forces and motion in a plane (R5) has items, each engine-checked and each with its direction convention', () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-r5');
  assert.ok(leaf.length >= 12, `R5 has only ${leaf.length} items`);
  for (const d of leaf) {
    assert.ok(d.checked_by.includes('maths-engine'), `${d.id} is not engine-checked`);
    assert.equal(d.type, 'numeric', `${d.id} is not a number`);
    assert.ok(d.verify?.expression, `${d.id} has nothing for the engine to evaluate`);
    // A named unknown is declared and has no unit; every other answer has one.
    const named = d.prompt.match(/[Ff]ind the value of ([a-z])(?![\w(^/])/)?.[1];
    assert.equal(d.answer.subject, named, `${d.id} does not declare the unknown it names`);
    if (!named) {
      assert.ok(['N', '°', 'm/s', 'm/s²'].includes(d.answer.unit), `${d.id} has no unit`);
    }
    // An angle is asked for from a stated line, and in a stated sense unless it is between two forces.
    if (d.answer.unit === '°') {
      assert.match(
        d.prompt,
        /measured anticlockwise from|the angle between the resultant force and the \d+ N force/,
        `${d.id} asks for a direction without saying how it is measured`,
      );
    }
    // The forces are not all along one line (that is R1 and R2): two directions, an angle, or i and j.
    assert.match(
      d.prompt,
      /\d[ij]\b|\d°|due (north|east)|right angles/,
      `${d.id} has all its forces along one line`,
    );
    // Rounded answers are to 3 significant figures, and the question says so; g is not needed here.
    if (d.answer.significant_figures !== undefined) {
      assert.equal(d.answer.significant_figures, 3, d.id);
      assert.match(d.prompt, /correct to 3 significant figures/, d.id);
    }
    assert.doesNotMatch(d.prompt, /\bg = |deceleration|inclined|slope|rough|friction/, d.id);
  }
  const kinds = new Set(leaf.map((d) => d.answer.unit ?? 'named'));
  assert.ok(
    kinds.has('N') && kinds.has('°') && kinds.has('m/s²'),
    'magnitude, direction and motion',
  );
});

test('no plane forces item (R5) repeats the numbers of a GCSE Physics forces item or an earlier A-Level one', () => {
  // The plain numbers of a question, and any forces it gives in terms of i and j.
  const numbers = (d) =>
    [
      ...[...d.prompt.matchAll(/(?<![\w.])\d+(?:\.\d+)?(?![\w²])/g)].map((m) => m[0]).sort(),
      ...[...d.prompt.matchAll(/\([^()]*\d[ij][^()]*\)/g)].map((m) => m[0]).sort(),
    ].join(',');
  const earlier = content.items
    .map(({ data }) => data)
    .filter((d) => /^gcse-physics-3-2-|^alevel-maths-(j5|q3|q5|r[1-4])-/.test(d.id));
  assert.ok(earlier.length >= 50, `only ${earlier.length} earlier items found`);
  const seen = new Map(earlier.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-r5');
  assert.ok(leaf.length >= 12, `only ${leaf.length} items`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test('sampling (K1) has items that name only the techniques the DfE names, with at most three writer-only keys', () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-k1');
  assert.ok(leaf.length >= 12, `K1 has only ${leaf.length} items`);
  // The four statements of DfE content reference K1; each item cites those it rests on.
  const statements = [
    'Understand and use the terms ‘population’ and ‘sample’',
    'Use samples to make informal inferences about the population',
    'Understand and use sampling techniques, including simple random sampling and opportunity sampling',
    'Select or critique sampling techniques in the context of solving a statistical problem, including understanding that different samples can lead to different conclusions about the population',
  ];
  const cited = new Set();
  for (const d of leaf) {
    // An item cites every K1 statement it rests on: one for most, more for the three in words.
    const wanted = {
      'alevel-maths-k1-0110': [2, 3],
      'alevel-maths-k1-0111': [3, 2],
      'alevel-maths-k1-0112': [0, 3, 2],
    }[d.id];
    assert.equal(
      d.citations.length,
      wanted?.length ?? 1,
      `${d.id} has the wrong number of citations`,
    );
    for (const c of d.citations) {
      assert.ok(statements.includes(c.quote), `${d.id} cites something that is not a K1 statement`);
      assert.equal(c.location, d.citations[0].location, d.id);
      assert.equal(c.sha256, d.citations[0].sha256, d.id);
      cited.add(c.quote);
    }
    if (wanted)
      assert.deepEqual(
        d.citations.map((c) => statements.indexOf(c.quote)),
        wanted,
        d.id,
      );
    // Only simple random and opportunity sampling are named; other methods are described in plain words.
    const text = [
      d.prompt,
      ...(d.options ?? []),
      d.hint,
      d.explanation,
      ...(d.facts ?? []).map((f) => f.statement + f.ask),
    ].join(' ');
    assert.doesNotMatch(
      text,
      /stratif|systematic|quota|cluster|convenience/i,
      `${d.id} names a technique the DfE does not`,
    );
    assert.doesNotMatch(text, /large data set/i, `${d.id} refers to the large data set`);
    if (d.type === 'numeric') {
      assert.ok(d.checked_by.includes('maths-engine'), `${d.id} is not engine-checked`);
      assert.ok(d.verify?.expression, `${d.id} has nothing for the engine to evaluate`);
      // An estimate is called one, and comes from a sample said to be random.
      if (/estimate/i.test(d.prompt))
        assert.match(
          d.prompt,
          /random sample/,
          `${d.id} estimates from a sample not said to be random`,
        );
    }
  }
  assert.ok(cited.size >= 3, `only ${cited.size} of the K1 statements are cited`);
  assert.equal(leaf.filter((d) => d.type === 'numeric').length, 9, 'nine numeric items');
  // Which method a description is, and whether a criticism is fair, are statements in words the
  // engine cannot prove. Those keys are the writer's alone, and there are at most three.
  const writerOnly = leaf.filter((d) => !d.checked_by.includes('maths-engine'));
  assert.ok(writerOnly.length <= 3, `${writerOnly.map((d) => d.id)} are keyed by the writer alone`);
  for (const d of writerOnly) {
    assert.equal(d.type, 'multiple_choice', d.id);
    assert.equal(d.options.length, 4, d.id);
    assert.equal(
      new Set(d.options.map((o) => o.trim().toLowerCase())).size,
      4,
      `${d.id} has two equal options`,
    );
    assert.match(d.verification.checks[0].notes, /No engine check applies/, d.id);
  }
  const slots = writerOnly.map((d) => d.answer.option);
  assert.equal(new Set(slots).size, slots.length, `the keys share a slot: ${slots}`);
});

test('no sampling item (K1) repeats the numbers of a GCSE Maths sampling item or another K1 item', () => {
  const numbers = (d) =>
    [...(d.prompt ?? '').matchAll(/(?<![\w.])\d+(?:\.\d+)?(?![\w²])/g)]
      .map((m) => m[0])
      .sort()
      .join(',');
  const earlier = content.items
    .map(({ data }) => data)
    .filter((d) => /^gcse-maths-h-s[15]-/.test(d.id) && d.prompt);
  assert.ok(earlier.length >= 15, `only ${earlier.length} GCSE Maths sampling items found`);
  const seen = new Map(earlier.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-k1' && d.type === 'numeric');
  assert.ok(leaf.length >= 9, `only ${leaf.length} items`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test("the owner's review edits to the sampling items (K1) are kept", () => {
  const interval = items.find((x) => x.id === 'alevel-maths-k1-0104');
  assert.equal(
    interval.prompt,
    'A membership list has 900 names, numbered from 1 to 900. The list is divided into 45 consecutive groups of equal size. One name is selected from the same position in each group. Find the interval between successive selected names.',
  );
  const bus = items.find((x) => x.id === 'alevel-maths-k1-0111');
  assert.ok(
    bus.prompt.includes(
      'She interviews 40 adults from the town who are waiting at the bus station on a Tuesday morning.',
    ),
  );
  assert.ok(!bus.prompt.includes('40 people'));
});

test("Newton's third law, equilibrium and connected particles (R4) has items, with at most one key the engine cannot check", () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-r4');
  assert.ok(leaf.length >= 12, `R4 has only ${leaf.length} items`);
  // Which two forces form a third-law pair is a statement in words. That one key is the writer's,
  // approved by the owner; weight and normal reaction, the usual wrong pairing, is among its options.
  const writerOnly = leaf.filter((d) => !d.checked_by.includes('maths-engine'));
  assert.ok(writerOnly.length <= 1, `${writerOnly.map((d) => d.id)} are keyed by the writer alone`);
  for (const d of leaf) {
    if (writerOnly.includes(d)) {
      assert.equal(d.type, 'multiple_choice', `${d.id} is a number the engine does not check`);
      assert.equal(new Set(d.options).size, d.options.length, `${d.id} repeats an option`);
      assert.ok(
        d.options.some((o) => /normal reaction/.test(o)),
        `${d.id} has no normal reaction option`,
      );
      continue;
    }
    assert.equal(d.type, 'numeric', `${d.id} is not a number`);
    assert.ok(d.verify?.expression, `${d.id} has nothing for the engine to evaluate`);
    assert.ok(['N', 'm/s²'].includes(d.answer.unit), `${d.id} has no unit`);
    // Where weight comes in, g is stated and limits the answer to 2 significant figures.
    const usesG = /g = 9\.8 m\/s²/.test(d.prompt);
    assert.equal(
      /\bkg\b/.test(d.prompt) && /9\.8/.test(d.verify.expression),
      usesG,
      `${d.id} and its g disagree`,
    );
    if (usesG) {
      assert.equal(d.answer.significant_figures, 2, d.id);
      assert.match(d.prompt, /2 significant figures/, d.id);
    }
    // An angle in degrees is converted inside that item's own check.
    for (const [, angle] of d.prompt.matchAll(/(\d+(?:\.\d+)?)°/g)) {
      assert.ok(
        d.verify.expression.includes(`${angle}*pi/180`),
        `${d.id} gives ${angle}° unconverted`,
      );
    }
    // No friction on this leaf: every surface and pulley is smooth, and friction is not a force here.
    assert.doesNotMatch(d.prompt, /friction|rough/i, `${d.id} brings in friction`);
    if (Number(d.answer.value) < 0) {
      assert.match(d.prompt, /as (the )?positive/, `${d.id} has no sign convention`);
    }
    for (const m of d.prompt.matchAll(/deceleration/gi)) {
      assert.match(
        d.prompt.slice(0, m.index),
        /magnitude of (the|its) $/,
        `${d.id} asks for a bare deceleration`,
      );
    }
  }
  const resolving = leaf.filter((d) => /°/.test(d.prompt));
  assert.ok(
    resolving.length <= 1,
    `${resolving.map((d) => d.id)} resolve a force; only one item may`,
  );
});

test('no third law or connected particles item repeats the numbers of an earlier forces item, or of another', () => {
  const numbers = (d) =>
    [
      ...[...d.prompt.matchAll(/(?<![\w.])\d+(?:\.\d+)?(?![\w²])/g)].map((m) => m[0]).sort(),
      ...[...d.prompt.matchAll(/\([^()]*\d[ij][^()]*\)/g)].map((m) => m[0]).sort(),
    ].join(',');
  const earlier = content.items
    .map(({ data }) => data)
    .filter((d) => /^gcse-physics-(2-1-2|3-2-)|^alevel-maths-(j5|q3|r1|r2|r3)-/.test(d.id));
  assert.ok(earlier.length >= 40, `only ${earlier.length} earlier items found`);
  const seen = new Map(earlier.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-r4' && Boolean(d.verify));
  assert.ok(leaf.length >= 11, `only ${leaf.length} items with numbers`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test("the owner's review edits to the third law and connected particles items (R4) are kept", () => {
  const pair = items.find((x) => x.id === 'alevel-maths-r4-0103');
  assert.ok(
    pair.prompt.endsWith(
      "The weight of the book is the gravitational pull of the Earth on the book. Which force forms a Newton's third law pair with the weight of the book?",
    ),
  );
  const pulley = items.find((x) => x.id === 'alevel-maths-r4-0112');
  assert.ok(
    pulley.prompt.includes(
      'to a particle B of mass 1.5 kg that hangs freely. The part of the string between A and the pulley is horizontal. The string is light and inextensible',
    ),
  );
});

test('the R4 items cite the part of the DfE statement they rest on, and r4-0108 finishes its working', () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-r4');
  const own = 'equilibrium of forces on a particle and motion in a straight line';
  const third = 'Understand and use Newton’s third law';
  const pulleys = 'application to problems involving smooth pulleys and connected particles';
  for (const d of leaf) {
    const n = Number(d.id.slice(-2));
    const wanted = n <= 3 ? [own, third] : n >= 7 ? [own, pulleys] : [own];
    assert.deepEqual(
      d.citations.map((c) => c.quote),
      wanted,
      `${d.id} cites the wrong statements`,
    );
    for (const c of d.citations) {
      assert.equal(c.location, d.citations[0].location, d.id);
      assert.equal(c.sha256, d.citations[0].sha256, d.id);
    }
  }
  const truck = items.find((x) => x.id === 'alevel-maths-r4-0108');
  assert.ok(
    truck.explanation.endsWith('so T = 1200 + 3000 = 4200 N.'),
    'r4-0108 stops before its answer',
  );
});

test('mutually exclusive and independent events (M1) has items, each saying which its events are', () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-m1');
  assert.ok(leaf.length >= 12, `M1 has only ${leaf.length} items`);
  const statement =
    'Understand and use mutually exclusive and independent events when calculating probabilities';
  let exclusive = 0;
  let independent = 0;
  for (const d of leaf) {
    assert.ok(d.checked_by.includes('maths-engine'), `${d.id} is not engine-checked`);
    assert.equal(d.type, 'numeric', `${d.id} is not a number`);
    assert.ok(d.verify?.expression, `${d.id} has nothing for the engine to evaluate`);
    assert.deepEqual(
      d.citations.map((c) => c.quote),
      [statement],
      d.id,
    );
    // The question says the events are mutually exclusive or independent: it is never left to be assumed.
    assert.match(
      d.prompt,
      /mutually exclusive|independent/,
      `${d.id} does not say which its events are`,
    );
    if (/mutually exclusive/.test(d.prompt)) exclusive += 1;
    if (/independent/.test(d.prompt)) independent += 1;
    // Conditional probability, tree and Venn diagrams and two-way tables belong to M2.
    assert.doesNotMatch(
      [d.prompt, d.hint, d.explanation].join(' '),
      /given that|conditional|tree diagram|Venn|two-way|P\([^)]*\|/i,
      `${d.id} uses M2 material`,
    );
    // The form of the answer is stated: an exact decimal, or a fraction in its simplest form.
    if (d.answer.form === 'simplest_fraction') {
      assert.match(d.prompt, /fraction in its simplest form/, d.id);
      assert.match(d.answer.value, /^\d+\/\d+$/, d.id);
    } else {
      assert.match(
        d.prompt,
        /as an? (exact )?decimal/,
        `${d.id} does not say how to give its answer`,
      );
      assert.match(d.answer.value, /^0\.\d+$/, d.id);
      assert.equal(d.answer.significant_figures, undefined, `${d.id} is rounded`);
    }
    const p = Number(
      d.answer.value.includes('/')
        ? d.answer.value.split('/').reduce((a, b) => a / b)
        : d.answer.value,
    );
    assert.ok(p > 0 && p < 1, `${d.id} is not a probability`);
  }
  assert.ok(
    exclusive >= 3 && independent >= 8,
    `${exclusive} exclusive, ${independent} independent`,
  );
});

test('no M1 item repeats the numbers of a GCSE Maths probability item or another M1 item', () => {
  const numbers = (d) =>
    [...(d.prompt ?? '').matchAll(/(?<![\w.])\d+(?:[./]\d+)?(?![\w²])/g)]
      .map((m) => m[0])
      .sort()
      .join(',');
  const earlier = content.items
    .map(({ data }) => data)
    .filter((d) => /^gcse-maths-h-p\d+-/.test(d.id) && d.prompt);
  assert.ok(earlier.length >= 60, `only ${earlier.length} GCSE Maths probability items found`);
  const seen = new Map(earlier.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-m1');
  assert.ok(leaf.length >= 12, `only ${leaf.length} items`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test("the owner's review edit to the M1 items is kept", () => {
  const archer = items.find((x) => x.id === 'alevel-maths-m1-0112');
  assert.equal(
    archer.prompt,
    "An archer hits the target with probability 0.6 on each shot. The outcomes of all shots are mutually independent. Find the probability that the archer's first hit is on the third shot. Give your answer as a decimal.",
  );
});

test('averages and standard deviation (L3) has items, each stating the formula it wants', () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-l3');
  assert.ok(leaf.length >= 12, `L3 has only ${leaf.length} items`);
  // L3 has two DfE statements. The second ("Be able to calculate standard deviation, including from
  // summary statistics") runs over a page break in the DfE file, so the quote checker can only match
  // it nearly. Every item cites the first, which the checker matches exactly.
  const statements = [
    'Interpret measures of central tendency and variation, extending to standard deviation',
  ];
  let spread = 0;
  for (const d of leaf) {
    assert.ok(d.checked_by.includes('maths-engine'), `${d.id} is not engine-checked`);
    assert.equal(d.type, 'numeric', `${d.id} is not a number`);
    assert.ok(d.verify?.expression, `${d.id} has nothing for the engine to evaluate`);
    assert.equal(d.citations.length, 1, d.id);
    assert.ok(
      statements.includes(d.citations[0].quote),
      `${d.id} cites something that is not an L3 statement`,
    );
    // The DfE does not say whether to divide by n or n - 1, so an item that asks for a variance or a
    // standard deviation, or gives one to work back from, states the formula: divide by n.
    if (/[Ff]ind the (variance|standard deviation)|Σx² (for|of)/.test(d.prompt)) {
      spread += 1;
      assert.match(d.prompt, /Σf?x²\/(n|Σf) - x̄²/, `${d.id} does not state its formula`);
      assert.doesNotMatch(d.prompt, /n - 1/, `${d.id} divides by n - 1`);
    }
    // Rounded answers are to 3 significant figures, and the question says so.
    if (d.answer.significant_figures !== undefined) {
      assert.equal(d.answer.significant_figures, 3, d.id);
      assert.match(d.prompt, /correct to 3 significant figures/, d.id);
    }
    const text = [d.prompt, d.hint, d.explanation].join(' ');
    assert.doesNotMatch(
      text,
      /large data set|histogram|box plot|coding|coded/i,
      `${d.id} is out of this leaf's plan`,
    );
  }
  assert.ok(spread >= 7, `only ${spread} items on variance or standard deviation`);
});

test('no L3 item repeats the numbers of a GCSE Maths averages item or another L3 item', () => {
  const numbers = (d) =>
    [...(d.prompt ?? '').matchAll(/(?<![\w.])\d+(?:\.\d+)?(?![\w²])/g)]
      .map((m) => m[0])
      .sort()
      .join(',');
  const earlier = content.items
    .map(({ data }) => data)
    .filter((d) => /^gcse-maths-h-s[45]-/.test(d.id) && d.prompt);
  assert.ok(earlier.length >= 30, `only ${earlier.length} GCSE Maths averages items found`);
  const seen = new Map(earlier.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-l3');
  assert.ok(leaf.length >= 12, `only ${leaf.length} items`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test("the owner's review edit to the L3 items is kept", () => {
  const mark = items.find((x) => x.id === 'alevel-maths-l3-0110');
  assert.equal(
    mark.explanation,
    "The mark is 80 - 62 = 18 above the mean. 18 ÷ 8 = 2.25. The student's mark is 2.25 standard deviations above the mean.",
  );
});

test('an L3 question that asks for its answer in kilograms declares the unit, so "0.642 kg" is marked right', () => {
  // Numeric marking strips only a unit the item declares (packages/core/src/answer-format.ts).
  const leaf = items.filter((d) => d.topic === 'alevel-maths-l3');
  const asked = leaf.filter((d) => /in kilograms/.test(d.prompt));
  assert.deepEqual(
    asked.map((d) => d.id),
    ['alevel-maths-l3-0103', 'alevel-maths-l3-0109'],
  );
  for (const d of asked)
    assert.equal(d.answer.unit, 'kg', `${d.id} asks for kilograms without declaring the unit`);
  for (const d of leaf.filter((x) => !asked.includes(x)))
    assert.equal(d.answer.unit, undefined, d.id);
});

test('conditional probability (M2) has items that give every figure in words and never show a diagram', () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-m2');
  assert.ok(leaf.length >= 12, `M2 has only ${leaf.length} items`);
  // M2 has two DfE statements. The second sets the formula out over three lines of the DfE file, so
  // the quote checker cannot match it exactly; every item cites the first.
  const statement =
    'Understand and use conditional probability, including the use of tree diagrams, Venn diagrams, two-way tables';
  for (const d of leaf) {
    assert.ok(d.checked_by.includes('maths-engine'), `${d.id} is not engine-checked`);
    assert.equal(d.type, 'numeric', `${d.id} is not a number`);
    assert.ok(d.verify?.expression, `${d.id} has nothing for the engine to evaluate`);
    assert.deepEqual(
      d.citations.map((c) => c.quote),
      [statement],
      d.id,
    );
    // The condition is said in words; the notation P(A | B) is explained wherever it is used.
    assert.match(
      d.prompt,
      /[Gg]iven that|Of (the|those)|If |without replacement/,
      `${d.id} has no condition in words`,
    );
    if (/P\([A-Z] \| [A-Z]\)/.test(d.prompt)) {
      assert.match(
        d.prompt,
        /is the probability of [A-Z] given that [A-Z] happens/,
        `${d.id} does not explain its notation`,
      );
    }
    // A tree or Venn diagram is the pupil's method: no question shows one, or a table.
    assert.doesNotMatch(
      d.prompt,
      /diagram|table|shown|the figure/i,
      `${d.id} refers to something drawn`,
    );
    // The form of the answer is stated: a decimal, a fraction in its simplest form, or a count.
    if (d.answer.form === 'simplest_fraction') {
      assert.match(d.prompt, /fraction in its simplest form/, d.id);
    } else if (/as a decimal/.test(d.prompt)) {
      assert.match(d.answer.value, /^0\.\d+$/, d.id);
    } else {
      assert.match(d.prompt, /Find the number of/, `${d.id} does not say how to give its answer`);
      assert.match(d.answer.value, /^\d+$/, d.id);
    }
    assert.equal(d.answer.significant_figures, undefined, `${d.id} is rounded`);
  }
  const reversed = leaf.filter((d) => /reversing/.test(d.learning_point)).length;
  assert.ok(reversed >= 3, `only ${reversed} items reverse the condition`);
});

test('no M2 item repeats the numbers of a GCSE Maths probability item, an M1 item or another M2 item', () => {
  const numbers = (d) =>
    [...(d.prompt ?? '').matchAll(/(?<![\w.])\d+(?:[./]\d+)?(?![\w²])/g)]
      .map((m) => m[0])
      .sort()
      .join(',');
  const earlier = content.items
    .map(({ data }) => data)
    .filter((d) => /^gcse-maths-h-p\d+-|^alevel-maths-m1-/.test(d.id) && d.prompt);
  assert.ok(earlier.length >= 60, `only ${earlier.length} earlier probability items found`);
  const seen = new Map(earlier.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-m2');
  assert.ok(leaf.length >= 12, `only ${leaf.length} items`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test("the owner's review edits to the M2 items are kept", () => {
  const survey = items.find((x) => x.id === 'alevel-maths-m2-0106');
  assert.equal(
    survey.prompt,
    'In a survey of 150 people, 60 own a bicycle. A person is chosen at random from the survey. Given that this person owns a bicycle, the probability that they also own a car is 0.45. Find the number of people who own both.',
  );
  const bus = items.find((x) => x.id === 'alevel-maths-m2-0109');
  assert.ok(
    bus.prompt.endsWith(
      'Find the probability that, on a given morning, it rains and the bus is not late. Give your answer as a decimal.',
    ),
  );
  assert.equal(
    bus.hint,
    'Follow one path only: it rains, then the bus is not late. Use the probability that the bus is late, given that it rains.',
  );
  assert.equal(
    bus.explanation,
    'If it rains, P(bus not late) = 1 - 0.4 = 0.6. P(rains and bus not late) = 0.3 × 0.6 = 0.18. The figure 0.1 is for mornings without rain and is not needed.',
  );
});

test('outliers and cleaning data (L4) has items, each stating the outlier rule it uses, with at most three writer-only keys', () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-l4');
  assert.ok(leaf.length >= 12, `L4 has only ${leaf.length} items`);
  // Two of the three L4 statements; the third (data presentation techniques) waits on diagrams.
  const statements = [
    'Recognise and interpret possible outliers in data sets and statistical diagrams',
    'Be able to clean data, including dealing with missing data, errors and outliers',
  ];
  const quartileRule =
    'more than 1.5 × the interquartile range above the upper quartile or below the lower quartile';
  const deviationRule = 'more than 2 standard deviations from the mean';
  let ruled = 0;
  for (const d of leaf) {
    assert.ok(d.citations.length >= 1, d.id);
    for (const c of d.citations) {
      assert.ok(
        statements.includes(c.quote),
        `${d.id} cites something that is not one of the two L4 statements`,
      );
      assert.equal(c.sha256, d.citations[0].sha256, d.id);
    }
    const text = [d.prompt, ...(d.options ?? []), d.hint, d.explanation].join(' ');
    assert.doesNotMatch(
      text,
      /large data set|histogram|box plot|scatter|diagram|chart|graph/i,
      `${d.id} leans on a diagram`,
    );
    // The DfE gives no rule for an outlier, so a question that uses one states it.
    if (
      /outlier/.test(d.prompt) &&
      d.type === 'numeric' &&
      /boundary|lies (above|below)|exactly/.test(d.prompt)
    ) {
      ruled += 1;
      assert.ok(
        d.prompt.includes(quartileRule) || d.prompt.includes(deviationRule),
        `${d.id} does not state its outlier rule`,
      );
    }
    if (/Σx²/.test(d.prompt))
      assert.match(d.prompt, /Σx²\/n - x̄²/, `${d.id} does not state its formula`);
    if (d.type === 'numeric') {
      assert.ok(d.checked_by.includes('maths-engine'), `${d.id} is not engine-checked`);
      assert.ok(d.verify?.expression, `${d.id} has nothing for the engine to evaluate`);
    }
  }
  assert.ok(ruled >= 5, `only ${ruled} items state an outlier rule`);
  assert.equal(leaf.filter((d) => d.type === 'numeric').length, 9, 'nine numeric items');
  // Whether to keep, correct or remove a value is a judgement in words that the engine cannot
  // prove. Those keys are the writer's alone, and there are at most three.
  const writerOnly = leaf.filter((d) => !d.checked_by.includes('maths-engine'));
  assert.ok(writerOnly.length <= 3, `${writerOnly.map((d) => d.id)} are keyed by the writer alone`);
  for (const d of writerOnly) {
    assert.equal(d.type, 'multiple_choice', d.id);
    assert.equal(d.options.length, 4, d.id);
    assert.equal(
      new Set(d.options.map((o) => o.trim().toLowerCase())).size,
      4,
      `${d.id} has two equal options`,
    );
    assert.match(d.verification.checks[0].notes, /No engine check applies/, d.id);
  }
  const slots = writerOnly.map((d) => d.answer.option);
  assert.equal(new Set(slots).size, slots.length, `the keys share a slot: ${slots}`);
});

test('no L4 item repeats the numbers of a GCSE Maths averages item or another L4 item', () => {
  const numbers = (d) =>
    [...(d.prompt ?? '').matchAll(/(?<![\w.])\d+(?:\.\d+)?(?![\w²])/g)]
      .map((m) => m[0])
      .filter((n) => n !== '1.5' && n !== '2')
      .sort()
      .join(',');
  const earlier = content.items
    .map(({ data }) => data)
    .filter((d) => /^gcse-maths-h-s[45]-|^alevel-maths-l3-/.test(d.id) && d.prompt);
  assert.ok(earlier.length >= 30, `only ${earlier.length} earlier items found`);
  const seen = new Map(earlier.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-l4' && d.type === 'numeric');
  assert.ok(leaf.length >= 9, `only ${leaf.length} items`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test('discrete and binomial distributions (N1) has items with small n, exact answers and no mean or variance', () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-n1');
  assert.ok(leaf.length >= 12, `N1 has only ${leaf.length} items`);
  let binomial = 0;
  for (const d of leaf) {
    assert.ok(d.checked_by.includes('maths-engine'), `${d.id} is not engine-checked`);
    assert.equal(d.type, 'numeric', `${d.id} is not a number`);
    assert.ok(d.verify?.expression, `${d.id} has nothing for the engine to evaluate`);
    assert.equal(d.citations.length, 1, d.id);
    assert.match(
      d.citations[0].quote,
      /^Understand and use simple, discrete probability distributions/,
      d.id,
    );
    // The DfE wording excludes the mean and variance of a discrete random variable.
    const text = [
      d.prompt,
      d.hint,
      d.explanation,
      ...(d.facts ?? []).map((f) => f.statement + f.ask),
    ].join(' ');
    assert.doesNotMatch(
      text,
      /\bmean\b|variance|expected value|expectation|E\(X\)|Var\(X\)|standard deviation/i,
      `${d.id} uses the mean or variance`,
    );
    assert.doesNotMatch(d.prompt, /diagram|table|shown/i, `${d.id} refers to something drawn`);
    // A binomial item keeps n small so the answer is exact, and explains the notation it uses.
    const model = d.prompt.match(/B\((\d+), ([\d./]+)\)/);
    if (model) {
      assert.ok(Number(model[1]) <= 6, `${d.id} has n = ${model[1]}`);
      assert.match(
        d.prompt,
        /means that X is the number of successes in \d+ independent trials/,
        `${d.id} does not explain its notation`,
      );
    }
    if (model || /independent/.test(d.prompt)) binomial += 1;
    assert.equal(d.answer.significant_figures, undefined, `${d.id} is rounded`);
    assert.equal(d.answer.decimal_places, undefined, `${d.id} is rounded`);
    if (d.answer.form === 'simplest_fraction')
      assert.match(d.prompt, /fraction in its simplest form/, d.id);
    else {
      assert.match(
        d.prompt,
        /as an? (exact )?decimal/,
        `${d.id} does not say how to give its answer`,
      );
      assert.match(d.answer.value, /^0\.\d+$/, d.id);
    }
  }
  assert.ok(binomial >= 9, `only ${binomial} binomial items`);
});

test('no N1 item repeats the numbers of a GCSE Maths probability item, an M item or another N1 item', () => {
  const numbers = (d) =>
    [...(d.prompt ?? '').matchAll(/(?<![\w.])\d+(?:[./]\d+)?(?![\w²])/g)]
      .map((m) => m[0])
      .sort()
      .join(',');
  const earlier = content.items
    .map(({ data }) => data)
    .filter((d) => /^gcse-maths-h-p\d+-|^alevel-maths-m[123]-/.test(d.id) && d.prompt);
  assert.ok(earlier.length >= 60, `only ${earlier.length} earlier probability items found`);
  const seen = new Map(earlier.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-n1');
  assert.ok(leaf.length >= 12, `only ${leaf.length} items`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test("the owner's review edits to the N1 items are kept", () => {
  const starts = {
    'alevel-maths-n1-0110': 'The number of heads follows the binomial distribution B(4, 0.6).',
    'alevel-maths-n1-0111': 'The number correct follows the binomial distribution B(5, 1/4).',
    'alevel-maths-n1-0112': 'The number defective follows the binomial distribution B(3, 0.05).',
  };
  for (const [id, sentence] of Object.entries(starts)) {
    const d = items.find((x) => x.id === id);
    assert.ok(d.explanation.startsWith(sentence), `${id} does not start with the owner's sentence`);
    assert.doesNotMatch(d.explanation, / is B\(/, `${id} still says "is B("`);
  }
});

test('choosing a distribution (N3) has items that give a reason, with at most five writer-only keys', () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-n3');
  assert.ok(leaf.length >= 12, `N3 has only ${leaf.length} items`);
  const statement =
    'Select an appropriate probability distribution for a context, with appropriate reasoning, including recognising when the binomial or Normal model may not be appropriate';
  const rule = 'In a Normal model, almost all values lie within 3 standard deviations of the mean.';
  let ruled = 0;
  for (const d of leaf) {
    assert.deepEqual(
      d.citations.map((c) => c.quote),
      [statement],
      d.id,
    );
    assert.match(d.prompt, /binomial|Normal|B\(n, p\)/, `${d.id} names no model`);
    // The Normal distribution's probabilities wait on an engine check (N2): no item asks for one.
    if (/Normal/.test(d.prompt)) {
      assert.doesNotMatch(
        d.prompt,
        /[Ff]ind (the probability|P\()|~ N\(|z-value|standardis/,
        `${d.id} uses held N2 material`,
      );
    }
    // The "within 3 standard deviations" rule is stated wherever a question uses it.
    if (d.type === 'numeric' && /standard deviation/.test(d.prompt)) {
      ruled += 1;
      assert.ok(d.prompt.includes(rule), `${d.id} does not state the rule it uses`);
    }
    assert.doesNotMatch(
      [d.prompt, ...(d.options ?? [])].join(' '),
      /diagram|table|shown|\bmean and variance\b|expected value/i,
      d.id,
    );
    if (d.type === 'numeric') {
      assert.ok(d.checked_by.includes('maths-engine'), `${d.id} is not engine-checked`);
      assert.ok(d.verify?.expression, `${d.id} has nothing for the engine to evaluate`);
      assert.equal(d.answer.significant_figures, undefined, `${d.id} is rounded`);
    }
  }
  assert.ok(ruled >= 3, `only ${ruled} items use the 3 standard deviations rule`);
  assert.equal(leaf.filter((d) => d.type === 'numeric').length, 7, 'seven numeric items');
  // Choosing a model and saying why is judgement in words, which the engine cannot prove. On this
  // leaf only, up to five keys are the writer's alone (lead ruling 2026-12-22).
  const writerOnly = leaf.filter((d) => !d.checked_by.includes('maths-engine'));
  assert.ok(writerOnly.length <= 5, `${writerOnly.map((d) => d.id)} are keyed by the writer alone`);
  for (const d of writerOnly) {
    assert.equal(d.type, 'multiple_choice', d.id);
    assert.equal(d.options.length, 4, d.id);
    assert.equal(
      new Set(d.options.map((o) => o.trim().toLowerCase())).size,
      4,
      `${d.id} has two equal options`,
    );
    assert.match(d.verification.checks[0].notes, /No engine check applies/, d.id);
  }
  // Five keys cannot all sit in different slots of four: every slot is used and none more than twice.
  const uses = [0, 1, 2, 3].map((s) => writerOnly.filter((d) => d.answer.option === s).length);
  assert.ok(
    uses.every((n) => n >= 1 && n <= 2),
    `the keys are not spread across the slots: ${uses}`,
  );
});

test('no N3 item repeats the numbers of an earlier probability or distribution item or another N3 item', () => {
  const numbers = (d) =>
    [...(d.prompt ?? '').matchAll(/(?<![\w.])\d+(?:[./]\d+)?(?![\w²])/g)]
      .map((m) => m[0])
      .filter((n) => n !== '3')
      .sort()
      .join(',');
  const earlier = content.items
    .map(({ data }) => data)
    .filter((d) => /^gcse-maths-h-p\d+-|^alevel-maths-(m[123]|n1|l[34])-/.test(d.id) && d.prompt);
  assert.ok(earlier.length >= 60, `only ${earlier.length} earlier items found`);
  const seen = new Map(earlier.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-n3' && d.type === 'numeric');
  assert.ok(leaf.length >= 7, `only ${leaf.length} items`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test("the owner's review edits to the N3 items are kept", () => {
  const kept = {
    'alevel-maths-n3-0103': {
      prompt:
        'Each call to a helpline is a complaint with probability 0.2, independently of the other calls. The number of complaints in a day is modelled by a binomial distribution B(n, p), and the expected number of complaints is 14. How many calls does the helpline receive in the day?',
      hint: 'The expected number of complaints is n × p. You know p and the expected number.',
      explanation:
        'The expected number of complaints is n × p, so n × 0.2 = 14 and n = 14/0.2 = 70 calls.',
    },
    'alevel-maths-n3-0104': {
      explanation:
        'Lowest value = mean - 3 × standard deviation = 4 - 7.5 = -3.5 minutes. A waiting time cannot be negative, yet the model gives a probability of about 5.48% to a negative waiting time. A Normal model can still be useful for a quantity with a limit when the probability beyond the limit is negligible, but 5.48% is not negligible, so a Normal model is not appropriate here.',
    },
    'alevel-maths-n3-0105': {
      explanation:
        'Upper boundary = mean + 3 × standard deviation = 17 + 6 = 23 marks. Nobody can score 23, as the test is out of 20, yet the model gives a probability of about 6.68% to a mark above 20: the marks are bunched up against the top of the scale, and a Normal model is not appropriate.',
    },
    'alevel-maths-n3-0106': {
      explanation:
        '0 cm is 6 cm below the mean, and 6 ÷ 4 = 1.5 standard deviations. That is well inside the 3 standard deviations where a Normal model puts almost all of its values, so the model gives a probability of about 6.68% to a negative height: it is not appropriate.',
    },
    'alevel-maths-n3-0110': {
      option2:
        'A binomial model, because there is a fixed number of trials that can be treated as approximately independent, each with approximately the same probability of selecting a defective component.',
      explanation:
        'X counts defective components among 20 sampled. The components are taken without replacement, so the trials are not exactly independent; but the batch is very large, so they can be treated as approximately independent, each with approximately the same probability, 0.03, of a defective component. That makes a binomial model, B(20, 0.03), appropriate. A count is not continuous, and it is not centred on 10 (the expected number of defective components is about 0.6), so the Normal options are wrong.',
    },
    'alevel-maths-n3-0112': {
      prompt:
        'A quiz has 10 questions, each with 4 possible answers, and a student guesses every answer independently. The number of correct answers is modelled by a binomial distribution B(n, p). Find the expected number of correct answers.',
      hint: 'Read n and p off the context first: the number of questions, and the chance that one guess is right. The expected number is n × p.',
      explanation:
        'There are n = 10 trials, and each guess is right with probability p = 1/4. The expected number of correct answers is n × p = 10 × 1/4 = 2.5. This is a long-run average, not a number of answers the student could get in one quiz: the most likely number of correct answers is 2.',
    },
  };
  for (const [id, fields] of Object.entries(kept)) {
    const d = items.find((x) => x.id === id);
    for (const [field, text] of Object.entries(fields)) {
      const actual = field === 'option2' ? d.options[2] : d[field];
      assert.equal(actual, text, `${id} ${field} is not the owner's text`);
    }
  }
  // The owner chose "expected number" for these two items (2026-12-22); it is n × p, as before.
  assert.equal(items.find((x) => x.id === 'alevel-maths-n3-0110').answer.option, 2);
});

test('the language of hypothesis testing (O1) has items that state the level and the tails, with at most three writer-only keys', () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-o1');
  assert.ok(leaf.length >= 12, `O1 has only ${leaf.length} items`);
  // The DfE statement goes on ", p-value"; the p is set in italics in the DfE file and the quote
  // checker only near-matches it, so the citation stops at "acceptance region".
  const binomial =
    'Understand and apply the language of statistical hypothesis testing, developed through a binomial model: null hypothesis, alternative hypothesis, significance level, test statistic, 1-tail test, 2-tail test, critical value, critical region, acceptance region';
  const correlation =
    'extend to correlation coefficients as measures of how close data points lie to a straight line and be able to interpret a given correlation coefficient using a given p-value or critical value (calculation of correlation coefficients is excluded)';
  for (const d of leaf) {
    assert.equal(d.citations.length, 1, d.id);
    const onCorrelation = /correlation/.test(d.prompt);
    assert.equal(
      d.citations[0].quote,
      onCorrelation ? correlation : binomial,
      `${d.id} cites the wrong statement`,
    );
    // Every question says the significance level and whether the test is 1-tail or 2-tail.
    assert.match(
      d.prompt,
      /\d+(\.\d+)?% (significance )?level/,
      `${d.id} does not state the significance level`,
    );
    // "one-tailed" and "two-tailed" are the owner's wording on some items (2026-12-22).
    assert.match(
      d.prompt,
      /1-tail|2-tail|one-tailed|two-tailed/,
      `${d.id} does not say how many tails`,
    );
    const text = [d.prompt, ...(d.options ?? []), d.hint, d.explanation].join(' ');
    // The Normal test waits on an engine check (O3); a correlation coefficient is given, never calculated.
    assert.doesNotMatch(
      text,
      /Normal|diagram|table|scatter|Σxy|S_xy|[Cc]alculate the (product moment )?correlation/,
      `${d.id} is out of this leaf's plan`,
    );
    if (onCorrelation)
      assert.match(
        d.prompt,
        /correlation coefficient (is|of) -?0\.\d+/,
        `${d.id} does not give the coefficient`,
      );
    // An exact binomial probability keeps n small unless p is one half.
    const model = d.prompt.match(/B\((\d+), ([\d./]+)\)/);
    if (model)
      assert.ok(
        model[2] === '1/2' ? Number(model[1]) <= 12 : Number(model[1]) <= 6,
        `${d.id} has n = ${model[1]}`,
      );
    if (d.type === 'numeric') {
      assert.ok(d.checked_by.includes('maths-engine'), `${d.id} is not engine-checked`);
      assert.ok(d.verify?.expression, `${d.id} has nothing for the engine to evaluate`);
      assert.equal(d.answer.significant_figures, undefined, `${d.id} is rounded`);
      if (d.answer.form === 'simplest_fraction')
        assert.match(d.prompt, /fraction in its simplest form/, d.id);
      else
        assert.match(
          d.prompt,
          /as an? (exact )?decimal/,
          `${d.id} does not say how to give its answer`,
        );
    } else {
      // A conclusion is evidence, never proof.
      assert.doesNotMatch(
        d.options[d.answer.option],
        /\bprove[sd]?\b|\bproof\b|certain/,
        `${d.id} keys a claim of proof`,
      );
    }
  }
  assert.equal(leaf.filter((d) => d.type === 'numeric').length, 9, 'nine numeric items');
  assert.ok(
    leaf.filter((d) => /correlation/.test(d.prompt)).length >= 3,
    'three correlation items',
  );
  // Which hypotheses fit a claim, and what a result allows us to say, are judgements in words that
  // the engine cannot prove. Those keys are the writer's alone, and there are at most three.
  const writerOnly = leaf.filter((d) => !d.checked_by.includes('maths-engine'));
  assert.ok(writerOnly.length <= 3, `${writerOnly.map((d) => d.id)} are keyed by the writer alone`);
  for (const d of writerOnly) {
    assert.equal(d.type, 'multiple_choice', d.id);
    assert.equal(d.options.length, 4, d.id);
    assert.equal(
      new Set(d.options.map((o) => o.trim().toLowerCase())).size,
      4,
      `${d.id} has two equal options`,
    );
    assert.match(d.verification.checks[0].notes, /No engine check applies/, d.id);
  }
  const slots = writerOnly.map((d) => d.answer.option);
  assert.equal(new Set(slots).size, slots.length, `the keys share a slot: ${slots}`);
});

test('no O1 item repeats the numbers of an earlier probability or distribution item or another O1 item', () => {
  const numbers = (d) =>
    [...(d.prompt ?? '').matchAll(/(?<![\w.])\d+(?:[./]\d+)?(?![\w²-])/g)]
      .map((m) => m[0])
      .sort()
      .join(',');
  const earlier = content.items
    .map(({ data }) => data)
    .filter((d) => /^gcse-maths-h-p\d+-|^alevel-maths-(m[123]|n[13])-/.test(d.id) && d.prompt);
  assert.ok(earlier.length >= 60, `only ${earlier.length} earlier items found`);
  const seen = new Map(earlier.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-o1' && d.type === 'numeric');
  assert.ok(leaf.length >= 9, `only ${leaf.length} items`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test("the owner's review edits of 2026-12-22 to the O1 items are kept", () => {
  // Each text is the owner's, character for character.
  const kept = {
    'alevel-maths-o1-0101': {
      prompt:
        'A two-tailed test is carried out at the 5% significance level, with the significance level divided equally between the two tails. Find the significance level that applies to each tail of the test. Give your answer as a decimal.',
      hint: 'The question says the significance level is divided equally between the two tails.',
      explanation:
        '5% is 0.05. It is divided equally between the two tails, so each tail has 0.05/2 = 0.025 (2.5%).',
    },
    'alevel-maths-o1-0108': {
      prompt:
        'A 1-tail test at the 5% significance level tests H0: p = 1/2 against H1: p > 1/2. Under H0 the test statistic is X ~ B(8, 1/2), and the critical region is X ≥ 7. Find the probability, under H0, that X falls in the acceptance region (also called the non-rejection region). Give your answer as a fraction in its simplest form.',
      hint: 'The acceptance region (or non-rejection region) is every value that is not in the critical region. Find the probability of the critical region first.',
      explanation:
        'The critical region is X = 7 or X = 8, with probability (8 + 1)/256 = 9/256 under H0. The acceptance region is X ≤ 6, so its probability is 1 - 9/256 = 247/256. A value in this region means H0 is not rejected; it does not show that H0 is true.',
    },
  };
  for (const [id, fields] of Object.entries(kept)) {
    const d = items.find((x) => x.id === id);
    assert.ok(d, id);
    for (const [field, text] of Object.entries(fields))
      assert.equal(d[field], text, `${id} ${field}`);
  }
});

test('hypothesis tests for a binomial proportion (O2) has whole tests in context, with at most three writer-only keys', () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-o2');
  assert.ok(leaf.length >= 12, `O2 has only ${leaf.length} items`);
  const conduct =
    'Conduct a statistical hypothesis test for the proportion in the binomial distribution and interpret the results in context';
  const inference =
    'Understand that a sample is being used to make an inference about the population and appreciate that the significance level is the probability of incorrectly rejecting the null hypothesis';
  const cited = new Set();
  for (const d of leaf) {
    assert.equal(d.citations.length, 1, d.id);
    assert.ok(
      [conduct, inference].includes(d.citations[0].quote),
      `${d.id} cites something that is not an O2 statement`,
    );
    cited.add(d.citations[0].quote);
    // Every question says the significance level and whether the test is 1-tail or 2-tail.
    assert.match(
      d.prompt,
      /\d+(\.\d+)?% (significance )?level/,
      `${d.id} does not state the significance level`,
    );
    // "one-tailed" is the owner's wording on one item (2026-12-22).
    assert.match(
      d.prompt,
      /1-tail|2-tail|one-tailed|two-tailed/,
      `${d.id} does not say how many tails`,
    );
    const text = [d.prompt, ...(d.options ?? []), d.hint, d.explanation].join(' ');
    assert.doesNotMatch(
      text,
      /Normal|diagram|table|large data set/,
      `${d.id} is out of this leaf's plan`,
    );
    // A conclusion is evidence about the population: never proof, and never "accept H0 as true".
    assert.doesNotMatch(
      d.explanation,
      /\bproves\b|accept H0|H0 is true\b(?! \w)/,
      `${d.id} overclaims in its explanation`,
    );
    if (d.type === 'numeric') {
      assert.ok(d.checked_by.includes('maths-engine'), `${d.id} is not engine-checked`);
      assert.ok(d.verify?.expression, `${d.id} has nothing for the engine to evaluate`);
      assert.equal(d.answer.significant_figures, undefined, `${d.id} is rounded`);
      // The hypotheses are stated, with p defined, and the model has a small n or p = 1/2.
      assert.match(
        d.prompt,
        /H0: p = [\d./]+ (is tested )?against H1: p (>|<|≠) [\d./]+/,
        `${d.id} does not state its hypotheses`,
      );
      assert.match(d.prompt, /where p is the probability/, `${d.id} does not define p`);
      const model = d.prompt.match(/B\((\d+), ([\d./]+)\)/);
      assert.ok(model, `${d.id} does not give the distribution under H0`);
      assert.ok(
        model[2] === '1/2' ? Number(model[1]) <= 12 : Number(model[1]) <= 6,
        `${d.id} has n = ${model[1]}`,
      );
      // A 2-tail p-value is one tail's probability, compared with half the significance level.
      if (/2-tail/.test(d.prompt) && /p-value|compared/.test(d.prompt)) {
        assert.match(
          d.prompt,
          /half the significance level/,
          `${d.id} does not say how a 2-tail result is compared`,
        );
      }
      if (d.answer.form === 'simplest_fraction')
        assert.match(d.prompt, /fraction in its simplest form/, d.id);
      else
        assert.match(
          d.prompt,
          /as an? (exact )?decimal/,
          `${d.id} does not say how to give its answer`,
        );
    } else {
      assert.doesNotMatch(
        d.options[d.answer.option],
        /\bprove[sd]?\b|\bproof\b|certain|accept/,
        `${d.id} keys an overclaim`,
      );
    }
  }
  assert.equal(cited.size, 2, 'both O2 statements are cited');
  assert.equal(leaf.filter((d) => d.type === 'numeric').length, 9, 'nine numeric items');
  // What a result allows us to say is a judgement in words that the engine cannot prove. Those
  // keys are the writer's alone, and there are at most three.
  const writerOnly = leaf.filter((d) => !d.checked_by.includes('maths-engine'));
  assert.ok(writerOnly.length <= 3, `${writerOnly.map((d) => d.id)} are keyed by the writer alone`);
  for (const d of writerOnly) {
    assert.equal(d.type, 'multiple_choice', d.id);
    assert.equal(d.options.length, 4, d.id);
    assert.equal(
      new Set(d.options.map((o) => o.trim().toLowerCase())).size,
      4,
      `${d.id} has two equal options`,
    );
    assert.match(d.verification.checks[0].notes, /No engine check applies/, d.id);
  }
  const slots = writerOnly.map((d) => d.answer.option);
  assert.equal(new Set(slots).size, slots.length, `the keys share a slot: ${slots}`);
});

test('no O2 item repeats the numbers of an earlier probability, distribution or testing item or another O2 item', () => {
  const numbers = (d) =>
    [...(d.prompt ?? '').matchAll(/(?<![\w.])\d+(?:[./]\d+)?(?![\w²-])/g)]
      .map((m) => m[0])
      .sort()
      .join(',');
  const earlier = content.items
    .map(({ data }) => data)
    .filter((d) => /^gcse-maths-h-p\d+-|^alevel-maths-(m[123]|n[13]|o1)-/.test(d.id) && d.prompt);
  assert.ok(earlier.length >= 60, `only ${earlier.length} earlier items found`);
  const seen = new Map(earlier.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-o2' && d.type === 'numeric');
  assert.ok(leaf.length >= 9, `only ${leaf.length} items`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test("the owner's review edits of 2026-12-22 to the O2 items are kept", () => {
  // Each text is the owner's, character for character.
  const kept = {
    'alevel-maths-o2-0107': {
      explanation:
        'The test incorrectly rejects H0 when H0 is correct and yet X = 0. Under H0, P(X = 0) = (1/2)⁸ = 1/256, about 0.004. So the actual significance level of this test is far below the 5% allowed. The critical region could be extended to include X = 1 while remaining within the 5% significance level.',
    },
    'alevel-maths-o2-0109': {
      prompt:
        'A researcher plans to carry out a one-tailed test at the 5% significance level. The test is of H0: p = 0.1 against H1: p > 0.1, where p is the probability that a component is faulty. A random sample of 4 components is tested, so under H0 the number faulty is X ~ B(4, 0.1). The researcher proposes rejecting H0 if X ≥ 2. Find the probability that this test incorrectly rejects H0. Give your answer as a decimal.',
    },
  };
  for (const [id, fields] of Object.entries(kept)) {
    const d = items.find((x) => x.id === id);
    assert.ok(d, id);
    for (const [field, text] of Object.entries(fields))
      assert.equal(d[field], text, `${id} ${field}`);
  }
});

test('quantities and units (P1) has items in S.I. units only, each naming the unit it wants, with at most three writer-only keys', () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-p1');
  assert.ok(leaf.length >= 12, `P1 has only ${leaf.length} items`);
  const fundamental =
    'Understand and use fundamental quantities and units in the S.I. system: length, time, mass';
  const derived =
    'Understand and use derived quantities and units: velocity, acceleration, force, weight';
  const cited = new Set();
  // The unit a number question asks for, as the question words it.
  const asked = {
    m: /in metres/,
    s: /in seconds/,
    kg: /in kilograms/,
    N: /in newtons/,
    'm/s': /in m\/s(?!²)/,
    'm/s²': /in m\/s²/,
  };
  for (const d of leaf) {
    assert.equal(d.citations.length, 1, d.id);
    assert.ok(
      [fundamental, derived].includes(d.citations[0].quote),
      `${d.id} cites something that is not a P1 statement`,
    );
    cited.add(d.citations[0].quote);
    const text = [d.prompt, ...(d.options ?? []), d.hint, d.explanation].join(' ');
    // Metric units only, and no moment: the DfE statement that names it is not an exact match.
    assert.doesNotMatch(
      text,
      /\b(miles?|feet|foot|inch(es)?|yards?|pounds?|ounces?|mph|moments?|diagram)\b/i,
      `${d.id} is out of this leaf's plan`,
    );
    if (d.type !== 'numeric') continue;
    assert.ok(d.checked_by.includes('maths-engine'), `${d.id} is not engine-checked`);
    assert.ok(d.verify?.expression, `${d.id} has nothing for the engine to evaluate`);
    assert.ok(asked[d.answer.unit], `${d.id} answers in ${d.answer.unit}, not an S.I. unit of P1`);
    assert.match(d.prompt, asked[d.answer.unit], `${d.id} does not name the unit it wants`);
    // A weight needs g, and the question gives it.
    if (/weight/i.test(d.prompt)) {
      assert.match(d.prompt, /Take g = 9\.8 m\/s²\./, `${d.id} does not state g`);
      assert.equal(d.answer.significant_figures, 2, d.id);
    }
    if (d.answer.significant_figures !== undefined)
      assert.match(
        d.prompt,
        new RegExp(`correct to ${d.answer.significant_figures} significant figures`),
        d.id,
      );
  }
  assert.equal(cited.size, 2, 'both P1 statements are cited');
  assert.equal(leaf.filter((d) => d.type === 'numeric').length, 9);
  const writerOnly = leaf.filter((d) => !d.checked_by.includes('maths-engine'));
  assert.ok(writerOnly.length <= 3, `${writerOnly.length} writer-only keys`);
  for (const d of writerOnly) {
    assert.equal(d.type, 'multiple_choice', d.id);
    assert.equal(d.options.length, 4, d.id);
    assert.equal(
      new Set(d.options.map((o) => o.trim().toLowerCase())).size,
      4,
      `${d.id} repeats an option`,
    );
  }
  const slots = writerOnly.map((d) => d.answer.option);
  assert.equal(new Set(slots).size, slots.length, `the keys share a slot: ${slots}`);
});

test('no P1 item repeats the numbers of another A-Level Mechanics item or another P1 item', () => {
  const numbers = (d) =>
    [...(d.prompt ?? '').matchAll(/(?<![\w.])\d+(?:[./]\d+)?(?![\w²])/g)]
      .map((m) => m[0])
      .sort()
      .join(',');
  const earlier = items.filter((d) => /^alevel-maths-[qrs]\d-/.test(d.id) && d.prompt);
  assert.ok(earlier.length >= 130, `only ${earlier.length} earlier Mechanics items found`);
  const seen = new Map(earlier.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-p1' && d.type === 'numeric');
  assert.ok(leaf.length >= 9, `only ${leaf.length} items`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test("the owner's review edits of 2026-12-22 to the P1 items are kept", () => {
  // Each text is the owner's, character for character.
  const kept = {
    'alevel-maths-p1-0109': {
      explanation:
        '0.588 kN = 588 N. Mass = weight ÷ g = 588 ÷ 9.8 = 60 kg, which is 6.0 × 10¹ kg to 2 significant figures.',
    },
  };
  for (const [id, fields] of Object.entries(kept)) {
    const d = items.find((x) => x.id === id);
    assert.ok(d, id);
    for (const [field, text] of Object.entries(fields))
      assert.equal(d[field], text, `${id} ${field}`);
  }
});

test('the P1 items write "SI" everywhere except the citations, which keep the government\'s "S.I."', () => {
  // The owner's wording of 2026-12-22.
  const leaf = items.filter((d) => d.topic === 'alevel-maths-p1');
  assert.ok(leaf.length >= 12);
  let written = 0;
  for (const d of leaf) {
    const { citations, ...rest } = d;
    const text = JSON.stringify(rest);
    assert.doesNotMatch(text, /S\.I\./, `${d.id} writes "S.I." outside its citation`);
    written += (text.match(/\bSI\b/g) ?? []).length;
    if (/fundamental/.test(citations[0].quote)) assert.match(citations[0].quote, /S\.I\. system/);
  }
  assert.ok(written >= 29, `only ${written} uses of "SI"`);
});

// R2 has a second file: forces that need resolving (smooth inclined planes and forces at an angle),
// items r2-0113 onwards. The first twelve items keep their own rules above.
const resolving = (d) => d.topic === 'alevel-maths-r2' && Number(d.id.slice(-4)) > 112;

test('resolving forces (R2, second file) has smooth-surface items that state the angle, the forces, g and a direction', () => {
  const leaf = items.filter(resolving);
  assert.ok(leaf.length >= 12, `R2 has only ${leaf.length} resolving items`);
  const used = new Set();
  for (const d of leaf) {
    assert.ok(d.checked_by.includes('maths-engine'), `${d.id} is not engine-checked`);
    assert.equal(d.type, 'numeric', `${d.id} is not a number`);
    assert.match(
      d.verify?.expression ?? '',
      /(sin|cos)\(\d+\*pi\/180\)/,
      `${d.id} resolves nothing`,
    );
    assert.ok(['N', 'm/s²', 'm/s', 'm'].includes(d.answer.unit), `${d.id} has no unit`);
    assert.equal(d.citations.length, 1, d.id);
    assert.equal(
      d.citations[0].quote,
      'extend to situations where forces need to be resolved (restricted to 2 dimensions)',
      d.id,
    );
    assert.match(d.prompt, /\bsmooth\b/, `${d.id} does not say the surface is smooth`);
    assert.match(d.prompt, /\d+° (to|above|below) the horizontal/, `${d.id} has no angle`);
    assert.match(d.prompt, /[Tt]he only forces/, `${d.id} does not list its forces`);
    const text = [d.prompt, d.hint, d.explanation].join(' ');
    assert.doesNotMatch(text, /\brough\b|friction|diagram/i, `${d.id} is out of this leaf's plan`);
    // g is given at most once, and it sets the figures asked for: 9.8 supports 2, 9.81 supports 3.
    // A question that needs no g (a weight given in newtons, or a horizontal equation) asks for 3.
    const given = [...d.prompt.matchAll(/g = (9\.81?) m\/s²/g)].map((m) => m[1]);
    assert.ok(given.length <= 1, `${d.id} states g ${given.length} times`);
    if (/9\.8/.test(d.verify.expression)) assert.equal(given.length, 1, `${d.id} does not state g`);
    const figures = given[0] === '9.8' ? 2 : 3;
    used.add(given[0] ?? 'none');
    assert.equal(d.answer.significant_figures, figures, d.id);
    assert.match(d.prompt, new RegExp(`correct to ${figures} significant figures`), d.id);
    // Every answer is a magnitude or along a named direction, never a bare signed value.
    assert.ok(Number(d.answer.value) > 0, `${d.id} has a signed answer`);
    assert.match(
      d.prompt,
      /magnitude of|down the plane|up the plane|speed of/,
      `${d.id} names no direction`,
    );
  }
  assert.deepEqual([...used].sort(), ['9.8', '9.81', 'none']);
  const numbers = (d) =>
    [...d.prompt.matchAll(/(?<![\w.])\d+(?:\.\d+)?(?![\w²])/g)]
      .map((m) => m[0])
      .sort()
      .join(',');
  const earlier = items.filter(
    (d) => /^alevel-maths-r[2-6]-/.test(d.id) && !resolving(d) && d.prompt,
  );
  assert.ok(earlier.length >= 60, `only ${earlier.length} earlier forces items found`);
  const seen = new Map(earlier.map((d) => [numbers(d), d.id]));
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test("the owner's review edits of 2026-12-22 to the R2 resolving items are kept", () => {
  // Each text is the owner's, character for character.
  const kept = {
    'alevel-maths-r2-0123': {
      hint: 'Resolve vertically. The upward component of the tension, T sin θ, helps to support the sledge, so the normal reaction is less than the weight. Keep full calculator accuracy until the final step, because the answer is close to a rounding boundary.',
      explanation:
        'Vertically the forces balance: R + 45 sin 33° = mg, so R = 10 × 9.8 - 45 × 0.5446... = 98 - 24.50... = 73.49... N, which is 73 N to 2 significant figures. Keep full calculator accuracy until the end: rounding to 73.5 first would wrongly give 74 N.',
    },
  };
  for (const [id, fields] of Object.entries(kept)) {
    const d = items.find((x) => x.id === id);
    assert.ok(d, id);
    for (const [field, text] of Object.entries(fields))
      assert.equal(d[field], text, `${id} ${field}`);
  }
});

test('modelling with probability (M3) has items that name each model and its assumption, with at most three writer-only keys', () => {
  const leaf = items.filter((d) => d.topic === 'alevel-maths-m3');
  assert.ok(leaf.length >= 12, `M3 has only ${leaf.length} items`);
  const statement =
    'Modelling with probability, including critiquing assumptions made and the likely effect of more realistic assumptions';
  for (const d of leaf) {
    assert.deepEqual(
      d.citations.map((c) => c.quote),
      [statement],
      d.id,
    );
    // Every question is about a stated model and says what the model assumes.
    assert.match(d.prompt, /\bmodels?\b/i, `${d.id} names no model`);
    assert.match(
      d.prompt,
      /assum|independent|equally likely|without replac/,
      `${d.id} does not say what is assumed`,
    );
    const text = [d.prompt, ...(d.options ?? []), d.hint, d.explanation].join(' ');
    // A predicted count is n × p in plain words; the mean of a random variable is not in this course.
    assert.doesNotMatch(
      text,
      /expected value|expectation|\bmean\b|diagram|table/i,
      `${d.id} is out of this leaf's plan`,
    );
    if (d.type === 'numeric') {
      assert.ok(d.checked_by.includes('maths-engine'), `${d.id} is not engine-checked`);
      assert.ok(d.verify?.expression, `${d.id} has nothing for the engine to evaluate`);
      assert.equal(d.answer.significant_figures, undefined, `${d.id} is rounded`);
      // The form of the answer is stated: a decimal, a fraction in its simplest form, or a count.
      // A count may be asked for as an "expected number" (the owner's wording, 2026-12-22).
      if (d.answer.form === 'simplest_fraction')
        assert.match(d.prompt, /fraction in its simplest form/, d.id);
      else if (/as a decimal/.test(d.prompt)) assert.match(d.answer.value, /^0\.\d+$/, d.id);
      else {
        assert.match(
          d.prompt,
          /how many|Find the number|expected number/i,
          `${d.id} does not say how to give its answer`,
        );
        assert.match(d.answer.value, /^\d+$/, d.id);
      }
    }
  }
  assert.equal(leaf.filter((d) => d.type === 'numeric').length, 9, 'nine numeric items');
  const effect = leaf.filter((d) => /effect/.test(d.learning_point)).length;
  assert.ok(effect >= 3, `only ${effect} items put a number on the effect of a changed assumption`);
  // Which assumption is unrealistic, and which way a change moves a probability, are judgements in
  // words that the engine cannot prove. Those keys are the writer's alone, and there are at most three.
  const writerOnly = leaf.filter((d) => !d.checked_by.includes('maths-engine'));
  assert.ok(writerOnly.length <= 3, `${writerOnly.map((d) => d.id)} are keyed by the writer alone`);
  for (const d of writerOnly) {
    assert.equal(d.type, 'multiple_choice', d.id);
    assert.equal(d.options.length, 4, d.id);
    assert.equal(
      new Set(d.options.map((o) => o.trim().toLowerCase())).size,
      4,
      `${d.id} has two equal options`,
    );
    assert.match(d.verification.checks[0].notes, /No engine check applies/, d.id);
  }
  const slots = writerOnly.map((d) => d.answer.option);
  assert.equal(new Set(slots).size, slots.length, `the keys share a slot: ${slots}`);
});

test('no M3 item repeats the numbers of a GCSE Maths probability item, an M1 or M2 item or another M3 item', () => {
  const numbers = (d) =>
    [...(d.prompt ?? '').matchAll(/(?<![\w.])\d+(?:[./]\d+)?(?![\w²])/g)]
      .map((m) => m[0])
      .sort()
      .join(',');
  const earlier = content.items
    .map(({ data }) => data)
    .filter((d) => /^gcse-maths-h-p\d+-|^alevel-maths-m[12]-/.test(d.id) && d.prompt);
  assert.ok(earlier.length >= 60, `only ${earlier.length} earlier probability items found`);
  const seen = new Map(earlier.map((d) => [numbers(d), d.id]));
  const leaf = items.filter((d) => d.topic === 'alevel-maths-m3' && d.type === 'numeric');
  assert.ok(leaf.length >= 9, `only ${leaf.length} items`);
  for (const d of leaf) {
    const key = numbers(d);
    assert.ok(!seen.has(key), `${d.id} uses the same numbers (${key}) as ${seen.get(key)}`);
    seen.set(key, d.id);
  }
});

test("the owner's review edits of 2026-12-22 to the M3 items are kept", () => {
  // Each text is the owner's, character for character.
  const kept = {
    'alevel-maths-m3-0101': {
      prompt:
        'A gardener plants 200 seeds. A model assumes that each seed germinates with probability 0.85, independently of the others. Find the expected number of seeds that germinate, according to the model.',
      hint: 'The model gives every seed the same probability, so the expected number is that fraction of the seeds.',
      explanation:
        'The expected number is n × p = 200 × 0.85 = 170 seeds. This is the expected number, not a certainty: the actual number will vary.',
    },
    'alevel-maths-m3-0107': {
      explanation:
        'Model A: P(two faults) = 0.2 × 0.2 = 0.04. Model B: P(two faults) = 0.2 × 0.35 = 0.07. The difference is 0.07 - 0.04 = 0.03, so Model B makes two faults more likely.',
    },
    'alevel-maths-m3-0109': {
      prompt:
        'A courier delivers 400 parcels in a year. Model A assumes each parcel is late with probability 0.05. Model B assumes the 150 parcels delivered in winter are each late with probability 0.08 and the other 250 are each late with probability 0.04. How much greater is the expected number of late parcels under model B than under model A?',
      hint: 'Find the expected number of late parcels under each model (number of parcels × probability), then compare.',
      explanation:
        'Under model A the expected number of late parcels is 400 × 0.05 = 20. Under model B it is 150 × 0.08 + 250 × 0.04 = 12 + 10 = 22. The expected number under model B is 22 - 20 = 2 more.',
    },
    'alevel-maths-m3-0111': {
      explanation:
        'Once the first card is revealed, the probability that the second card is an ace is 3/51 if the first was an ace, or 4/51 otherwise. The outcomes are therefore dependent. Letting the probability change after each card matches what really happens. An outcome having two possibilities does not make them equally likely, the order of dealing changes nothing, and no card is certain to be an ace.',
    },
  };
  for (const [id, fields] of Object.entries(kept)) {
    const d = items.find((x) => x.id === id);
    assert.ok(d, id);
    for (const [field, text] of Object.entries(fields))
      assert.equal(d[field], text, `${id} ${field}`);
  }
});

test("the owner's wording of the M3 expected-number fact is kept", () => {
  // The owner's text of 2026-12-22, character for character, on both items that carry the fact.
  const statement =
    'If each of n trials succeeds with probability p, the expected number of successes is n × p.';
  const ask = 'What is the expected number of successes in n trials with success probability p?';
  for (const id of ['alevel-maths-m3-0101', 'alevel-maths-m3-0109']) {
    const d = items.find((x) => x.id === id);
    const fact = d.facts.find((x) => /n × p/.test(x.statement));
    assert.ok(fact, `${id} has no n × p fact`);
    assert.equal(fact.statement, statement, id);
    assert.equal(fact.ask, ask, id);
  }
  const leaf = items.filter((d) => d.topic === 'alevel-maths-m3');
  assert.doesNotMatch(JSON.stringify(leaf.map((d) => d.facts)), /predicts about/);
});
