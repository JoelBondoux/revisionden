// Items that rely on fact rows (lead 2026-12-11): an item lists the rows it rests on in
// relies_on_facts and pins each one by the SHA-256 of its statement in
// verification.relies_on_fact_hashes, as relies_on and relies_on_hashes do for standard results.
// A row must exist and not be held; a reworded row makes the item stale; and an item cannot be
// verified while a row it uses is not verified (a verified row is owner-approved and never held).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateContent } from './validate.mjs';
import { factHash } from './fact-tables.mjs';
import { citation, draft, quotedCitation, verified } from './test-helpers.mjs';

const ROW_ID = 'gcse-chemistry-fact-1-1-001';
const ITEM_ID = 'gcse-chemistry-1-1-0001';
const STATEMENT = 'The formula of water is H2O.';

const subject = {
  id: 'gcse-chemistry',
  name: 'Chemistry',
  level: 'GCSE',
  boards: [{ board: 'aqa', spec_code: '8462', tiers: ['foundation', 'higher'] }],
};

const tree = {
  id: 'gcse-chemistry-aqa',
  subject: 'gcse-chemistry',
  board: 'aqa',
  tier_flags: 'checked',
  specification: { code: 'DfE', title: 'GCSE subject content', url: 'https://example.org/spec' },
  verification: draft(),
  topics: [
    {
      id: 'gcse-chemistry-1',
      title: 'Section',
      children: [
        {
          id: 'gcse-chemistry-1-1',
          title: 'Formulae',
          spec_ref: ['1.1'],
          citations: [citation({ supports: ['topic'] })],
        },
      ],
    },
  ],
};

/** A fact row; only its id, statement, status and held flag matter to these tests. */
const row = ({ status = 'verified', held, statement = STATEMENT } = {}) => ({
  id: ROW_ID,
  topic: 'gcse-chemistry-1-1',
  statement,
  tier: 'foundation',
  source_route: 'curriculum',
  ...(held === undefined ? {} : { held }),
  citations: [
    {
      role: 'scope',
      source_type: 'dfe_subject_content',
      publisher: 'Department for Education',
      title: 'Biology, Chemistry and Physics: GCSE subject content',
      document_ref: 'June 2015 (file updated May 2019)',
      url: 'https://assets.publishing.service.gov.uk/media/example/GCSE_single_science.pdf',
      location: 'Chemistry: Chemical changes (page 23)',
      quote: 'use chemical symbols to write the formulae of elements and simple compounds',
      retrieved_at: '2026-12-08',
      sha256: 'a'.repeat(64),
    },
  ],
  verification: { status, version: 1, checks: [] },
});

const item = (overrides = {}) => ({
  id: ITEM_ID,
  topic: 'gcse-chemistry-1-1',
  type: 'short_answer',
  difficulty: 1,
  prompt: 'What is the formula of water?',
  answer: { accepted: ['H2O'] },
  marks: 1,
  explanation: 'Water is made of two hydrogen atoms and one oxygen atom: H2O.',
  source_ref: 'AQA 8462 4.1',
  checked_by: ['author'],
  citations: [citation()],
  verification: draft(),
  ...overrides,
});

const verifiedItem = (hashes, overrides = {}) =>
  item({
    relies_on_facts: [ROW_ID],
    citations: [quotedCitation({ supports: ['question', 'answer'] })],
    verification: { ...verified(), ...(hashes ? { relies_on_fact_hashes: hashes } : {}) },
    ...overrides,
  });

const at = (file, data) => ({ file, data });

const content = ({ items = [item()], rows = [row()] } = {}) => ({
  subjects: [at('subjects/gcse-chemistry.json', subject)],
  topicTrees: [at('topic-trees/gcse-chemistry-aqa.json', tree)],
  items: items.map((d) => at('items/a.json', d)),
  markSchemes: [],
  diagrams: [],
  learnLinks: [],
  standardResults: [],
  factTables: [at('fact-tables/gcse-chemistry.json', { subject: 'gcse-chemistry', rows })],
  loadErrors: [],
});

/** The messages about the test item only: the fixture rows are not complete fact rows. */
const itemMessages = async (c) =>
  (await validateContent(c, {})).filter((e) => e.id === ITEM_ID).map((e) => e.message);

const pinned = () => ({ [ROW_ID]: factHash(STATEMENT) });

test('relies_on_facts and relies_on_fact_hashes are part of the item schema', async () => {
  assert.deepEqual(await itemMessages(content({ items: [verifiedItem(pinned())] })), []);
});

test('an item may only rely on fact rows that exist', async () => {
  const messages = await itemMessages(
    content({ items: [item({ relies_on_facts: ['gcse-chemistry-fact-missing'] })] }),
  );
  assert.ok(messages.some((m) => /relies on unknown fact row gcse-chemistry-fact-missing/.test(m)));
});

test('an item may not rely on a held fact row, even as a draft', async () => {
  const messages = await itemMessages(
    content({
      items: [item({ relies_on_facts: [ROW_ID] })],
      rows: [row({ status: 'draft', held: true })],
    }),
  );
  assert.ok(
    messages.some((m) => new RegExp(`relies on fact row ${ROW_ID}, which is held`).test(m)),
  );
});

test('a draft item may rely on a draft fact row without a hash', async () => {
  assert.deepEqual(
    await itemMessages(
      content({ items: [item({ relies_on_facts: [ROW_ID] })], rows: [row({ status: 'draft' })] }),
    ),
    [],
  );
});

test('an item cannot store a hash for a fact row it does not rely on', async () => {
  const messages = await itemMessages(
    content({ items: [item({ verification: { ...draft(), relies_on_fact_hashes: pinned() } })] }),
  );
  assert.ok(
    messages.some((m) =>
      new RegExp(`hash for fact row ${ROW_ID}, which it does not rely on`).test(m),
    ),
  );
});

test('a verified item cannot rely on a fact row that is not verified', async () => {
  const messages = await itemMessages(
    content({ items: [verifiedItem(pinned())], rows: [row({ status: 'draft' })] }),
  );
  assert.ok(
    messages.some((m) => new RegExp(`relies on fact row ${ROW_ID}, which is not verified`).test(m)),
  );
});

test('a verified item needs the hash of each fact row it relies on', async () => {
  const messages = await itemMessages(content({ items: [verifiedItem()] }));
  assert.ok(messages.some((m) => new RegExp(`no stored hash for fact row ${ROW_ID}`).test(m)));
});

test('a reworded fact row makes the item stale, draft or verified', async () => {
  const reworded = [row({ statement: 'Water has the formula H2O.' })];
  for (const it of [
    verifiedItem(pinned()),
    item({
      relies_on_facts: [ROW_ID],
      verification: { ...draft(), relies_on_fact_hashes: pinned() },
    }),
  ]) {
    const messages = await itemMessages(content({ items: [it], rows: reworded }));
    assert.ok(
      messages.some((m) =>
        new RegExp(`fact row ${ROW_ID} has changed since it was checked`).test(m),
      ),
      `${it.verification.status}: ${messages.join('; ')}`,
    );
  }
});

test('relies_on_facts must be a non-empty list of distinct row ids', async () => {
  for (const bad of [[], [ROW_ID, ROW_ID], ['Not An Id']]) {
    const messages = await itemMessages(content({ items: [item({ relies_on_facts: bad })] }));
    assert.ok(
      messages.some((m) => /relies_on_facts/.test(m)),
      JSON.stringify(bad),
    );
  }
});
