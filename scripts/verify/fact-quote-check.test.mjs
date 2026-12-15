import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  FACT_QUOTE_CHECK_TOOL,
  FACT_TABLE_HOSTS,
  applyFactQuoteCheck,
  createFactSourceStore,
  quoteCheckFactTable,
} from './fact-quote-check.mjs';
import { quotesHash } from './fact-rows.mjs';
import { ALLOWED_HOSTS, createSourceStore, isAllowedSource } from './sources.mjs';
import { buildPdf } from './test-pdf.mjs';

const DFE_URL = 'https://assets.publishing.service.gov.uk/fixture-subject-content.pdf';
const WEB_URL = 'https://www.genome.gov/genetics-glossary/Fixture';
const DFE = buildPdf([['Contents'], ['Cell biology', 'explain how cells divide by mitosis']]);
const WEB = new TextEncoder().encode('<p>Mitosis makes two <b>identical</b> cells.</p>');
const sha = (b) => createHash('sha256').update(b).digest('hex');
const AT = () => new Date('2026-12-09T16:00:00Z');

function fakeStore(extra = {}) {
  const docs = {
    [DFE_URL]: { bytes: DFE, contentType: 'application/pdf' },
    [WEB_URL]: { bytes: WEB, contentType: 'text/html' },
    ...extra,
  };
  return {
    async get(url) {
      const d = docs[url];
      if (!d) throw new Error(`${url}: download failed: HTTP 404`);
      return { url, ...d, sha256: sha(d.bytes) };
    },
  };
}

const scope = (extra = {}) => ({
  role: 'scope',
  source_type: 'dfe_subject_content',
  url: DFE_URL,
  location: 'Biology: Cell biology (page 2)',
  quote: 'explain how cells divide by mitosis',
  sha256: sha(DFE),
  ...extra,
});
const states = (extra = {}) => ({
  role: 'states',
  source_type: 'other_authoritative',
  url: WEB_URL,
  location: 'Main text of the page',
  quote: 'Mitosis makes two identical cells.',
  ...extra,
});
const row = (id, citations, extra = {}) => ({
  id,
  statement: `Statement ${id}.`,
  citations,
  verification: { status: 'draft', version: 1, checks: [] },
  ...extra,
});
const table = (...rows) => ({ subject: 'gcse-biology', rows });

test('a row passes when every quote is found word for word where it is cited', async () => {
  const r = row('a', [states(), scope()]);
  const [result] = await quoteCheckFactTable(table(r), { store: fakeStore(), now: AT });
  assert.equal(result.result, 'pass');
  assert.deepEqual(
    { ...result.check, notes: undefined },
    {
      name: 'quote-check',
      result: 'pass',
      tool: FACT_QUOTE_CHECK_TOOL.name,
      tool_version: FACT_QUOTE_CHECK_TOOL.version,
      at: '2026-12-09T16:00:00Z',
      notes: undefined,
      quotes_sha256: quotesHash(r),
    },
  );
  assert.match(result.check.notes, /citation 1: found/);
  assert.match(result.check.notes, /citation 2: found on page 2/);
});

test('a row fails when one of its quotes is not in the source', async () => {
  const r = row('a', [states({ quote: 'Mitosis makes four cells.' }), scope()]);
  const [result] = await quoteCheckFactTable(table(r), { store: fakeStore(), now: AT });
  assert.equal(result.result, 'fail');
  assert.match(result.check.notes, /citation 1: quote not found in the source/);
});

test('a partial quote must be found too', async () => {
  const r = row('a', [states({ role: 'partial', quote: 'not on the page' }), scope()]);
  const [result] = await quoteCheckFactTable(table(r), { store: fakeStore(), now: AT });
  assert.equal(result.result, 'fail');
});

test('a near match does not pass', async () => {
  const r = row('a', [states({ quote: 'Mitosis makes two identical, cells' }), scope()]);
  const [result] = await quoteCheckFactTable(table(r), { store: fakeStore(), now: AT });
  assert.equal(result.result, 'fail');
  assert.match(result.check.notes, /near match/);
});

test('a row fails when the document is not the file whose hash the citation records', async () => {
  const r = row('a', [scope({ sha256: 'a'.repeat(64) })]);
  const [result] = await quoteCheckFactTable(table(r), { store: fakeStore(), now: AT });
  assert.equal(result.result, 'fail');
  assert.match(result.check.notes, /is not the file the citation records/);
});

test('a row with no citations fails', async () => {
  const [result] = await quoteCheckFactTable(table(row('a', [])), { store: fakeStore(), now: AT });
  assert.equal(result.result, 'fail');
});

