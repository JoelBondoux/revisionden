// Tier guard (S4, lead ruling 2026-12-01, Codex on #539): on a learning point taught at both
// tiers, an item is Higher only when it meets the Higher criterion below, taken from the bold
// (Higher-only) text of the DfE subject content for GCSE mathematics (DFE-00233-2013). Every item
// on these points is listed with its decision, so a new item on a split point fails here until
// someone checks it against the criterion and adds it to `higher` or `both`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './validate.mjs';

const CONTENT = join(dirname(fileURLToPath(import.meta.url)), '../../content');
const P = 'gcse-maths-h-';

/** Split learning point → { criterion (with the DfE bold text), higher, both } (ids without P). */
export const SPLIT = {
  'a4-lp-expand': {
    criterion: 'a product of three or more binomials (A4 bold: "or more")',
    higher: ['a4-0103'],
    both: ['a4-0002', 'a4-0101', 'a4-0102', 'a4-0104'],
    templated: ['a4-t-double-brackets'],
  },
  'a4-lp-factorise': {
    criterion:
      'a quadratic ax² + bx + c with a ≠ 1 factorised into two brackets (A4 bold: "factorising quadratic expressions of the form ax² + bx + c"); a common factor alone is for both tiers',
    higher: ['a4-0107'],
    both: [
      'a4-0001',
      'a4-0105',
      'a4-0106',
      'a4-0108',
      'a4-area-0001',
      'a4-area-0002',
      'a4-area-0003',
      'a4-area-0004',
    ],
  },
  'a9-lp-parallel-perpendicular': {
    criterion: 'perpendicular lines or gradients (A9 bold: "and perpendicular lines")',
    higher: ['a9-0107', 'a9-0108'],
    both: ['a9-0106', 'a9-0109', 'a9-0114'],
  },
  'a9-lp-line-cards': {
    criterion: 'perpendicular lines or gradients (A9 bold: "and perpendicular lines")',
    higher: ['a9-0112'],
    both: ['a9-0110', 'a9-0111', 'a9-0113'],
  },
  'a12-lp-recognise': {
    criterion:
      'exponential or trigonometric graphs (A12 bold: "exponential functions y = kˣ for positive values of k, and the trigonometric functions")',
    higher: ['a12-0104'],
    both: ['a12-0101', 'a12-0102', 'a12-0103'],
  },
  'a12-lp-graph-cards': {
    criterion:
      'exponential or trigonometric graphs (A12 bold: "exponential functions y = kˣ for positive values of k, and the trigonometric functions")',
    higher: ['a12-0111'],
    both: ['a12-0109', 'a12-0110', 'a12-0112'],
  },
  'a14-lp-kinematics': {
    criterion:
      'a turning point found without a graph (A11 bold: "and turning points by completing the square"), or an exponential graph (A14 bold: "and exponential graphs")',
    higher: ['a14-0107'],
    both: ['a14-0105', 'a14-0106', 'a14-0112'],
  },
  'a14-lp-context-cards': {
    criterion: 'an exponential graph or model (A14 bold: "and exponential graphs")',
    higher: ['a14-0109'],
    both: ['a14-0108', 'a14-0110', 'a14-0111'],
  },
  'a18-lp-factorising': {
    criterion:
      'a ≠ 1 in ax² + bx + c (A4 bold, as above), or an equation that must be rearranged first (A18 bold: "including those that require rearrangement")',
    higher: ['a18-0001', 'a18-0102', 'a18-0103'],
    both: ['a18-0101'],
    templated: ['a18-t-quadratic-factorising'],
  },
  'a22-lp-linear': {
    criterion:
      'two variables, set notation or a graph (A22 bold: "or two", "using set notation and on a graph")',
    higher: ['a22-0104', 'a22-0105'],
    both: ['a22-0101', 'a22-0102', 'a22-0103'],
  },
  'a24-lp-geometric': {
    criterion: 'a geometric progression whose ratio is a surd (A24 bold: "or a surd")',
    higher: ['a24-0108'],
    both: ['a24-0106', 'a24-0107', 'a24-0109'],
  },
  'a25-lp-nth-term-cards': {
    criterion: 'the nth term of a quadratic sequence (A25 bold: "and quadratic")',
    higher: ['a25-0109', 'a25-0110'],
    both: ['a25-0108', 'a25-0111', 'a25-0112'],
  },
  'g25-lp-vector-recall': {
    criterion:
      'vector geometry: parallel vectors as scalar multiples (G25 bold: "use vectors to construct geometric arguments and proofs"), as on the Higher g25-lp-geometry',
    higher: ['g25-0109'],
    both: ['g25-0110', 'g25-0111', 'g25-0112'],
  },
  'g7-lp-enlarge': {
    criterion: 'a negative scale factor (G7 bold: "and negative")',
    higher: ['g7-0108', 'g7-0109'],
    both: ['g7-0106', 'g7-0107', 'g7-0113'],
  },
  'g20-lp-pythagoras': {
    criterion: 'Pythagoras in three dimensions (G20 bold: "and three")',
    higher: ['g20-0104'],
    both: ['g20-0101', 'g20-0102', 'g20-0103'],
  },
  'n5-lp-quick-counting': {
    criterion:
      'a count that needs the product rule: more outcomes than a pupil would list (more than 6) (N5 bold: "including use of the product rule for counting")',
    higher: ['n5-0007', 'n5-0008'],
    both: ['n5-0009', 'n5-0010', 'n5-0011'],
  },
  'n7-lp-index-recall': {
    criterion: 'a fractional index (N7 bold: "and fractional")',
    higher: ['n7-0010', 'n7-0011'],
    both: ['n7-0009', 'n7-0012', 'n7-0013'],
  },
  'r13-lp-interpret': {
    criterion: 'constructing a proportion equation (R13 bold: "construct")',
    higher: ['r13-0108'],
    both: ['r13-0107', 'r13-0112', 'r13-0113'],
  },
  'r16-lp-decay-iteration': {
    criterion: 'an iteration formula (R16 bold: "and work with general iterative processes")',
    higher: ['r16-0107'],
    both: ['r16-0106', 'r16-0108', 'r16-0115'],
  },
  'r16-lp-growth-recall': {
    criterion: 'an iteration formula (R16 bold: "and work with general iterative processes")',
    higher: ['r16-0113'],
    both: ['r16-0111', 'r16-0112', 'r16-0116'],
  },
  's5-lp-describe': {
    criterion: 'the interquartile range (S4 bold: ", quartiles and inter-quartile range")',
    higher: ['s5-0107'],
    both: ['s5-0106', 's5-0111', 's5-0113'],
  },
  's4-lp-compare': {
    criterion:
      'quartiles or the interquartile range (S4 bold: ", quartiles and inter-quartile range")',
    higher: ['s4-0110', 's4-0117'],
    both: ['s4-0116', 's4-0120', 's4-0121'],
  },
};

