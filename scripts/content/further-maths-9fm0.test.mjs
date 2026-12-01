// Checks the real A-Level Further Maths topic tree (Pearson Edexcel 9FM0, compulsory core only).
// Structure and quotes come from the DfE subject content (Open Government Licence), never from a
// Pearson document (docs/research/pearson-terms-2026-11.md).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './validate.mjs';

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
  assert.match(tree.data.notes, /optional papers .* awaiting owner/i);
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
