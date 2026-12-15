// The spending cap is a hard stop (owner's cap of US$5 for biology): every call carries an output
// limit, its worst case is held back before it is sent, and every charge reaches the ledger as it
// happens. No real model is called here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  budgetedRun,
  FACT_ROW_SCHEMA,
  factRowPrompt,
  MAX_OUTPUT_TOKENS,
  meteredProviderFromEnv,
  withOutputLimit,
  worstCaseCallCost,
} from './fact-rows.mjs';

const ROW = {
  id: 'gcse-biology-fact-2-1-1-001',
  statement: 'Xylem carries water and mineral ions from the roots to the stem and leaves.',
  tier: 'foundation',
  source_route: 'curriculum',
  verification: { status: 'draft', version: 1, checks: [] },
  citations: [
    { role: 'scope', quote: 'explain how water and mineral ions are taken up by plants' },
  ],
};
const NOW = () => new Date('2026-12-08T17:00:00Z');
const PRICES = {
  'openai:m-o': { input_per_million: 1, output_per_million: 4 },
  'gemini:m-g': { input_per_million: 2, output_per_million: 8 },
};
const yes = { verdict: 'correct', in_scope: true, reason: 'Standard GCSE statement.' };
const LIMIT = 5000;

function fake(provider, model, { usage = { inputTokens: 200, outputTokens: 50 }, fail } = {}) {
  const calls = [];
  return {
    provider,
    model,
    maxOutputTokens: LIMIT,
    calls,
    async complete(request) {
      calls.push(request);
      if (fail) throw fail;
      return { output: yes, modelVersion: `${model}-v1`, responseId: `${provider}-resp`, usage };
    },
  };
}
const pair = (a = {}, b = {}) => [fake('openai', 'm-o', a), fake('gemini', 'm-g', b)];
const worstRow = (row = ROW) =>
  worstCaseCallCost(row, 'openai:m-o', LIMIT, PRICES) +
  worstCaseCallCost(row, 'gemini:m-g', LIMIT, PRICES);

test('the output limit is put on the request body in the form each provider reads', () => {
  assert.deepEqual(withOutputLimit('openai', { model: 'm' }, 800), {
    model: 'm',
    max_completion_tokens: 800,
  });
  assert.deepEqual(
    withOutputLimit('gemini', { generationConfig: { responseMimeType: 'application/json' } }, 800),
    { generationConfig: { responseMimeType: 'application/json', maxOutputTokens: 800 } },
  );
  assert.throws(() => withOutputLimit('other', {}, 800), /no output limit is known for other/);
});

for (const bad of [0, -1, 1.5, NaN, Infinity, '800', null]) {
  test(`an output limit of ${String(bad)} is refused`, () => {
    assert.throws(() => withOutputLimit('openai', {}, bad), /whole number, 1 or more/);
  });
}

test('a metered provider sends the output limit on every call and says what it is', async () => {
  const sent = [];
  const fetch = async (url, init) => {
    sent.push(JSON.parse(init.body));
    return new Response(
      JSON.stringify({
        id: 'r1',
        model: 'm-o',
        choices: [{ message: { content: JSON.stringify(yes) } }],
        usage: { prompt_tokens: 210, completion_tokens: 40 },
      }),
    );
  };
  const env = { OPENAI_API_KEY: 'k', VERIFY_OPENAI_MODEL: 'm-o' };
  const p = meteredProviderFromEnv('openai', env, fetch, { maxOutputTokens: 900 });
  assert.equal(p.maxOutputTokens, 900);
  await p.complete({ ...factRowPrompt(ROW), schema: FACT_ROW_SCHEMA, schemaName: 's' });
  assert.equal(sent[0].max_completion_tokens, 900);
  assert.equal(meteredProviderFromEnv('openai', env, fetch).maxOutputTokens, MAX_OUTPUT_TOKENS);
});

test('a billed answer that fails validation still reports its usage on the error', async () => {
  const fetch = async () =>
    new Response(
      JSON.stringify({
        choices: [{ message: { content: 'not json' } }],
        usage: { prompt_tokens: 210, completion_tokens: 900 },
      }),
    );
  const env = { OPENAI_API_KEY: 'k', VERIFY_OPENAI_MODEL: 'm-o' };
  const p = meteredProviderFromEnv('openai', env, fetch, { maxOutputTokens: 900 });
  await assert.rejects(
    p.complete({ ...factRowPrompt(ROW), schema: FACT_ROW_SCHEMA, schemaName: 's' }),
    (e) => {
      assert.match(e.message, /did not return JSON/);
      assert.deepEqual(e.usage, { inputTokens: 210, outputTokens: 900 });
      return true;
    },
  );
});

test('the worst case for a call prices the whole output limit and one token per byte of input', () => {
  const { system, prompt } = factRowPrompt(ROW);
  const bytes = Buffer.byteLength(system + prompt + JSON.stringify(FACT_ROW_SCHEMA), 'utf8');
  const cost = worstCaseCallCost(ROW, 'gemini:m-g', LIMIT, PRICES);
  assert.equal(cost, ((bytes + 1000) * 2 + LIMIT * 8) / 1_000_000);
  assert.throws(() => worstCaseCallCost(ROW, 'gemini:other', LIMIT, PRICES), /no price given/);
});

