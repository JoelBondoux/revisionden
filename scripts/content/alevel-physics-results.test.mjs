// A-Level Physics standard results (S9; lead, 2026-12-11): the 79 numbered lines of
// docs/drafts/alevel-physics-equations-constants.md as data, in the draft's order. The owner
// accepted that wording, so every statement is built from the draft's own table cells and this
// test rebuilds it from the draft: a changed word in either place fails here.
// Nothing is approved in this file by a build session: the lead records the owner's approval.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './validate.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '../..');
const content = await loadContent(join(ROOT, 'content'));
const draft = await readFile(
  join(ROOT, 'docs/drafts/alevel-physics-equations-constants.md'),
  'utf8',
);

const DFE_ALEVEL =
  'https://assets.publishing.service.gov.uk/media/5a807949e5274a2e8ab50599/Science_AS_and_level_formatted.pdf';
const DFE_ALEVEL_SHA = '9c86fcfa5a026fad5a36bffae3edb31900b4b37cd7901185abc19c89a6f10d61';
const BUILD_ON =
  'AS and A level science specifications must build on the skills, knowledge and understanding set out in the GCSE criteria/content for science.';
const BIPM = 'https://doi.org/10.59161/AUEZ1291';

/** The numbered rows of the draft: line number -> { headers, cells }. */
function draftRows() {
  const rows = new Map();
  let headers = null;
  for (const line of draft.split('\n')) {
    if (!line.startsWith('|')) {
      headers = null;
      continue;
    }
    const cells = line
      .slice(1, -1)
      .split('|')
      .map((c) => c.trim());
    if (cells[0] === '#') headers = cells;
    else if (headers && /^\d+$/.test(cells[0])) rows.set(Number(cells[0]), { headers, cells });
  }
  return rows;
}
const rows = draftRows();
const file = content.standardResults.find((f) => f.data.subject === 'alevel-physics');
const results = file?.data.results ?? [];
const line = (n) => results[n - 1];
const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
const leafByRef = new Map();
(function walk(nodes) {
  for (const n of nodes) {
    if (n.children) walk(n.children);
    else leafByRef.set(n.spec_ref[0], n);
  }
})(content.topicTrees.find((t) => t.data.id === 'alevel-physics-aqa').data.topics);

/** The statement for a draft row: its cells joined under their own column headings. */
function statementFor(n) {
  const { headers: h, cells: c } = rows.get(n);
  if (n <= 16 || n >= 40) return `${c[1]}. ${h[2]}: ${c[2]}.`;
  if (n <= 33) return `${c[1]}. ${h[3]}: ${c[3]}.`;
  return `${c[1]}. ${h[2]}: ${c[2]}. ${h[3]}: ${c[3]}. ${h[4]}: ${c[4]}. ${h[5]}: ${c[5]}.`;
}

test('the draft still has its 79 numbered lines', () => {
  assert.deepEqual([...rows.keys()], range(1, 79));
});

test('there are 79 A-Level Physics results, one per draft line, in the draft order', () => {
  assert.ok(file, 'content/standard-results/alevel-physics.json should exist');
  assert.equal(results.length, 79);
  const ids = results.map((r) => r.id);
  assert.equal(new Set(ids).size, 79, 'ids are unique');
  for (const id of ids) assert.match(id, /^alevel-physics-result-[a-z0-9-]+$/);
});

test('every statement is the wording of its draft line, unchanged', () => {
  for (const n of range(1, 79)) assert.equal(line(n).statement, statementFor(n), `line ${n}`);
});

test('every result has a question to ask and its own draft line in the record', () => {
  for (const n of range(1, 79)) {
    assert.match(line(n).ask, /\?$/, `line ${n}`);
    const note = line(n).verification.checks.find((c) => c.name === 'grounded-writing');
    assert.match(note?.notes ?? '', new RegExp(`^Draft line ${n}\\b`), `line ${n}`);
  }
});

// The owner read the list on 2026-12-09 and accepted lines 1 to 79, with wording notes on ten
// equations. Those ten lines were reworded from the notes, and the owner read and accepted the
// new wording on 2026-12-11. Quote-route lines wait for the "quote states the result" check.
const REWORDED_AFTER_SIGN_OFF = [50, 53, 62, 71, 73, 74, 75, 76, 77, 79];
// Lines 73 and 75 say "magnitude" but use signed charges, so the formula as written can be
// negative (review finding, 2026-12-11). They are back to draft until the owner approves a fix.
const HELD_FOR_REWORDING = [73, 75];

test('44 definitions are approved and verified, each on the wording the owner read; lines 73, 75 and the quoted lines are not', () => {
  let approved = 0;
  for (const n of range(1, 79)) {
    const r = line(n);
    const human = r.verification.checks.filter((c) => c.name === 'human-approval');
    assert.equal(r.verification.version, 1, r.id);
    for (const c of r.verification.checks) assert.equal(c.result, 'pass', `${r.id}: ${c.name}`);
    if (r.route === 'definition' && !HELD_FOR_REWORDING.includes(n)) {
      approved += 1;
      assert.equal(r.verification.status, 'verified', r.id);
      assert.equal(human.length, 1, r.id);
      assert.equal(human[0].tool, 'human:owner', r.id);
      const reworded = REWORDED_AFTER_SIGN_OFF.includes(n);
      assert.equal(
        human[0].tool_version,
        `sign-off ${reworded ? '2026-12-11' : '2026-12-09'}`,
        r.id,
      );
      assert.match(
        human[0].notes,
        reworded ? /"yes to the ten wordings/ : /"1 to 39: yes\."|"40 to 79: yes, with notes on/,
        r.id,
      );
    } else {
      assert.equal(r.verification.status, 'draft', r.id);
      assert.equal(human.length, 0, r.id);
      for (const c of r.verification.checks) assert.doesNotMatch(c.tool, /^human:/, r.id);
    }
  }
  assert.equal(approved, 44);
});