test('a source that cannot be fetched fails the row and says why', async () => {
  const r = row('a', [states({ url: 'https://www.genome.gov/missing' }), scope()]);
  const [result] = await quoteCheckFactTable(table(r), { store: fakeStore(), now: AT });
  assert.equal(result.result, 'fail');
  assert.match(result.check.notes, /HTTP 404/);
});

test('only checks the row asked for', async () => {
  const t = table(row('a', [scope()]), row('b', [scope()]));
  const results = await quoteCheckFactTable(t, { store: fakeStore(), now: AT, only: 'b' });
  assert.deepEqual(
    results.map((r) => r.id),
    ['b'],
  );
});

test('the result is written onto draft rows, replacing an older quote check', async () => {
  const old = { name: 'quote-check', result: 'fail', tool: 't', tool_version: '1', at: 'x' };
  const model = { name: 'model-fact-check:openai', result: 'pass' };
  const a = row('a', [scope()]);
  a.verification.checks = [old, model];
  const t = table(a, row('b', [scope()]));
  const results = await quoteCheckFactTable(t, { store: fakeStore(), now: AT, only: 'a' });
  const written = applyFactQuoteCheck(t, results);
  assert.deepEqual(
    written.rows[0].verification.checks.map((c) => [c.name, c.result]),
    [
      ['model-fact-check:openai', 'pass'],
      ['quote-check', 'pass'],
    ],
  );
  assert.deepEqual(written.rows[1], t.rows[1]);
  assert.deepEqual(a.verification.checks, [old, model], 'the input is not changed');
});

test('a verified row is never rewritten', async () => {
  const a = row('a', [scope()]);
  a.verification.status = 'verified';
  const t = table(a);
  const results = await quoteCheckFactTable(t, { store: fakeStore(), now: AT });
  assert.throws(() => applyFactQuoteCheck(t, results), /verified/);
});

test('the quotes hash changes when a quote, its place, its address or its recorded file changes', () => {
  const base = quotesHash(row('a', [states(), scope()]));
  assert.notEqual(quotesHash(row('a', [states({ quote: 'Other words.' }), scope()])), base);
  assert.notEqual(quotesHash(row('a', [states({ location: 'Elsewhere' }), scope()])), base);
  assert.notEqual(quotesHash(row('a', [states({ url: `${WEB_URL}2` }), scope()])), base);
  assert.notEqual(quotesHash(row('a', [scope()])), base);
  // A different recorded file is a different source, even with the same words quoted.
  assert.notEqual(quotesHash(row('a', [states(), scope({ sha256: 'b'.repeat(64) })])), base);
  assert.notEqual(quotesHash(row('a', [states({ sha256: 'b'.repeat(64) }), scope()])), base);
  assert.equal(quotesHash(row('b', [states({ title: 'x' }), scope()])), base);
});

test('the extra hosts are for fact tables only: the item quote checker still refuses them', async () => {
  for (const host of FACT_TABLE_HOSTS) {
    assert.equal(ALLOWED_HOSTS.includes(host), false, host);
    assert.equal(isAllowedSource(`https://${host}/page`), false, host);
  }
  const cacheDir = await mkdtemp(join(tmpdir(), 'fact-quote-'));
  const fetch = async () => {
    throw new Error('fetched');
  };
  const items = createSourceStore({ cacheDir, fetch, repoRoot: '/nowhere' });
  await assert.rejects(items.get(WEB_URL), /not an allowed official source/);
  const facts = createFactSourceStore({ cacheDir, fetch, repoRoot: '/nowhere' });
  await assert.rejects(facts.get(WEB_URL), /fetched/);
  await assert.rejects(facts.get(DFE_URL), /fetched/);
  await assert.rejects(facts.get('https://www.aqa.org.uk/x'), /not an allowed official source/);
});

test('no exam board, textbook or encyclopedia host is among the extra hosts', () => {
  const banned = /aqa|pearson|edexcel|ocr\.org|oak|openstax|wikipedia|iupac/;
  assert.deepEqual(
    FACT_TABLE_HOSTS.filter((h) => banned.test(h)),
    [],
  );
});

test('a redirect from a fact-table host to a host outside the list is refused', async () => {
  const cacheDir = await mkdtemp(join(tmpdir(), 'fact-quote-'));
  const fetch = async () => ({ url: 'https://elsewhere.example/page', ok: true });
  const facts = createFactSourceStore({ cacheDir, fetch, repoRoot: '/nowhere' });
  await assert.rejects(facts.get(WEB_URL), /redirected to a host that is not allowed/);
});
