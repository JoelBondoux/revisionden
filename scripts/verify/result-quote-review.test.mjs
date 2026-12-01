// Step 2 of quote-route verification for a shared standard result (lead ruling 2026-12-01): two
// separate model runs answer one narrow question, "does the quoted text state this result, with
// nothing added?". Both runs must pass; disagreement is not verified.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  RESULT_QUOTE_SCHEMA,
  resultQuotePrompt,
  runResultQuoteReview,
} from './result-quote-review.mjs';
import { isTwoRunQuoteReviewPass } from './record.mjs';

const AT = () => new Date('2026-12-01T12:00:00Z');

const dfe = {
  source_type: 'dfe_subject_content',
  publisher: 'Department for Education',
  title: 'Fixture subject content',
  document_ref: 'DFE-FIXTURE',
  url: 'https://www.gov.uk/government/publications/fixture',
  location: 'page 7',
  quote: 'fixture quoted rule',
  supports: ['statement'],
};

const result = (over = {}) => ({
  id: 'gcse-maths-result-fixture',
  statement: 'Fixture rule stated in plain words.',
  ask: 'What is the fixture rule?',
  route: 'quote',
  citations: [dfe],
  verification: {
    status: 'draft',
    version: 1,
    checks: [
      {
        name: 'quote-check',
        result: 'pass',
        tool: 'quote-check',
        tool_version: '1',
        at: '2026-12-01T11:00:00Z',
      },
    ],
  },
  ...over,
});

const yes = {
  states_all: true,
  adds_nothing: true,
  confidence: 'high',
  reason: 'The quote states it.',
};
const adds = { ...yes, adds_nothing: false, reason: 'The statement adds a condition.' };

// A provider that returns the given outputs in turn, each with its own response id.
const draws = (...outputs) => {
  const p = {
    provider: 'openai',
    model: 'openai-fixture-model',
    calls: 0,
    prompts: [],
    async complete(req) {
      p.prompts.push(req);
      const output = outputs[p.calls];
      p.calls += 1;
      return { output, modelVersion: 'openai-fixture-001', responseId: `resp-${p.calls}` };
    },
  };
  return p;
};

test('the reviewer sees the statement and each official quote, with its location', () => {
  const { prompt } = resultQuotePrompt(result());
  assert.match(prompt, /Fixture rule stated in plain words\./);
  assert.match(prompt, /fixture quoted rule/);
  assert.match(prompt, /page 7/);
  assert.match(prompt, /Department for Education/);
});

test('the question is fixed: does the quote state the result, with nothing added', () => {
  const { system, prompt } = resultQuotePrompt(result());
  assert.match(system, /nothing added|adds nothing/i);
  assert.match(prompt, /with nothing added\?/);
  assert.deepEqual(RESULT_QUOTE_SCHEMA.required, [
    'states_all',
    'adds_nothing',
    'confidence',
    'reason',
  ]);
});

test('a quote that is not from DfE or gov.uk is not shown to the reviewer', () => {
  const board = {
    ...dfe,
    source_type: 'specification',
    publisher: 'Fixture Board',
    url: 'https://example.org/spec.pdf',
    quote: 'board words',
  };
  const { prompt } = resultQuotePrompt(result({ citations: [dfe, board] }));
  assert.doesNotMatch(prompt, /board words/);
});

test('two passing runs pass, with the two-run prefix and both response ids', async () => {
  const provider = draws(yes, yes);
  const r = await runResultQuoteReview(result(), provider, { now: AT });
  assert.equal(provider.calls, 2);
  assert.equal(r.result, 'pass');
  assert.equal(r.check.name, 'quote-review');
  assert.equal(r.check.tool, 'openai:openai-fixture-model');
  assert.equal(r.check.tool_version, 'openai-fixture-001');
  assert.equal(r.check.at, '2026-12-01T12:00:00Z');
  assert.match(r.check.notes, /^2 of 2 runs passed\./);
  assert.match(r.check.notes, /run 1 \(resp-1\): The quote states it\./);
  assert.match(r.check.notes, /run 2 \(resp-2\): The quote states it\./);
  assert.ok(isTwoRunQuoteReviewPass(r.check));
});

test('runs that disagree fail as reviewer unstable, whichever run passed', async () => {
  for (const pair of [
    [yes, adds],
    [adds, yes],
  ]) {
    const r = await runResultQuoteReview(result(), draws(...pair), { now: AT });
    assert.equal(r.result, 'fail');
    assert.match(r.check.notes, /^reviewer unstable — individual review: 1 of 2 runs passed\./);
    assert.match(r.check.notes, /The statement adds a condition\./);
    assert.ok(!isTwoRunQuoteReviewPass(r.check));
  }
});

test('a run passes only when the quote states all of it, adds nothing, at high confidence', async () => {
  for (const bad of [
    { ...yes, states_all: false },
    { ...yes, adds_nothing: false },
    { ...yes, confidence: 'medium' },
  ]) {
    const r = await runResultQuoteReview(result(), draws(bad, bad), { now: AT });
    assert.equal(r.result, 'fail');
    assert.match(r.check.notes, /^2 of 2 runs failed\./);
  }
});

test('it refuses a result that is not on the quote route', async () => {
  await assert.rejects(
    runResultQuoteReview(result({ route: 'engine' }), draws(yes, yes), { now: AT }),
    /only for quote-route results/,
  );
});

test('it refuses until the quote check has passed (step 1 comes first)', async () => {
  const noQuoteCheck = result({ verification: { status: 'draft', version: 1, checks: [] } });
  await assert.rejects(
    runResultQuoteReview(noQuoteCheck, draws(yes, yes), { now: AT }),
    /needs a passing quote-check first/,
  );
});

test('it refuses a result with no official quote to show', async () => {
  const noQuote = result({ citations: [{ ...dfe, quote: undefined }] });
  await assert.rejects(
    runResultQuoteReview(noQuote, draws(yes, yes), { now: AT }),
    /no DfE or gov\.uk quote/,
  );
});

test('a two-run quote-review pass is told apart only by name, result and the fixed prefix', () => {
  const check = { name: 'quote-review', result: 'pass', notes: '2 of 2 runs passed. | run 1' };
  assert.ok(isTwoRunQuoteReviewPass(check));
  assert.ok(!isTwoRunQuoteReviewPass({ ...check, name: 'adversarial-review' }));
  assert.ok(!isTwoRunQuoteReviewPass({ ...check, result: 'fail' }));
  assert.ok(!isTwoRunQuoteReviewPass({ ...check, notes: 'The quote states it.' }));
});

test('quote-review is a check name the content schema accepts', async () => {
  const { readFile } = await import('node:fs/promises');
  const schema = JSON.parse(
    await readFile(new URL('../../content/schemas/common.schema.json', import.meta.url), 'utf8'),
  );
  const names = schema.$defs.verification.properties.checks.items.properties.name.enum;
  assert.ok(names.includes('quote-review'));
});