test('every quoted citation passed the quote check; the BIPM constants have none to check', () => {
  for (const n of range(1, 79)) {
    const names = line(n)
      .verification.checks.map((c) => c.name)
      .filter((name) => name !== 'human-approval');
    const expected =
      n >= 34 && n <= 39 ? ['grounded-writing'] : ['grounded-writing', 'quote-check'];
    assert.deepEqual(names, expected, `line ${n}`);
  }
});

test('lines 1 to 16 quote the DfE A-level document, which writes the equation', () => {
  let previous;
  for (const n of range(1, 16)) {
    const r = line(n);
    const { cells } = rows.get(n);
    const [, quoted, same, page] = cells[4].match(/^(?:"(.+)"|(same line as \d+)) \((\d+)\)$/);
    const quote = same ? previous : quoted;
    previous = quote;
    assert.equal(r.route, 'quote', r.id);
    assert.equal(r.needs_human_approval, undefined, r.id);
    assert.equal(r.citations.length, 1, r.id);
    const [c] = r.citations;
    assert.equal(c.source_type, 'dfe_subject_content', r.id);
    assert.equal(c.url, DFE_ALEVEL, r.id);
    assert.equal(c.sha256, DFE_ALEVEL_SHA, r.id);
    assert.equal(c.quote, quote, r.id);
    assert.equal(c.location, leafByRef.get(cells[5]).citations[0].location, r.id);
    assert.ok(c.location.endsWith(`(page ${page})`), `${r.id}: ${c.location}`);
    assert.deepEqual(c.supports, ['answer'], r.id);
  }
});

test('lines 17 to 33 rest on the DfE GCSE equation and the "build on" paragraph', () => {
  const gcse = content.standardResults.find((f) => f.data.subject === 'gcse-physics').data.results;
  for (const n of range(17, 33)) {
    const r = line(n);
    const quote = rows.get(n).cells[2].match(/^"(.+)" \(\d+\)$/)[1];
    const stating = gcse.find((g) => g.citations[0].quote === quote)?.citations[0];
    assert.ok(stating, `line ${n}: the GCSE result with this quote`);
    assert.equal(r.route, 'quote', r.id);
    assert.equal(r.needs_human_approval, undefined, r.id);
    assert.equal(r.citations.length, 2, r.id);
    assert.deepEqual(r.citations[0], stating, r.id);
    const scope = r.citations[1];
    assert.equal(scope.url, DFE_ALEVEL, r.id);
    assert.equal(scope.quote, BUILD_ON, r.id);
    assert.match(scope.location, /paragraph 3 \(page 3\)$/, r.id);
    assert.deepEqual(scope.supports, ['topic'], r.id);
  }
});

test('lines 34 to 39 are constants cited to BIPM, each for individual approval', () => {
  for (const n of range(34, 39)) {
    const r = line(n);
    assert.equal(r.route, 'definition', r.id);
    assert.equal(r.needs_human_approval, true, r.id);
    assert.equal(r.citations.length, 1, r.id);
    const [c] = r.citations;
    assert.equal(c.source_type, 'other_authoritative', r.id);
    assert.equal(c.url, BIPM, r.id);
    assert.equal(c.location, rows.get(n).cells[6], r.id);
    assert.equal(c.quote, undefined, `${r.id}: BIPM is cited by location`);
  }
});

test('lines 40 to 79 are definitions that cite only the DfE bullet naming the topic', () => {
  for (const n of range(40, 79)) {
    const r = line(n);
    const ref = rows.get(n).cells[4].match(/^DfE-[A-Za-z0-9.]+[0-9]/)[0];
    assert.equal(r.route, 'definition', r.id);
    assert.equal(r.needs_human_approval, true, r.id);
    assert.deepEqual(r.citations, leafByRef.get(ref).citations, `${r.id}: ${ref}`);
    assert.deepEqual(r.citations[0].supports, ['topic'], r.id);
  }
});

test('no board document is cited and the constants with no source are held back', () => {
  const text = JSON.stringify(file.data);
  assert.doesNotMatch(text, /aqa\.org\.uk|pearson|ocr\.org\.uk|wikipedia|nist\.gov/i);
  // Held, not in the data (no permitted source): G, the permittivity of free space, the masses
  // of the electron, proton and neutron, and the atomic mass unit. A value for any of them
  // would need a seventh constant line or a number such as 6.67 or 8.85 in a statement.
  assert.equal(results.filter((r) => /^[^.]+\. Symbol: /.test(r.statement)).length, 6);
  assert.doesNotMatch(text, /6\.67|8\.85|9\.11|1\.67|1\.66/);
});
