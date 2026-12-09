import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  budgetedRun,
  checkFactRow,
  factHash,
  costOf,
  estimateRowCost,
  factRowPrompt,
  meteredProviderFromEnv,
  rowsToCheck,
  usageFromBody,
  worstCaseCallCost,
} from './fact-rows.mjs';

const ROW = {
  id: 'gcse-biology-fact-2-1-1-001',
  statement: 'Xylem carries water and mineral ions from the roots to the stem and leaves.',
  tier: 'foundation',
  source_route: 'curriculum',
  citations: [
    {
      role: 'scope',
      quote: 'explain how water and mineral ions are taken up by plants',
    },
  ],
  verification: {
    status: 'draft',
    version: 1,
    checks: [{ name: 'human-approval', result: 'pass', tool: 'human:owner' }],
  },
};
const SCOPE = ROW.citations[0].quote;
const NOW = () => new Date('2026-12-08T17:00:00Z');
const PRICES = {
  'openai:m-o': { input_per_million: 1, output_per_million: 4 },
  'gemini:m-g': { input_per_million: 2, output_per_million: 8 },
};

function fake(provider, model, output, usage = { inputTokens: 200, outputTokens: 50 }) {
  const calls = [];
  return {
    provider,
    model,
    maxOutputTokens: 1200,
    calls,
    async complete(request) {
      calls.push(request);
      return { output, modelVersion: `${model}-v1`, responseId: `${provider}-resp`, usage };
    },
  };
}
const yes = { verdict: 'correct', in_scope: true, reason: 'Standard GCSE statement.' };

test('the prompt gives the statement, tier and DfE quote and never mentions an approval', () => {
  const { system, prompt } = factRowPrompt(ROW);
  assert.match(prompt, /Xylem carries water/);
  assert.match(prompt, /explain how water and mineral ions are taken up by plants/);
  assert.match(prompt, /Foundation/);
  assert.doesNotMatch(`${system} ${prompt}`, /approv|owner|reviewed|human/i);
});

test('a row passes when both providers say correct and in scope, and records one check each', async () => {
  const a = fake('openai', 'm-o', yes);
  const b = fake('gemini', 'm-g', yes);
  const r = await checkFactRow(ROW, [a, b], { now: NOW });
  assert.equal(r.result, 'pass');
  assert.deepEqual(
    r.checks.map((c) => [c.name, c.result, c.tool, c.tool_version, c.at]),
    [
      ['model-fact-check:openai', 'pass', 'openai:m-o', 'm-o-v1', '2026-12-08T17:00:00Z'],
      ['model-fact-check:gemini', 'pass', 'gemini:m-g', 'm-g-v1', '2026-12-08T17:00:00Z'],
    ],
  );
  assert.match(r.checks[0].notes, /openai-resp/);
  // Each check says which statement and which DfE line it was run on (content validator rule).
  for (const c of r.checks) {
    assert.equal(c.statement_sha256, factHash(ROW.statement));
    assert.equal(c.scope_quote_sha256, factHash(SCOPE));
  }
  assert.equal(a.calls.length, 1);
  assert.equal(b.calls.length, 1);
});

for (const [name, out] of [
  ['incorrect', { verdict: 'incorrect', in_scope: true, reason: 'Wrong.' }],
  ['check', { verdict: 'check', in_scope: true, reason: 'Unsure.' }],
  ['out of scope', { verdict: 'correct', in_scope: false, reason: 'Not under that statement.' }],
]) {
  test(`a row goes back to the owner when one provider says ${name}`, async () => {
    const r = await checkFactRow(ROW, [fake('openai', 'm-o', yes), fake('gemini', 'm-g', out)], {
      now: NOW,
    });
    assert.equal(r.result, 'back-to-owner');
    assert.equal(r.checks[0].result, 'pass');
    assert.equal(r.checks[1].result, 'fail');
    assert.match(r.checks[1].notes, new RegExp(out.reason));
  });
}

