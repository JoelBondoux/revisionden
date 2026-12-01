// Step 2 of quote-route verification for a shared standard result (lead ruling 2026-12-01):
//   (1) the quote check passes (the quote is really in the official source),
//   (2) two separate model runs answer one narrow question, "does the quoted text state this
//       result, with nothing added?"; both must pass, and runs that disagree are not verified,
//   (3) the owner signs the list of results once, as a batch.
// This module is step 2. It never sets a result's status: step 3 does that.
import { isOfficialQuote } from '../content/validate.mjs';
import { combineRuns, stamp } from './record.mjs';

export const RESULT_QUOTE_SCHEMA = {
  type: 'object',
  properties: {
    states_all: {
      type: 'boolean',
      description: 'True only if the quoted text states the whole of the result.',
    },
    adds_nothing: {
      type: 'boolean',
      description:
        'True only if the result says nothing the quoted text does not: no extra condition, ' +
        'case, value or claim.',
    },
    confidence: { type: 'string', enum: ['high', 'medium', 'low'] },
    reason: { type: 'string', description: 'One or two sentences.' },
  },
  required: ['states_all', 'adds_nothing', 'confidence', 'reason'],
  additionalProperties: false,
};

const SYSTEM = [
  'You check a maths result used in GCSE revision against official text from the Department ' +
    'for Education or gov.uk. Answer one question: does the quoted text state this result, with ' +
    'nothing added?',
  'states_all is true only if the quoted text states the whole result. Mentioning the topic, ' +
    'naming the result or listing it as something students should know is not stating it. ' +
    'Different wording or symbols for the same meaning are fine.',
  'adds_nothing is true only if the result adds nothing the quoted text does not say: no extra ' +
    'condition, case, formula, value, example or claim. The quoted text may say more than the ' +
    'result; that is fine.',
  'Use only the quoted text, not what you know about the result. If you are unsure, answer false ' +
    'and say "low" or "medium" confidence.',
].join(' ');

/** The DfE or gov.uk quotes that may back a result (the validator's own rule). */
const officialQuotes = (result) => (result.citations ?? []).filter(isOfficialQuote);

/** The fixed prompt for one run. */
export function resultQuotePrompt(result) {
  const quotes = officialQuotes(result)
    .map((c, i) => `Quote ${i + 1} (${c.publisher}, ${c.title}, ${c.location}):\n${c.quote}`)
    .join('\n\n');
  return {
    system: SYSTEM,
    prompt:
      `Result:\n${result.statement}\n\n${quotes}\n\n` +
      'Does the quoted text state this result, with nothing added?',
  };
}

async function runOnce(result, provider, now) {
  const { output, modelVersion, responseId } = await provider.complete({
    ...resultQuotePrompt(result),
    schema: RESULT_QUOTE_SCHEMA,
    schemaName: 'result_quote_review',
  });
  const pass = output.states_all && output.adds_nothing && output.confidence === 'high';
  const flags = [
    ...(output.states_all ? [] : ['does not state all of it']),
    ...(output.adds_nothing ? [] : ['the result adds something']),
    ...(output.confidence === 'high' ? [] : [`confidence ${output.confidence}`]),
  ];
  return {
    result: pass ? 'pass' : 'fail',
    responseId: responseId ?? null,
    check: {
      tool_version: modelVersion,
      at: stamp(now()),
      notes: [output.reason, ...flags].join('; '),
    },
  };
}

/**
 * Two separate runs for one quote-route standard result: { id, result, runs, check }. The check
 * is named quote-review and uses the same two-run notes as the adversarial review. There is no
 * single-run mode: one run is never recorded.
 */
export async function runResultQuoteReview(result, provider, { now = () => new Date() } = {}) {
  if (result.route !== 'quote') {
    throw new Error(`${result.id}: the quote review is only for quote-route results`);
  }
  const quoteChecked = result.verification?.checks?.some(
    (c) => c.name === 'quote-check' && c.result === 'pass',
  );
  if (!quoteChecked) throw new Error(`${result.id} needs a passing quote-check first`);
  if (officialQuotes(result).length === 0) {
    throw new Error(`${result.id} has no DfE or gov.uk quote to review`);
  }
  const runs = [];
  for (let i = 0; i < 2; i += 1) runs.push(await runOnce(result, provider, now));
  const { result: outcome, notes, tool_version } = combineRuns(runs);
  return {
    id: result.id,
    result: outcome,
    runs,
    check: {
      name: 'quote-review',
      result: outcome,
      tool: `${provider.provider}:${provider.model}`,
      tool_version,
      at: runs[runs.length - 1].check.at,
      notes,
    },
  };
}