const short = (id) => id.slice(P.length);
const live = (item) => item.verification?.status !== 'retired';

async function bank() {
  const { items } = await loadContent(CONTENT);
  return items.map(({ data }) => data).filter((d) => d.id.startsWith(P) && live(d));
}

test('every item on a split learning point is listed with its tier decision', async () => {
  const items = await bank();
  for (const [lp, { higher, both, templated = [] }] of Object.entries(SPLIT)) {
    const on = items.filter((d) => d.learning_point === P + lp);
    const listed = on.filter((d) => !templated.some((t) => short(d.id).startsWith(t)));
    assert.deepEqual(
      listed.map((d) => short(d.id)).sort(),
      [...higher, ...both].sort(),
      `${lp}: an item is missing from the list, or listed but not on this point`,
    );
    const tagged = on
      .filter((d) => d.tier === 'higher')
      .map((d) => short(d.id))
      .sort();
    assert.deepEqual(tagged, [...higher].sort(), `${lp}: tier "higher" differs from the list`);
  }
});

test('every learning point with a Higher item override is a listed split point', async () => {
  const items = await bank();
  const overridden = new Set(
    items.filter((d) => d.tier === 'higher').map((d) => short(d.learning_point)),
  );
  assert.deepEqual([...overridden].filter((lp) => !SPLIT[lp]).sort(), []);
});

test('a learning point whose every item meets a Higher criterion is Higher as a whole', async () => {
  const { topicTrees } = await loadContent(CONTENT);
  const points = new Map();
  const walk = (node) => {
    for (const p of node.learning_points ?? []) points.set(short(p.id), p.tier ?? null);
    for (const c of node.children ?? node.topics ?? []) walk(c);
  };
  for (const { data } of topicTrees) walk(data);
  // s4-lp-spread: every item is quartiles or the interquartile range (S4 bold).
  assert.equal(points.get('s4-lp-spread'), 'higher');
  // r12-lp-area-volume-sf and r12-lp-sf-recall: area and volume scale factors of similar shapes
  // (G19 bold: "areas and volumes"), the same skill as the Higher g19-lp-area-volume (Codex on #539).
  assert.equal(points.get('r12-lp-area-volume-sf'), 'higher');
  assert.equal(points.get('r12-lp-sf-recall'), 'higher');
});

test('every learning point taught at Foundation has at least 3 live items a Foundation pupil can see', async () => {
  const { topicTrees } = await loadContent(CONTENT);
  const foundation = new Set();
  const walk = (node) => {
    for (const p of node.learning_points ?? []) if (p.tier !== 'higher') foundation.add(p.id);
    for (const c of node.children ?? node.topics ?? []) walk(c);
  };
  for (const { data } of topicTrees) walk(data);
  const count = new Map();
  for (const d of await bank()) {
    if (foundation.has(d.learning_point) && d.tier !== 'higher')
      count.set(d.learning_point, (count.get(d.learning_point) ?? 0) + 1);
  }
  const thin = [...foundation]
    .filter((lp) => lp.startsWith(P) && (count.get(lp) ?? 0) < 3)
    .map((lp) => `${short(lp)}: ${count.get(lp) ?? 0}`);
  assert.deepEqual(thin, []);
});

test('every learning point taught at Foundation has at least 2 easy (level 1 or 2) items a Foundation pupil can see', async () => {
  const { topicTrees } = await loadContent(CONTENT);
  const foundation = new Set();
  const walk = (node) => {
    for (const p of node.learning_points ?? []) if (p.tier !== 'higher') foundation.add(p.id);
    for (const c of node.children ?? node.topics ?? []) walk(c);
  };
  for (const { data } of topicTrees) walk(data);
  const count = new Map();
  for (const d of await bank()) {
    if (foundation.has(d.learning_point) && d.tier !== 'higher' && d.difficulty <= 2)
      count.set(d.learning_point, (count.get(d.learning_point) ?? 0) + 1);
  }
  const thin = [...foundation]
    .filter((lp) => lp.startsWith(P) && (count.get(lp) ?? 0) < 2)
    .map((lp) => `${short(lp)}: ${count.get(lp) ?? 0}`);
  assert.deepEqual(thin, []);
});
