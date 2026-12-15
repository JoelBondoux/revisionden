import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { run } from './model-check-cli.mjs';
import { statementHash } from '../content/validate.mjs';
import { draftItem } from './test-content.mjs';
import { REVIEW_SCHEMA, reviewPrompt } from './adversarial-review.mjs';
import { worstCaseRequestCost } from './spend-cap.mjs';

// Lead ruling 2026-12-09: a run with --review is capped. These fixtures carry the output limit
// and report usage, and cap() gives the four arguments a capped run needs.
const LIMIT = 2000;
const USAGE = { inputTokens: 300, outputTokens: 60 };
const PRICE = { input_per_million: 2.5, output_per_million: 15 };
async function cap(budget = '100') {
  const dir = await mkdtemp(join(tmpdir(), 'rd-mc-cap-'));
  const prices = join(dir, 'prices.json');
  await writeFile(
    prices,
    JSON.stringify(
      Object.fromEntries(
        ['openai', 'gemini', 'anthropic'].map((p) => [`${p}:${p}-fixture-model`, PRICE]),
      ),
    ),
  );
  const ledger = join(dir, 'spend.json');
  return [
    '--budget',
    budget,
    '--max-output-tokens',
    String(LIMIT),
    '--prices',
    prices,
    '--ledger',
    ledger,
  ];
}

const fake = (provider, output) => ({
  provider,
  model: `${provider}-fixture-model`,
  maxOutputTokens: LIMIT,
  calls: 0,
  async complete() {
    this.calls += 1;
    return { output, modelVersion: `${provider}-fixture-model-001`, usage: USAGE };
  },
});

async function contentDir(items) {
  const root = await mkdtemp(join(tmpdir(), 'rd-mc-'));
  await mkdir(join(root, 'items'), { recursive: true });
  await writeFile(join(root, 'items/f.json'), JSON.stringify(items));
  return root;
}
const io = () => {
  const lines = [];
  return { lines, out: (s) => lines.push(s), err: (s) => lines.push(s) };
};
const item = draftItem('fixture-a');

test('runs the blind answer and the adversarial review for every draft item', async () => {
  const root = await contentDir([item]);
  const providers = {
    openai: fake('openai', { answer: 'fixture answer', confidence: 'high', reasoning: '' }),
    gemini: fake('gemini', { problems: [], confidence: 'high' }),
  };
  const out = io();
  const code = await run(
    ['--content', root, '--blind', 'openai', '--review', 'gemini', ...(await cap())],
    {
      ...out,
      providerFor: (name) => providers[name],
    },
  );
  assert.equal(code, 0);
  assert.match(out.lines.join('\n'), /pass {2}fixture-a {2}blind-answer/);
  assert.match(out.lines.join('\n'), /pass {2}fixture-a {2}adversarial-review/);
});

test('exits 1 when any check fails, and --write records both checks', async () => {
  const root = await contentDir([item]);
  const providers = {
    openai: fake('openai', { answer: 'something else', confidence: 'high', reasoning: '' }),
    anthropic: fake('anthropic', { problems: [], confidence: 'high' }),
  };
  const code = await run(
    ['--content', root, '--blind', 'openai', '--review', 'anthropic', ...(await cap()), '--write'],
    { ...io(), providerFor: (name) => providers[name] },
  );
  assert.equal(code, 1);
  const [saved] = JSON.parse(await readFile(join(root, 'items/f.json'), 'utf8'));
  assert.deepEqual(
    saved.verification.checks.map((c) => [c.name, c.result]),
    [
      ['blind-answer', 'fail'],
      ['adversarial-review', 'pass'],
    ],
  );
});

test('skips verified items, which are immutable', async () => {
  const verified = { ...item, verification: { ...item.verification, status: 'verified' } };
  const root = await contentDir([verified]);
  const openai = fake('openai', { answer: 'x', confidence: 'high', reasoning: '' });
  const out = io();
  const code = await run(['--content', root, '--blind', 'openai'], {
    ...out,
    providerFor: () => openai,
  });
  assert.equal(code, 1);
  assert.equal(openai.calls, 0);
  assert.match(out.lines.join('\n'), /No draft items to check/);
});

