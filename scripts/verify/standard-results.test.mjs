// Verifying shared standard results (lead ruling 2026-12-01): a quoted result needs a passing
// quote-check, a two-run model check that the quote states the result with nothing added, and the
// owner's one-batch sign-off of a generated one-page list.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runEngineProof, runQuoteStatesResult, signOffList } from './standard-results.mjs';

const AT = () => new Date('2026-12-01T13:00:00Z');
const pass = (name, extra = {}) => ({
  name,
  result: 'pass',
  tool: 'tool',
  tool_version: '1',
  at: '2026-12-01T12:00:00Z',
  ...extra,
});

const result = (checks = [pass('quote-check')]) => ({
  id: 'gcse-maths-result-circle-area',
  statement: 'The area of a circle of radius r is π r².',
  ask: 'What is the area of a circle of radius r?',
  route: 'quote',
  citations: [
    {
      source_type: 'specification',
      publisher: 'Department for Education',
      title: 'GCSE mathematics subject content',
      url: 'https://www.gov.uk/x',
      location: 'Geometry and measures, G17',
      quote: 'area of a circle = π r 2',
      supports: ['answer'],
    },
  ],
  verification: {
    status: 'draft',
    version: 1,
    checks: [pass('grounded-writing', { tool: 'anthropic:claude' }), ...checks],
  },
});

const draws = (...outputs) => ({
  provider: 'openai',
  model: 'gpt-fixture',
  calls: 0,
  prompts: [],
  async complete(req) {
    this.prompts.push(req);
    const output = outputs[this.calls];
    this.calls += 1;
    return { output, modelVersion: 'gpt-fixture-1', responseId: `resp-${this.calls}` };
  },
});
const yes = { states: true, added: [], confidence: 'high', reason: 'Same formula.' };
const adds = { states: true, added: ['r > 0'], confidence: 'high', reason: 'Adds a condition.' };
const no = { states: false, added: [], confidence: 'high', reason: 'Only names the topic.' };

test('the quote check of a result runs twice and passes only when both runs say the quote states it', async () => {
  const p = draws(yes, yes);
  const r = await runQuoteStatesResult(result(), p, { now: AT });
  assert.equal(p.calls, 2);
  assert.equal(r.result, 'pass');
  assert.equal(r.check.name, 'quote-states-result');
  assert.equal(r.check.tool, 'openai:gpt-fixture');
  assert.equal(r.check.at, '2026-12-01T13:00:00Z');
  assert.match(r.check.notes, /^2 of 2 runs passed\./);
  assert.match(r.check.notes, /run 1 \(resp-1\): .*run 2 \(resp-2\): /);
  assert.match(p.prompts[0].prompt, /π r²/);
  assert.match(p.prompts[0].prompt, /area of a circle = π r 2/);
});

test('a result that adds anything the quote does not contain fails', async () => {
  const r = await runQuoteStatesResult(result(), draws(adds, adds), { now: AT });
  assert.equal(r.result, 'fail');
  assert.match(r.check.notes, /adds: r > 0/);
});

test('runs that disagree fail as not verified', async () => {
  for (const pair of [
    [yes, no],
    [no, yes],
  ]) {
    const r = await runQuoteStatesResult(result(), draws(...pair), { now: AT });
    assert.equal(r.result, 'fail');
    assert.match(r.check.notes, /^model unstable — not verified: 1 of 2 runs passed\./);
  }
});

test('a run without high confidence does not pass', async () => {
  const unsure = { ...yes, confidence: 'medium' };
  const r = await runQuoteStatesResult(result(), draws(yes, unsure), { now: AT });
  assert.equal(r.result, 'fail');
  assert.match(r.check.notes, /confidence medium/);
});

test('the quote must pass the exact quote-check first', async () => {
  await assert.rejects(
    runQuoteStatesResult(result([]), draws(yes, yes), { now: AT }),
    /needs a passing quote-check first/,
  );
});

test('only quote-route results are checked this way', async () => {
  await assert.rejects(
    runQuoteStatesResult({ ...result(), route: 'engine' }, draws(yes, yes), { now: AT }),
    /only quote-route results/,
  );
});

test('the checking model must come from a different provider from the writer', async () => {
  const same = { ...draws(yes, yes), provider: 'anthropic' };
  await assert.rejects(
    runQuoteStatesResult(result(), same, { now: AT }),
    /different provider from the writer \(anthropic\)/,
  );
});

const content = (r) => ({
  standardResults: [
    { file: 'standard-results/gcse-maths.json', data: { subject: 'gcse-maths', results: [r] } },
  ],
  items: [
    { file: 'items/a.json', data: { id: 'gcse-maths-h-g17-0103', relies_on: [r.id] } },
    { file: 'items/a.json', data: { id: 'gcse-maths-h-g17-0105', relies_on: [r.id] } },
    { file: 'items/b.json', data: { id: 'gcse-maths-h-g20-0101' } },
  ],
});

