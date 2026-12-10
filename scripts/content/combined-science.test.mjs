// Combined Science schema and validator rules (docs/design/combined-science-schema.md, #701).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateContent } from './validate.mjs';
import { citation, draft } from './test-helpers.mjs';

const COMBINED_URL = 'https://example.org/combined';

const science = (name) => ({
  id: `gcse-${name}`,
  name,
  level: 'GCSE',
  boards: [{ board: 'aqa', spec_code: '846x', tiers: ['foundation', 'higher'] }],
});

const combined = (overrides = {}) => ({
  id: 'gcse-combined-science',
  name: 'Combined Science',
  level: 'GCSE',
  award: 'double',
  draws_on: ['gcse-biology', 'gcse-chemistry'],
  boards: [{ board: 'aqa', spec_code: '8464', tiers: ['foundation', 'higher'] }],
  ...overrides,
});

const leaf = (id, extra = {}) => ({
  id,
  title: `Topic ${id}`,
  spec_ref: ['1.1'],
  citations: [citation({ supports: ['topic'] })],
  ...extra,
});

const tree = (name, topics, extra = {}) => ({
  id: `gcse-${name}-aqa`,
  subject: `gcse-${name}`,
  board: 'aqa',
  specification: { code: '846x', title: `GCSE ${name}`, url: 'https://example.org/spec' },
  verification: draft(),
  topics,
  ...extra,
});

const combinedSpec = {
  code: 'DFE-00354-2014',
  title: 'Combined science: GCSE subject content',
  url: COMBINED_URL,
};

// The Combined-only leaf: cited to the combined document.
const combinedLeaf = (id, extra = {}) =>
  leaf(id, {
    combined_only: true,
    citations: [citation({ supports: ['topic'], url: COMBINED_URL })],
    ...extra,
  });

const at = (file, data) => ({ file, data });

function content({ subjects, trees } = {}) {
  return {
    subjects: (subjects ?? [science('biology'), science('chemistry'), combined()]).map((s) =>
      at(`subjects/${s.id}.json`, s),
    ),
    topicTrees: (
      trees ?? [
        tree('biology', [leaf('gcse-biology-b1')]),
        tree('chemistry', [leaf('gcse-chemistry-c1')]),
      ]
    ).map((t) => at(`topic-trees/${t.id}.json`, t)),
    markSchemes: [],
    items: [],
  };
}

const errorsOf = async (c) =>
  (await validateContent(c, { checkMaths: null })).map((e) => e.message).join('\n');

test('a Combined subject drawing on two science trees passes', async () => {
  assert.equal(await errorsOf(content()), '');
});

test('a Combined-only leaf cited to the combined document passes', async () => {
  const c = content({
    trees: [
      tree('biology', [leaf('gcse-biology-b1'), combinedLeaf('gcse-biology-b2')], {
        combined_specification: combinedSpec,
      }),
      tree('chemistry', [leaf('gcse-chemistry-c1')]),
    ],
  });
  assert.equal(await errorsOf(c), '');
});

test('combined_only may sit on a branch, and then covers its leaves', async () => {
  const branch = {
    id: 'gcse-biology-eco',
    title: 'Ecosystems',
    combined_only: true,
    children: [leaf('gcse-biology-eco-1', { citations: [citation({ url: COMBINED_URL })] })],
  };
  const c = content({
    trees: [
      tree('biology', [leaf('gcse-biology-b1'), branch], { combined_specification: combinedSpec }),
      tree('chemistry', [leaf('gcse-chemistry-c1')]),
    ],
  });
  assert.equal(await errorsOf(c), '');
});

test('the schema refuses a draws_on with one subject, or a repeat', async () => {
  for (const draws_on of [['gcse-biology'], ['gcse-biology', 'gcse-biology']]) {
    const c = content({
      subjects: [science('biology'), science('chemistry'), combined({ draws_on })],
    });
    assert.match(await errorsOf(c), /draws_on/);
  }
});

test('the schema refuses an award other than single or double', async () => {
  const c = content({
    subjects: [science('biology'), science('chemistry'), combined({ award: 'triple' })],
  });
  assert.match(await errorsOf(c), /award/);
});

test('draws_on must name existing subjects', async () => {
  const c = content({
    subjects: [science('biology'), combined({ draws_on: ['gcse-biology', 'gcse-chemistry'] })],
    trees: [tree('biology', [leaf('gcse-biology-b1')])],
  });
  assert.match(await errorsOf(c), /draws on gcse-chemistry, which does not exist/);
});

test('draws_on may not name the subject itself', async () => {
  const c = content({
    subjects: [
      science('biology'),
      combined({ draws_on: ['gcse-biology', 'gcse-combined-science'] }),
    ],
    trees: [tree('biology', [leaf('gcse-biology-b1')])],
  });
  assert.match(await errorsOf(c), /may not draw on itself/);
});