test('needs at least one of --blind, --review or --fact-check', async () => {
  const out = io();
  assert.equal(await run([], { ...out, providerFor: () => null }), 2);
  assert.match(
    out.lines.join('\n'),
    /--blind <provider>, --review <provider> and\/or --fact-check <provider>/,
  );
});

test('reports a provider error for an item and carries on', async () => {
  const root = await contentDir([item, draftItem('fixture-b')]);
  let n = 0;
  const flaky = {
    provider: 'openai',
    model: 'm',
    async complete() {
      n += 1;
      if (n === 1) throw new Error('openai returned HTTP 500');
      return {
        output: { answer: 'fixture answer', confidence: 'high', reasoning: '' },
        modelVersion: 'v',
      };
    },
  };
  const out = io();
  const code = await run(['--content', root, '--blind', 'openai'], {
    ...out,
    providerFor: () => flaky,
  });
  assert.equal(code, 1);
  assert.match(out.lines.join('\n'), /ERROR fixture-a {2}blind-answer {2}openai returned HTTP 500/);
  assert.match(out.lines.join('\n'), /pass {2}fixture-b {2}blind-answer/);
});

test('extended answers get blind marking of their exemplars instead of a blind answer', async () => {
  const root = await mkdtemp(join(tmpdir(), 'rd-mc-essay-'));
  await mkdir(join(root, 'items'), { recursive: true });
  await mkdir(join(root, 'mark-schemes'), { recursive: true });
  const scheme = {
    id: 'fixture-ms-levels',
    type: 'levels',
    levels: [
      { level: 1, marks: [1, 2], descriptor: 'Fixture low' },
      { level: 2, marks: [3, 4], descriptor: 'Fixture middle' },
      { level: 3, marks: [5, 6], descriptor: 'Fixture top' },
    ],
  };
  const exemplars = [
    { band: 'top', level: 3, answer: 'Fixture top answer.' },
    { band: 'middle', level: 2, answer: 'Fixture middle answer.' },
    { band: 'low', level: 1, answer: 'Fixture low answer.' },
  ];
  const essay = draftItem('fixture-essay', undefined, {
    type: 'extended_answer',
    prompt: 'Fixture essay?',
    marks: 6,
    mark_scheme_ref: 'fixture-ms-levels',
    exemplars,
    answer: undefined,
  });
  await writeFile(join(root, 'items/f.json'), JSON.stringify([essay]));
  await writeFile(join(root, 'mark-schemes/ms.json'), JSON.stringify(scheme));
  const marks = { 1: 2, 2: 3, 3: 6 };
  const openai = {
    provider: 'openai',
    model: 'fixture-model',
    async complete({ prompt }) {
      const level = exemplars.find((e) => prompt.includes(e.answer)).level;
      return {
        output: {
          marks: marks[level],
          level,
          confidence: 'high',
          awards: [{ criterion: `L${level}`, marks: marks[level], evidence: 'Fixture.' }],
          feedback: '',
        },
        modelVersion: 'fixture-001',
      };
    },
  };
  const out = io();
  const code = await run(['--content', root, '--blind', 'openai', '--write'], {
    ...out,
    providerFor: () => openai,
  });
  assert.equal(code, 0, out.lines.join('\n'));
  assert.match(out.lines.join('\n'), /pass {2}fixture-essay {2}blind-marking/);
  const [saved] = JSON.parse(await readFile(join(root, 'items/f.json'), 'utf8'));
  assert.deepEqual(
    saved.verification.checks.map((c) => c.name),
    ['blind-marking'],
  );
});

test('--fact-check runs the fact-check stage only for items that list facts, and records it', async () => {
  const withFact = draftItem('fixture-fact', undefined, {
    facts: [
      {
        statement: 'Fixture fact.',
        ask: 'Fixture question?',
        engine: { kind: 'identity', equation: 'a + b = b + a' },
      },
    ],
  });
  const root = await contentDir([item, withFact]);
  const providers = {
    openai: fake('openai', { statement: 'Fixture fact.', confidence: 'high', reasoning: '' }),
    gemini: fake('gemini', { same: true, confidence: 'high', reason: '' }),
  };
  const out = io();
  const code = await run(['--content', root, '--fact-check', 'openai', '--write'], {
    ...out,
    providerFor: (name) => providers[name],
    maths: async (checks) => checks.map((c) => ({ id: c.id, ok: true })),
  });
  assert.equal(code, 0);
  assert.match(out.lines.join('\n'), /pass {2}fixture-fact {2}fact-check/);
  assert.doesNotMatch(out.lines.join('\n'), /fixture-a {2}fact-check/);
  const saved = JSON.parse(await readFile(join(root, 'items/f.json'), 'utf8'));
  assert.deepEqual(saved[0].verification.checks, []);
  assert.deepEqual(
    saved[1].verification.checks.map((c) => [c.name, c.result]),
    [['fact-check', 'pass']],
  );
  assert.equal(providers.openai.calls, 1);
});

