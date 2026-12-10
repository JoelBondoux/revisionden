// Fact tables (decision 0010; curriculum route, decision 0015): content/fact-tables/<subject>.json.
// The rules follow docs/VERIFICATION.md section 3, "Fact tables". A row is one short statement
// that a person approves once; it is verified by one of two routes, and its source_route says
// which: an official source states it (dfe, official), or it is curriculum-cited and
// human-approved (curriculum), which also needs two model checks from two providers.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { immutabilityErrors, loadContent, validateContent } from './validate.mjs';
import { factHash, quotesHash, usableFactRows } from './fact-tables.mjs';
import { citation, draft } from './test-helpers.mjs';

const DFE_URL = 'https://assets.publishing.service.gov.uk/media/example/GCSE_single_science.pdf';
const SHA = 'a'.repeat(64);
const SCOPE_QUOTE = 'explain how water and mineral ions are taken up by plants';
const STATEMENT = 'Root hair cells take in water from the soil by osmosis.';

const subject = (id = 'gcse-biology') => ({
  id,
  name: id,
  level: 'GCSE',
  boards: [{ board: 'aqa', spec_code: '8461', tiers: ['foundation', 'higher'] }],
});

const leaf = (id, extra = {}) => ({
  id,
  title: `Leaf ${id}`,
  spec_ref: [id.toUpperCase()],
  citations: [citation({ supports: ['topic'] })],
  ...extra,
});

const tree = (subjectId = 'gcse-biology') => ({
  id: `${subjectId}-aqa`,
  subject: subjectId,
  board: 'aqa',
  tier_flags: 'provisional',
  specification: { code: 'DfE', title: 'GCSE subject content', url: DFE_URL },
  verification: draft(),
  topics: [
    {
      id: `${subjectId}-1`,
      title: 'Section',
      children: [leaf(`${subjectId}-1-1`), leaf(`${subjectId}-1-2`, { higher_only: true })],
    },
  ],
});

const dfe = (role, overrides = {}) => ({
  role,
  source_type: 'dfe_subject_content',
  publisher: 'Department for Education',
  title: 'Biology, Chemistry and Physics: GCSE subject content',
  document_ref: 'June 2015 (file updated May 2019)',
  url: DFE_URL,
  location: 'Biology: Transport systems (page 11)',
  quote: SCOPE_QUOTE,
  retrieved_at: '2026-12-08',
  sha256: SHA,
  ...overrides,
});

const other = (role, overrides = {}) =>
  dfe(role, {
    source_type: 'other_authoritative',
    publisher: 'National Human Genome Research Institute',
    title: 'Talking Glossary',
    document_ref: 'genome.gov, read 2026-12-08',
    url: 'https://www.genome.gov/genetics-glossary/Cell',
    location: 'Definition',
    quote: 'Root hair cells take in water by osmosis',
    sha256: undefined,
    ...overrides,
  });

const row = (overrides = {}) => ({
  id: 'gcse-biology-fact-1-1-001',
  draft_row: 96,
  topic: 'gcse-biology-1-1',
  statement: STATEMENT,
  tier: 'foundation',
  source_route: 'curriculum',
  citations: [dfe('scope')],
  verification: draft(),
  ...overrides,
});

const check = (name, extra = {}) => ({
  name,
  result: 'pass',
  tool: name.startsWith('model-fact-check:') ? `${name.split(':')[1]}:some-model` : 'tool',
  tool_version: '1',
  at: '2026-12-09T13:22:19Z',
  ...extra,
});
const onRow = (r, extra = {}) => ({
  statement_sha256: factHash(r.statement),
  scope_quote_sha256: factHash(r.citations.find((c) => c.role === 'scope')?.quote ?? ''),
  ...extra,
});

/** The checks of a fully verified curriculum row; change one to see it refused. */
const curriculumChecks = (r, change = (list) => list) =>
  change([
    check('quote-check', { quotes_sha256: quotesHash(r) }),
    check('human-approval', { tool: 'human:owner', statement_sha256: factHash(r.statement) }),
    check('model-fact-check:openai', onRow(r)),
    check('model-fact-check:gemini', onRow(r)),
  ]);

