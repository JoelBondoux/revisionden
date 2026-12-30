// The real GCSE Biology fact table (S8): 250 rows. The first 171 were reviewed by the owner in three batches
// and model-checked on 2026-12-09 (docs/drafts/biology-fact-rows-model-check.md). The owner's
// approvals were recorded by the lead on 2026-12-09, never by a build session. Nine rows were
// added and two reworded on 2026-12-28 from the owner's reviews of the question sets, and 26 more
// (the nervous system, reflexes, the eye and photosynthesis) later that day. Another 28 (light
// in the eye, photosynthesis, the brain, hormones and homeostasis) and two (percentiles and the inverse square law) came on 2026-12-29, and 14
// (blood glucose and diabetes) on 2026-12-30: 218 rows are verified; the 28 held NHS-cited rows and the four USGS rows stay draft.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadContent, validateContent } from './validate.mjs';
import { factHash, quotesHash, usableFactRows } from './fact-tables.mjs';

const USGS_ROWS = [100, 107, 108, 109];
// Reworded after they were verified, so they are at version 2.
const REWORDED_ROWS = [51, 53];
// Added or reworded from 2026-12-28 to 2026-12-30; Gemini was asked by hand in its own app, not through the tool.
const ASKED_BY_HAND = [
  51, 53, 177, 178, 179, 180, 181, 182, 183, 184, 185, 190, 191, 192, 193, 194, 195, 196, 198, 199,
  200, 203, 204, 205, 206, 207, 208, 209, 210, 211, 212, 213, 214, 215, 216, 217, 218, 219, 220,
  221, 223, 224, 225, 226, 227, 228, 231, 233, 237, 239, 245, 248, 249,
];

const CONTENT = join(dirname(fileURLToPath(import.meta.url)), '../../content');
const content = await loadContent(CONTENT);
const table = content.factTables.find((t) => t.data.subject === 'gcse-biology');
const rows = table?.data.rows ?? [];
const count = (list, key) =>
  list.reduce((acc, x) => ({ ...acc, [key(x)]: (acc[key(x)] ?? 0) + 1 }), {});
const host = (c) => new URL(c.url).hostname;

// Hosts the lead has permitted for biology fact rows (docs/research/biology-sources-terms-2026-12.md).
const PERMITTED = [
  'assets.publishing.service.gov.uk',
  'www.nhs.uk',
  'www.genome.gov',
  'www.cancer.gov',
  'medlineplus.gov',
  'www.nhlbi.nih.gov',
  'training.seer.cancer.gov',
  'www.usgs.gov',
  'www.niddk.nih.gov',
  'science.gsfc.nasa.gov',
];

test('the biology fact table is valid content', async () => {
  assert.ok(table, 'content/fact-tables should hold the gcse-biology table');
  assert.deepEqual(await validateContent(content, {}), []);
});

test('it has 250 rows: 12 stated by the DfE, 69 by another official source, 169 curriculum-cited', () => {
  assert.equal(rows.length, 250);
  assert.deepEqual(
    count(rows, (r) => r.source_route),
    { official: 69, curriculum: 169, dfe: 12 },
  );
  assert.deepEqual(
    count(rows, (r) => r.tier),
    { foundation: 225, higher: 25 },
  );
});

test("every row carries the owner's approval of its present wording, recorded by the lead", () => {
  for (const r of rows) {
    const approvals = r.verification.checks.filter((c) => c.name === 'human-approval');
    assert.equal(approvals.length, 1, r.id);
    assert.equal(approvals[0].result, 'pass', r.id);
    assert.equal(approvals[0].tool, 'human:owner', r.id);
    assert.equal(approvals[0].statement_sha256, factHash(r.statement), r.id);
    assert.equal(r.verification.version, REWORDED_ROWS.includes(r.draft_row) ? 2 : 1, r.id);
  }
});

test('218 rows are verified; the 28 held NHS rows and the four USGS rows stay draft and unusable', () => {
  const draft = rows.filter((r) => r.verification.status === 'draft');
  assert.deepEqual(
    draft.map((r) => r.draft_row),
    rows.filter((r) => r.held === true || USGS_ROWS.includes(r.draft_row)).map((r) => r.draft_row),
  );
  assert.equal(draft.length, 32);
  const verified = rows.filter((r) => r.verification.status === 'verified');
  assert.equal(verified.length, 218);
  assert.deepEqual(
    // Only this table: other subjects' fact tables have their own tests.
    usableFactRows({ factTables: [table] }).map((r) => r.id),
    verified.map((r) => r.id),
  );
});

test('each row keeps the number the owner read it under, and the five dropped rows are not here', () => {
  const numbers = rows.map((r) => r.draft_row);
  assert.equal(new Set(numbers).size, 250);
  for (const dropped of [9, 64, 67, 121, 122]) assert.ok(!numbers.includes(dropped), `${dropped}`);
  assert.ok(numbers.every((n) => n >= 1 && n <= 255));
  for (const r of rows) {
    assert.ok(r.id.startsWith(`${r.topic.replace('gcse-biology-', 'gcse-biology-fact-')}-`), r.id);
  }
});

