// Checks the A-Level Physics topic tree (S9). Lead's brief 2026-12-09: groundwork only, built
// from the DfE "GCE AS and A level subject content for biology, chemistry, physics and
// psychology" (Open Government Licence). "AQA" is the family's board, used as a label: no AQA
// document is read, quoted or cited, and the board's own section numbers stay empty until a
// person supplies them. The DfE content is the common core (about 60 per cent of any
// specification); board-specific content and optional topics are not in the tree.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './validate.mjs';

const CONTENT = join(dirname(fileURLToPath(import.meta.url)), '../../content');
const content = await loadContent(CONTENT);

const DFE_ALEVEL_SCIENCE =
  'https://assets.publishing.service.gov.uk/media/5a807949e5274a2e8ab50599/Science_AS_and_level_formatted.pdf';
const SHA256 = '9c86fcfa5a026fad5a36bffae3edb31900b4b37cd7901185abc19c89a6f10d61';

// Counted from the DfE document. Appendix 3 (physics, paragraphs 37 to 45): 68 bullets.
// Appendix 5a: 10, 5b: 10, 5c physics: 12. Appendix 6c (maths skills C.0.1 to C.4.7): 35.
const TOPICS = [
  { id: 'alevel-physics-37', leaves: 4, pages: [12] },
  { id: 'alevel-physics-38', leaves: 4, pages: [12] },
  { id: 'alevel-physics-39', leaves: 16, pages: [12, 13] },
  { id: 'alevel-physics-40', leaves: 2, pages: [13] },
  { id: 'alevel-physics-41', leaves: 13, pages: [13, 14] },
  { id: 'alevel-physics-42', leaves: 3, pages: [14] },
  { id: 'alevel-physics-43', leaves: 5, pages: [14] },
  { id: 'alevel-physics-44', leaves: 11, pages: [14, 15] },
  { id: 'alevel-physics-45', leaves: 10, pages: [15] },
  { id: 'alevel-physics-practical', leaves: 32, pages: [19, 20, 23] },
  { id: 'alevel-physics-maths', leaves: 35, pages: [33, 34, 35, 36, 37] },
];

const subject = content.subjects.find((x) => x.data.id === 'alevel-physics');
const tree = content.topicTrees.find((t) => t.data.id === 'alevel-physics-aqa');

function leaves(nodes, depth = 1, found = []) {
  for (const node of nodes) {
    if (node.children) leaves(node.children, depth + 1, found);
    else found.push({ node, depth });
  }
  return found;
}
const all = () => leaves(tree.data.topics);

test('A-Level Physics is a subject for AQA 7408, with no tiers', () => {
  assert.ok(subject, 'content/subjects should hold alevel-physics');
  assert.deepEqual(subject.data, {
    id: 'alevel-physics',
    name: 'Physics',
    level: 'A-Level',
    boards: [{ board: 'aqa', spec_code: '7408' }],
  });
});

test('the tree is a draft built from the DfE AS and A level science subject content', () => {
  assert.ok(tree, 'content/topic-trees should hold alevel-physics-aqa');
  assert.equal(tree.data.subject, 'alevel-physics');
  assert.equal(tree.data.board, 'aqa');
  assert.equal(tree.data.tier, undefined);
  assert.equal(tree.data.specification.url, DFE_ALEVEL_SCIENCE);
  assert.equal(tree.data.verification.status, 'draft');
  assert.match(tree.data.notes, /common core/);
  assert.match(tree.data.notes, /No AQA document/);
});

test('the tree has one leaf per DfE bullet: 68 content, 32 practical, 35 maths', () => {
  assert.deepEqual(
    tree.data.topics.map((t) => ({ id: t.id, leaves: leaves([t]).length })),
    TOPICS.map(({ id, leaves: n }) => ({ id, leaves: n })),
  );
  assert.equal(all().length, 135);
  for (const { node, depth } of all()) assert.ok(depth <= 3, `${node.id} is at depth ${depth}`);
});

