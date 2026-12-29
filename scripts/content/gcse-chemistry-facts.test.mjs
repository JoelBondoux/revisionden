// The real GCSE Chemistry fact table (S8): 21 formulas and 8 balanced equations on the
// curriculum route. The owner approved all 29 on 2026-12-10 (recorded by the lead, never by a
// build session); a thirtieth row, on hydrochloric acid, was dropped. Rows 31 to 70 are the
// facts behind the hand-written questions: approved by the owner on 2026-12-29, and drafts until their
// model and quote checks have run. Rows from 71 on still wait for the owner.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent } from './validate.mjs';
import { factHash, usableFactRows } from './fact-tables.mjs';

const CONTENT = join(dirname(fileURLToPath(import.meta.url)), '../../content');
const content = await loadContent(CONTENT);
const table = content.factTables.find((t) => t.data.subject === 'gcse-chemistry');
const allRows = table?.data.rows ?? [];
const rows = allRows.filter((r) => r.draft_row <= 30);
const readRows = allRows.filter((r) => r.draft_row > 30 && r.draft_row <= 70);
const newRows = allRows.filter((r) => r.draft_row > 70);

// Atoms on one side of an equation: "2Mg + O2" -> { Mg: 2, O: 2 }.
function atoms(side) {
  const total = {};
  for (const term of side.split(' + ')) {
    const [, n, formula] = term.trim().match(/^(\d*)(.+)$/);
    for (const [, element, k] of formula.matchAll(/([A-Z][a-z]?)(\d*)/g)) {
      total[element] = (total[element] ?? 0) + Number(n || 1) * Number(k || 1);
    }
  }
  return total;
}

test('29 rows: 21 formulas and 8 equations, numbered as the owner read them, row 22 dropped', () => {
  assert.equal(rows.length, 29);
  assert.deepEqual(
    rows.map((r) => r.draft_row),
    [...Array(30).keys()].map((i) => i + 1).filter((n) => n !== 22),
  );
  const formulas = rows.filter((r) => r.topic === 'gcse-chemistry-3-1-1');
  const equations = rows.filter((r) => r.topic === 'gcse-chemistry-3-1-3');
  assert.equal(formulas.length, 21);
  assert.equal(equations.length, 8);
  for (const r of formulas)
    assert.match(r.statement, /^The formula of .+ is [A-Za-z0-9]+\.$/, r.id);
  for (const r of equations)
    assert.match(r.statement, /^The balanced equation for .+ is .+\.$/, r.id);
});

test('every equation has the same atoms on both sides', () => {
  for (const r of rows.filter((x) => x.topic === 'gcse-chemistry-3-1-3')) {
    const equation = r.statement.match(/ is (.+)\.$/)[1];
    const [left, right] = equation.split(/ [→⇌] /);
    assert.ok(right, r.id);
    assert.deepEqual(atoms(left), atoms(right), r.statement);
  }
});

test('every row is on the curriculum route, cites only the DfE line it falls under, and is verified', () => {
  for (const r of rows) {
    assert.equal(r.source_route, 'curriculum', r.id);
    assert.notEqual(r.held, true, r.id);
    assert.deepEqual(
      r.citations.map((c) => [c.role, new URL(c.url).hostname]),
      [['scope', 'assets.publishing.service.gov.uk']],
      r.id,
    );
    assert.equal(r.verification.status, 'verified', r.id);
    const approvals = r.verification.checks.filter((c) => c.name === 'human-approval');
    assert.equal(approvals.length, 1, r.id);
    assert.equal(approvals[0].tool, 'human:owner', r.id);
    assert.equal(approvals[0].statement_sha256, factHash(r.statement), r.id);
  }
  assert.deepEqual(
    usableFactRows({ factTables: [table] }).map((r) => r.id),
    rows.map((r) => r.id),
  );
});

test('rows 31 to 70, behind the hand-written questions, are approved by the owner and still drafts', () => {
  assert.deepEqual(
    readRows.map((r) => r.draft_row),
    [...Array(40).keys()].map((i) => i + 31),
  );
  for (const r of readRows) {
    assert.match(r.topic, /^gcse-chemistry-(1-1-[345]|1-2-[26]|2-2-[125])$/, r.id);
    assert.equal(r.source_route, 'curriculum', r.id);
    assert.deepEqual(
      r.citations.map((c) => c.role),
      ['scope'],
      r.id,
    );
    assert.equal(r.verification.status, 'draft', r.id);
    const approvals = r.verification.checks.filter((c) => c.name === 'human-approval');
    assert.equal(approvals.length, 1, r.id);
    assert.equal(approvals[0].tool, 'human:owner', r.id);
    assert.equal(approvals[0].statement_sha256, factHash(r.statement), r.id);
  }
});

test('rows 71 to 86, on structures and states, are drafts that wait for the owner', () => {
  assert.deepEqual(
    newRows.map((r) => r.draft_row),
    [...Array(16).keys()].map((i) => i + 71),
  );
  for (const r of newRows) {
    assert.match(r.topic, /^gcse-chemistry-2-(1-[12]|3-3|4-2)$/, r.id);
    assert.equal(r.source_route, 'curriculum', r.id);
    assert.equal(r.verification.status, 'draft', r.id);
    assert.ok(!r.verification.checks.some((c) => c.name === 'human-approval'), r.id);
  }
});