test('the fact-check sees the blind answer recorded earlier in the same run', async () => {
  const withFact = draftItem('fixture-fact', undefined, {
    answer: { accepted: ['fixture answer'] },
    facts: [{ statement: 'Fixture fact.', ask: 'Fixture question?' }],
  });
  const root = await contentDir([withFact]);
  const providers = {
    openai: fake('openai', { answer: 'fixture answer', confidence: 'high', reasoning: '' }),
    gemini: fake('gemini', { same: true, confidence: 'high', reason: '' }),
  };
  const out = io();
  await run(['--content', root, '--blind', 'openai', '--fact-check', 'openai'], {
    ...out,
    providerFor: (name) => providers[name],
    maths: async (checks) => checks.map((c) => ({ id: c.id, ok: true })),
  });
  assert.match(
    out.lines.join('\n'),
    /ERROR fixture-fact {2}fact-check {2}.*different provider from the blind answer/,
  );
});

// Lead ruling 2026-12-01 (variance study): --review runs the review twice and records it only as
// a two-run result. --single-run is for cheap exploration: it prints one run and never records it,
// so it can never mark an item as passed review.
test('--review runs the review twice for each item and records the two-run result', async () => {
  const root = await contentDir([item]);
  const reviewer = fake('gemini', { problems: [], confidence: 'high' });
  const out = io();
  const code = await run(['--content', root, '--review', 'gemini', ...(await cap()), '--write'], {
    ...out,
    providerFor: () => reviewer,
  });
  assert.equal(code, 0);
  assert.equal(reviewer.calls, 2);
  const [saved] = JSON.parse(await readFile(join(root, 'items/f.json'), 'utf8'));
  const review = saved.verification.checks.find((c) => c.name === 'adversarial-review');
  assert.equal(review.result, 'pass');
  assert.match(review.notes, /^2 of 2 runs passed\./);
});

test('--single-run runs the review once, prints it as exploratory and never records it', async () => {
  const root = await contentDir([item]);
  const before = await readFile(join(root, 'items/f.json'), 'utf8');
  const reviewer = fake('gemini', { problems: [], confidence: 'high' });
  const out = io();
  const code = await run(
    ['--content', root, '--review', 'gemini', ...(await cap()), '--single-run', '--write'],
    {
      ...out,
      providerFor: () => reviewer,
    },
  );
  assert.equal(reviewer.calls, 1);
  assert.equal(await readFile(join(root, 'items/f.json'), 'utf8'), before);
  assert.match(out.lines.join('\n'), /single run, not recorded/);
  assert.doesNotMatch(out.lines.join('\n'), /^pass {2}fixture-a {2}adversarial-review/m);
  assert.equal(code, 1, 'a single run is never a pass');
});

test('--single-run still records the blind answer it was asked for', async () => {
  const root = await contentDir([item]);
  const providers = {
    openai: fake('openai', { answer: 'fixture answer', confidence: 'high', reasoning: '' }),
    gemini: fake('gemini', { problems: [], confidence: 'high' }),
  };
  await run(
    [
      '--content',
      root,
      '--blind',
      'openai',
      '--review',
      'gemini',
      ...(await cap()),
      '--single-run',
      '--write',
    ],
    { ...io(), providerFor: (name) => providers[name] },
  );
  const [saved] = JSON.parse(await readFile(join(root, 'items/f.json'), 'utf8'));
  assert.deepEqual(
    saved.verification.checks.map((c) => c.name),
    ['blind-answer'],
  );
});

test('--single-run needs --review', async () => {
  const out = io();
  const code = await run(['--blind', 'openai', '--single-run'], {
    ...out,
    providerFor: () => null,
  });
  assert.equal(code, 2);
  assert.match(out.lines.join('\n'), /--single-run/);
});