test('every leaf has its own DfE reference and no board section number', () => {
  const refs = all().flatMap(({ node }) => node.spec_ref);
  assert.equal(new Set(refs).size, 135);
  for (const { node } of all()) {
    assert.equal(node.spec_ref.length, 1, node.id);
    assert.match(
      node.spec_ref[0],
      /^DfE-(A3\.\d+(\.\d+){1,2}|A5[abc]\.\d+|A6c\.C\.\d\.\d+)$/,
      node.id,
    );
    assert.deepEqual(node.board_spec_ref, [], `${node.id}: board numbers stay empty`);
    assert.equal(node.higher_only, undefined, `${node.id}: A-Level has no tiers`);
    assert.equal(node.separate_only, undefined, node.id);
  }
});

test('every leaf quotes the DfE document on a page of its topic and cites nothing else', () => {
  for (const topic of tree.data.topics) {
    const { pages } = TOPICS.find((t) => t.id === topic.id);
    for (const { node } of leaves([topic])) {
      assert.equal(node.citations.length, 1, node.id);
      const [c] = node.citations;
      assert.equal(c.source_type, 'dfe_subject_content', node.id);
      assert.equal(c.publisher, 'Department for Education', node.id);
      assert.equal(c.url, DFE_ALEVEL_SCIENCE, node.id);
      assert.equal(c.sha256, SHA256, node.id);
      assert.ok(c.quote && c.quote.length > 10, `${node.id} needs its DfE quote`);
      const page = c.location.match(/\(page (\d+)\)$/);
      assert.ok(page, `${node.id}: location "${c.location}"`);
      assert.ok(pages.includes(Number(page[1])), `${node.id}: page ${page[1]}`);
      assert.deepEqual(c.supports, ['topic'], node.id);
    }
  }
  assert.doesNotMatch(JSON.stringify(tree.data), /aqa\.org\.uk|pearson|ocr\.org\.uk/i);
});

test('titles are our own wording, not the DfE bullet', () => {
  const titles = all().map(({ node }) => node.title);
  assert.equal(new Set(titles).size, titles.length, 'titles are unique');
  for (const { node } of all()) {
    assert.ok(node.title.length <= 70, `${node.id}: "${node.title}" is too long for a title`);
    assert.notEqual(node.title.toLowerCase(), node.citations[0].quote.toLowerCase(), node.id);
  }
});

// A-Level-only flags (lead, 2026-12-09). The DfE prints A-Level-only content in bold: circular
// motion and simple harmonic motion (39.5, 39.6), capacitance (41.5), all of 43 and 45, 44.2 and
// 44.3, practical lists 5b and 5c, and maths skills C.2.5, C.3.10 and C.3.11. Two maths skills
// (C.0.5, C.3.12) are bold only in part, and this tree has no learning points to carry a part
// flag, so they stay unflagged and are listed in docs/design/alevel-physics-topic-map.md.
const A_LEVEL_ONLY =
  /^DfE-(A3\.(39\.[56]|41\.5|43\.\d|44\.[23]|45\.\d)\.\d+|A5[bc]\.\d+|A6c\.C\.(2\.5|3\.10|3\.11))$/;

test('the 55 leaves the DfE prints in bold are flagged A-Level only, provisionally', () => {
  const flagged = all().filter(({ node }) => node.a_level_only);
  assert.equal(flagged.length, 55);
  for (const { node } of all()) {
    assert.equal(node.a_level_only === true, A_LEVEL_ONLY.test(node.spec_ref[0]), node.id);
    assert.ok(
      node.a_level_only === true || !('a_level_only' in node),
      `${node.id}: true or absent`,
    );
  }
  assert.equal(tree.data.level_flags?.status, 'provisional');
  assert.match(tree.data.level_flags.source, /bold/);
  assert.match(tree.data.level_flags.source, /font data/);
  assert.match(tree.data.level_flags.source, /2026-12-09/);
});
