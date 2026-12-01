// Blind answer for items that opt in to complex mode or matrices (workstream S7): the branch itself, tested
// with a stand-in for the maths engine (this folder's tests run without Python). What the real
// engine says about real answers is tested in scripts/content/blind-answer-engine.test.mjs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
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

/** A stand-in engine that records what it was asked and answers with a fixed verdict. */
function engine(ok) {
  const asked = [];
  const maths = async (checks) => {
    asked.push(...checks);
    return checks.map((c) => ({ id: c.id, ok }));
  };
  return { asked, maths };
}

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

test('an opt-in answer is sent to the engine as one line of working in that domain', async () => {
  const { asked, maths } = engine(true);
  const r = await runBlindAnswer(cartesian, says('2i − 1'), { now: AT, maths });
  assert.equal(r.result, 'pass');
  assert.deepEqual(asked, [
    {
      id: 'fixture-complex-expr',
      kind: 'working',
      lines: ['2i - 1'],
      expected: { domain: 'complex', expression: '(3 + 4i)/(1 - 2i)', form: 'cartesian' },
    },
  ]);
  assert.match(r.check.notes, /maths engine \(complex\): same answer/);
});

test('roots are sent as one line stating each root for the unknown, however the model lists them', async () => {
  for (const answer of [
    '-2 + 3i, -2 - 3i',
    'z = -2 + 3i, z = -2 - 3i',
    'z = -2 + 3i or z = -2 - 3i',
  ]) {
    const { asked, maths } = engine(true);
    await runBlindAnswer(roots, says(answer), { now: AT, maths });
    assert.deepEqual(asked[0].lines, ['z = -2 + 3i or z = -2 - 3i'], answer);
    assert.deepEqual(asked[0].expected, { domain: 'complex', solutions: ['-2 + 3i', '-2 - 3i'] });
  }
});

test('the engine alone decides: a text or number match cannot pass an opt-in item', async () => {
  // The model repeats the key exactly, but the engine says no (for example a wrong form).
  const { maths } = engine(false);
  const r = await runBlindAnswer(cartesian, says('-1 + 2i'), { now: AT, maths });
  assert.equal(r.result, 'fail');
  assert.match(r.check.notes, /not the same answer, or not in the asked form/);
});

test('an engine error, an empty verdict or an empty answer is a mismatch', async () => {
  const broken = async () => {
    throw new Error('engine down');
  };
  const down = await runBlindAnswer(cartesian, says('-1 + 2i'), { now: AT, maths: broken });
  assert.equal(down.result, 'fail');
  assert.match(down.check.notes, /maths engine unavailable/);
  const none = await runBlindAnswer(cartesian, says('-1 + 2i'), { now: AT, maths: async () => [] });
  assert.equal(none.result, 'fail');
  const { asked, maths } = engine(true);
  const empty = await runBlindAnswer(cartesian, says(''), { now: AT, maths });
  assert.equal(empty.result, 'fail');
  assert.deepEqual(asked, []);
});

test('an unsure model fails even when the engine agrees', async () => {
  const { maths } = engine(true);
  const r = await runBlindAnswer(cartesian, says('-1 + 2i', 'medium'), { now: AT, maths });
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
  const { asked, maths } = engine(true);
  const pass = await runBlindAnswer(plain, says('x = -2, x = 3'), { now: AT, maths });
  assert.equal(pass.result, 'pass');
  assert.equal(pass.check.notes, 'model answered "x = -2, x = 3"; expected "3, -2"');
  assert.equal((await runBlindAnswer(plain, says('3'), { now: AT, maths })).result, 'fail');
  assert.deepEqual(asked, []);
  assert.doesNotMatch(blindAnswerPrompt(plain).prompt, /imaginary unit/);
});