const verifiedRow = (overrides = {}, change) => {
  const base = row(overrides);
  return {
    ...base,
    verification: { status: 'verified', version: 1, checks: curriculumChecks(base, change) },
  };
};

const table = (rows, subjectId = 'gcse-biology') => ({ subject: subjectId, rows });

/** A copy of an object without the named keys. */
const without = (object, ...keys) =>
  Object.fromEntries(Object.entries(object).filter(([key]) => !keys.includes(key)));

const contentWith = (tables, extra = {}) => ({
  subjects: [{ file: 'subjects/gcse-biology.json', data: subject() }],
  topicTrees: [{ file: 'topic-trees/gcse-biology-aqa.json', data: tree() }],
  items: [],
  markSchemes: [],
  diagrams: [],
  learnLinks: [],
  standardResults: [],
  factTables: tables.map((data, i) => ({ file: `fact-tables/t${i}.json`, data })),
  loadErrors: [],
  ...extra,
});

const errorsFor = async (rows, extra) =>
  (await validateContent(contentWith([table(rows)], extra), {})).map((e) => e.message);

const refused = async (rows, pattern, extra) => {
  const errors = await errorsFor(rows, extra);
  assert.ok(
    errors.some((m) => pattern.test(m)),
    `expected ${pattern}, got: ${errors.join(' | ') || 'no errors'}`,
  );
};

test('a draft curriculum row that cites its DfE line for scope is valid', async () => {
  assert.deepEqual(await errorsFor([row()]), []);
});

test('fact tables are read from content/fact-tables', async () => {
  const root = mkdtempSync(join(tmpdir(), 'fact-tables-'));
  for (const folder of ['subjects', 'topic-trees', 'fact-tables']) mkdirSync(join(root, folder));
  writeFileSync(join(root, 'subjects/gcse-biology.json'), JSON.stringify(subject()));
  writeFileSync(join(root, 'topic-trees/gcse-biology-aqa.json'), JSON.stringify(tree()));
  writeFileSync(join(root, 'fact-tables/gcse-biology.json'), JSON.stringify(table([row()])));
  const content = await loadContent(root);
  assert.equal(content.factTables.length, 1);
  assert.deepEqual(await validateContent(content, {}), []);
  writeFileSync(
    join(root, 'fact-tables/gcse-biology.json'),
    JSON.stringify(table([row({ source_route: 'none' })])),
  );
  assert.notDeepEqual(await validateContent(await loadContent(root), {}), []);
});

test('the schema refuses a route that is not dfe, official or curriculum', async () => {
  await refused([row({ source_route: 'none' })], /source_route|allowed values/);
});

test('the schema refuses a row with no citation, and a citation with no role', async () => {
  await refused([row({ citations: [] })], /citations/);
  await refused([row({ citations: [without(dfe('scope'), 'role')] })], /role/);
});

test('a row id starts with <subject>-fact-, and no id or statement is used twice', async () => {
  await refused([row({ id: 'gcse-biology-row-1' })], /must start with gcse-biology-fact-/);
  await refused(
    [row(), row({ statement: 'Another fact about roots.' })],
    /gcse-biology-fact-1-1-001 is declared more than once/,
  );
  await refused(
    [row(), row({ id: 'gcse-biology-fact-1-1-002' })],
    /same statement as gcse-biology-fact-1-1-001/,
  );
});

test('an id may not be reused in another fact-table file', async () => {
  const content = contentWith([table([row()]), table([row({ statement: 'Another fact.' })])]);
  const errors = (await validateContent(content, {})).map((e) => e.message);
  assert.ok(
    errors.some((m) => /declared more than once/.test(m)),
    errors.join(' | '),
  );
});

