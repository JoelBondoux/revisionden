// Verifying shared standard results (lead ruling 2026-12-01, docs/VERIFICATION.md). A quoted result
// becomes verified only after (1) the exact quote-check passes, (2) a two-run model check, by a
// different provider from the writer, says the quote states the result with nothing added, and
// (3) the owner signs off the generated one-page list as one batch (a human-approval check). An
// engine proof replaces (2); definitions keep individual approval.
import { isOfficialQuote } from '../content/validate.mjs';
import { writerProviderOf } from './blind-answer.mjs';
import { combineRuns, isTwoRunPass, stamp } from './record.mjs';

export const QUOTE_STATES_SCHEMA = {
  type: 'object',
  properties: {
    states: {
      type: 'boolean',
      description: 'True only if the quote itself states the whole result.',
    },
    added: {
      type: 'array',
      items: { type: 'string' },
      description:
        'Each condition, formula, case or convention in the result that the quote does not contain.',
    },
    confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
    reason: { type: 'string' },
  },
  required: ['states', 'added', 'confidence', 'reason'],
  additionalProperties: false,
};

const SYSTEM = [
  'You check a maths result against a quote from an official Department for Education document.',
  'The quote is copied from extracted PDF text, so superscripts may appear as plain digits',
  "(for example 'r 2' for r squared) and symbols may be spaced out.",
  'Answer one question: do the quoted texts state this result, with nothing added?',
  'The result may reword the quote or use standard notation for the same thing.',
  'List in "added" every condition, formula, case, definition or convention the result states',
  'that the quote does not contain. Mentioning the topic is not stating the result.',
  'If you are unsure, say states: false.',
].join(' ');

/** The prompt for one run: our statement and the official quotes, nothing else. */
export const quoteStatesPrompt = (statement, quotes) => ({
  system: SYSTEM,
  prompt:
    `Result:\n${statement}\n\n` +
    quotes.map((q, i) => `Quote ${i + 1} from the official document:\n"${q}"`).join('\n\n') +
    '\n\nDo the quoted texts state this result, with nothing added?',
});

// The same rule the validator uses (DfE, Ofqual or a gov.uk host; never a board's document).
const officialQuotes = (r) => (r.citations ?? []).filter(isOfficialQuote);

const passed = (r, name) =>
  r.verification?.checks?.some((c) => c.name === name && c.result === 'pass');

async function once(statement, quotes, provider) {
  const { output, modelVersion, responseId } = await provider.complete({
    ...quoteStatesPrompt(statement, quotes),
    schema: QUOTE_STATES_SCHEMA,
    schemaName: 'quote_states_result',
  });
  const problems = [
    ...(output.states ? [] : ['the quote does not state it']),
    ...(output.added?.length ? [`adds: ${output.added.join('; ')}`] : []),
    ...(output.confidence === 'high' ? [] : [`confidence ${output.confidence}`]),
  ];
  const notes = problems.length ? `${problems.join('; ')} (${output.reason})` : output.reason;
  return { ok: problems.length === 0, notes, modelVersion, responseId };
}

/** Runs the two-run check for one quote-route result: { id, result, check }. */
export async function runQuoteStatesResult(result, provider, { now = () => new Date() } = {}) {
  if (result.route !== 'quote') throw new Error('only quote-route results are checked this way');
  if (!passed(result, 'quote-check')) {
    throw new Error(`${result.id} needs a passing quote-check first`);
  }
  const writer = writerProviderOf(result);
  if (provider.provider === writer) {
    throw new Error(`the check must come from a different provider from the writer (${writer})`);
  }
  const quotes = officialQuotes(result).map((c) => c.quote);
  if (!quotes.length) throw new Error(`${result.id} has no quoted DfE or gov.uk citation`);
  const runs = [];
  for (let i = 0; i < 2; i += 1) runs.push(await once(result.statement, quotes, provider));
  const combined = combineRuns(
    runs.map((r) => ({ ...r, passed: r.ok, version: r.modelVersion })),
    { unstable: 'model unstable — not verified' },
  );
  const verdict = combined.result;
  return {
    id: result.id,
    result: verdict,
    check: {
      name: 'quote-states-result',
      result: verdict,
      tool: `${provider.provider}:${provider.model}`,
      tool_version: combined.tool_version,
      at: stamp(now()),
      notes: combined.notes,
    },
  };
}

