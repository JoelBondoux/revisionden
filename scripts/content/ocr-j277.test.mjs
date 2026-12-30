// Checks the real GCSE Computer Science topic tree (OCR J277; board and topic list approved by the owner).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent, validateContent } from './validate.mjs';

const CONTENT = join(dirname(fileURLToPath(import.meta.url)), '../../content');
const content = await loadContent(CONTENT);
const tree = content.topicTrees.find((t) => t.data.id === 'gcse-computer-science-ocr-j277');
const subject = content.subjects.find((s) => s.data.id === 'gcse-computer-science');

const DFE_URL =
  'https://www.gov.uk/government/publications/gcse-computer-science/gcse-subject-content-for-computer-science';
const SPEC_URL =
  'https://www.ocr.org.uk/images/558027-specification-gcse-computer-science-j277.pdf';

// Topics in each unit, as approved by the owner on 2026-12-30.
const UNITS = {
  1.1: 5,
  1.2: 14,
  1.3: 10,
  1.4: 3,
  1.5: 3,
  1.6: 4,
  2.1: 10,
  2.2: 12,
  2.3: 4,
  2.4: 2,
  2.5: 3,
};
// Every numbered subsection of sections 2b and 2c of J277 version 3.1.
const SUBSECTIONS = [
  ...['1.1.1', '1.1.2', '1.1.3', '1.2.1', '1.2.2', '1.2.3', '1.2.4', '1.2.5', '1.3.1', '1.3.2'],
  ...['1.4.1', '1.4.2', '1.5.1', '1.5.2', '1.6.1', '2.1.1', '2.1.2', '2.1.3', '2.2.1', '2.2.2'],
  ...['2.2.3', '2.3.1', '2.3.2', '2.4.1', '2.5.1', '2.5.2'],
];
const units = tree?.data.topics ?? [];
const leaves = units.flatMap((u) => u.children ?? []);

test('GCSE Computer Science offers OCR J277, with no tiers', () => {
  assert.ok(subject, 'content/subjects should hold gcse-computer-science');
  assert.equal(subject.data.level, 'GCSE');
  assert.deepEqual(subject.data.boards, [{ board: 'ocr', spec_code: 'J277' }]);
});

test('the J277 tree is valid content and stays draft', async () => {
  assert.ok(tree, 'content/topic-trees should hold gcse-computer-science-ocr-j277');
  assert.equal(tree.data.subject, 'gcse-computer-science');
  assert.equal(tree.data.specification.code, 'J277');
  assert.equal(tree.data.verification.status, 'draft');
  assert.deepEqual(await validateContent(content, {}), []);
});

test('it has the seventy approved topics in eleven units', () => {
  const counts = Object.fromEntries(
    units.map((u) => [u.id.replace('gcse-cs-ocr-', '').replace('-', '.'), u.children.length]),
  );
  assert.deepEqual(counts, UNITS);
  assert.equal(leaves.length, 70);
  assert.equal(new Set(leaves.map((l) => l.title)).size, 70);
});

test('every J277 subsection has at least one topic, and no topic names another', () => {
  assert.deepEqual([...new Set(leaves.flatMap((l) => l.spec_ref))].sort(), SUBSECTIONS.sort());
  for (const u of units) {
    for (const l of u.children) {
      assert.equal(l.spec_ref.length, 1, l.id);
      assert.ok(l.id.startsWith(`gcse-cs-ocr-${l.spec_ref[0].replaceAll('.', '-')}-`), l.id);
      assert.ok(l.id.startsWith(`${u.id}-`), l.id);
      assert.ok(!l.higher_only, l.id);
    }
  }
});

// Lead ruling 2026-12-01 (docs/research/ocr-terms-2026-11.md): OCR is cited by location only.
test('every topic cites the specification by location only, at a checkable place', () => {
  for (const l of leaves) {
    const ocr = l.citations.filter((c) => c.url === SPEC_URL);
    assert.equal(ocr.length, 1, l.id);
    const [c] = ocr;
    assert.equal(c.source_type, 'location', l.id);
    assert.ok(!c.quote && !c.retrieved_at && !c.sha256, `${l.id} quotes OCR`);
    const at = c.location.match(/^J277 (\S+) \(page (\d+); PDF page (\d+)\)$/);
    assert.ok(at, `${l.id}: ${c.location}`);
    assert.equal(at[1], l.spec_ref[0], l.id);
    assert.equal(Number(at[3]), Number(at[2]) + 2, l.id);
  }
});

test('a topic quotes the DfE line that covers it, or is on the list with none', () => {
  const without = [];
  for (const l of leaves) {
    const others = l.citations.filter((c) => c.url !== SPEC_URL);
    assert.ok(others.length <= 1, l.id);
    if (others.length === 0) without.push(l.title);
    for (const c of others) {
      assert.equal(c.url, DFE_URL, l.id);
      assert.equal(c.source_type, 'dfe_subject_content', l.id);
      assert.ok(c.quote && c.retrieved_at && c.location, l.id);
      assert.deepEqual(c.supports, ['topic'], l.id);
    }
  }
  assert.deepEqual(without, [
    'Virtual memory',
    'Compression',
    'The internet, DNS and the cloud',
    'Star and mesh networks',
    'IP and MAC addresses',
    'Compilers and interpreters',
    'Programming tools (IDEs)',
  ]);
});