test('a fact table names an existing subject, and each row sits on a leaf of its tree', async () => {
  const unknown = contentWith([table([row()], 'gcse-geology')]);
  assert.ok((await validateContent(unknown, {})).some((e) => /unknown subject/.test(e.message)));
  await refused([row({ topic: 'gcse-biology-1' })], /is not a leaf of a gcse-biology topic tree/);
  await refused([row({ topic: 'gcse-biology-9-9' })], /is not a leaf of a gcse-biology topic tree/);
});

test('a row may not sit on a leaf of another subject', async () => {
  const extra = {
    subjects: [
      { file: 'subjects/gcse-biology.json', data: subject() },
      { file: 'subjects/gcse-chemistry.json', data: subject('gcse-chemistry') },
    ],
    topicTrees: [
      { file: 'topic-trees/gcse-biology-aqa.json', data: tree() },
      { file: 'topic-trees/gcse-chemistry-aqa.json', data: tree('gcse-chemistry') },
    ],
  };
  await refused(
    [row({ topic: 'gcse-chemistry-1-1' })],
    /is not a leaf of a gcse-biology topic tree/,
    extra,
  );
});

test('a Foundation row is refused on a Higher-only leaf; a Higher row is allowed there', async () => {
  await refused(
    [row({ topic: 'gcse-biology-1-2' })],
    /gcse-biology-1-2 is Higher only, so the row needs tier "higher"/,
  );
  assert.deepEqual(await errorsFor([row({ topic: 'gcse-biology-1-2', tier: 'higher' })]), []);
});

test('the dfe route needs a DfE citation that states the fact, with its quote', async () => {
  assert.deepEqual(await errorsFor([row({ source_route: 'dfe', citations: [dfe('states')] })]), []);
  await refused(
    [row({ source_route: 'dfe', citations: [dfe('scope')] })],
    /the dfe route needs a DfE citation with role "states" and a quote/,
  );
  await refused(
    [row({ source_route: 'dfe', citations: [other('states')] })],
    /the dfe route needs a DfE citation with role "states" and a quote/,
  );
});

test('the official route needs a citation that states the fact, with its quote', async () => {
  const ok = row({ source_route: 'official', citations: [other('states'), dfe('scope')] });
  assert.deepEqual(await errorsFor([ok]), []);
  await refused(
    [row({ source_route: 'official', citations: [dfe('scope')] })],
    /the official route needs a citation with role "states" and a quote/,
  );
  const noQuote = without(other('states'), 'quote', 'retrieved_at');
  await refused(
    [row({ source_route: 'official', citations: [noQuote] })],
    /the official route needs a citation with role "states" and a quote/,
  );
});

test('the curriculum route needs the DfE line it falls under: quote, location and file hash', async () => {
  await refused(
    [row({ citations: [other('partial')] })],
    /the curriculum route needs a DfE citation with role "scope", a quote and the file's sha256/,
  );
  await refused(
    [row({ citations: [dfe('scope', { sha256: undefined })] })],
    /the curriculum route needs a DfE citation with role "scope", a quote and the file's sha256/,
  );
});

test('a partial quote may ride along on the curriculum route but never counts as stating', async () => {
  assert.deepEqual(await errorsFor([row({ citations: [dfe('scope'), other('partial')] })]), []);
  await refused(
    [row({ source_route: 'official', citations: [other('partial'), dfe('scope')] })],
    /the official route needs a citation with role "states" and a quote/,
  );
});

test('a curriculum row with a stating source is refused: the stating source takes precedence', async () => {
  await refused(
    [row({ citations: [dfe('scope'), other('states')] })],
    /a source states this row, so it takes the official route, not curriculum/,
  );
});

test('a fact row never quotes a board, and no quote runs past 50 words', async () => {
  const aqa = other('partial', {
    publisher: 'AQA',
    url: 'https://www.aqa.org.uk/subjects/biology',
  });
  await refused(
    [row({ citations: [dfe('scope'), aqa] })],
    /AQA sources are cited by location only/,
  );
  const long = dfe('scope', { quote: Array.from({ length: 51 }, () => 'word').join(' ') });
  await refused([row({ citations: [long] })], /quote is 51 words/);
});