// Lead ruling 2026-12-01, format agreed with S4 (#570): the CLI loads the shared standard
// results, shows the verified ones an item relies on to the reviewer, and on a two-run pass pins
// each relied-on result by writing verification.relies_on_hashes (statementHash from validate.mjs).
const RULE = 'Fixture rule: the fixture quantity is twice the fixture input.';
async function contentWithResults(items, status = 'verified') {
  const root = await contentDir(items);
  await mkdir(join(root, 'standard-results'), { recursive: true });
  await writeFile(
    join(root, 'standard-results/fixture.json'),
    JSON.stringify({
      subject: 'fixture-subject',
      results: [
        {
          id: 'fixture-result-a',
          statement: RULE,
          ask: 'Fixture?',
          route: 'engine',
          verification: { status, version: 1, checks: [] },
        },
      ],
    }),
  );
  return root;
}
const relyingItem = { ...item, relies_on: ['fixture-result-a'] };
const recordingReviewer = (output) => ({
  ...fake('gemini', output),
  prompts: [],
  async complete(req) {
    this.prompts.push(req.prompt);
    this.calls += 1;
    return { output, modelVersion: 'gemini-fixture-model-001', usage: USAGE };
  },
});

test('a two-run pass records the hash of every standard result the item relies on', async () => {
  const root = await contentWithResults([relyingItem]);
  const reviewer = recordingReviewer({ problems: [], confidence: 'high', facts_relied_on: [] });
  const code = await run(['--content', root, '--review', 'gemini', ...(await cap()), '--write'], {
    ...io(),
    providerFor: () => reviewer,
  });
  assert.equal(code, 0);
  assert.match(reviewer.prompts[0], /standard result fixture-result-a; route: engine/);
  const [saved] = JSON.parse(await readFile(join(root, 'items/f.json'), 'utf8'));
  assert.deepEqual(saved.verification.relies_on_hashes, {
    'fixture-result-a': statementHash({ statement: RULE }),
  });
});

test('a failing review records no hashes', async () => {
  const root = await contentWithResults([relyingItem]);
  const flaggedReview = {
    problems: [
      {
        kind: 'wording',
        part: 'prompt',
        description: 'Fixture wording.',
        backed_by: 'nothing',
        backed_ref: 0,
        rule: '',
      },
    ],
    confidence: 'high',
    facts_relied_on: [],
  };
  await run(['--content', root, '--review', 'gemini', ...(await cap()), '--write'], {
    ...io(),
    providerFor: () => fake('gemini', flaggedReview),
  });
  const [saved] = JSON.parse(await readFile(join(root, 'items/f.json'), 'utf8'));
  assert.equal(saved.verification.relies_on_hashes, undefined);
});

test('a single run records no hashes', async () => {
  const root = await contentWithResults([relyingItem]);
  const before = await readFile(join(root, 'items/f.json'), 'utf8');
  await run(
    ['--content', root, '--review', 'gemini', ...(await cap()), '--single-run', '--write'],
    {
      ...io(),
      providerFor: () => fake('gemini', { problems: [], confidence: 'high', facts_relied_on: [] }),
    },
  );
  assert.equal(await readFile(join(root, 'items/f.json'), 'utf8'), before);
});

// S4, 2026-12-01: a hash pins only a result the reviewer saw (verified at review time); once the
// result is verified the item needs a fresh two-run review, which then writes the hash.
test('an unverified standard result is not shown to the reviewer and gets no hash', async () => {
  const root = await contentWithResults([relyingItem], 'draft');
  const reviewer = recordingReviewer({ problems: [], confidence: 'high', facts_relied_on: [] });
  await run(['--content', root, '--review', 'gemini', ...(await cap()), '--write'], {
    ...io(),
    providerFor: () => reviewer,
  });
  assert.doesNotMatch(reviewer.prompts[0], /fixture-result-a/);
  const [saved] = JSON.parse(await readFile(join(root, 'items/f.json'), 'utf8'));
  assert.equal(saved.verification.relies_on_hashes, undefined);
});

// Train #594 review (P2): a fresh two-run pass replaces the stored hashes outright, so a hash for
// a result the item no longer relies on (or one no longer verified) cannot linger and keep the
// item invalid.
const staleHashes = { 'fixture-result-gone': 'f'.repeat(64) };

