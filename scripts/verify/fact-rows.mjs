// The two-model check for curriculum-cited fact rows (owner's decision 2026-12-08,
// docs/design/biology-curriculum-cited-rows.md). A fact-table row that no permitted source states
// cites the DfE subject content for scope; two models from two different providers, neither the
// one that drafted the row, each say whether the statement is correct at GCSE level and falls
// under the quoted DfE statement. They are not told anyone has approved it. Any answer other than
// "correct" and "in scope" from either sends the row back to the owner.
// Calls cost money, so every call has an output limit, its worst case is held back before it is
// sent, and a run stops before the budget could be passed.
import { createHash } from 'node:crypto';
import { providerFromEnv } from './providers.mjs';
import { stamp } from './record.mjs';

export const CHECK_PREFIX = 'model-fact-check:';
export const DRAFTING_PROVIDER = 'anthropic';

/** SHA-256 (hex) of a statement or quote; a check stores it to say what it was run on. */
export const factHash = (text) => createHash('sha256').update(text, 'utf8').digest('hex');

/**
 * One hash over every quote on a row with its address, its place and the recorded hash of its
 * file (null for a web page): a quote check counts only for these.
 */
export const quotesHash = (row) =>
  factHash(
    JSON.stringify(
      (row.citations ?? []).map((c) => [c.url, c.location, c.quote, c.sha256 ?? null]),
    ),
  );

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

// onlyOne: a run may do one of the two checks, for when the other provider is unavailable. The
// row still needs both before it can be verified (scripts/content/fact-tables.mjs).
function assertProviders(providers, { onlyOne = false } = {}) {
  if (providers.length !== (onlyOne ? 1 : 2)) {
    throw new Error('a fact row is checked by exactly two providers');
  }
  const names = providers.map((p) => p.provider);
  if (names[0] === names[1]) throw new Error('the two checks must come from different providers');
  if (names.includes(DRAFTING_PROVIDER)) {
    throw new Error(
      `a check cannot come from the provider that drafted the row (${DRAFTING_PROVIDER})`,
    );
  }
}

const toolOf = (p) => `${p.provider}:${p.model}`;

const requestFor = (row) => ({
  ...factRowPrompt(row),
  schema: FACT_ROW_SCHEMA,
  schemaName: 'fact_row_check',
});

/** What a check was run on: the row's statement and the DfE line, as hashes. */
const ranOn = (row) => ({
  statement_sha256: factHash(row.statement),
  scope_quote_sha256: factHash(scopeQuoteOf(row)),
});

/** The check record for one provider's answer on a row. */
function checkOf(row, provider, { output, modelVersion, responseId }, now) {
  const ok = output.verdict === 'correct' && output.in_scope === true;
  const problems = [
    ...(output.verdict === 'correct' ? [] : [`verdict ${output.verdict}`]),
    ...(output.in_scope ? [] : ['not under the quoted DfE line']),
  ];
  return {
    name: `${CHECK_PREFIX}${provider.provider}`,
    result: ok ? 'pass' : 'fail',
    tool: toolOf(provider),
    tool_version: modelVersion,
    at: stamp(now()),
    notes: `${problems.length ? `${problems.join('; ')}: ` : ''}${output.reason} (${responseId ?? 'no response id'})`,
    ...ranOn(row),
  };
}

const resultOf = (checks) => (checks.every((c) => c.result === 'pass') ? 'pass' : 'back-to-owner');

/**
 * Checks one row with two providers: { id, result: 'pass' | 'back-to-owner', checks, usage }.
 * usage: [{ tool, usage }] for each call (usage is what the provider reported). It counts no
 * money: paid runs go through budgetedRun.
 */
export async function checkFactRow(row, providers, { now = () => new Date() } = {}) {
  assertProviders(providers);
  const request = requestFor(row);
  const checks = [];
  const usage = [];
  for (const provider of providers) {
    const response = await provider.complete(request);
    usage.push({ tool: toolOf(provider), usage: response.usage });
    checks.push(checkOf(row, provider, response, now));
  }
  return { id: row.id, result: resultOf(checks), checks, usage };
}

/**
 * Rows of a fact table (content/fact-tables) that still need a model check from one of these
 * providers: draft curriculum rows that are not held and have a scope quote. A check counts only
 * if it was run on the row's present statement and DfE line, so a reworded or re-cited row is
 * picked again.
 */