test('every curriculum row has passed both model checks on its present wording and DfE line', () => {
  for (const r of rows.filter((x) => x.source_route === 'curriculum')) {
    const scope = r.citations.find((c) => c.role === 'scope');
    const checks = r.verification.checks.filter((c) => c.name.startsWith('model-fact-check:'));
    assert.deepEqual(
      checks.map((c) => `${c.name} ${c.result}`),
      ['model-fact-check:openai pass', 'model-fact-check:gemini pass'],
      r.id,
    );
    for (const c of checks) {
      assert.equal(c.statement_sha256, factHash(r.statement), r.id);
      assert.equal(c.scope_quote_sha256, factHash(scope.quote), r.id);
      assert.ok(c.tool.startsWith(`${c.name.split(':')[1]}:`), r.id);
    }
  }
});

test('a check made by hand in the Gemini app says so', () => {
  const byHand = rows.filter((r) =>
    r.verification.checks.some((c) => c.tool === 'gemini:app-by-hand'),
  );
  assert.deepEqual(
    byHand.map((r) => r.draft_row).sort((a, b) => a - b),
    ASKED_BY_HAND,
  );
});

test('every row has a quote check on its present quotes; only the four citing the USGS page failed', () => {
  const failed = [];
  for (const r of rows) {
    const checks = r.verification.checks.filter((c) => c.name === 'quote-check');
    assert.equal(checks.length, 1, r.id);
    assert.equal(checks[0].quotes_sha256, quotesHash(r), r.id);
    if (checks[0].result !== 'pass') failed.push(r);
  }
  assert.deepEqual(
    failed.map((r) => r.draft_row),
    USGS_ROWS,
  );
  // That page refuses our fetch (HTTP 403), so its quotes are unconfirmed by the tool.
  for (const r of failed) {
    const check = r.verification.checks.find((c) => c.name === 'quote-check');
    assert.match(check.notes, /usgs\.gov.*HTTP 403/);
  }
});

test('every row with an NHS citation in any role is held, and only those', () => {
  // The lead's ruling (2026-12-08): no NHS-cited row ships until the solicitor has read the NHS
  // terms. That covers a partial NHS quote on a curriculum row as much as a stating one.
  const nhsCited = (r) => r.citations.some((c) => host(c) === 'www.nhs.uk');
  const nhsOnly = (r) =>
    r.source_route === 'official' &&
    r.citations.filter((c) => c.role === 'states').every((c) => host(c) === 'www.nhs.uk');
  const held = rows.filter((r) => r.held === true);
  assert.equal(held.length, 28);
  assert.deepEqual(
    held.map((r) => r.id),
    rows.filter(nhsCited).map((r) => r.id),
  );
  assert.equal(rows.filter(nhsOnly).length, 14);
  for (const r of held) assert.equal(r.verification.status, 'draft', r.id);
});

test('every citation is to a permitted source, and none is to an exam board', () => {
  for (const r of rows) {
    for (const c of r.citations) assert.ok(PERMITTED.includes(host(c)), `${r.id}: ${c.url}`);
    assert.ok(
      r.citations.some((c) => c.source_type === 'dfe_subject_content'),
      r.id,
    );
  }
  assert.doesNotMatch(JSON.stringify(table.data), /aqa|pearson|ocr\.org|oaknational|openstax/i);
});

test('the rows that were re-cited or reworded keep their earlier version on record', () => {
  const changed = rows.filter((r) => r.superseded).map((r) => r.draft_row);
  assert.deepEqual(changed, [12, 51, 53, 117, 138]);
  const reworded = rows.find((r) => r.draft_row === 138);
  assert.equal(
    reworded.statement,
    'An antibody is specific: it works against one antigen and not against others.',
  );
  assert.match(reworded.superseded[0].statement, /one kind of pathogen/);
});

test('the eight questions that were waiting for a fact now rest on it', () => {
  const waiting = {
    '3-2-7-0103': '5-1-2-002',
    '4-1-3-0101': '4-1-3-006',
    '4-1-3-0102': '4-1-3-007',
    '4-1-4-0103': '4-1-4-004',
    '5-1-1-0102': '5-1-1-004',
    '5-1-1-0103': '5-1-1-005',
    '5-1-2-0101': '5-1-2-002',
    '5-1-2-0103': '5-1-2-002',
  };
  const items = new Map(content.items.map((i) => [i.data.id, i.data]));
  for (const [item, fact] of Object.entries(waiting)) {
    const relies = items.get(`gcse-biology-${item}`).relies_on_facts;
    assert.ok(relies.includes(`gcse-biology-fact-${fact}`), item);
  }
});