const ENGINE_TOOL = 'revisionden-maths-engine';

const describe = (engine) =>
  Object.entries(engine)
    .filter(([k]) => k !== 'kind')
    .map(([, v]) => v)
    .join('; ');

/** Proves one engine-route result with the maths engine: { id, result, check }. */
export async function runEngineProof(
  result,
  maths,
  { now = () => new Date(), version = 'unknown' } = {},
) {
  if (result.route !== 'engine') throw new Error('only engine-route results are proved this way');
  if (!result.engine) throw new Error(`${result.id} has no engine proof`);
  const [r] = await maths([{ id: result.id, ...result.engine }]);
  const ok = Boolean(r?.ok);
  const { kind } = result.engine;
  const verdict = ok ? 'pass' : 'fail';
  return {
    id: result.id,
    result: verdict,
    check: {
      name: 'maths-engine',
      result: verdict,
      tool: ENGINE_TOOL,
      tool_version: version,
      at: stamp(now()),
      notes: ok
        ? `${kind} proved: ${describe(result.engine)}`
        : `${kind} not proved: ${r?.error ?? 'no result from the maths engine'}`,
    },
  };
}

// The model checks each route needs before the owner's sign-off (validate.mjs adds human-approval).
const BEFORE_SIGN_OFF = {
  quote: ['quote-check', 'quote-states-result'],
  engine: ['maths-engine'],
  'fact-check': ['fact-check'],
  definition: [],
};

const sourceOf = (c) => [c.publisher, c.title, c.location].filter(Boolean).join(', ');

/** The one-page list the owner signs off as one batch, as Markdown. */
export function signOffList(content) {
  const relying = new Map();
  for (const { data } of content.items) {
    for (const id of data.relies_on ?? []) relying.set(id, [...(relying.get(id) ?? []), data.id]);
  }
  const lines = [
    '# Standard results for sign-off',
    '',
    'Generated by `pnpm content:results --list`. Each result is declared once and backs every item',
    'listed under it. Signing off means: the statement is right, and the quote or proof backs it.',
    '',
  ];
  for (const { data: file } of content.standardResults ?? []) {
    for (const r of file.results ?? []) {
      // The validator's rule: a quote-states-result pass counts only as a two-run pass.
      const checks = (r.verification?.checks ?? [])
        .filter((c) =>
          c.name === 'quote-states-result' ? isTwoRunPass(c, c.name) : c.result === 'pass',
        )
        .map((c) => c.name);
      // Not ready while a check the route needs is missing, or any check has failed: the
      // validator refuses a verified result with a failed check of any name.
      const failedNames = (r.verification?.checks ?? [])
        .filter((c) => c.result === 'fail')
        .map((c) => c.name);
      const missing = [
        ...new Set([
          ...(BEFORE_SIGN_OFF[r.route] ?? []).filter((n) => !checks.includes(n)),
          ...failedNames,
        ]),
      ];
      const items = relying.get(r.id) ?? [];
      const failed = (n) =>
        r.verification?.checks?.some((c) => c.name === n && c.result === 'fail');
      const why = (n) => (failed(n) ? `${n} failed` : `needs ${n}`);
      lines.push(`## ${r.id}`, '', `- Statement: ${r.statement}`, `- Route: ${r.route}`);
      for (const q of officialQuotes(r)) {
        lines.push(`- Source: ${sourceOf(q)}`, `- Quote: "${q.quote}"`);
      }
      const proof = r.verification?.checks?.find(
        (c) => c.name === 'maths-engine' && c.result === 'pass',
      );
      if (proof) lines.push(`- Proof: maths engine, ${proof.notes ?? 'passed'}`);
      lines.push(
        `- Status: ${r.verification?.status}`,
        `- Checks passed: ${checks.filter((n) => n !== 'grounded-writing').join(', ') || 'none'}`,
        `- Ready for sign-off: ${missing.length ? `no (${missing.map(why).join(', ')})` : r.route === 'definition' ? 'yes, individually (a definition)' : 'yes'}`,
        `- Items relying on it (${items.length}): ${items.join(', ') || 'none'}`,
        '',
      );
    }
  }
  return lines.join('\n');
}