test('a run is refused before any call when a provider has no output limit', async () => {
  const [a, b] = pair();
  delete b.maxOutputTokens;
  await assert.rejects(
    budgetedRun([ROW], [a, b], { now: NOW, prices: PRICES, budget: 5 }),
    /gemini:m-g has no output limit/,
  );
  assert.equal(a.calls.length, 0);
});

test('the reviewer case: 4.98 already spent and long answers never take the total past 5', async () => {
  const long = { usage: { inputTokens: 200, outputTokens: LIMIT } };
  const [a, b] = pair(long, long);
  const run = await budgetedRun([ROW], [a, b], {
    now: NOW,
    prices: PRICES,
    budget: 5,
    spentBefore: 4.98,
  });
  assert.equal(run.stopped, 'budget');
  assert.equal(a.calls.length + b.calls.length, 0);
  assert.ok(run.spentTotal <= 5);
});

test('with every answer at the output limit the total still ends at or under the budget', async () => {
  const long = { usage: { inputTokens: 400, outputTokens: LIMIT } };
  const [a, b] = pair(long, long);
  const rows = Array.from({ length: 50 }, (_, i) => ({ ...ROW, id: `r${i}` }));
  const budget = worstRow() * 3.5;
  const run = await budgetedRun(rows, [a, b], { now: NOW, prices: PRICES, budget });
  assert.equal(run.stopped, 'budget');
  assert.ok(run.results.length >= 3);
  assert.ok(run.spentTotal <= budget, `${run.spentTotal} > ${budget}`);
});

test('each charge is recorded as held before its call and as settled after it', async () => {
  const seen = [];
  const [a, b] = pair();
  await budgetedRun([ROW], [a, b], {
    now: NOW,
    prices: PRICES,
    budget: 5,
    onCharge: async (charges, spentTotal) => {
      seen.push({ states: charges.map((c) => c.state), calls: a.calls.length + b.calls.length });
      assert.ok(spentTotal <= 5);
    },
  });
  assert.deepEqual(seen, [
    { states: ['held'], calls: 0 },
    { states: ['settled'], calls: 1 },
    { states: ['settled', 'held'], calls: 1 },
    { states: ['settled', 'settled'], calls: 2 },
  ]);
});

test('when the second call fails the first call is still in the record, with the second unresolved at its worst case', async () => {
  let last;
  const [a, b] = pair({}, { fail: new Error('gemini returned HTTP 500') });
  await assert.rejects(
    budgetedRun([ROW], [a, b], {
      now: NOW,
      prices: PRICES,
      budget: 5,
      onCharge: async (charges, spentTotal) => {
        last = { charges: structuredClone(charges), spentTotal };
      },
    }),
    /gemini returned HTTP 500/,
  );
  const first = (200 * 1 + 50 * 4) / 1_000_000;
  const held = worstCaseCallCost(ROW, 'gemini:m-g', LIMIT, PRICES);
  assert.deepEqual(
    last.charges.map((c) => [c.row, c.tool, c.state, c.usd]),
    [
      [ROW.id, 'openai:m-o', 'settled', first],
      [ROW.id, 'gemini:m-g', 'unresolved', held],
    ],
  );
  assert.equal(last.spentTotal, first + held);
});

test('a billed answer that fails validation is charged what it reported, not left unresolved', async () => {
  let last;
  const fail = Object.assign(new Error('gemini did not return JSON'), {
    usage: { inputTokens: 300, outputTokens: 700 },
  });
  const [a, b] = pair({}, { fail });
  await assert.rejects(
    budgetedRun([ROW], [a, b], {
      now: NOW,
      prices: PRICES,
      budget: 5,
      onCharge: async (charges) => {
        last = structuredClone(charges);
      },
    }),
    /did not return JSON/,
  );
  assert.equal(last[1].state, 'settled');
  assert.equal(last[1].usd, (300 * 2 + 700 * 8) / 1_000_000);
});

test('a call that succeeds but reports no usage is left unresolved at its worst case and stops the run', async () => {
  let last;
  const [a, b] = pair({ usage: null });
  await assert.rejects(
    budgetedRun([ROW], [a, b], {
      now: NOW,
      prices: PRICES,
      budget: 5,
      onCharge: async (charges) => {
        last = structuredClone(charges);
      },
    }),
    /reported no usage figures/,
  );
  assert.equal(last[0].state, 'unresolved');
  assert.equal(last[0].usd, worstCaseCallCost(ROW, 'openai:m-o', LIMIT, PRICES));
  assert.equal(b.calls.length, 0);
});

test('an answer longer than the limit means the provider ignored it: the run stops and the real cost is kept', async () => {
  let last;
  const [a, b] = pair({ usage: { inputTokens: 200, outputTokens: LIMIT + 1 } });
  const rows = [ROW, { ...ROW, id: 'r2' }];
  await assert.rejects(
    budgetedRun(rows, [a, b], {
      now: NOW,
      prices: PRICES,
      budget: 5,
      onCharge: async (charges) => {
        last = structuredClone(charges);
      },
    }),
    /openai:m-o used more than its limit/,
  );
  assert.equal(last[0].state, 'settled');
  assert.equal(last[0].usd, (200 * 1 + (LIMIT + 1) * 4) / 1_000_000);
  assert.equal(b.calls.length, 0);
});
