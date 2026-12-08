// The two-model check for curriculum-cited fact rows (owner's decision 2026-12-08,
// docs/design/biology-curriculum-cited-rows.md). A fact-table row that no permitted source states
// cites the DfE subject content for scope; two models from two different providers, neither the
// one that drafted the row, each say whether the statement is correct at GCSE level and falls
// under the quoted DfE statement. They are not told anyone has approved it. Any answer other than
// "correct" and "in scope" from either sends the row back to the owner.
// Calls cost money, so runs are counted against a budget and stop before it is reached.
import { providerFromEnv } from './providers.mjs';
import { stamp } from './record.mjs';

export const CHECK_PREFIX = 'model-fact-check:';
export const DRAFTING_PROVIDER = 'anthropic';

export const FACT_ROW_SCHEMA = {
  type: 'object',
  properties: {
    verdict: {
      type: 'string',
      enum: ['correct', 'incorrect', 'check'],
      description:
        'correct: true as stated at GCSE level. incorrect: false or misleading. check: you are not sure.',
    },
    in_scope: {
      type: 'boolean',
      description: 'True only if the statement falls under the quoted curriculum statement.',
    },
    reason: { type: 'string' },
  },
  required: ['verdict', 'in_scope', 'reason'],
  additionalProperties: false,
};

const SYSTEM = [
  'You check one science statement written for GCSE pupils in England (ages 14 to 16).',
  'Answer two questions.',
  'First: is the statement correct as it stands, at GCSE level?',
  'A simplification that GCSE courses normally teach is correct;',
  'a statement that is false, misleading, or true only with a condition it leaves out is incorrect.',
  'If you are not sure, answer "check".',
  'Second: does the statement fall under the quoted line from the Department for Education',
  'GCSE subject content, that is, would a course covering that line teach this fact?',
  'Give a one-sentence reason.',
].join(' ');

const TIERS = { foundation: 'Foundation and Higher', higher: 'Higher only' };

/** The DfE quote that puts the row on the course; throws if the row has none. */
export function scopeQuoteOf(row) {
  const quote = (row.citations ?? []).find((c) => c.role === 'scope' && c.quote)?.quote;
  if (!quote) throw new Error(`${row.id} has no scope citation with a quote`);
  return quote;
}

/** The prompt for one model: the statement, its tier and the DfE line. Nothing about approval. */
export const factRowPrompt = (row) => ({
  system: SYSTEM,
  prompt:
    `Statement:\n${row.statement}\n\n` +
    `Tier: ${TIERS[row.tier] ?? row.tier}\n\n` +
    `Line from the DfE GCSE subject content:\n"${scopeQuoteOf(row)}"\n\n` +
    'Is the statement correct at GCSE level, and does it fall under that line?',
});

function assertProviders(providers) {
  if (providers.length !== 2) throw new Error('a fact row is checked by exactly two providers');
  const names = providers.map((p) => p.provider);
  if (names[0] === names[1]) throw new Error('the two checks must come from different providers');
  if (names.includes(DRAFTING_PROVIDER)) {
    throw new Error(
      `a check cannot come from the provider that drafted the row (${DRAFTING_PROVIDER})`,
    );
  }
}

const toolOf = (p) => `${p.provider}:${p.model}`;

/**
 * Checks one row with two providers: { id, result: 'pass' | 'back-to-owner', checks, usage }.
 * usage: [{ tool, usage }] for each call, for the cost count (usage is what the provider reported).
 */
export async function checkFactRow(row, providers, { now = () => new Date() } = {}) {
  assertProviders(providers);
  const request = { ...factRowPrompt(row), schema: FACT_ROW_SCHEMA, schemaName: 'fact_row_check' };
  const checks = [];
  const usage = [];
  for (const provider of providers) {
    const { output, modelVersion, responseId, usage: used } = await provider.complete(request);
    const ok = output.verdict === 'correct' && output.in_scope === true;
    const problems = [
      ...(output.verdict === 'correct' ? [] : [`verdict ${output.verdict}`]),
      ...(output.in_scope ? [] : ['not under the quoted DfE line']),
    ];
    usage.push({ tool: toolOf(provider), usage: used });
    checks.push({
      name: `${CHECK_PREFIX}${provider.provider}`,
      result: ok ? 'pass' : 'fail',
      tool: toolOf(provider),
      tool_version: modelVersion,
      at: stamp(now()),
      notes: `${problems.length ? `${problems.join('; ')}: ` : ''}${output.reason} (${responseId ?? 'no response id'})`,
    });
  }
  return {
    id: row.id,
    result: checks.every((c) => c.result === 'pass') ? 'pass' : 'back-to-owner',
    checks,
    usage,
  };
}

