// A-Level-only flags (lead, 2026-12-09, for S9's A-Level Physics tree;
// docs/design/alevel-physics-topic-map.md, "AS or A-Level only"). Mirrors higher_only and
// tier_flags: a leaf or learning point may be a_level_only, only in an A-Level subject's tree, and
// the tree's level_flags record where the flags came from and whether a person has checked them.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateContent } from './validate.mjs';
import { citation, draft, quotedCitation, verified } from './test-helpers.mjs';

const subject = (level = 'A-Level') => ({
  id: 'alevel-physics',
  name: 'Physics',
  level,
  boards: [{ board: 'aqa', spec_code: '7408' }],
});

const leaf = (id, extra = {}) => ({
  id,
  title: `Topic ${id}`,
  spec_ref: ['DfE-A3.37.1'],
  citations: [citation({ supports: ['topic'] })],
  ...extra,
});

const FLAGS = {
  status: 'provisional',
  source: 'DfE subject content, bold text, read from the PDF font data on 2026-12-09',
};

const tree = (topics, extra = {}) => ({
  id: 'alevel-physics-aqa',
  subject: 'alevel-physics',
  board: 'aqa',
  specification: { code: '7408', title: 'A-level Physics', url: 'https://example.org/spec' },
  verification: draft(),
  topics,
  ...extra,
});

const item = (status = 'draft') => ({
  id: 'alevel-physics-p2-0001',
  topic: 'alevel-physics-p2',
  type: 'short_answer',
  difficulty: 2,
  prompt: 'Fixture question?',
  answer: { accepted: ['fixture'] },
  marks: 1,
  source_ref: 'Fixture',
  checked_by: ['author'],
  citations: [quotedCitation()],
  verification: status === 'verified' ? verified() : draft(),
});

function content({ level = 'A-Level', topics, flags = FLAGS, items = [] } = {}) {
  return {
    subjects: [{ file: 'subjects/s.json', data: subject(level) }],
    topicTrees: [
      {
        file: 'topic-trees/t.json',
        data: tree(
          topics ?? [leaf('alevel-physics-p1'), leaf('alevel-physics-p2', { a_level_only: true })],
          flags ? { level_flags: flags } : {},
        ),
      },
    ],
    markSchemes: [],
    items: items.map((data) => ({ file: 'items/i.json', data })),
  };
}

const errorsOf = async (c) =>
  (await validateContent(c, { checkMaths: null })).map((e) => e.message).join('\n');

test('an A-Level tree may flag a leaf and a learning point A-Level only', async () => {
  const topics = [
    leaf('alevel-physics-p1', {
      learning_points: [
        { id: 'alevel-physics-p1-lp-a' },
        { id: 'alevel-physics-p1-lp-b', a_level_only: true },
      ],
    }),
    leaf('alevel-physics-p2', { a_level_only: true }),
  ];
  assert.equal(await errorsOf(content({ topics })), '');
});

test('the schema refuses level_flags without a status or a source, or with another status', async () => {
  for (const flags of [
    { status: 'provisional' },
    { source: 'x' },
    { status: 'maybe', source: 'x' },
  ]) {
    assert.match(await errorsOf(content({ flags })), /level_flags/);
  }
});

test('a_level_only is refused in a GCSE subject tree', async () => {
  assert.match(
    await errorsOf(content({ level: 'GCSE' })),
    /alevel-physics-p2 is A-Level only, but alevel-physics is a GCSE subject/,
  );
});

test('a tree with A-Level-only topics needs level_flags', async () => {
  assert.match(
    await errorsOf(content({ flags: null })),
    /has A-Level-only topics, so it needs level_flags/,
  );
});

test('a learning point under an A-Level-only leaf must itself be A-Level only', async () => {
  const topics = [
    leaf('alevel-physics-p2', {
      a_level_only: true,
      learning_points: [{ id: 'alevel-physics-p2-lp-a' }],
    }),
  ];
  assert.match(
    await errorsOf(content({ topics })),
    /alevel-physics-p2 is A-Level only, so learning point alevel-physics-p2-lp-a needs a_level_only/,
  );
});

test('while the level flags are provisional no item in the tree can be verified', async () => {
  assert.equal(await errorsOf(content({ items: [item('draft')] })), '');
  assert.match(
    await errorsOf(content({ items: [item('verified')] })),
    /the level flags of alevel-physics-aqa are provisional, so its items stay draft/,
  );
  const checked = await errorsOf(
    content({ items: [item('verified')], flags: { ...FLAGS, status: 'checked' } }),
  );
  assert.doesNotMatch(checked, /level flags/);
});

test('the schema refuses a_level_only on a branch topic', async () => {
  const topics = [
    {
      id: 'alevel-physics-b',
      title: 'Branch',
      a_level_only: true,
      children: [leaf('alevel-physics-p2')],
    },
  ];
  assert.match(
    await errorsOf(content({ topics })),
    /must NOT have additional properties|additional/i,
  );
});
