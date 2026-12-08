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

// Counted from the DfE single-science document: one leaf per bullet under "GCSE <subject>
// specifications should require students to". higher = wholly underlined bullets; split = partly
// underlined bullets; separate = bullets that are not in the DfE combined-science document.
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
    split: 2,
    separate: 36,
    // 3.3.3: Combined has only the first half; the Higher half is separate-only.
    separatePoints: ['gcse-physics-3-3-3-lp-higher'],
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
      assert.equal(c.url, DFE_SINGLE, node.id);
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
    const split = nodes.filter((n) => n.learning_points);
    assert.equal(split.length, s.split);
    for (const n of split) {
      assert.equal(n.higher_only, undefined, `${n.id} is only partly Higher`);
      assert.deepEqual(
        n.learning_points.map((p) => p.tier ?? 'both'),
        ['both', 'higher'],
        n.id,
      );
    }
    assert.equal(nodes.filter((n) => n.separate_only).length, s.separate);
    const points = split.flatMap((n) => n.learning_points).filter((p) => p.separate_only);
    assert.deepEqual(
      points.map((p) => p.id),
      s.separatePoints,
    );
  });
}