test('it refuses one provider, the same provider twice, or the provider that drafted the row', async () => {
  const o = fake('openai', 'm-o', yes);
  await assert.rejects(checkFactRow(ROW, [o], { now: NOW }), /two providers/);
  await assert.rejects(
    checkFactRow(ROW, [o, fake('openai', 'm-2', yes)], { now: NOW }),
    /different/,
  );
  await assert.rejects(
    checkFactRow(ROW, [o, fake('anthropic', 'm-a', yes)], { now: NOW }),
    /drafted the row/,
  );
  assert.equal(o.calls.length, 0);
});

test('it refuses a row with no scope quote', async () => {
  const row = { ...ROW, citations: [] };
  await assert.rejects(
    checkFactRow(row, [fake('openai', 'm-o', yes), fake('gemini', 'm-g', yes)], { now: NOW }),
    /scope/,
  );
});

test('only draft curriculum rows with a scope quote and no model checks yet are picked', () => {
  const on = { statement_sha256: factHash(ROW.statement), scope_quote_sha256: factHash(SCOPE) };
  const withChecks = (id, extra = {}, row = ROW) => ({
    ...row,
    id,
    verification: {
      ...ROW.verification,
      checks: [
        { name: 'model-fact-check:openai', result: 'pass', ...on, ...extra },
        { name: 'model-fact-check:gemini', result: 'pass', ...on, ...extra },
      ],
    },
  });
  const rows = [
    ROW,
    { ...ROW, id: 'official', source_route: 'official' },
    { ...ROW, id: 'verified', verification: { ...ROW.verification, status: 'verified' } },
    { ...ROW, id: 'no-quote', citations: [] },
    { ...ROW, id: 'held', held: true },
    withChecks('done'),
  ];
  assert.deepEqual(
    rowsToCheck(rows, ['openai', 'gemini']).map((r) => r.id),
    [ROW.id],
  );
  // A reworded or re-cited row is checked again from the start: its earlier checks do not count.
  const reworded = withChecks('reworded', {}, { ...ROW, statement: 'Xylem carries water.' });
  const recited = withChecks('recited', { scope_quote_sha256: factHash('another DfE line') });
  assert.deepEqual(
    rowsToCheck([withChecks('done'), reworded, recited], ['openai', 'gemini']).map((r) => r.id),
    ['reworded', 'recited'],
  );
});

test('cost is tokens times the price per million, and an unknown model is refused', () => {
  assert.equal(costOf('openai:m-o', { inputTokens: 1_000_000, outputTokens: 500_000 }, PRICES), 3);
  assert.throws(() => costOf('openai:other', { inputTokens: 1, outputTokens: 1 }, PRICES), /price/);
  assert.throws(
    () => costOf('openai:m-o', { inputTokens: NaN, outputTokens: 1 }, PRICES),
    /token count/,
  );
});

test('the estimate for a row covers both providers', () => {
  const e = estimateRowCost(ROW, ['openai:m-o', 'gemini:m-g'], PRICES);
  assert.ok(e > 0.001 && e < 0.05, String(e));
});

test('a budgeted run stops before the cap and reports what it spent', async () => {
  // Each row costs (200*1 + 50*4)/1e6 + (200*2 + 50*8)/1e6 = 0.0012.
  const rows = [1, 2, 3, 4, 5].map((n) => ({ ...ROW, id: `r${n}` }));
  const a = fake('openai', 'm-o', yes);
  const b = fake('gemini', 'm-g', yes);
  // Held back before each row: the worst case of both its calls.
  const worst =
    worstCaseCallCost(ROW, 'openai:m-o', 1200, PRICES) +
    worstCaseCallCost(ROW, 'gemini:m-g', 1200, PRICES);
  const run = await budgetedRun(rows, [a, b], {
    now: NOW,
    prices: PRICES,
    budget: 0.001 + 0.0012 + worst + 0.0005,
    spentBefore: 0.001,
  });
  // After two rows 0.0034 is spent; a third row's worst case no longer fits.
  assert.deepEqual(
    run.results.map((r) => r.id),
    ['r1', 'r2'],
  );
  assert.equal(run.stopped, 'budget');
  assert.ok(Math.abs(run.spent - 0.0024) < 1e-9);
  assert.ok(Math.abs(run.spentTotal - 0.0034) < 1e-9);
  assert.equal(a.calls.length, 2);
});

