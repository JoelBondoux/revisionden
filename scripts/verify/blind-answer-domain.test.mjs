// Blind answer for items that opt in to complex mode or matrices (workstream S7). The worked
// answer is compared by the maths engine exactly as live marking will compare it (one line through
// check_working). Fail closed: anything the engine cannot read, or cannot be reached for, is a
// mismatch. Items that do not opt in are compared exactly as before.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { blindAnswerPrompt, runBlindAnswer } from './blind-answer.mjs';
import { draftItem } from './test-content.mjs';

const AT = () => new Date('2026-11-24T12:00:00Z');
const says = (answer, confidence = 'high') => ({
  provider: 'openai',
  model: 'openai-fixture-model',
  async complete() {
    return { output: { answer, confidence, reasoning: '' }, modelVersion: 'fixture-001' };
  },
});
const run = (item, answer, options = {}) =>
  runBlindAnswer(item, says(answer), { now: AT, ...options });

const cartesian = draftItem('fixture-complex-expr', undefined, {
  type: 'worked_maths',
  prompt: 'Find (3 + 4i)/(1 - 2i). Give your answer in the form a + bi.',
  answer: { expression: '-1 + 2i' },
  verify: {
    method: 'expression',
    expression: '(3 + 4i)/(1 - 2i)',
    domain: 'complex',
    form: 'cartesian',
  },
});
const roots = draftItem('fixture-complex-solve', undefined, {
  type: 'worked_maths',
  prompt: 'Solve z^2 + 4z + 13 = 0.',
  answer: { solutions: ['-2 + 3i', '-2 - 3i'] },
  verify: { method: 'solve', equation: 'z^2 + 4z + 13 = 0', variable: 'z', domain: 'complex' },
});
const exponential = draftItem('fixture-complex-exp', undefined, {
  type: 'worked_maths',
  prompt: 'Write 1 + i in the form re^(iθ).',
  answer: { expression: 'sqrt(2)e^(i pi/4)' },
  verify: { method: 'expression', expression: '1 + i', domain: 'complex', form: 'exponential' },
});
const matrix = draftItem('fixture-matrix', undefined, {
  type: 'worked_maths',
  prompt: 'Find AB.',
  answer: { expression: '[[10, -1], [20, -1]]' },
  verify: {
    method: 'expression',
    expression: '[[1, 2], [3, 4]] * [[0, 1], [5, -1]]',
    domain: 'matrix',
  },
});

test('a matrix answer is compared entry by entry by the engine, and fails closed', async () => {
  assert.equal((await run(matrix, '[[10, -1], [20, -1]]')).result, 'pass');
  assert.equal((await run(matrix, '[[10,-1],[20,-1]]')).result, 'pass');
  assert.equal((await run(matrix, '[[20/2, -1], [20, -1]]')).result, 'pass');
  assert.equal((await run(matrix, '[[3, 4], [2, 6]]')).result, 'fail');
  assert.equal((await run(matrix, '[[10, -1, 0], [20, -1, 0]]')).result, 'fail');
  assert.equal((await run(matrix, 'rows (10, -1) and (20, -1)')).result, 'fail');
  assert.equal(
    (await run(matrix, '[[10, -1], [20, -1]]', { maths: async () => [] })).result,
    'fail',
  );
  assert.match(blindAnswerPrompt(matrix).prompt, /\[\[1, 2\], \[3, 4\]\]/);
  assert.doesNotMatch(blindAnswerPrompt(matrix).prompt, /10, -1/);
});

test('a complex answer written another way passes, and a different number fails', async () => {
  for (const answer of ['-1 + 2i', '2i - 1', '-1+2i', '−1 + 2i']) {
    assert.equal((await run(cartesian, answer)).result, 'pass', answer);
  }
  assert.equal((await run(cartesian, '-1 - 2i')).result, 'fail');
  assert.equal((await run(cartesian, '3')).result, 'fail'); // never a partial number match
});

test('a right value in the wrong form fails, as live marking would mark it', async () => {
  const r = await run(cartesian, '(-5 + 10i)/5');
  assert.equal(r.result, 'fail');
  assert.match(r.check.notes, /maths engine/);
  assert.equal((await run(exponential, 'sqrt(2) e^(i*pi/4)')).result, 'pass');
  assert.equal((await run(exponential, '1 + i')).result, 'fail');
});