export function rowsToCheck(rows, providerNames) {
  return rows.filter((row) => {
    if (row.source_route !== 'curriculum' || row.verification?.status !== 'draft') return false;
    if (row.held === true) return false;
    if (!(row.citations ?? []).some((c) => c.role === 'scope' && c.quote)) return false;
    const on = ranOn(row);
    const have = new Set(
      (row.verification.checks ?? [])
        .filter(
          (c) =>
            c.statement_sha256 === on.statement_sha256 &&
            c.scope_quote_sha256 === on.scope_quote_sha256,
        )
        .map((c) => c.name),
    );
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
// the answer (some models also bill hidden reasoning as output). Only the dry run uses it.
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

/** The most output tokens one call may bill (answer plus any hidden reasoning). */
export const MAX_OUTPUT_TOKENS = 6000;
// Room for what a provider adds around our text (roles, the schema's own framing).
const INPUT_MARGIN = 1000;

const isLimit = (n) => Number.isInteger(n) && n >= 1;

/** The request body with the output limit set in the field that provider reads. */
export function withOutputLimit(provider, body, maxOutputTokens) {
  if (!isLimit(maxOutputTokens))
    throw new Error('the output limit must be a whole number, 1 or more');
  if (provider === 'openai') return { ...body, max_completion_tokens: maxOutputTokens };
  if (provider === 'gemini') {
    return { ...body, generationConfig: { ...body.generationConfig, maxOutputTokens } };
  }
  throw new Error(`no output limit is known for ${provider}`);
}

/**
 * The most one call can cost in US dollars: the whole output limit, and one input token for
 * every byte sent (a token is never shorter than a byte) plus a margin.
 */
export function worstCaseCallCost(row, tool, maxOutputTokens, prices) {
  if (!isLimit(maxOutputTokens)) throw new Error(`${tool} has no output limit`);
  const { system, prompt } = factRowPrompt(row);
  const bytes = Buffer.byteLength(system + prompt + JSON.stringify(FACT_ROW_SCHEMA), 'utf8');
  return costOf(tool, { inputTokens: bytes + INPUT_MARGIN, outputTokens: maxOutputTokens }, prices);
}

const isMoney = (n) => typeof n === 'number' && Number.isFinite(n) && n >= 0;

/**
 * Checks rows in order until they run out or the next row could pass the budget. The cap is a
 * hard stop: before a row starts, the worst case of both its calls must fit in what is left.
 * Every call is a charge: { row, tool, at, state, usd }. It is "held" at its worst case before
 * the call is sent, then "settled" at what the provider reported, or "unresolved" (still counted
 * at its worst case) when the call failed without usage figures. onCharge(charges, spentTotal)
 * is awaited at each change, so money already spent is on record before anything else happens.
 * onRow(result, spentTotal) is awaited after each row.
 * Returns { results, charges, spent, spentTotal, stopped: 'done' | 'budget' }.
 */
export async function budgetedRun(
  rows,
  providers,
  {
    now = () => new Date(),
    prices,
    budget,
    spentBefore = 0,
    onRow = async () => {},
    onCharge = async () => {},
    onlyOne = false,
  },
) {
  if (!isMoney(budget)) throw new Error('the budget must be a number of dollars, zero or more');
  if (!isMoney(spentBefore)) throw new Error('the amount already spent must be a number');
  assertProviders(providers, { onlyOne });
  for (const p of providers) {
    if (!isLimit(p.maxOutputTokens)) throw new Error(`${toolOf(p)} has no output limit`);
  }
  const results = [];
  const charges = [];
  const spent = () => charges.reduce((sum, c) => sum + c.usd, 0);
  const total = () => spentBefore + spent();
  const done = (stopped) => ({ results, charges, spent: spent(), spentTotal: total(), stopped });
  for (const row of rows) {
    const worst = providers.map((p) =>
      worstCaseCallCost(row, toolOf(p), p.maxOutputTokens, prices),
    );
    if (total() + worst.reduce((a, b) => a + b, 0) > budget) return done('budget');
    const request = requestFor(row);
    const checks = [];
    const usage = [];
    let cost = 0;
    for (const [i, provider] of providers.entries()) {
      const tool = toolOf(provider);
      const charge = { row: row.id, tool, at: stamp(now()), state: 'held', usd: worst[i] };
      charges.push(charge);
      await onCharge(charges, total());
      const settle = async (used) => {
        try {
          charge.usd = costOf(tool, used, prices);
          charge.state = 'settled';
        } catch (e) {
          charge.state = 'unresolved';
          await onCharge(charges, total());
          throw e;
        }
        await onCharge(charges, total());
      };
      let response;
      try {
        response = await provider.complete(request);
      } catch (e) {
        // A billed answer that failed validation reports its usage on the error.
        await settle(e.usage).catch(() => {});
        throw e;
      }
      await settle(response.usage);
      if (response.usage.outputTokens > provider.maxOutputTokens) {
        throw new Error(`${tool} used more than its limit of ${provider.maxOutputTokens} tokens`);
      }
      cost += charge.usd;
      usage.push({ tool, usage: response.usage });
      checks.push(checkOf(row, provider, response, now));
    }
    const result = { id: row.id, result: resultOf(checks), checks, usage, cost };
    results.push(result);
    await onRow(result, total());
  }
  return done('done');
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
 * A provider from the environment whose every call carries the output limit and whose complete()
 * also returns usage. The shared provider code neither limits output nor reports token use, so
 * both are done as each request passes through fetch. When a billed answer fails validation,
 * the error carries the usage the provider reported (error.usage).
 */
export function meteredProviderFromEnv(
  name,
  env = process.env,
  fetch = globalThis.fetch,
  { maxOutputTokens = MAX_OUTPUT_TOKENS } = {},
) {
  let last = null;
  const metered = async (url, init) => {
    const body = JSON.stringify(withOutputLimit(name, JSON.parse(init.body), maxOutputTokens));
    const res = await fetch(url, { ...init, body });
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
    maxOutputTokens,
    async complete(request) {
      last = null;
      try {
        const result = await provider.complete(request);
        return { ...result, usage: last };
      } catch (e) {
        if (last) e.usage = last;
        throw e;
      }
    },
  };
}