test('draws_on subjects must be at the same level', async () => {
  const chem = { ...science('chemistry'), level: 'A-Level' };
  const c = content({ subjects: [science('biology'), chem, combined()] });
  assert.match(await errorsOf(c), /gcse-chemistry is A-Level, not GCSE/);
});

test('a drawn-on subject may not itself draw on others (no chains)', async () => {
  const chem = { ...science('chemistry'), draws_on: ['gcse-biology', 'gcse-physics'] };
  const c = content({ subjects: [science('biology'), science('physics'), chem, combined()] });
  assert.match(await errorsOf(c), /gcse-chemistry draws on other subjects itself/);
});

test('a subject with draws_on has no topic tree of its own', async () => {
  const own = tree('combined-science', [leaf('gcse-combined-science-x1')]);
  const c = content({
    trees: [
      tree('biology', [leaf('gcse-biology-b1')]),
      tree('chemistry', [leaf('gcse-chemistry-c1')]),
      own,
    ],
  });
  assert.match(
    await errorsOf(c),
    /gcse-combined-science draws on other subjects, so it has no topic tree/,
  );
});

test('every drawn-on subject needs a tree for each board the Combined subject lists', async () => {
  const c = content({ trees: [tree('biology', [leaf('gcse-biology-b1')])] });
  assert.match(await errorsOf(c), /gcse-chemistry has no aqa topic tree/);
});

test('Combined tiers must be offered by every drawn-on subject on that board', async () => {
  const chem = {
    ...science('chemistry'),
    boards: [{ board: 'aqa', spec_code: '8462', tiers: ['higher'] }],
  };
  const c = content({ subjects: [science('biology'), chem, combined()] });
  assert.match(await errorsOf(c), /tier foundation on aqa is not offered by gcse-chemistry/);
});

test('combined_only and separate_only never both apply to a node', async () => {
  const same = combinedLeaf('gcse-biology-b2', { separate_only: true });
  const branch = {
    id: 'gcse-biology-eco',
    title: 'Ecosystems',
    combined_only: true,
    children: [
      leaf('gcse-biology-eco-1', {
        separate_only: true,
        citations: [citation({ url: COMBINED_URL })],
      }),
    ],
  };
  for (const node of [same, branch]) {
    const c = content({
      trees: [
        tree('biology', [leaf('gcse-biology-b1'), node], { combined_specification: combinedSpec }),
        tree('chemistry', [leaf('gcse-chemistry-c1')]),
      ],
    });
    assert.match(await errorsOf(c), /both combined only and separate only/);
  }
});

test('combined_only is allowed only in a tree whose subject a Combined subject draws on', async () => {
  const c = content({
    subjects: [science('biology'), science('chemistry')],
    trees: [
      tree('biology', [leaf('gcse-biology-b1'), combinedLeaf('gcse-biology-b2')], {
        combined_specification: combinedSpec,
      }),
    ],
  });
  assert.match(
    await errorsOf(c),
    /no subject draws on gcse-biology, so it can have no combined only topics/,
  );
});

test('a tree with a Combined-only topic must carry combined_specification', async () => {
  const c = content({
    trees: [
      tree('biology', [leaf('gcse-biology-b1'), combinedLeaf('gcse-biology-b2')]),
      tree('chemistry', [leaf('gcse-chemistry-c1')]),
    ],
  });
  assert.match(await errorsOf(c), /has combined only topics, so it needs combined_specification/);
});

test('a Combined-only leaf must cite the combined document', async () => {
  const c = content({
    trees: [
      tree('biology', [leaf('gcse-biology-b1'), leaf('gcse-biology-b2', { combined_only: true })], {
        combined_specification: combinedSpec,
      }),
      tree('chemistry', [leaf('gcse-chemistry-c1')]),
    ],
  });
  assert.match(
    await errorsOf(c),
    /gcse-biology-b2 is combined only, so it needs a citation of https:\/\/example.org\/combined/,
  );
});

test('a learning point under a Combined-only topic may not be separate only', async () => {
  const node = combinedLeaf('gcse-biology-b2', {
    learning_points: [{ id: 'gcse-biology-b2-lp-1', separate_only: true }],
  });
  const c = content({
    trees: [
      tree('biology', [leaf('gcse-biology-b1'), node], { combined_specification: combinedSpec }),
      tree('chemistry', [leaf('gcse-chemistry-c1')]),
    ],
  });
  assert.match(
    await errorsOf(c),
    /learning point gcse-biology-b2-lp-1 is separate only under a combined only topic/,
  );
});

test('the schema refuses combined_only on a learning point (lead ruling 2026-12-08)', async () => {
  const node = leaf('gcse-biology-b1', {
    learning_points: [{ id: 'gcse-biology-b1-lp-1', combined_only: true }],
  });
  const c = content({
    trees: [tree('biology', [node]), tree('chemistry', [leaf('gcse-chemistry-c1')])],
  });
  assert.match(await errorsOf(c), /must NOT have additional properties|additional/i);
});