test('complex roots match as a set, however the model lists them', async () => {
  for (const answer of [
    '-2 + 3i, -2 - 3i',
    'z = -2 - 3i, z = -2 + 3i',
    'z = -2 + 3i or z = -2 - 3i',
  ]) {
    assert.equal((await run(roots, answer)).result, 'pass', answer);
  }
  assert.equal((await run(roots, '-2 + 3i')).result, 'fail');
  assert.equal((await run(roots, '-2 + 3i, -2 - 3i, 0')).result, 'fail');
  assert.equal((await run(roots, '2 + 3i, 2 - 3i')).result, 'fail');
});

test('an answer the engine cannot read is a mismatch, not an error and not a pass', async () => {
  for (const answer of ['minus one plus two i', '-1 + 2j)', '', 'see working']) {
    const r = await run(cartesian, answer);
    assert.equal(r.result, 'fail', answer);
  }
});

test('an engine error or an engine that cannot be reached is a mismatch', async () => {
  const broken = async () => {
    throw new Error('engine down');
  };
  const r = await run(cartesian, '-1 + 2i', { maths: broken });
  assert.equal(r.result, 'fail');
  assert.match(r.check.notes, /maths engine unavailable/);
  const noVerdict = await run(cartesian, '-1 + 2i', { maths: async () => [] });
  assert.equal(noVerdict.result, 'fail');
});

test('an unsure model fails even when the engine agrees', async () => {
  const r = await runBlindAnswer(cartesian, says('-1 + 2i', 'medium'), { now: AT });
  assert.equal(r.result, 'fail');
});

test('the blind prompt tells the model how to type a complex answer, and never the answer', () => {
  const { prompt } = blindAnswerPrompt(cartesian);
  assert.match(prompt, /i for the imaginary unit/);
  assert.doesNotMatch(prompt, /-1 \+ 2i/);
});

test('an item that has not opted in is compared exactly as before, without the engine deciding', async () => {
  const plain = draftItem('fixture-plain', undefined, {
    type: 'worked_maths',
    prompt: 'Fixture?',
    answer: { solutions: ['3', '-2'] },
    verify: { method: 'solve', equation: 'x' },
  });
  let called = 0;
  const maths = async () => {
    called += 1;
    return [{ ok: true }];
  };
  const pass = await run(plain, 'x = -2, x = 3', { maths });
  assert.equal(pass.result, 'pass');
  assert.equal(pass.check.notes, 'model answered "x = -2, x = 3"; expected "3, -2"');
  assert.equal((await run(plain, '3', { maths })).result, 'fail');
  assert.equal(called, 0);
  assert.doesNotMatch(blindAnswerPrompt(plain).prompt, /imaginary unit/);
});

// The real bank, with the real engine: every opt-in worked item passes with its own key and fails
// with a wrong one. (The general sweep in blind-answer.test.mjs runs without an engine and skips
// these items.)
const BANK = join(dirname(fileURLToPath(import.meta.url)), '../../content/items');
const optIn = readdirSync(BANK, { recursive: true })
  .filter((f) => f.endsWith('.json'))
  .flatMap((f) => {
    const data = JSON.parse(readFileSync(join(BANK, f), 'utf8'));
    return Array.isArray(data) ? data : [];
  })
  .filter((i) => i.type === 'worked_maths' && ['complex', 'matrix'].includes(i.verify?.domain));

test('every opt-in bank item passes with its own key and fails with a wrong one, by the real engine', async () => {
  const own = [];
  const wrong = [];
  for (const item of optIn) {
    const key = item.answer.solutions ? item.answer.solutions.join(', ') : item.answer.expression;
    if ((await run(item, key)).result !== 'pass') own.push(item.id);
    // A different value: one root dropped, or the answer with 1 added.
    const other = item.answer.solutions
      ? item.answer.solutions.slice(1).join(', ') || '12345'
      : item.verify.domain === 'matrix'
        ? `2 * ${item.answer.expression}`
        : `${item.answer.expression} + 1`;
    if ((await run(item, other)).result === 'pass') wrong.push(item.id);
  }
  assert.deepEqual(own, []);
  assert.deepEqual(wrong, []);
});