/** Draft curriculum rows that have a scope quote and lack a check from one of these providers. */
export function rowsToCheck(rows, providerNames) {
  return rows.filter((row) => {
    if (row.source_route !== 'curriculum' || row.status !== 'draft') return false;
    if (!(row.citations ?? []).some((c) => c.role === 'scope' && c.quote)) return false;
    const have = new Set((row.checks ?? []).map((c) => c.name));
    return providerNames.some((n) => !have.has(`${CHECK_PREFIX}${n}`));
  });
}

const isCount = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0;

/** US dollars for one call: tokens times the price per million for that provider and model. */
export function costOf(tool, usage, prices) {
  const price = prices?.[tool];
  if (!price || !isCount(price.input_per_million) || !isCount(price.output_per_million)) {
    throw new Error(`no price given for ${tool}`);
  }
  if (!usage) throw new Error(`${tool} reported no usage figures, so its cost cannot be counted`);
  if (!isCount(usage.inputTokens) || !isCount(usage.outputTokens)) {
    throw new Error(`${tool} reported a token count that is not a number`);
  }
  return (
    (usage.inputTokens * price.input_per_million + usage.outputTokens * price.output_per_million) /
    1_000_000
  );
}

// A rough guess before any call: about four characters a token, and a generous allowance for
// the answer (some models also bill hidden reasoning as output).
const OUTPUT_ALLOWANCE = 1200;

/** Estimated US dollars to check one row with these tools ("provider:model"). */
export function estimateRowCost(row, tools, prices) {
  const { system, prompt } = factRowPrompt(row);
  const inputTokens = Math.ceil((system.length + prompt.length) / 4) + 200;
  return tools.reduce(
    (sum, tool) => sum + costOf(tool, { inputTokens, outputTokens: OUTPUT_ALLOWANCE }, prices),
    0,
  );
}

const isMoney = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0;

/**
 * Checks rows in order until they run out or the next row might pass the budget.
 * Before each row it keeps back the larger of the estimate and the dearest row seen so far.
 * onRow(result, spentTotal) is awaited after each row.
 * Returns { results, spent, spentTotal, stopped: 'done' | 'budget' }.
 */
export async function budgetedRun(
  rows,
  providers,
  { now, prices, budget, spentBefore = 0, onRow = async () => {} },
) {
  if (!isMoney(budget)) throw new Error('the budget must be a number of dollars, zero or more');
  if (!isMoney(spentBefore)) throw new Error('the amount already spent must be a number');
  assertProviders(providers);
  const tools = providers.map(toolOf);
  const results = [];
  let spent = 0;
  let dearest = 0;
  for (const row of rows) {
    const reserve = Math.max(estimateRowCost(row, tools, prices), dearest);
    if (spentBefore + spent + reserve > budget) {
      return { results, spent, spentTotal: spentBefore + spent, stopped: 'budget' };
    }
    const result = await checkFactRow(row, providers, { now });
    const cost = result.usage.reduce((sum, u) => sum + costOf(u.tool, u.usage, prices), 0);
    spent += cost;
    dearest = Math.max(dearest, cost);
    results.push({ ...result, cost });
    // Saved row by row, so a later failure never loses a count of money already spent.
    await onRow({ ...result, cost }, spentBefore + spent);
  }
  return { results, spent, spentTotal: spentBefore + spent, stopped: 'done' };
}

const tokenCount = (n) => (typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : null);

/**
 * The tokens a call used, read from the provider's own response body: { inputTokens,
 * outputTokens }, or null when the body gives no usable figures (a count is never made up).
 * Gemini's hidden reasoning tokens are billed as output, so they are counted as output.
 */
export function usageFromBody(provider, body) {
  const pick = {
    anthropic: () => [body?.usage?.input_tokens, body?.usage?.output_tokens],
    openai: () => [body?.usage?.prompt_tokens, body?.usage?.completion_tokens],
    gemini: () => [
      body?.usageMetadata?.promptTokenCount,
      (body?.usageMetadata?.candidatesTokenCount ?? NaN) +
        (body?.usageMetadata?.thoughtsTokenCount ?? 0),
    ],
  }[provider];
  if (!pick) return null;
  const [inputTokens, outputTokens] = pick().map(tokenCount);
  return inputTokens === null || outputTokens === null ? null : { inputTokens, outputTokens };
}

/**
 * A provider from the environment whose complete() also returns usage. The shared provider code
 * does not report token use, so this reads it from each response as it passes through fetch.
 */
export function meteredProviderFromEnv(name, env = process.env, fetch = globalThis.fetch) {
  let last = null;
  const metered = async (url, init) => {
    const res = await fetch(url, init);
    try {
      last = usageFromBody(name, await res.clone().json());
    } catch {
      last = null;
    }
    return res;
  };
  const provider = providerFromEnv(name, env, metered);
  return {
    ...provider,
    async complete(request) {
      last = null;
      const result = await provider.complete(request);
      return { ...result, usage: last };
    },
  };
}