test('a budgeted run makes no call at all when the cap is already reached', async () => {
  const a = fake('openai', 'm-o', yes);
  const b = fake('gemini', 'm-g', yes);
  const run = await budgetedRun([ROW], [a, b], {
    now: NOW,
    prices: PRICES,
    budget: 5,
    spentBefore: 5,
  });
  assert.equal(run.results.length, 0);
  assert.equal(run.stopped, 'budget');
  assert.equal(a.calls.length + b.calls.length, 0);
});

test('a budgeted run refuses a budget or earlier spend that is not a number', async () => {
  const p = [fake('openai', 'm-o', yes), fake('gemini', 'm-g', yes)];
  for (const bad of [NaN, Infinity, -1, '5']) {
    await assert.rejects(
      budgetedRun([ROW], p, { now: NOW, prices: PRICES, budget: bad, spentBefore: 0 }),
      /budget/,
    );
  }
  await assert.rejects(
    budgetedRun([ROW], p, { now: NOW, prices: PRICES, budget: 5, spentBefore: NaN }),
    /spent/,
  );
});

test('a response with no usage figures stops the run, since its cost cannot be counted', async () => {
  const a = fake('openai', 'm-o', yes, undefined);
  a.complete = async () => ({ output: yes, modelVersion: 'v', responseId: 'x' });
  const run = budgetedRun([ROW], [a, fake('gemini', 'm-g', yes)], {
    now: NOW,
    prices: PRICES,
    budget: 5,
    spentBefore: 0,
  });
  await assert.rejects(run, /usage/);
});

const fixture = (name) =>
  JSON.parse(readFileSync(new URL(`./fixtures/providers/${name}.json`, import.meta.url), 'utf8'));

test("usage is read from each provider's own response body", () => {
  const want = { inputTokens: 120, outputTokens: 40 };
  assert.deepEqual(usageFromBody('anthropic', fixture('anthropic-tool-use')), want);
  assert.deepEqual(usageFromBody('openai', fixture('openai-chat')), want);
  assert.deepEqual(usageFromBody('gemini', fixture('gemini-generate')), want);
});

test('gemini hidden reasoning tokens count as output, since they are billed as output', () => {
  const body = {
    usageMetadata: { promptTokenCount: 100, candidatesTokenCount: 30, thoughtsTokenCount: 70 },
  };
  assert.deepEqual(usageFromBody('gemini', body), { inputTokens: 100, outputTokens: 100 });
});

test('a body with no usable usage figures gives null, never a made-up count', () => {
  assert.equal(usageFromBody('openai', {}), null);
  assert.equal(
    usageFromBody('openai', { usage: { prompt_tokens: 'x', completion_tokens: 1 } }),
    null,
  );
  assert.equal(usageFromBody('gemini', { usageMetadata: { promptTokenCount: 5 } }), null);
  assert.equal(usageFromBody('other', { usage: {} }), null);
});

test('a metered provider returns the usage of the call it just made', async () => {
  const fetch = async () =>
    new Response(JSON.stringify(fixture('openai-chat')), {
      status: 200,
      headers: { 'content-type': 'application/json' },
    });
  const env = { OPENAI_API_KEY: 'k', VERIFY_OPENAI_MODEL: 'm' };
  const provider = meteredProviderFromEnv('openai', env, fetch);
  const r = await provider.complete({
    system: 's',
    prompt: 'p',
    schemaName: 'answer',
    schema: {
      type: 'object',
      properties: {
        option: { type: 'integer' },
        confidence: { type: 'string' },
        reasoning: { type: 'string' },
      },
      required: ['option', 'confidence', 'reasoning'],
      additionalProperties: false,
    },
  });
  assert.deepEqual(r.usage, { inputTokens: 120, outputTokens: 40 });
  assert.equal(provider.provider, 'openai');
  assert.equal(r.responseId, 'chatcmpl-fixture-0001');
});
