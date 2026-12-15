// The spending cap for model checks (lead ruling 2026-12-09): every call carries an output limit,
// its worst case is held back before it is sent, and every charge reaches the ledger as it
// happens. No real model is called here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createSpendCap, worstCaseRequestCost } from './spend-cap.mjs';

const PRICES = { 'openai:m-o': { input_per_million: 1, output_per_million: 4 } };
const NOW = () => new Date('2026-12-09T15:00:00Z');
const LIMIT = 2000;
const REQUEST = { system: 'sys', prompt: 'prompt text', schema: { type: 'object' } };

function fake({ usage = { inputTokens: 300, outputTokens: 60 }, fail, limit = LIMIT } = {}) {
  return {
    provider: 'openai',
    model: 'm-o',
    maxOutputTokens: limit,
    calls: 0,
    async complete() {
      this.calls += 1;
      if (fail) throw fail;
      return { output: { ok: true }, modelVersion: 'm-o-1', usage };
    },
  };
}

test('the worst case of a call is the whole output limit plus a token for every byte sent', () => {
  const bytes = Buffer.byteLength('sys' + 'prompt text' + JSON.stringify({ type: 'object' }));
  assert.equal(
    worstCaseRequestCost(REQUEST, 'openai:m-o', LIMIT, PRICES),
    ((bytes + 1000) * 1 + LIMIT * 4) / 1_000_000,
  );
  assert.throws(() => worstCaseRequestCost(REQUEST, 'openai:m-o', 0, PRICES), /output limit/);
  assert.throws(() => worstCaseRequestCost(REQUEST, 'openai:other', LIMIT, PRICES), /no price/);
});

test('a call is held at its worst case before it is sent, then settled at what it used', async () => {
  const seen = [];
  const cap = createSpendCap({
    prices: PRICES,
    budget: 1,
    now: NOW,
    onCharge: async (charges) => seen.push(charges.map((c) => ({ ...c }))),
  });
  cap.startItem('item-a');
  const provider = cap.meter(fake());
  await provider.complete(REQUEST);
  const worst = worstCaseRequestCost(REQUEST, 'openai:m-o', LIMIT, PRICES);
  assert.deepEqual(seen[0], [
    { item: 'item-a', tool: 'openai:m-o', at: '2026-12-09T15:00:00Z', state: 'held', usd: worst },
  ]);
  assert.equal(seen.at(-1)[0].state, 'settled');
  assert.equal(seen.at(-1)[0].usd, (300 * 1 + 60 * 4) / 1_000_000);
  assert.equal(cap.spent(), (300 * 1 + 60 * 4) / 1_000_000);
});

test('the amount spent before counts against the budget', () => {
  const cap = createSpendCap({ prices: PRICES, budget: 0.5, spentBefore: 0.45 });
  assert.equal(cap.fits(0.05), true);
  assert.equal(cap.fits(0.0501), false);
  assert.equal(cap.total(), 0.45);
});

test('a call whose worst case would pass the budget is never sent', async () => {
  const cap = createSpendCap({ prices: PRICES, budget: 0.001 });
  const provider = fake();
  await assert.rejects(cap.meter(provider).complete(REQUEST), /would pass the budget/);
  assert.equal(provider.calls, 0);
  assert.equal(cap.charges.length, 0);
});

test('a call that reports no usage stays counted at its worst case, as unresolved', async () => {
  const cap = createSpendCap({ prices: PRICES, budget: 1 });
  await assert.rejects(cap.meter(fake({ usage: null })).complete(REQUEST), /no usage/);
  assert.equal(cap.charges[0].state, 'unresolved');
  assert.equal(cap.charges[0].usd, worstCaseRequestCost(REQUEST, 'openai:m-o', LIMIT, PRICES));
  assert.equal(cap.unresolved(), 1);
});

test('a failed call that reports usage on its error is settled at that usage', async () => {
  const fail = Object.assign(new Error('bad JSON'), {
    usage: { inputTokens: 100, outputTokens: 10 },
  });
  const cap = createSpendCap({ prices: PRICES, budget: 1 });
  await assert.rejects(cap.meter(fake({ fail })).complete(REQUEST), /bad JSON/);
  assert.equal(cap.charges[0].state, 'settled');
  assert.equal(cap.charges[0].usd, (100 + 40) / 1_000_000);
});

test('a provider without an output limit cannot be metered', () => {
  const cap = createSpendCap({ prices: PRICES, budget: 1 });
  assert.throws(() => cap.meter(fake({ limit: null })), /no output limit/);
});

test('an answer longer than the limit is still charged, then stops the run', async () => {
  const cap = createSpendCap({ prices: PRICES, budget: 1 });
  const usage = { inputTokens: 10, outputTokens: LIMIT + 1 };
  await assert.rejects(cap.meter(fake({ usage })).complete(REQUEST), /more than its limit/);
  assert.equal(cap.charges[0].state, 'settled');
});

for (const budget of [-1, NaN, Infinity, '0.5', undefined]) {
  test(`a budget of ${String(budget)} is refused`, () => {
    assert.throws(() => createSpendCap({ prices: PRICES, budget }), /budget/);
  });
}