test('a two-run pass clears stored hashes when the item no longer relies on any result', async () => {
  const stale = { ...item, verification: { ...item.verification, relies_on_hashes: staleHashes } };
  const root = await contentWithResults([stale]);
  await run(['--content', root, '--review', 'gemini', ...(await cap()), '--write'], {
    ...io(),
    providerFor: () => fake('gemini', { problems: [], confidence: 'high', facts_relied_on: [] }),
  });
  const [saved] = JSON.parse(await readFile(join(root, 'items/f.json'), 'utf8'));
  assert.equal('relies_on_hashes' in saved.verification, false);
});

test('a two-run pass clears a stored hash for a result that is no longer verified', async () => {
  const stale = {
    ...relyingItem,
    verification: {
      ...item.verification,
      relies_on_hashes: { 'fixture-result-a': statementHash({ statement: RULE }) },
    },
  };
  const root = await contentWithResults([stale], 'draft');
  await run(['--content', root, '--review', 'gemini', ...(await cap()), '--write'], {
    ...io(),
    providerFor: () => fake('gemini', { problems: [], confidence: 'high', facts_relied_on: [] }),
  });
  const [saved] = JSON.parse(await readFile(join(root, 'items/f.json'), 'utf8'));
  assert.equal('relies_on_hashes' in saved.verification, false);
});

test('a two-run pass replaces stale hashes with exactly the current ones', async () => {
  const stale = {
    ...relyingItem,
    verification: { ...item.verification, relies_on_hashes: staleHashes },
  };
  const root = await contentWithResults([stale]);
  await run(['--content', root, '--review', 'gemini', ...(await cap()), '--write'], {
    ...io(),
    providerFor: () => fake('gemini', { problems: [], confidence: 'high', facts_relied_on: [] }),
  });
  const [saved] = JSON.parse(await readFile(join(root, 'items/f.json'), 'utf8'));
  assert.deepEqual(saved.verification.relies_on_hashes, {
    'fixture-result-a': statementHash({ statement: RULE }),
  });
});

// Lead, 2026-12-08 (owner approved 2026-12-08): --claim-scope answer-path asks for
// a quote only on the answer path. Without the flag the review stays strict.
const unquotedExplanation = {
  problems: [
    {
      kind: 'unsupported_claim',
      part: 'explanation',
      description: 'Fixture unquoted fact.',
      backed_by: 'nothing',
      backed_ref: 0,
      rule: '',
      content: 'fact',
      fact: '',
    },
  ],
  confidence: 'high',
};

test('--claim-scope answer-path accepts an unquoted explanation fact; the default does not', async () => {
  for (const [args, expected] of [
    [[], 'fail'],
    [['--claim-scope', 'strict'], 'fail'],
    [['--claim-scope', 'answer-path'], 'pass'],
  ]) {
    const root = await contentDir([item]);
    const reviewer = fake('gemini', unquotedExplanation);
    await run(['--content', root, '--review', 'gemini', ...(await cap()), '--write', ...args], {
      ...io(),
      providerFor: () => reviewer,
    });
    const [saved] = JSON.parse(await readFile(join(root, 'items/f.json'), 'utf8'));
    const review = saved.verification.checks.find((c) => c.name === 'adversarial-review');
    assert.equal(review.result, expected, args.join(' ') || 'default');
    if (expected === 'pass') assert.match(review.notes, /claim scope answer-path/);
  }
});

test('--claim-scope takes only a known scope and needs --review', async () => {
  for (const args of [
    ['--review', 'gemini', ...(await cap()), '--claim-scope', 'loose'],
    ['--blind', 'openai', '--claim-scope', 'answer-path'],
  ]) {
    const out = io();
    const code = await run(args, { ...out, providerFor: () => null });
    assert.equal(code, 2, args.join(' '));
    assert.match(out.lines.join('\n'), /--claim-scope/);
  }
});

