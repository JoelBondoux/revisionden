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
