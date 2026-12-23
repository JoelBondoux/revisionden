// Checks the real GCSE science topic trees (S8). Lead ruling 2026-12-08 (decision 0014): the trees
// are built from the DfE subject content only (Open Government Licence). No AQA document is read,
// quoted or cited; the board's own section numbers stay empty until a person supplies them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './validate.mjs';

const CONTENT = join(dirname(fileURLToPath(import.meta.url)), '../../content');
const content = await loadContent(CONTENT);

const DFE_SINGLE =
  'https://assets.publishing.service.gov.uk/media/5cd2b951ed915d50c208b4d5/GCSE_single_science_updated_May_2019.pdf';
const DFE_COMBINED =
  'https://assets.publishing.service.gov.uk/media/5cd2b8b4ed915d50b6c44ffa/Combined_science_GCSE_updated_May_2019.pdf';

// Counted from the DfE single-science document: one leaf per bullet under "GCSE <subject>
// specifications should require students to". higher = wholly underlined bullets; split = partly
// underlined bullets; separate = bullets that are not in the DfE combined-science document;
// combinedOnly = leaves for a bullet that is only in the DfE combined-science document.
const SCIENCES = [
  {
    subject: 'gcse-physics',
    name: 'Physics',
    spec_code: '8463',
    tree: 'gcse-physics-aqa',
    letter: 'P',
    topics: 10,
    leaves: 123,
    higher: 23,
    // Partly underlined bullets: a learning point for both tiers and a Higher one.
    partHigher: ['gcse-physics-1-2-4', 'gcse-physics-3-3-3'],
    separate: 36,
    // 3.3.3: Combined has only the first half; the Higher half is separate-only.
    separatePoints: ['gcse-physics-3-3-3-lp-higher'],
    combinedOnly: [],
  },
  {
    subject: 'gcse-chemistry',
    name: 'Chemistry',
    spec_code: '8462',
    tree: 'gcse-chemistry-aqa',
    letter: 'C',
    topics: 9,
    leaves: 161,
    // 19 wholly underlined, and 4 underlined but for a superscript or a maths reference
    // (7.4.1, 7.5.1, 7.7.2, 7.7.5).
    higher: 23,
    partHigher: ['gcse-chemistry-3-1-3', 'gcse-chemistry-3-1-4', 'gcse-chemistry-5-3-3'],
    separate: 43,
    // 2.5.4: Combined stops at atoms; nanoparticles are separate-only.
    separatePoints: ['gcse-chemistry-2-5-4-lp-separate'],
    combinedOnly: [],
  },
  {
    subject: 'gcse-biology',
    name: 'Biology',
    spec_code: '8461',
    tree: 'gcse-biology-aqa',
    letter: 'B',
    topics: 7,
    // 143 bullets of the single-science document, and one that is only in the combined one.
    leaves: 144,
    higher: 21,
    partHigher: ['gcse-biology-4-3-2'],
    separate: 36,
    separatePoints: [],
    // 6.6.7: "understand and use percentiles" is under Ecosystems only in the combined document.
    combinedOnly: ['gcse-biology-6-6-7'],
  },
];

function leaves(nodes, depth = 1, found = []) {
  for (const node of nodes) {
    if (node.children) leaves(node.children, depth + 1, found);
    else found.push({ node, depth });
  }
  return found;
}