// With S4's LaTeX reading (#510): the engine reads the converted answer, an answer that cannot be
// read is a mismatch before the engine is asked, and opt-in items never take another path.
test('an opt-in answer written in LaTeX is converted and then sent to the engine, once', async () => {
  const { asked, maths } = engine(true);
  const r = await runBlindAnswer(cartesian, says('\\(-1 + 2i\\)'), { now: AT, maths });
  assert.equal(r.result, 'pass');
  assert.equal(asked.length, 1);
  assert.equal(asked[0].kind, 'working');
  assert.deepEqual(asked[0].lines, ['-1 + 2i']);
});

test('an opt-in answer in LaTeX the check cannot read is a mismatch, and the engine is not asked', async () => {
  const { asked, maths } = engine(true);
  const r = await runBlindAnswer(roots, says('-2 \\pm 3i'), { now: AT, maths });
  assert.equal(r.result, 'fail');
  assert.deepEqual(asked, []);
  assert.match(r.check.notes, /LaTeX the check cannot read/);
});

test('when the engine says no to an opt-in answer, no other comparison is tried', async () => {
  for (const answer of ['-1 + 2i', '\\(-1 + 2i\\)', '(-5 + 10i)/5']) {
    const { asked, maths } = engine(false);
    const r = await runBlindAnswer(cartesian, says(answer), { now: AT, maths });
    assert.equal(r.result, 'fail', answer);
    assert.deepEqual(
      asked.map((check) => check.kind),
      ['working'],
      answer,
    );
  }
});

test('a matrix answer goes to the engine in the matrix domain, and the prompt says how to type it', async () => {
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
  const { asked, maths } = engine(true);
  const r = await runBlindAnswer(matrix, says('[[10, -1], [20, -1]]'), { now: AT, maths });
  assert.equal(r.result, 'pass');
  assert.equal(asked.length, 1);
  assert.equal(asked[0].kind, 'working');
  assert.equal(asked[0].expected.domain, 'matrix');
  assert.deepEqual(asked[0].lines, ['[[10, -1], [20, -1]]']);
  const refused = engine(false);
  assert.equal(
    (await runBlindAnswer(matrix, says('[[3, 4], [2, 6]]'), { now: AT, maths: refused.maths }))
      .result,
    'fail',
  );
  assert.match(blindAnswerPrompt(matrix).prompt, /\[\[1, 2\], \[3, 4\]\]/);
  assert.doesNotMatch(blindAnswerPrompt(matrix).prompt, /10, -1/);
});

test('an answer about the roots of a polynomial goes to the engine in the roots domain, and the prompt says how to type it', async () => {
  const equation = draftItem('fixture-roots', undefined, {
    type: 'worked_maths',
    prompt: 'Find a cubic equation in w whose roots are 2α, 2β and 2γ.',
    answer: { expression: 'w^3 - 4w^2 + 20w - 56 = 0' },
    verify: {
      method: 'expression',
      expression: 'transformed(x^3 - 2x^2 + 5x - 7, x, 2x, w) = 0',
      domain: 'roots',
    },
  });
  const { asked, maths } = engine(true);
  const r = await runBlindAnswer(equation, says('w^3 - 4w^2 + 20w - 56 = 0'), { now: AT, maths });
  assert.equal(r.result, 'pass');
  assert.equal(asked.length, 1);
  assert.equal(asked[0].kind, 'working');
  assert.equal(asked[0].expected.domain, 'roots');
  assert.equal(asked[0].expected.expression, equation.verify.expression);
  assert.deepEqual(asked[0].lines, ['w^3 - 4w^2 + 20w - 56 = 0']);
  const refused = engine(false);
  assert.equal(
    (await runBlindAnswer(equation, says('w^3 - 56 = 0'), { now: AT, maths: refused.maths }))
      .result,
    'fail',
  );
  assert.match(blindAnswerPrompt(equation).prompt, /ending in = 0/);
  assert.doesNotMatch(blindAnswerPrompt(equation).prompt, /20w/);
});
