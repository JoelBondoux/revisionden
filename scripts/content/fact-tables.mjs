// Rules for fact tables (content/fact-tables/<subject>.json), beyond the schema. They follow
// docs/VERIFICATION.md section 3, "Fact tables" (decision 0010; curriculum route, decision 0015).
// A row is verified by one of two routes, and its source_route says which: an official source
// states it (dfe, official), or it is curriculum-cited and human-approved (curriculum).
import { CHECK_PREFIX, DRAFTING_PROVIDER, factHash, quotesHash } from '../verify/fact-rows.mjs';

// SHA-256 (hex) of a statement or quote; checks store it to say what they were run on.
// quotesHash covers every quote on a row with its address and place.
export { factHash, quotesHash };

const isDfe = (c) => c.source_type === 'dfe_subject_content';
const states = (c) => c.role === 'states' && Boolean(c.quote);
const scopeOf = (row) => row.citations.find((c) => c.role === 'scope' && isDfe(c) && c.quote);
const passed = (row, name) =>
  row.verification.checks.some((c) => c.name === name && c.result === 'pass');

function* leavesOf(nodes) {
  for (const node of nodes ?? []) {
    if (node.children) yield* leavesOf(node.children);
    else yield node;
  }
}

/** A citation's host, lower-cased and without a trailing dot; null if its address cannot be read. */
const hostOf = (c) => {
  try {
    return new URL(c.url).hostname.toLowerCase().replace(/\.+$/, '');
  } catch {
    return null;
  }
};
const isNhs = (host) => /(^|\.)nhs\.uk$/.test(host);

/**
 * Lead ruling 2026-12-08: NHS pages may be read for drafting and checking only until the
 * solicitor has looked at their terms, so a row that cites one in any role must be held. The
 * check fails closed: an address that cannot be read is treated as if it might be the NHS.
 */
function holdErrors(row) {
  if (row.held === true) return [];
  const hosts = row.citations.map(hostOf);
  const errors = [];
  if (hosts.some((h) => h !== null && isNhs(h))) {
    errors.push(
      'a row that cites the NHS website must be held (held: true) until its terms are cleared',
    );
  }
  if (hosts.includes(null)) {
    errors.push("a citation's address cannot be read, so the row must be held (held: true)");
  }
  return errors;
}

/** What the route itself needs, whatever the row's status. */
function routeErrors(row) {
  const { citations, source_route: route } = row;
  if (route === 'dfe' && !citations.some((c) => states(c) && isDfe(c))) {
    return ['the dfe route needs a DfE citation with role "states" and a quote'];
  }
  if (route === 'official' && !citations.some(states)) {
    return ['the official route needs a citation with role "states" and a quote'];
  }
  if (route !== 'curriculum') return [];
  // A source that states the fact, when one exists, takes precedence and is attached.
  if (citations.some((c) => c.role === 'states')) {
    return ['a source states this row, so it takes the official route, not curriculum'];
  }
  if (!citations.some((c) => c.role === 'scope' && isDfe(c) && c.quote && c.sha256)) {
    return [
      'the curriculum route needs a DfE citation with role "scope", a quote and the file\'s sha256',
    ];
  }
  return [];
}

/** What a verified row needs (docs/VERIFICATION.md section 3). */
function verifiedErrors(row) {
  const errors = [];
  const { checks } = row.verification;
  for (const c of checks.filter((x) => x.result === 'fail')) {
    errors.push(`a verified row has a failed ${c.name} check`);
  }
  if (row.held) errors.push('a held row cannot be verified');
  for (const name of ['quote-check', 'human-approval']) {
    if (!passed(row, name)) errors.push(`a verified row needs a passing ${name} check`);
  }
  // A reworded row is checked again from the start: an approval or a model check counts only
  // for the statement it was run on, and a model check only for the DfE line it was run against.
  const statement = factHash(row.statement);
  const scope = scopeOf(row);
  const onThisRow = checks.filter(
    (c) => c.name === 'human-approval' || c.name.startsWith(CHECK_PREFIX),
  );
  for (const c of onThisRow) {
    if (c.statement_sha256 !== statement) {
      errors.push(`${c.name} was run on a different statement; check the row again`);
    }
  }
  // The same for the quote check: it counts only for the quotes, addresses and places it read.
  const quotes = quotesHash(row);
  for (const c of checks.filter((x) => x.name === 'quote-check' && x.result === 'pass')) {
    if (c.quotes_sha256 !== quotes) {
      errors.push('quote-check was run on different quotes; check the row again');
    }
  }
  if (row.source_route !== 'curriculum') return errors;
  const models = checks.filter((c) => c.name.startsWith(CHECK_PREFIX));
  for (const c of models) {
    const provider = c.name.slice(CHECK_PREFIX.length);
    if (provider === DRAFTING_PROVIDER) {
      errors.push(
        `a model check cannot come from the provider that drafted the row (${DRAFTING_PROVIDER})`,
      );
    }
    if (!c.tool.startsWith(`${provider}:`)) errors.push(`${c.name} was not run by ${provider}`);
    if (scope && c.scope_quote_sha256 !== factHash(scope.quote)) {
      errors.push(`${c.name} was run on a different DfE line; check the row again`);
    }
  }
  const providers = new Set(
    models
      .filter((c) => c.result === 'pass')
      .map((c) => c.name.slice(CHECK_PREFIX.length))
      .filter((p) => p !== DRAFTING_PROVIDER),
  );
  if (providers.size < 2) {
    errors.push(
      'a verified curriculum row needs passing model checks from two different providers',
    );
  }
  return errors;
}

/** Errors in the fact tables. citationRuleErrors is the validator's shared citation rule. */
export function factTableErrors(content, { citationRuleErrors }) {
  const errors = [];
  const subjects = new Set(content.subjects.map(({ data }) => data.id));
  const leaves = new Map();
  for (const { data: tree } of content.topicTrees) {
    for (const leaf of leavesOf(tree.topics)) leaves.set(leaf.id, { leaf, subject: tree.subject });
  }
  const ids = new Set();
  const statements = new Map();
  for (const { file, data } of content.factTables ?? []) {
    if (!subjects.has(data.subject)) {
      errors.push({ file, message: `unknown subject ${data.subject}` });
    }
    for (const row of data.rows) {
      const fail = (message) => errors.push({ file, id: row.id, message });
      if (!row.id.startsWith(`${data.subject}-fact-`)) {
        fail(`a fact row id must start with ${data.subject}-fact-`);
      }
      if (ids.has(row.id)) fail(`fact row ${row.id} is declared more than once`);
      ids.add(row.id);
      const twin = statements.get(row.statement);
      if (twin) fail(`same statement as ${twin}`);
      else statements.set(row.statement, row.id);
      const at = leaves.get(row.topic);
      if (!at || at.subject !== data.subject) {
        fail(`${row.topic} is not a leaf of a ${data.subject} topic tree`);
      } else if (at.leaf.higher_only && row.tier !== 'higher') {
        fail(`${row.topic} is Higher only, so the row needs tier "higher"`);
      }
      for (const c of row.citations) citationRuleErrors(c).forEach(fail);
      routeErrors(row).forEach(fail);
      holdErrors(row).forEach(fail);
      if (row.verification.status === 'verified') verifiedErrors(row).forEach(fail);
    }
  }
  return errors;
}

/** The rows a question generator may use: verified, and not held. */
export function usableFactRows(content) {
  return (content.factTables ?? [])
    .flatMap(({ data }) => data.rows)
    .filter((row) => row.verification.status === 'verified' && row.held !== true);
}