for (const s of SCIENCES) {
  const subject = content.subjects.find((x) => x.data.id === s.subject);
  const tree = content.topicTrees.find((t) => t.data.id === s.tree);
  const all = () => leaves(tree.data.topics);

  test(`GCSE ${s.name} is offered for AQA ${s.spec_code} at both tiers`, () => {
    assert.ok(subject, `content/subjects should hold ${s.subject}`);
    assert.deepEqual(subject.data, {
      id: s.subject,
      name: s.name,
      level: 'GCSE',
      boards: [{ board: 'aqa', spec_code: s.spec_code, tiers: ['foundation', 'higher'] }],
    });
  });

  test(`the ${s.name} tree is built from the DfE document, for both tiers, with provisional tier flags`, () => {
    assert.ok(tree, `content/topic-trees should hold ${s.tree}`);
    assert.equal(tree.data.subject, s.subject);
    assert.equal(tree.data.board, 'aqa');
    assert.equal(tree.data.tier, undefined, 'one tree serves both tiers');
    assert.equal(tree.data.tier_flags, 'provisional');
    assert.equal(tree.data.specification.url, DFE_SINGLE);
    assert.equal(tree.data.verification.status, 'draft');
  });

  test(`the ${s.name} tree has one leaf per DfE bullet, at most three levels deep`, () => {
    assert.equal(tree.data.topics.length, s.topics);
    assert.equal(all().length, s.leaves);
    for (const { node, depth } of all()) assert.ok(depth <= 3, `${node.id} is at depth ${depth}`);
  });

  test(`every ${s.name} leaf has its own DfE reference and no board section number`, () => {
    const refs = all().flatMap(({ node }) => node.spec_ref);
    assert.equal(new Set(refs).size, s.leaves);
    const shape = new RegExp(`^DfE-${s.letter}\\d+\\.\\d+\\.\\d+$`);
    for (const { node } of all()) {
      assert.equal(node.spec_ref.length, 1, node.id);
      assert.match(node.spec_ref[0], shape, node.id);
      assert.deepEqual(node.board_spec_ref, [], `${node.id}: board numbers stay empty`);
    }
  });

  test(`every ${s.name} leaf quotes the DfE document and cites nothing from AQA`, () => {
    for (const { node } of all()) {
      assert.equal(node.citations.length, 1, node.id);
      const [c] = node.citations;
      assert.equal(c.source_type, 'dfe_subject_content', node.id);
      assert.equal(c.publisher, 'Department for Education', node.id);
      // A Combined-only leaf quotes the combined-science document, the only one that has it.
      assert.equal(c.url, node.combined_only ? DFE_COMBINED : DFE_SINGLE, node.id);
      assert.ok(c.quote && c.quote.length > 10, `${node.id} needs its DfE quote`);
      assert.match(c.location, /\(pages? \d+/, node.id);
      assert.deepEqual(c.supports, ['topic'], node.id);
    }
    assert.doesNotMatch(JSON.stringify(tree.data.topics), /aqa\.org\.uk/i);
  });

  test(`${s.name} titles are our own wording, not the DfE bullet`, () => {
    for (const { node } of all()) {
      assert.ok(node.title.length <= 70, `${node.id}: "${node.title}" is too long for a title`);
      assert.notEqual(node.title.toLowerCase(), node.citations[0].quote.toLowerCase(), node.id);
    }
  });

  test(`${s.name} Higher-only, split and separate-only counts match the DfE documents`, () => {
    const nodes = all().map(({ node }) => node);
    assert.equal(nodes.filter((n) => n.higher_only).length, s.higher);
    const points = nodes.flatMap((n) => n.learning_points ?? []);
    const partHigher = nodes.filter((n) => n.learning_points?.some((p) => p.tier === 'higher'));
    assert.deepEqual(
      partHigher.map((n) => n.id),
      s.partHigher,
    );
    for (const n of nodes.filter((x) => x.learning_points)) {
      assert.equal(n.higher_only, undefined, `${n.id} is only partly Higher or partly separate`);
      assert.equal(n.learning_points.length, 2, n.id);
      assert.deepEqual(n.learning_points[0], { id: `${n.id}-lp-core` }, n.id);
    }
    assert.equal(nodes.filter((n) => n.separate_only).length, s.separate);
    assert.deepEqual(
      points.filter((p) => p.separate_only).map((p) => p.id),
      s.separatePoints,
    );
    assert.deepEqual(
      nodes.filter((n) => n.combined_only).map((n) => n.id),
      s.combinedOnly,
    );
    assert.equal(
      tree.data.combined_specification?.url,
      s.combinedOnly.length ? DFE_COMBINED : undefined,
      'only a tree with a Combined-only leaf names the combined document',
    );
  });
}

// Combined Science (S8; schema by S5, #712). The owner supplied the course by hand: AQA "Combined
// Science: Trilogy", code 8464. It has no tree of its own: its view is the three science trees
// without their separate-only leaves, plus the one Combined-only leaf.
test('Combined Science is a double award for AQA 8464 that draws on the three sciences', () => {
  const subject = content.subjects.find((x) => x.data.id === 'gcse-combined-science');
  assert.ok(subject, 'content/subjects should hold gcse-combined-science');
  assert.deepEqual(subject.data, {
    id: 'gcse-combined-science',
    name: 'Combined Science',
    level: 'GCSE',
    award: 'double',
    draws_on: ['gcse-biology', 'gcse-chemistry', 'gcse-physics'],
    boards: [{ board: 'aqa', spec_code: '8464', tiers: ['foundation', 'higher'] }],
  });
  assert.equal(
    content.topicTrees.some((t) => t.data.subject === 'gcse-combined-science'),
    false,
    'Combined Science has no tree of its own',
  );
});

test('the Combined view has 313 leaves: 312 shared with the separate sciences and one of its own', () => {
  const inCombined = { 'gcse-biology': 108, 'gcse-chemistry': 118, 'gcse-physics': 87 };
  let total = 0;
  for (const s of SCIENCES) {
    const tree = content.topicTrees.find((t) => t.data.id === s.tree);
    const kept = leaves(tree.data.topics).filter(({ node }) => !node.separate_only);
    assert.equal(kept.length, inCombined[s.subject], s.name);
    total += kept.length;
  }
  assert.equal(total, 313);
});

test('the separate view of each science never shows a Combined-only leaf, and no leaf is both', () => {
  for (const s of SCIENCES) {
    const tree = content.topicTrees.find((t) => t.data.id === s.tree);
    const all = leaves(tree.data.topics).map(({ node }) => node);
    assert.equal(
      all.filter((n) => n.combined_only && n.separate_only).length,
      0,
      `${s.name}: a leaf cannot be both Combined-only and separate-only`,
    );
    assert.equal(all.filter((n) => !n.combined_only).length, s.leaves - s.combinedOnly.length);
  }
});

// Physics equations (S8): DfE Appendix 1, "Equations in physics", as shared standard results on
// the quote route. List (a) is recalled (19 equations), list (b) is selected from a list (9).
// The owner signed off all 28 on 2026-12-08; the lead recorded it, so each is verified and
// carries exactly one human-approval check by the owner.
test('the physics standard results are the 28 DfE Appendix 1 equations, quoted and signed off by the owner', () => {
  const file = content.standardResults.find((r) => r.data.subject === 'gcse-physics');
  assert.ok(file, 'content/standard-results/gcse-physics.json should exist');
  const results = file.data.results.filter((r) => r.route === 'quote');
  assert.equal(results.length, 28);
  assert.equal(new Set(results.map((r) => r.id)).size, 28);
  assert.equal(file.data.results.length, 31, '28 equations and three definitions');
  const lists = { a: 0, b: 0 };
  for (const r of results) {
    assert.match(r.id, /^gcse-physics-result-[a-z0-9-]+$/);
    assert.equal(r.route, 'quote', r.id);
    assert.equal(r.verification.status, 'verified', r.id);
    const approvals = r.verification.checks.filter((c) => c.name === 'human-approval');
    // Chlorine has a second approval: the owner approved adding the symbol on 2026-12-11.
    assert.equal(approvals.length, r.id === 'gcse-chemistry-result-ar-chlorine' ? 2 : 1, r.id);
    for (const a of approvals) {
      assert.equal(a.tool, 'human:owner', r.id);
      assert.equal(a.result, 'pass', r.id);
    }
    assert.equal(r.citations.length, 1, r.id);
    const [c] = r.citations;
    assert.equal(c.url, DFE_SINGLE, r.id);
    assert.equal(c.source_type, 'dfe_subject_content', r.id);
    assert.deepEqual(c.supports, ['answer'], r.id);
    const list = c.location.match(
      /^Appendix 1, Equations in physics, list \((a|b)\) \(page (46|47)\)$/,
    );
    assert.ok(list, `${r.id}: location "${c.location}"`);
    assert.equal(list[2], list[1] === 'a' ? '46' : '47', r.id);
    lists[list[1]] += 1;
  }
  assert.deepEqual(lists, { a: 19, b: 9 });
});

// Deceleration (S8, lead ruling 2026-12-15). The DfE document names decelerations but does not
// define the term, so it is a definition for the owner's individual approval (decision 0008).
// The owner approved it as worded on 2026-12-15 and the lead recorded that approval.
test('the physics deceleration result is an owner-approved definition resting on the DfE line that names it', () => {
  const file = content.standardResults.find((r) => r.data.subject === 'gcse-physics');
  const r = file.data.results.find((x) => x.id === 'gcse-physics-result-deceleration');
  assert.equal(r.route, 'definition');
  assert.equal(r.needs_human_approval, true);
  assert.equal(r.verification.status, 'verified');
  const approval = r.verification.checks.find((c) => c.name === 'human-approval');
  assert.equal(approval?.result, 'pass');
  assert.equal(approval?.tool, 'human:owner');
  const quoteCheck = r.verification.checks.find((c) => c.name === 'quote-check');
  assert.equal(quoteCheck?.result, 'pass');
  assert.equal(r.citations.length, 1);
  const [c] = r.citations;
  assert.equal(c.url, DFE_SINGLE);
  assert.equal(c.source_type, 'dfe_subject_content');
  assert.deepEqual(c.supports, ['topic']);
  assert.match(c.quote, /large decelerations/);
  assert.match(r.statement, /deceleration of 4 m\/s²/);
});

// Chemistry calculations (S8, lead rulings 2026-12-08). The DfE document states no chemistry
// formulas, so each formula is a definition for the owner's individual approval; the one number
// the DfE does give (24 dm3) is a quote. Relative atomic masses are "taken as" values, rounded
// by us, citing CIAAW by page only; the Avogadro constant cites BIPM. Nothing from iupac.org.
// The owner signed off all 22 on 2026-12-08 and gave the chlorine wording; the lead recorded it.
test('the chemistry standard results: definitions, one DfE quote, and cited constants, signed off by the owner', () => {
  const file = content.standardResults.find((r) => r.data.subject === 'gcse-chemistry');
  assert.ok(file, 'content/standard-results/gcse-chemistry.json should exist');
  const results = file.data.results;
  const byRoute = (route) => results.filter((r) => r.route === route);
  assert.equal(results.length, 22);
  assert.equal(byRoute('quote').length, 1);
  assert.equal(byRoute('definition').length, 21);
  for (const r of results) {
    assert.match(r.id, /^gcse-chemistry-result-[a-z0-9-]+$/);
    assert.equal(r.verification.status, 'verified', r.id);
    const approvals = r.verification.checks.filter((c) => c.name === 'human-approval');
    // Chlorine has a second approval: the owner approved adding the symbol on 2026-12-11.
    assert.equal(approvals.length, r.id === 'gcse-chemistry-result-ar-chlorine' ? 2 : 1, r.id);
    for (const a of approvals) {
      assert.equal(a.tool, 'human:owner', r.id);
      assert.equal(a.result, 'pass', r.id);
    }
    assert.ok(r.citations?.length >= 1, `${r.id} cites its source`);
    assert.doesNotMatch(JSON.stringify(r.citations), /iupac\.org|aqa\.org\.uk/i, r.id);
    if (r.route === 'definition') assert.equal(r.needs_human_approval, true, r.id);
  }
  const [quoted] = byRoute('quote');
  assert.equal(quoted.id, 'gcse-chemistry-result-molar-gas-volume');
  assert.equal(quoted.citations[0].url, DFE_SINGLE);

  const masses = results.filter((r) => r.id.includes('-result-ar-'));
  assert.equal(masses.length, 12);
  for (const r of masses) {
    const [c] = r.citations;
    assert.equal(new URL(c.url).hostname, 'www.ciaaw.org', r.id);
    assert.equal(c.quote, undefined, `${r.id}: CIAAW is cited, never quoted`);
    assert.match(r.statement, /is taken as \d+(\.5)?[,.]/, r.id);
    // Chlorine carries the owner's own wording, which makes no rounding claim.
    if (r.id !== 'gcse-chemistry-result-ar-chlorine')
      assert.match(r.statement, /rounded by RevisionDen/, r.id);
  }
  const chlorine = results.find((r) => r.id === 'gcse-chemistry-result-ar-chlorine');
  assert.equal(
    chlorine.statement,
    'For GCSE calculations, the relative atomic mass of chlorine (Cl) is taken as 35.5.',
  );
  const avogadro = results.find((r) => r.id === 'gcse-chemistry-result-avogadro-constant');
  assert.equal(new URL(avogadro.citations[0].url).hostname, 'www.bipm.org');
  assert.match(avogadro.statement, /6\.02214076 × 10\^23/);
});

// Physics set 3 (S8): forces and Newton's laws. The DfE document names Newton's first and third
// laws but does not state them, so each is a definition (decision 0008) in the words the owner
// approved on 2026-12-23. Only the lead records that approval.
const NEWTON = {
  'gcse-physics-result-newton-first-law':
    'An object stays at rest, or keeps moving at a steady speed in a straight line, unless a resultant force acts on it.',
  'gcse-physics-result-newton-third-law':
    'When two objects interact, the forces they exert on each other are equal in size, opposite in direction and of the same type.',
};

test("Newton's first and third laws are definitions in the owner's approved words", () => {
  const { results } = content.standardResults.find((r) => r.data.subject === 'gcse-physics').data;
  assert.deepEqual(
    results.filter((r) => r.route !== 'quote').map((r) => r.id),
    ['gcse-physics-result-deceleration', ...Object.keys(NEWTON)],
  );
  for (const [id, statement] of Object.entries(NEWTON)) {
    const r = results.find((x) => x.id === id);
    assert.equal(r.statement, statement);
    assert.equal(r.route, 'definition', id);
    assert.equal(r.needs_human_approval, true, id);
    assert.ok(r.verification.checks.some((c) => c.name === 'quote-check' && c.result === 'pass'));
    assert.equal(r.citations[0].url, DFE_SINGLE, id);
    assert.match(r.citations[0].quote, /Newton’s (First|Third) Law/, id);
  }
});

const PHYSICS_FORCES = {
  'gcse-physics-2-1-1': 3,
  'gcse-physics-2-1-4': 3,
  'gcse-physics-3-2-1': 3,
  'gcse-physics-3-2-3': 3,
  'gcse-physics-3-2-4': 3,
};
const physicsForceItems = () =>
  content.items
    .flatMap((f) => (Array.isArray(f.data) ? f.data : [f.data]))
    .filter((i) => i.topic in PHYSICS_FORCES && !i.template);

test('the physics forces set has 15 draft questions, every quote found and every sum checked', () => {
  const counts = {};
  for (const i of physicsForceItems()) {
    counts[i.topic] = (counts[i.topic] ?? 0) + 1;
    const passed = (name) =>
      i.verification.checks.some((c) => c.name === name && c.result === 'pass');
    assert.equal(i.verification.status, 'draft', i.id);
    if (i.type === 'multiple_choice') assert.equal(i.marks, 1, i.id);
    assert.ok(passed('quote-check'), `${i.id}: quote-check`);
    if (i.type === 'numeric') assert.ok(passed('maths-engine'), `${i.id}: maths-engine`);
  }
  assert.deepEqual(counts, PHYSICS_FORCES);
});

test("every question on Newton's first or third law relies on the approved wording of that law", () => {
  const items = physicsForceItems();
  const on = (leaf) => items.filter((i) => i.topic === `gcse-physics-${leaf}`);
  assert.equal(on('3-2-1').length + on('3-2-4').length, 6);
  for (const i of on('3-2-1'))
    assert.ok(i.relies_on?.includes('gcse-physics-result-newton-first-law'), i.id);
  for (const i of on('3-2-4'))
    assert.ok(i.relies_on?.includes('gcse-physics-result-newton-third-law'), i.id);
});

// Owner, 2026-12-23: the values in one question are given to the same number of significant figures.
// "20" can be 1 or 2, so a value has a range, and the ranges must overlap. Counts, times of day and
// "1 hour" or "1 minute" (exact) are left out.
const UNIT = String.raw`(?:m\/s²|m\/s|km\/h|N\/kg|N\/m|N m|TWh|kg|km|cm|mm|m|s|seconds|N|J|V|A)(?![A-Za-z/])`;
const figures = (number) => {
  const digits = number.replaceAll(' ', '').replace(/^0?\./, '').replace(/^0+/, '');
  const most = digits.replace('.', '').length;
  return [number.includes('.') ? most : digits.replace(/0+$/, '').length, most];
};
test('physics forces: the values in a question match in significant figures', () => {
  const official = new Set([]);
  for (const i of physicsForceItems().filter((q) => !official.has(q.id))) {
    const words = [i.prompt, ...(i.options?.[0]?.match(/^About/) ? [] : (i.options ?? []))].join(
      ' ',
    );
    const ranges = [...words.matchAll(new RegExp(String.raw`(\d[\d ]*(?:\.\d+)?) ${UNIT}`, 'g'))]
      .filter((m) => Number(m[1].replaceAll(' ', '')) !== 0)
      .map((m) => figures(m[1]));
    if (!ranges.length) continue;
    const least = Math.max(...ranges.map((r) => r[0]));
    const most = Math.min(...ranges.map((r) => r[1]));
    assert.ok(least <= most, `${i.id}: ${words}`);
  }
});

// Marks for every question, with the right option or the number. A changed key must fail here.
const FORCES_KEYS = {
  'gcse-physics-2-1-1-0101': [1, '2'],
  'gcse-physics-2-1-1-0102': [1, "The Moon's gravity pulls on the Earth."],
  'gcse-physics-2-1-1-0103': [1],
  'gcse-physics-2-1-4-0101': [1, "The student's pull down and the hook's pull up"],
  'gcse-physics-2-1-4-0102': [1, '3'],
  'gcse-physics-2-1-4-0103': [1, 'Push both ends towards each other'],
  'gcse-physics-3-2-1-0101': [1, '900'],
  'gcse-physics-3-2-1-0102': [
    1,
    'A resultant force acted in the opposite direction to its motion.',
  ],
  'gcse-physics-3-2-1-0103': [1, 'Yes, because its direction of motion is changing'],
  'gcse-physics-3-2-3-0101': [1, 'The inertial mass of Q is twice that of P.'],
  'gcse-physics-3-2-3-0102': [3, '2'],
  'gcse-physics-3-2-3-0103': [1, 'Object Z'],
  'gcse-physics-3-2-4-0101': [1, 'The pull of the basket down on the chain'],
  'gcse-physics-3-2-4-0102': [2, '700'],
  'gcse-physics-3-2-4-0103': [1, '40'],
};

test('every physics forces question keeps its marks and its right answer', () => {
  const found = Object.fromEntries(
    physicsForceItems().map((i) => {
      const key = i.type === 'multiple_choice' ? i.options[i.answer.option] : i.answer.value;
      return [i.id, key === undefined ? [i.marks] : [i.marks, key]];
    }),
  );
  assert.deepEqual(found, FORCES_KEYS);
});

// The prompt's own figures must give the answer, so a slip in either one fails here. Left out:
// questions with no figures to work from (counting forces, a typical value to recall).
const largest = (values) => values.indexOf(Math.max(...values));
const FORCES_SUMS = {
  'gcse-physics-3-2-1-0101': ([v]) => v,
  'gcse-physics-3-2-3-0102': ([f, a1, a2]) => f / a2 - f / a1,
  'gcse-physics-3-2-3-0103': (n) => largest([n[0] / n[1], n[2] / n[3], n[4] / n[5], n[6] / n[7]]),
  'gcse-physics-3-2-4-0102': ([person, bag]) => person + bag,
  'gcse-physics-3-2-4-0103': ([push]) => push,
};

test('the figures in each physics forces question give its answer', () => {
  const numbers = (text) =>
    [...text.matchAll(/\d+(?: \d{3}(?!\d))*(?:\.\d+)?/g)].map((m) =>
      Number(m[0].replaceAll(' ', '')),
    );
  const items = physicsForceItems();
  for (const [id, work] of Object.entries(FORCES_SUMS)) {
    const item = items.find((i) => i.id === id);
    const result = work(numbers(item.prompt), item.options);
    if (item.type === 'multiple_choice') assert.equal(result, item.answer.option, id);
    else if (item.type === 'short_answer') assert.equal(result, item.answer.accepted[0], id);
    else assert.ok(Math.abs(result - Number(item.answer.value)) < 1e-6, `${id}: ${result}`);
  }
});