// Lead ruling 2026-12-09: the review is capped like the fact rows (#710). A run with --review needs
// a budget, an output limit, the prices and a ledger; every call is held at its worst case before
// it is sent; an item starts only if the worst case of all its review calls fits; the cap is a
// hard stop.
test('a run with --review is refused without its budget, output limit, prices and ledger', async () => {
  const root = await contentDir([item]);
  const reviewer = fake('gemini', { problems: [], confidence: 'high' });
  const full = await cap();
  for (let i = 0; i < full.length; i += 2) {
    const args = [...full.slice(0, i), ...full.slice(i + 2)];
    const out = io();
    const code = await run(['--content', root, '--review', 'gemini', ...args], {
      ...out,
      providerFor: () => reviewer,
    });
    assert.equal(code, 2, full[i]);
    assert.match(out.lines.join('\n'), new RegExp(full[i]));
  }
  assert.equal(reviewer.calls, 0);
});

test('a capped run asks for providers with the output limit and refuses one without it', async () => {
  const root = await contentDir([item]);
  const asked = [];
  const unlimited = { ...fake('gemini', { problems: [], confidence: 'high' }), maxOutputTokens: 9 };
  const out = io();
  const code = await run(['--content', root, '--review', 'gemini', ...(await cap())], {
    ...out,
    providerFor: (name, opts) => {
      asked.push(opts);
      return unlimited;
    },
  });
  assert.equal(code, 2);
  assert.deepEqual(asked, [{ maxOutputTokens: LIMIT }]);
  assert.match(out.lines.join('\n'), /output limit/);
  assert.equal(unlimited.calls, 0);
});

test('a capped review writes every charge and the run to the ledger', async () => {
  const root = await contentDir([item, draftItem('fixture-b')]);
  const reviewer = fake('gemini', { problems: [], confidence: 'high' });
  const args = await cap();
  const out = io();
  const code = await run(['--content', root, '--review', 'gemini', ...args], {
    ...out,
    providerFor: () => reviewer,
  });
  assert.equal(code, 0, out.lines.join('\n'));
  const ledger = JSON.parse(await readFile(args.at(-1), 'utf8'));
  const each = (300 * 2.5 + 60 * 15) / 1_000_000;
  assert.deepEqual(
    ledger.charges.map((c) => [c.item, c.tool, c.state]),
    [
      ['fixture-a', 'gemini:gemini-fixture-model', 'settled'],
      ['fixture-a', 'gemini:gemini-fixture-model', 'settled'],
      ['fixture-b', 'gemini:gemini-fixture-model', 'settled'],
      ['fixture-b', 'gemini:gemini-fixture-model', 'settled'],
    ],
  );
  assert.ok(Math.abs(ledger.spent_usd - 4 * each) < 1e-12);
  assert.equal(ledger.runs.length, 1);
  assert.equal(ledger.runs[0].items, 2);
  assert.equal(ledger.runs[0].max_output_tokens, LIMIT);
  assert.match(out.lines.join('\n'), /Spent this run: \$0\.0066/);
});

test('an item starts only if the worst case of both its review calls fits in the budget', async () => {
  const root = await contentDir([item, draftItem('fixture-b'), draftItem('fixture-c')]);
  const reviewer = fake('gemini', { problems: [], confidence: 'high' });
  // The budget holds one item's worst case plus the real cost of one item and a little more: the
  // first two items fit, and the third would not.
  const request = { ...reviewPrompt(item, { standardResults: new Map() }), schema: REVIEW_SCHEMA };
  const worst =
    2 *
    worstCaseRequestCost(request, 'gemini:gemini-fixture-model', LIMIT, {
      'gemini:gemini-fixture-model': PRICE,
    });
  const realItem = (2 * (300 * 2.5 + 60 * 15)) / 1_000_000;
  const budget = String(worst + realItem + 0.001);
  const out = io();
  const code = await run(['--content', root, '--review', 'gemini', ...(await cap(budget))], {
    ...out,
    providerFor: () => reviewer,
  });
  assert.equal(code, 1);
  assert.equal(reviewer.calls, 4);
  const text = out.lines.join('\n');
  assert.match(text, /pass {2}fixture-a/);
  assert.match(text, /pass {2}fixture-b/);
  assert.match(
    text,
    /Stopped: the budget would be passed by the next item\. Not started: fixture-c/,
  );
});

