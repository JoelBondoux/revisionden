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

test('entriesOf lists each standard result with its own citations (S4)', () => {
  const cite = { source_type: 'dfe_subject_content', quote: 'q' };
  const content = {
    items: [{ file: 'items/a.json', data: { id: 'i1', citations: [] } }],
    standardResults: [
      {
        file: 'standard-results/gcse-maths.json',
        data: {
          subject: 'gcse-maths',
          results: [
            { id: 'gcse-maths-result-a', citations: [cite] },
            { id: 'gcse-maths-result-b' },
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
