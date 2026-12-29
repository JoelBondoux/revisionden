// The quote check for fact tables (content/fact-tables/<subject>.json, docs/VERIFICATION.md
// section 3): every quote on a row, whatever its role, must be found word for word where it is
// cited. It uses the item quote checker's text extraction and quote finder, and leaves that
// checker's files and host list alone.
import { extractText } from './extract.mjs';
import { locateQuote } from './locate.mjs';
import { quotesHash } from './fact-rows.mjs';
import { stamp } from './record.mjs';
import { ALLOWED_HOSTS, createSourceStore } from './sources.mjs';

export const FACT_QUOTE_CHECK_TOOL = { name: 'revisionden-fact-quote-check', version: '1.0.0' };

/**
 * Hosts the fact-table quote check may read as well as ALLOWED_HOSTS, text only. Each was cleared
 * by the lead for biology fact rows (docs/research/biology-sources-terms-2026-12.md); nhs.uk is
 * for checking only, and its rows stay held. This list is a safety boundary: it is used by this
 * file alone, so an item's quote check never reads these hosts. Add a host only on a new ruling.
 */
export const FACT_TABLE_HOSTS = [
  'www.nhs.uk',
  'www.genome.gov',
  'www.cancer.gov',
  'training.seer.cancer.gov',
  'medlineplus.gov',
  'www.nhlbi.nih.gov',
  'www.niddk.nih.gov',
  'www.usgs.gov',
  'science.gsfc.nasa.gov',
];

/** A source store (see sources.mjs) that also reads the fact-table hosts. */
export const createFactSourceStore = (options = {}) =>
  createSourceStore({ ...options, allowedHosts: [...ALLOWED_HOSTS, ...FACT_TABLE_HOSTS] });

/**
 * { result: 'pass' | 'near' | 'fail', page, sha256, reason, match } for one citation. In a PDF the
 * quote must be on the stated page, as for items. A web page is cited whole (its address is its
 * location), so there the quote only has to be on the page, word for word.
 */
async function checkOne(citation, store) {
  if (!citation.quote) return { result: 'fail', reason: 'the citation has no quote' };
  let source;
  let text;
  try {
    source = await store.get(citation.url);
    text = await extractText(source.bytes, source.contentType);
  } catch (err) {
    return { result: 'fail', reason: err.message };
  }
  // A citation that records its file's hash (the DfE document) is checked against that file.
  if (citation.sha256 && source.sha256 !== citation.sha256) {
    return {
      result: 'fail',
      reason: `the document at ${citation.url} is not the file the citation records (sha256 ${source.sha256})`,
    };
  }
  const paged = text.kind === 'pdf';
  const found = locateQuote(citation, text.pages, { paged, labels: text.labels });
  const placed = found.found && (found.locationConfirmed || !paged);
  return {
    sha256: source.sha256,
    page: found.page,
    match: found.match,
    reason: found.reason,
    result: !placed ? 'fail' : found.match === 'exact' ? 'pass' : 'near',
  };
}

function describe(results) {
  return results
    .map((r, i) => {
      const where = r.page ? `found on page ${r.page}` : 'found';
      const what = {
        pass: where,
        near: `near match (${r.match}), not word for word`,
        fail: r.reason,
      }[r.result];
      return `citation ${i + 1}: ${what ?? r.result}`;
    })
    .join('; ');
}

/** One result per row (or only the row with the id `only`), with its quote-check record. */
export async function quoteCheckFactTable(table, { store, now = () => new Date(), only } = {}) {
  const results = [];
  for (const row of table.rows.filter((r) => !only || r.id === only)) {
    const citations = [];
    for (const c of row.citations ?? []) citations.push(await checkOne(c, store));
    const result =
      citations.length && citations.every((r) => r.result === 'pass') ? 'pass' : 'fail';
    results.push({
      id: row.id,
      result,
      citations,
      check: {
        name: 'quote-check',
        result,
        tool: FACT_QUOTE_CHECK_TOOL.name,
        tool_version: FACT_QUOTE_CHECK_TOOL.version,
        at: stamp(now()),
        notes: describe(citations) || 'no citations',
        quotes_sha256: quotesHash(row),
      },
    });
  }
  return results;
}

/** A copy of the table with each result recorded on its row, in place of any older quote check. */
export function applyFactQuoteCheck(table, results) {
  const byId = new Map(results.map((r) => [r.id, r]));
  const rows = table.rows.map((row) => {
    const r = byId.get(row.id);
    if (!r) return row;
    if (row.verification.status === 'verified') {
      throw new Error(`${row.id} is verified and cannot be changed`);
    }
    const kept = row.verification.checks.filter((c) => c.name !== 'quote-check');
    return { ...row, verification: { ...row.verification, checks: [...kept, r.check] } };
  });
  return { ...table, rows };
}