test('money spent before, as recorded in the ledger, counts against the budget', async () => {
  const root = await contentDir([item]);
  const reviewer = fake('gemini', { problems: [], confidence: 'high' });
  const args = await cap('0.5');
  await writeFile(args.at(-1), JSON.stringify({ spent_usd: 0.48, runs: [], charges: [] }));
  const out = io();
  const code = await run(['--content', root, '--review', 'gemini', ...args], {
    ...out,
    providerFor: () => reviewer,
  });
  assert.equal(code, 1);
  assert.equal(reviewer.calls, 0);
  assert.match(out.lines.join('\n'), /Not started: fixture-a/);
});

test('a call that reports no usage stops the run, counted at its worst case', async () => {
  const root = await contentDir([item, draftItem('fixture-b')]);
  const reviewer = {
    ...fake('gemini', { problems: [], confidence: 'high' }),
    async complete() {
      this.calls += 1;
      return { output: { problems: [], confidence: 'high' }, modelVersion: 'v' };
    },
  };
  const args = await cap();
  const out = io();
  const code = await run(['--content', root, '--review', 'gemini', ...args], {
    ...out,
    providerFor: () => reviewer,
  });
  assert.equal(code, 1);
  assert.equal(reviewer.calls, 1);
  const ledger = JSON.parse(await readFile(args.at(-1), 'utf8'));
  assert.deepEqual(
    ledger.charges.map((c) => c.state),
    ['unresolved'],
  );
  assert.match(out.lines.join('\n'), /unresolved/);
});

for (const [flag, value] of [
  ['--budget', '-1'],
  ['--budget', 'lots'],
  ['--max-output-tokens', '0'],
  ['--max-output-tokens', '1.5'],
]) {
  test(`${flag} ${value} is refused`, async () => {
    const args = await cap();
    args[args.indexOf(flag) + 1] = value;
    const out = io();
    const code = await run(['--review', 'gemini', ...args], { ...out, providerFor: () => null });
    assert.equal(code, 2);
    assert.match(out.lines.join('\n'), new RegExp(flag));
  });
}

// Lead review of #731: the two review calls for an item, and every ledger write, run one after
// another, never at the same time; a ledger write that fails stops the run.
test('the review calls and ledger writes of a capped run never overlap', async () => {
  const root = await contentDir([item, draftItem('fixture-b')]);
  let inFlight = 0;
  let most = 0;
  const track = async (fn) => {
    inFlight += 1;
    most = Math.max(most, inFlight);
    await new Promise((r) => setTimeout(r, 5));
    try {
      return await fn();
    } finally {
      inFlight -= 1;
    }
  };
  const base = fake('gemini', { problems: [], confidence: 'high' });
  const reviewer = { ...base, complete: () => track(() => base.complete()) };
  const writes = [];
  const code = await run(['--content', root, '--review', 'gemini', ...(await cap())], {
    ...io(),
    providerFor: () => reviewer,
    saveLedgerFile: (path, data) => track(async () => writes.push(data.spent_usd)),
  });
  assert.equal(code, 0);
  assert.equal(most, 1, 'nothing ran at the same time as anything else');
  assert.ok(writes.length >= 8);
  for (let i = 1; i < writes.length; i += 1) assert.ok(writes[i] >= 0, 'spend is always written');
});

test('a ledger write that fails stops the run before another call is sent', async () => {
  const root = await contentDir([item, draftItem('fixture-b')]);
  const reviewer = fake('gemini', { problems: [], confidence: 'high' });
  let n = 0;
  const out = io();
  const code = await run(['--content', root, '--review', 'gemini', ...(await cap())], {
    ...out,
    providerFor: () => reviewer,
    saveLedgerFile: async () => {
      n += 1;
      if (n === 2) throw new Error('disk full');
    },
  });
  assert.equal(code, 1);
  assert.equal(reviewer.calls, 1, 'the first call was sent; nothing after the failed write');
  assert.match(out.lines.join('\n'), /Stopped on an error: .*disk full/);
});

test('the ledger is written whole: to a temporary file, then renamed over the old one', async () => {
  const root = await contentDir([item]);
  const reviewer = fake('gemini', { problems: [], confidence: 'high' });
  const args = await cap();
  await run(['--content', root, '--review', 'gemini', ...args], {
    ...io(),
    providerFor: () => reviewer,
  });
  const { readdir } = await import('node:fs/promises');
  const { dirname } = await import('node:path');
  const left = await readdir(dirname(args.at(-1)));
  assert.deepEqual(left.sort(), ['prices.json', 'spend.json']);
  assert.equal(JSON.parse(await readFile(args.at(-1), 'utf8')).charges.length, 2);
});

