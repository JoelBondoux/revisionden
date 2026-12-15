import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanText, entriesOf, isTwoRunReviewPass, TWO_RUN_PASS, withCheck } from './record.mjs';

const draft = { id: 'x', verification: { status: 'draft', version: 1, checks: [] } };

test('model output written into a check has control characters replaced, keeping tab and newline', () => {
  assert.equal(cleanText('a\u0000b\u000bc\rd\te\nf'), 'a b c d\te\nf');
  const out = withCheck(draft, {
    name: 'fact-check',
    result: 'fail',
    tool: 'x\u0000',
    tool_version: '1',
    at: '2026-11-25T00:00:00Z',
    notes: 'blind statement ("tan\u0000 90")',
  });
  assert.deepEqual(out.verification.checks[0], {
    name: 'fact-check',
    result: 'fail',
    tool: 'x ',
    tool_version: '1',
    at: '2026-11-25T00:00:00Z',
    notes: 'blind statement ("tan  90")',
  });
});

// Lead ruling 2026-12-01: code, not prose-reading, tells a two-run review pass from an older
// single-run pass. The two-run check's notes start with a fixed prefix that this reads.
const review = (result, notes) => ({
  name: 'adversarial-review',
  result,
  tool: 'openai:m',
  tool_version: 'm-1',
  at: '2026-12-01T00:00:00Z',
  ...(notes === undefined ? {} : { notes }),
});

test('a two-run review pass is recognised by its fixed prefix', () => {
  assert.equal(TWO_RUN_PASS, '2 of 2 runs passed.');
  assert.equal(
    isTwoRunReviewPass(review('pass', `${TWO_RUN_PASS} | run 1 (r1): no problems found`)),
    true,
  );
});

test('a single-run pass, a failed or unstable review, or another check is not a two-run pass', () => {
  assert.equal(isTwoRunReviewPass(review('pass', 'no problems found')), false);
  assert.equal(isTwoRunReviewPass(review('pass')), false);
  assert.equal(isTwoRunReviewPass(review('fail', `${TWO_RUN_PASS} | tampered`)), false);
  assert.equal(
    isTwoRunReviewPass(
      review('fail', 'reviewer unstable — individual review: 1 of 2 runs passed.'),
    ),
    false,
  );
  assert.equal(
    isTwoRunReviewPass({ ...review('pass', TWO_RUN_PASS), name: 'blind-answer' }),
    false,
  );
  assert.equal(isTwoRunReviewPass(undefined), false);
});

test('entriesOf lists each standard result with its own citations, skipping citation-free results that need no quote (S4)', () => {
  const cite = { source_type: 'dfe_subject_content', quote: 'q' };
  const content = {
    items: [{ file: 'items/a.json', data: { id: 'i1', citations: [] } }],
    standardResults: [
      {
        file: 'standard-results/gcse-maths.json',
        data: {
          subject: 'gcse-maths',
          results: [
            { id: 'gcse-maths-result-a', route: 'quote', citations: [cite] },
            { id: 'gcse-maths-result-b', route: 'quote' },
            { id: 'gcse-maths-result-c', route: 'definition' },
            { id: 'gcse-maths-result-d', route: 'engine', citations: [cite] },
          ],
        },
      },
    ],
  };
  const got = [...entriesOf(content)].map((e) => [e.kind, e.file, e.data.id, e.citations.length]);
  assert.deepEqual(got, [
    ['items', 'items/a.json', 'i1', 0],
    ['standardResults', 'standard-results/gcse-maths.json', 'gcse-maths-result-a', 1],
    ['standardResults', 'standard-results/gcse-maths.json', 'gcse-maths-result-b', 0],
    ['standardResults', 'standard-results/gcse-maths.json', 'gcse-maths-result-d', 1],
  ]);
  assert.deepEqual(
    [...entriesOf(content, { only: 'gcse-maths-result-b' })].map((e) => e.data.id),
    ['gcse-maths-result-b'],
  );
});

test('isTwoRunPass reads only the check name, a pass and the fixed two-run prefix', async () => {
  const { isTwoRunPass } = await import('./record.mjs');
  const c = { name: 'quote-states-result', result: 'pass', notes: '2 of 2 runs passed. | run 1' };
  assert.equal(isTwoRunPass(c, 'quote-states-result'), true);
  assert.equal(isTwoRunPass(c, 'adversarial-review'), false);
  assert.equal(isTwoRunPass({ ...c, notes: 'one run' }, 'quote-states-result'), false);
  assert.equal(isTwoRunPass({ ...c, result: 'fail' }, 'quote-states-result'), false);
});

test('combineRuns passes only when every run passes, and keeps each run with its response id', async () => {
  const { combineRuns } = await import('./record.mjs');
  const run = (passed, notes, responseId, version = 'v1') => ({
    passed,
    notes,
    responseId,
    version,
  });
  const both = combineRuns([run(true, 'ok', 'r1'), run(true, 'fine', 'r2', 'v2')], {
    unstable: 'reviewer unstable — individual review',
  });
  assert.equal(both.result, 'pass');
  assert.equal(both.notes, '2 of 2 runs passed. | run 1 (r1): ok | run 2 (r2): fine');
  assert.equal(both.tool_version, 'v1 / v2');
  const none = combineRuns([run(false, 'bad', 'r1'), run(false, 'bad', undefined)], {
    unstable: 'x',
  });
  assert.equal(none.result, 'fail');
  assert.equal(none.notes, '2 of 2 runs failed. | run 1 (r1): bad | run 2 (no response id): bad');
  assert.equal(none.tool_version, 'v1');
  const split = combineRuns([run(true, 'ok', 'r1'), run(false, 'bad', 'r2')], {
    unstable: 'model unstable — not verified',
  });
  assert.equal(split.result, 'fail');
  assert.match(split.notes, /^model unstable — not verified: 1 of 2 runs passed\. \| run 1/);
});

test('combineRuns refuses fewer than two runs, so one run is never a pass', async () => {
  const { combineRuns } = await import('./record.mjs');
  const one = { passed: true, notes: 'ok', responseId: 'r1', version: 'v1' };
  assert.throws(() => combineRuns([], { unstable: 'x' }), /at least two runs/);
  assert.throws(() => combineRuns([one], { unstable: 'x' }), /at least two runs/);
});

test('a rerun check replaces the earlier one where it stands, so other checks keep their order', () => {
  const check = (name, at) => ({
    name,
    result: 'pass',
    tool: 't',
    tool_version: '1',
    at,
    notes: 'n',
  });
  const start = {
    ...draft,
    verification: {
      ...draft.verification,
      checks: [check('a', 'T1'), check('b', 'T1'), check('c', 'T1')],
    },
  };
  const out = withCheck(start, check('a', 'T2'));
  assert.deepEqual(
    out.verification.checks.map((c) => [c.name, c.at]),
    [
      ['a', 'T2'],
      ['b', 'T1'],
      ['c', 'T1'],
    ],
  );
});

test('a new check is added at the end', () => {
  const out = withCheck(draft, {
    name: 'z',
    result: 'pass',
    tool: 't',
    tool_version: '1',
    at: 'T',
    notes: '',
  });
  assert.deepEqual(
    out.verification.checks.map((c) => c.name),
    ['z'],
  );
});