test('a curriculum row is verified with a quote check, the approval and two model checks', async () => {
  assert.deepEqual(await errorsFor([verifiedRow()]), []);
});

const broken = [
  [
    'has no human approval',
    (list) => list.filter((c) => c.name !== 'human-approval'),
    /a verified row needs a passing human-approval check/,
  ],
  [
    'has no quote check',
    (list) => list.filter((c) => c.name !== 'quote-check'),
    /a verified row needs a passing quote-check check/,
  ],
  [
    'has only one model check',
    (list) => list.filter((c) => c.name !== 'model-fact-check:gemini'),
    /needs passing model checks from two different providers/,
  ],
  [
    'has two checks from one provider',
    (list) =>
      list.map((c) =>
        c.name.endsWith(':gemini')
          ? { ...c, name: 'model-fact-check:openai', tool: 'openai:other' }
          : c,
      ),
    /needs passing model checks from two different providers/,
  ],
  [
    'has a check from the provider that drafted it',
    (list) =>
      list.map((c) =>
        c.name.endsWith(':gemini')
          ? { ...c, name: 'model-fact-check:anthropic', tool: 'anthropic:m' }
          : c,
      ),
    /a model check cannot come from the provider that drafted the row \(anthropic\)/,
  ],
  [
    'has a model check whose tool is another provider',
    (list) => list.map((c) => (c.name.endsWith(':gemini') ? { ...c, tool: 'openai:m' } : c)),
    /model-fact-check:gemini was not run by gemini/,
  ],
  [
    'has a failed model check',
    (list) => list.map((c) => (c.name.endsWith(':gemini') ? { ...c, result: 'fail' } : c)),
    /a verified row has a failed model-fact-check:gemini check/,
  ],
  [
    'has a failed approval',
    (list) => list.map((c) => (c.name === 'human-approval' ? { ...c, result: 'fail' } : c)),
    /a verified row has a failed human-approval check/,
  ],
];
for (const [what, change, pattern] of broken) {
  test(`a verified curriculum row is refused when it ${what}`, async () => {
    await refused([verifiedRow({}, change)], pattern);
  });
}

test('a reworded row with stale checks cannot be verified: checks name the text they were run on', async () => {
  const stale = verifiedRow();
  stale.statement = 'Root hair cells take in water from the soil by active transport.';
  const errors = await errorsFor([stale]);
  for (const name of ['human-approval', 'model-fact-check:openai', 'model-fact-check:gemini']) {
    assert.ok(
      errors.some((m) => m === `${name} was run on a different statement; check the row again`),
      `${name}: ${errors.join(' | ')}`,
    );
  }
});

test('a check with no record of the statement it was run on does not count', async () => {
  const strip = (list) => list.map((c) => without(c, 'statement_sha256'));
  await refused([verifiedRow({}, strip)], /human-approval was run on a different statement/);
});

test('a row whose quotes changed after its quote check cannot be verified', async () => {
  const stale = verifiedRow();
  stale.citations = [{ ...stale.citations[0], location: 'Somewhere else (page 99)' }];
  await refused([stale], /quote-check was run on different quotes; check the row again/);
});

test('a quote check with no record of the quotes it was run on does not count', async () => {
  const strip = (list) => list.map((c) => without(c, 'quotes_sha256'));
  await refused([verifiedRow({}, strip)], /quote-check was run on different quotes/);
});

test('a re-cited row with stale model checks cannot be verified', async () => {
  const stale = verifiedRow();
  stale.citations = [dfe('scope', { quote: 'explain the role of the immune system' })];
  await refused([stale], /model-fact-check:openai was run on a different DfE line/);
});

test('a row on the dfe or official route is verified with a quote check and the approval alone', async () => {
  const base = row({ source_route: 'official', citations: [other('states'), dfe('scope')] });
  const ok = {
    ...base,
    verification: {
      status: 'verified',
      version: 1,
      checks: curriculumChecks(base, (list) => list.slice(0, 2)),
    },
  };
  assert.deepEqual(await errorsFor([ok]), []);
  const noApproval = {
    ...ok,
    verification: { ...ok.verification, checks: ok.verification.checks.slice(0, 1) },
  };
  await refused([noApproval], /a verified row needs a passing human-approval check/);
});