test('a ledger write that fails after an item stops the run before the next item', async () => {
  const root = await contentDir([item, draftItem('fixture-b')]);
  const reviewer = fake('gemini', { problems: [], confidence: 'high' });
  let n = 0;
  const out = io();
  // Writes 1 to 4 are the first item's two calls (held, settled); write 5 closes the item.
  const code = await run(['--content', root, '--review', 'gemini', ...(await cap())], {
    ...out,
    providerFor: () => reviewer,
    saveLedgerFile: async () => {
      n += 1;
      if (n === 5) throw new Error('disk full');
    },
  });
  assert.equal(code, 1);
  assert.equal(reviewer.calls, 2);
  assert.match(
    out.lines.join('\n'),
    /Stopped on an error: the ledger could not be written \(disk full\)/,
  );
});

// Fact rows (lead 2026-12-11, after #823): the CLI loads the fact tables, shows the reviewer each
// verified, unheld row the item relies on, and on a two-run pass pins each shown row in
// verification.relies_on_fact_hashes (the SHA-256 of its statement, as the validator checks).
const FACT = 'Fixture fact row: the fixture compound has formula FX2.';
const sha = (text) => createHash('sha256').update(text, 'utf8').digest('hex');
async function contentWithFactRows(items, rows) {
  const root = await contentDir(items);
  await mkdir(join(root, 'fact-tables'), { recursive: true });
  await writeFile(
    join(root, 'fact-tables/fixture.json'),
    JSON.stringify({ subject: 'fixture-subject', rows }),
  );
  return root;
}
const factRowFixture = (id, status = 'verified', held) => ({
  id,
  topic: 'fixture-leaf',
  statement: `${FACT} (${id})`,
  tier: 'foundation',
  source_route: 'curriculum',
  ...(held === undefined ? {} : { held }),
  citations: [],
  verification: { status, version: 1, checks: [] },
});

test('a two-run pass pins each shown fact row, and only those', async () => {
  const rows = [
    factRowFixture('fixture-fact-ok'),
    factRowFixture('fixture-fact-draft', 'draft'),
    factRowFixture('fixture-fact-held', 'draft', true),
  ];
  const relyingOnRows = {
    ...item,
    relies_on_facts: ['fixture-fact-ok', 'fixture-fact-draft', 'fixture-fact-held'],
    verification: {
      ...item.verification,
      relies_on_fact_hashes: { 'fixture-fact-draft': '0'.repeat(64) },
    },
  };
  const root = await contentWithFactRows([relyingOnRows], rows);
  const reviewer = recordingReviewer({ problems: [], confidence: 'high', facts_relied_on: [] });
  const code = await run(['--content', root, '--review', 'gemini', ...(await cap()), '--write'], {
    ...io(),
    providerFor: () => reviewer,
  });
  assert.equal(code, 0);
  assert.match(reviewer.prompts[0], /fact row fixture-fact-ok; approved by the owner/);
  assert.doesNotMatch(reviewer.prompts[0], /fixture-fact-draft|fixture-fact-held/);
  const [saved] = JSON.parse(await readFile(join(root, 'items/f.json'), 'utf8'));
  assert.deepEqual(saved.verification.relies_on_fact_hashes, {
    'fixture-fact-ok': sha(`${FACT} (fixture-fact-ok)`),
  });
});

test('a pass that shows no fact rows leaves no fact-row hashes behind', async () => {
  const relyingOnDraft = {
    ...item,
    relies_on_facts: ['fixture-fact-draft'],
    verification: {
      ...item.verification,
      relies_on_fact_hashes: { 'fixture-fact-draft': '0'.repeat(64) },
    },
  };
  const root = await contentWithFactRows(
    [relyingOnDraft],
    [factRowFixture('fixture-fact-draft', 'draft')],
  );
  await run(['--content', root, '--review', 'gemini', ...(await cap()), '--write'], {
    ...io(),
    providerFor: () => recordingReviewer({ problems: [], confidence: 'high', facts_relied_on: [] }),
  });
  const [saved] = JSON.parse(await readFile(join(root, 'items/f.json'), 'utf8'));
  assert.equal('relies_on_fact_hashes' in saved.verification, false);
});
