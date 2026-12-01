// Tier guard (S4, lead rulings 2026-12-01, Codex on #539). The audit table tier-audit.json has a
// row for every GCSE Maths Higher item on a Higher-only learning point or in a topic whose DfE
// statement (DFE-00233-2013) mixes bold (Higher-only) and plain text: the skill the item needs,
// the DfE text that covers it, whether that text is bold, and the resulting tier. Each row was
// checked by a blind model pass that saw the item and the statement with the bold marked, never
// our tag; disagreements were settled by the DfE text (basis "dfe-text", reason in note). This
// test makes the table the source of truth: a new item in scope fails until it has a row.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './validate.mjs';

const HERE = dirname(fileURLToPath(import.meta.url));
const CONTENT = join(HERE, '../../content');
const AUDIT = JSON.parse(readFileSync(join(HERE, 'tier-audit.json'), 'utf8'));
const P = 'gcse-maths-h-';
const short = (id) => id.slice(P.length);
const live = (item) => item.verification?.status !== 'retired';
const MIXED = new Set(AUDIT.mixed_statements.map((c) => c.toLowerCase()));

async function bank() {
  const { items, topicTrees } = await loadContent(CONTENT);
  const pointTier = new Map();
  const walk = (node) => {
    for (const p of node.learning_points ?? []) pointTier.set(p.id, p.tier ?? null);
    for (const c of node.children ?? node.topics ?? []) walk(c);
  };
  for (const { data } of topicTrees) walk(data);
  const gcse = items.map(({ data }) => data).filter((d) => d.id.startsWith(P) && live(d));
  const tierOf = (d) =>
    d.tier === 'higher' || pointTier.get(d.learning_point) === 'higher' ? 'higher' : 'both';
  const inScope = (d) =>
    pointTier.get(d.learning_point) === 'higher' ||
    d.tier === 'higher' ||
    MIXED.has(short(d.topic));
  return { gcse, pointTier, tierOf, inScope };
}

test('every row of the audit has the shape the audit needs', () => {
  for (const row of AUDIT.rows) {
    assert.ok(['higher', 'both'].includes(row.tier), row.id);
    assert.ok(row.skill && row.dfe && typeof row.bold === 'boolean', row.id);
    assert.ok(['agreed', 'dfe-text'].includes(row.basis), row.id);
    if (row.basis === 'dfe-text') assert.ok(row.note, `${row.id}: a ruling needs its reason`);
    if (row.basis === 'agreed') assert.equal(row.independent, row.tier, row.id);
  }
});

test('every item in scope has an audit row, and its tier is the audited tier', async () => {
  const { gcse, tierOf, inScope } = await bank();
  const rows = new Map(AUDIT.rows.map((r) => [r.id, r]));
  const missing = gcse.filter((d) => inScope(d) && !rows.has(short(d.id))).map((d) => short(d.id));
  assert.deepEqual(missing, [], 'items in scope without an audit row');
  const wrong = gcse
    .filter((d) => rows.has(short(d.id)) && tierOf(d) !== rows.get(short(d.id)).tier)
    .map((d) => `${short(d.id)}: ${tierOf(d)}, audited ${rows.get(short(d.id)).tier}`);
  assert.deepEqual(wrong, []);
  const known = new Set(gcse.map((d) => short(d.id)));
  assert.deepEqual(
    AUDIT.rows.filter((r) => !known.has(r.id)).map((r) => r.id),
    [],
  );
});

test('a learning point is Higher-only only if every one of its items is Higher', async () => {
  const { gcse, pointTier } = await bank();
  const rows = new Map(AUDIT.rows.map((r) => [r.id, r]));
  const mixedPoints = [...pointTier]
    .filter(([, t]) => t === 'higher')
    .filter(([lp]) =>
      gcse.some((d) => d.learning_point === lp && rows.get(short(d.id))?.tier !== 'higher'),
    )
    .map(([lp]) => short(lp));
  assert.deepEqual(mixedPoints, []);
});

test('an item narrows its tier only where the audit says so', async () => {
  const { gcse, pointTier } = await bank();
  const rows = new Map(AUDIT.rows.map((r) => [r.id, r]));
  const stray = gcse
    .filter((d) => d.tier === 'higher')
    .filter(
      (d) =>
        pointTier.get(d.learning_point) === 'higher' || rows.get(short(d.id))?.tier !== 'higher',
    )
    .map((d) => short(d.id));
  assert.deepEqual(stray, [], 'redundant or unaudited item-level tier');
});

// Foundation coverage (S4, lead ruling 2026-12-01): every learning point taught at Foundation
// has at least 3 items a Foundation pupil can see, and at least 2 of them at difficulty 1 or 2.
async function foundationCounts(easyOnly) {
  const { gcse, pointTier } = await bank();
  const count = new Map();
  for (const d of gcse) {
    if (pointTier.get(d.learning_point) === 'higher' || d.tier === 'higher') continue;
    if (easyOnly && d.difficulty > 2) continue;
    count.set(d.learning_point, (count.get(d.learning_point) ?? 0) + 1);
  }
  const foundation = [...pointTier].filter(([lp, t]) => lp.startsWith(P) && t !== 'higher');
  return { foundation, count };
}

test('every learning point taught at Foundation has at least 3 live items a Foundation pupil can see', async () => {
  const { foundation, count } = await foundationCounts(false);
  const thin = foundation
    .filter(([lp]) => (count.get(lp) ?? 0) < 3)
    .map(([lp]) => `${short(lp)}: ${count.get(lp) ?? 0}`);
  assert.deepEqual(thin, []);
});

test('every learning point taught at Foundation has at least 2 easy (level 1 or 2) items a Foundation pupil can see', async () => {
  const { foundation, count } = await foundationCounts(true);
  const thin = foundation
    .filter(([lp]) => (count.get(lp) ?? 0) < 2)
    .map(([lp]) => `${short(lp)}: ${count.get(lp) ?? 0}`);
  assert.deepEqual(thin, []);
});

// Topics below the hard-item floor only because their surd or inequality items are held back
// until the app marks an equivalent form as right (lead ruling 2026-12-01 on #587: equivalence-
// aware marking in packages/core first). The held items are in their own draft pull request.
const HELD_FOR_MARKING = new Set(['a19', 'a22', 'a24', 'n8']);

// Hard-item floor (b) (S4, lead ruling 2026-12-01): every topic with Higher-only content (a
// Higher-only learning point, or a DfE statement that mixes bold and plain text) has at least 2
// live items at difficulty 4 or 5.
test('every topic with Higher-only content has at least 2 hard (level 4 or 5) items', async () => {
  const { gcse, pointTier } = await bank();
  const topicOf = (lp) => short(lp).split('-')[0];
  const topics = new Set(MIXED);
  for (const [lp, t] of pointTier) if (lp.startsWith(P) && t === 'higher') topics.add(topicOf(lp));
  const hard = new Map();
  for (const d of gcse) {
    if (d.difficulty < 4) continue;
    hard.set(short(d.topic), (hard.get(short(d.topic)) ?? 0) + 1);
  }
  const thin = [...topics]
    .sort()
    .filter((t) => (hard.get(t) ?? 0) < 2 && !HELD_FOR_MARKING.has(t))
    .map((t) => `${t}: ${hard.get(t) ?? 0}`);
  assert.deepEqual(thin, []);
  // A held topic must really be short of the floor, so the exception is dropped once it is not.
  const met = [...HELD_FOR_MARKING].filter((t) => (hard.get(t) ?? 0) >= 2);
  assert.deepEqual(
    met,
    [],
    'held topics that now meet the floor: remove them from HELD_FOR_MARKING',
  );
});