const nhs = (role) =>
  other(role, {
    publisher: 'NHS',
    title: 'Fixture page',
    url: 'https://www.nhs.uk/conditions/fixture/',
  });

for (const role of ['states', 'partial']) {
  test(`a row with an NHS citation with role "${role}" must be held`, async () => {
    const base =
      role === 'states'
        ? row({ source_route: 'official', citations: [nhs('states'), dfe('scope')] })
        : row({ citations: [dfe('scope'), nhs('partial')] });
    await refused(
      [base],
      /a row that cites the NHS website must be held \(held: true\) until its terms are cleared/,
    );
    assert.deepEqual(await errorsFor([{ ...base, held: true }]), []);
  });
}

test('the NHS hold covers any nhs.uk address, and only those', async () => {
  const at = (url) => row({ citations: [dfe('scope'), other('partial', { url })] });
  await refused([at('https://nhs.uk/x')], /must be held/);
  await refused([at('https://digital.nhs.uk/x')], /must be held/);
  assert.deepEqual(await errorsFor([at('https://www.genome.gov/x')]), []);
  assert.deepEqual(await errorsFor([at('https://notnhs.uk/x')]), []);
});

test('the NHS hold cannot be dodged by how the address is written', async () => {
  const at = (url) => row({ citations: [dfe('scope'), other('partial', { url })] });
  // A trailing dot is the same host; so is any mix of upper and lower case.
  await refused([at('https://www.nhs.uk./conditions/x')], /must be held/);
  await refused([at('https://nhs.uk./x')], /must be held/);
  await refused([at('https://WWW.NHS.UK/conditions/x')], /must be held/);
});

test('a citation whose address cannot be read is treated as needing the hold', async () => {
  const at = (url) => row({ citations: [dfe('scope'), other('partial', { url })] });
  const errors = await errorsFor([at('https://[not-a-host/x')]);
  assert.ok(
    errors.some((m) => /address cannot be read, so the row must be held/.test(m)),
    errors.join(' | '),
  );
});

test('a held row can never be verified, and is never among the rows a generator may use', async () => {
  await refused([verifiedRow({ held: true })], /a held row cannot be verified/);
  const usable = verifiedRow();
  const held = row({ id: 'gcse-biology-fact-1-1-002', statement: 'A held fact.', held: true });
  const heldVerified = verifiedRow({
    id: 'gcse-biology-fact-1-1-003',
    statement: 'A held fact marked verified by mistake.',
    held: true,
  });
  const drafted = row({ id: 'gcse-biology-fact-1-1-004', statement: 'A draft fact.' });
  const content = contentWith([table([usable, held, heldVerified, drafted])]);
  assert.deepEqual(
    usableFactRows(content).map((r) => r.id),
    ['gcse-biology-fact-1-1-001'],
  );
});

test('a verified row never changes: an edit needs a new version', async () => {
  const before = contentWith([table([verifiedRow()])]);
  const changed = verifiedRow();
  changed.draft_row = 97;
  const after = contentWith([table([changed])]);
  assert.match(
    immutabilityErrors(before, after)[0].message,
    /verified version 1 was changed; edits need version 2/,
  );
  changed.verification.version = 2;
  assert.deepEqual(immutabilityErrors(before, contentWith([table([changed])])), []);
});

test('earlier wording and checks kept under "superseded" do not count towards verification', async () => {
  const r = verifiedRow({}, (list) => list.filter((c) => !c.name.startsWith('model-fact-check:')));
  r.superseded = [
    {
      date: '2026-12-09',
      reason: 'Reworded by the owner.',
      statement: 'An earlier wording.',
      checks: [check('model-fact-check:openai'), check('model-fact-check:gemini')],
    },
  ];
  await refused([r], /needs passing model checks from two different providers/);
});