test('the sign-off list shows each result with its statement, source, quote and the items relying on it', () => {
  const twoRun = pass('quote-states-result', { notes: '2 of 2 runs passed. | run 1 | run 2' });
  const md = signOffList(content(result([pass('quote-check'), twoRun])));
  assert.match(md, /^# Standard results for sign-off/);
  assert.match(md, /gcse-maths-result-circle-area/);
  assert.match(md, /The area of a circle of radius r is π r²\./);
  assert.match(
    md,
    /Department for Education, GCSE mathematics subject content, Geometry and measures, G17/,
  );
  assert.match(md, /"area of a circle = π r 2"/);
  assert.match(md, /Items relying on it \(2\): gcse-maths-h-g17-0103, gcse-maths-h-g17-0105/);
  assert.doesNotMatch(md, /g20-0101/);
  assert.match(md, /Checks passed: quote-check, quote-states-result/);
  assert.match(md, /Ready for sign-off: yes/);
});

test('the sign-off list says a result is not ready while a check it needs has not passed', () => {
  const md = signOffList(content(result()));
  assert.match(md, /Ready for sign-off: no \(needs quote-states-result\)/);
});

test('an engine result shows its proof instead of a quote', () => {
  const r = {
    ...result([pass('maths-engine', { notes: 'identity proved: pi*r**2' })]),
    route: 'engine',
    citations: [],
  };
  const md = signOffList(content(r));
  assert.match(md, /Proof: maths engine, identity proved: pi\*r\*\*2/);
  assert.match(md, /Ready for sign-off: yes/);
});

test('the sign-off list says when a needed check ran and failed', () => {
  const failed = { ...pass('quote-states-result'), result: 'fail' };
  const md = signOffList(content(result([pass('quote-check'), failed])));
  assert.match(md, /Ready for sign-off: no \(quote-states-result failed\)/);
});

const engineResult = (
  engine = { kind: 'identity', equation: '(a - 0)**2 + (0 - b)**2 = a**2 + b**2' },
) => ({
  ...result([]),
  route: 'engine',
  engine,
});

test('an engine result is proved by the maths engine and recorded as a maths-engine check', async () => {
  const seen = [];
  const maths = async (checks) => {
    seen.push(...checks);
    return checks.map((c) => ({ id: c.id, ok: true }));
  };
  const r = await runEngineProof(engineResult(), maths, { now: AT });
  assert.equal(seen[0].id, 'gcse-maths-result-circle-area');
  assert.equal(seen[0].kind, 'identity');
  assert.equal(r.result, 'pass');
  assert.equal(r.check.name, 'maths-engine');
  assert.equal(r.check.tool, 'revisionden-maths-engine');
  assert.equal(r.check.at, '2026-12-01T13:00:00Z');
  assert.match(
    r.check.notes,
    /identity proved: \(a - 0\)\*\*2 \+ \(0 - b\)\*\*2 = a\*\*2 \+ b\*\*2/,
  );
});

test('a failed engine proof is recorded as a fail with the engine error', async () => {
  const maths = async (checks) => checks.map((c) => ({ id: c.id, ok: false, error: 'not true' }));
  const r = await runEngineProof(engineResult(), maths, { now: AT });
  assert.equal(r.result, 'fail');
  assert.match(r.check.notes, /identity not proved: not true/);
});

test('only engine-route results with an engine proof are proved this way', async () => {
  const maths = async () => [];
  await assert.rejects(runEngineProof(result(), maths, { now: AT }), /only engine-route results/);
  await assert.rejects(
    runEngineProof({ ...engineResult(), engine: undefined }, maths, { now: AT }),
    /has no engine proof/,
  );
});

test('the sign-off list marks a definition for individual approval, not the batch', () => {
  const def = {
    ...result([]),
    route: 'definition',
    needs_human_approval: true,
    citations: [],
  };
  assert.match(signOffList(content(def)), /Ready for sign-off: yes, individually \(a definition\)/);
});

const cite = (over) => ({ ...result().citations[0], ...over });

test('the check shows every official quote, numbered, and uses the validator rule for official', async () => {
  const r = result();
  r.citations = [
    cite({ quote: 'area of a circle = π r 2' }),
    cite({ publisher: 'Ofqual', url: 'https://example.org/x', quote: 'second official quote' }),
    cite({
      publisher: 'Someone',
      url: 'https://evil.example/gov.uk/page',
      quote: 'not an official quote',
    }),
  ];
  const p = draws(yes, yes);
  await runQuoteStatesResult(r, p, { now: AT });
  assert.match(p.prompts[0].prompt, /Quote 1[^\n]*:\n"area of a circle = π r 2"/);
  assert.match(p.prompts[0].prompt, /Quote 2[^\n]*:\n"second official quote"/);
  assert.doesNotMatch(p.prompts[0].prompt, /not an official quote/);
  const md = signOffList(content(r));
  assert.match(md, /"second official quote"/);
  assert.doesNotMatch(md, /not an official quote/);
});

test('a result with only a look-alike gov.uk url has no official quote to check', async () => {
  const r = result();
  r.citations = [cite({ publisher: 'Someone', url: 'https://evil.example/gov.uk' })];
  await assert.rejects(
    runQuoteStatesResult(r, draws(yes, yes), { now: AT }),
    /no quoted DfE or gov\.uk citation/,
  );
});

test('the sign-off list does not call a result ready on a pass that is not a two-run pass', () => {
  const md = signOffList(content(result([pass('quote-check'), pass('quote-states-result')])));
  assert.match(md, /Ready for sign-off: no \(needs quote-states-result\)/);
});

test('the sign-off list does not call a result ready while any of its checks has failed', () => {
  const r = {
    ...result([
      pass('maths-engine', { notes: 'identity proved: x' }),
      { ...pass('quote-check'), result: 'fail' },
    ]),
    route: 'engine',
  };
  assert.match(signOffList(content(r)), /Ready for sign-off: no \(quote-check failed\)/);
});
