import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  blindAnswerPrompt,
  isMeasureUnit,
  runBlindAnswer,
  writerProviderOf,
} from './blind-answer.mjs';
import { draftItem } from './test-content.mjs';
import { evaluatingMaths } from './test-evaluate.mjs';

const AT = () => new Date('2026-11-24T12:00:00Z');

function fakeProvider(output, provider = 'openai') {
  const requests = [];
  return {
    provider,
    model: `${provider}-fixture-model`,
    requests,
    async complete(req) {
      requests.push(req);
      return { output, modelVersion: `${provider}-fixture-model-001` };
    },
  };
}

const mc = draftItem('fixture-mc', undefined, {
  type: 'multiple_choice',
  prompt: 'Fixture question with options?',
  options: ['first', 'second', 'third'],
  answer: { option: 1 },
  explanation: 'SECRET EXPLANATION',
});

test('the blind prompt shows the question and options but never the answer or explanation', () => {
  const { prompt } = blindAnswerPrompt(mc);
  assert.match(prompt, /Fixture question with options\?/);
  assert.match(prompt, /0\. first/);
  assert.match(prompt, /2\. third/);
  assert.doesNotMatch(prompt, /SECRET|"option"|answer: 1/);
});

test('multiple choice passes when the second model picks the same option with high confidence', async () => {
  const r = await runBlindAnswer(
    mc,
    fakeProvider({ answer: '1', confidence: 'high', reasoning: 'r' }),
    { now: AT },
  );
  assert.equal(r.result, 'pass');
  assert.deepEqual(r.check, {
    name: 'blind-answer',
    result: 'pass',
    tool: 'openai:openai-fixture-model',
    tool_version: 'openai-fixture-model-001',
    at: '2026-11-24T12:00:00Z',
    notes: 'model answered "1"; expected "1"',
  });
});

test('multiple choice fails when the second model picks another option', async () => {
  const r = await runBlindAnswer(
    mc,
    fakeProvider({ answer: '2', confidence: 'high', reasoning: 'r' }),
    { now: AT },
  );
  assert.equal(r.result, 'fail');
  assert.match(r.check.notes, /model answered "2"; expected "1"/);
});

test('an unsure answer fails even when it matches', async () => {
  const r = await runBlindAnswer(
    mc,
    fakeProvider({ answer: '1', confidence: 'medium', reasoning: 'r' }),
    { now: AT },
  );
  assert.equal(r.result, 'fail');
  assert.match(r.check.notes, /confidence medium/);
});

test('numeric answers match within the item tolerance and ignore units and commas', async () => {
  const item = draftItem('fixture-num', undefined, {
    type: 'numeric',
    prompt: 'Fixture?',
    answer: { value: '1250.5', unit: 'cm', tolerance: 0.05 },
    verify: { expression: '1250.5' },
  });
  const ok = await runBlindAnswer(
    item,
    fakeProvider({ answer: '1,250.53 cm', confidence: 'high', reasoning: '' }),
    { now: AT },
  );
  assert.equal(ok.result, 'pass');
  const off = await runBlindAnswer(
    item,
    fakeProvider({ answer: '1250.6', confidence: 'high', reasoning: '' }),
    { now: AT },
  );
  assert.equal(off.result, 'fail');
});

test('numeric answers given as fractions are compared by value', async () => {
  const item = draftItem('fixture-frac', undefined, {
    type: 'numeric',
    prompt: 'Fixture?',
    answer: { value: '0.75' },
    verify: { expression: '3/4' },
  });
  const r = await runBlindAnswer(
    item,
    fakeProvider({ answer: '3/4', confidence: 'high', reasoning: '' }),
    { now: AT },
  );
  assert.equal(r.result, 'pass');
});

// No test needs the real maths engine (CI's script job has no SymPy): this one never matches.
const noMaths = async (checks) => checks.map((c) => ({ id: c.id, ok: false }));
const blind = (item, answer) =>
  runBlindAnswer(item, fakeProvider({ answer, confidence: 'high', reasoning: '' }), {
    now: AT,
    maths: noMaths,
  });

test('a rounded numeric answer must be written to the asked accuracy, not just be close', async () => {
  const item = draftItem('fixture-round', undefined, {
    type: 'numeric',
    prompt: 'Fixture? Give your answer to 2 decimal places.',
    answer: { value: '28.27', unit: 'cm^2', decimal_places: 2 },
    verify: { expression: 'pi * 3^2' },
  });
  assert.equal((await blind(item, '28.27 cm²')).result, 'pass');
  assert.equal((await blind(item, '28.274')).result, 'fail');
  assert.equal((await blind(item, '28.3')).result, 'fail');
  const sf = draftItem('fixture-sf', undefined, {
    type: 'numeric',
    prompt: 'Fixture? Give your answer to 3 significant figures.',
    answer: { value: '1250', significant_figures: 3 },
    verify: { expression: '1250' },
  });
  assert.equal((await blind(sf, '1,250')).result, 'pass');
  assert.equal((await blind(sf, '1249.6')).result, 'fail');
  assert.equal((await blind(sf, '1250.0')).result, 'fail'); // right value, 5 sf
  assert.equal((await blind(item, '28.270')).result, 'fail');
});

test('a standard form answer matches in its common spellings, as marking does', async () => {
  const item = draftItem('fixture-standard', undefined, {
    type: 'numeric',
    prompt: 'Fixture? Give your answer in standard form.',
    answer: { value: '6.4 × 10^8' },
    verify: { expression: '6.4 * 10^8' },
  });
  for (const answer of ['6.4 × 10⁸', '6.4x10^8', '6.4e8', '6.4 × 10^8.']) {
    assert.equal((await blind(item, answer)).result, 'pass', answer);
  }
  assert.equal((await blind(item, '64 × 10^7')).result, 'fail');
  assert.equal((await blind(item, '6.4 × 10^9')).result, 'fail');
  const plain = draftItem('fixture-standard-plain', undefined, {
    type: 'numeric',
    prompt: 'Fixture?',
    answer: { value: '0.00032', significant_figures: 2 },
    verify: { expression: '0.00032' },
  });
  assert.equal((await blind(plain, '3.2 × 10⁻⁴')).result, 'pass');
});

test('a unicode minus in the blind answer is a minus', async () => {
  const item = draftItem('fixture-minus', undefined, {
    type: 'numeric',
    prompt: 'Fixture?',
    answer: { value: '-1' },
    verify: { expression: '-1' },
  });
  assert.equal((await blind(item, '−1')).result, 'pass');
  assert.equal((await blind(item, '1')).result, 'fail');
});

test('an answer form (fraction, simplest fraction, index form) is checked as marking does', async () => {
  const item = draftItem('fixture-simplest', undefined, {
    type: 'numeric',
    prompt: 'Fixture? Give your answer as a fraction in its simplest form.',
    answer: { value: '23/33', form: 'simplest_fraction' },
    verify: { expression: '23/33' },
  });
  assert.equal((await blind(item, '23/33')).result, 'pass');
  assert.equal((await blind(item, '69/99')).result, 'fail');
  assert.equal((await blind(item, '0.697')).result, 'fail');
  const fraction = { ...item, answer: { value: '3/8', form: 'fraction' } };
  assert.equal((await blind(fraction, '6/16')).result, 'pass');
  assert.equal((await blind(fraction, '0.375')).result, 'fail');
  const index = draftItem('fixture-index', undefined, {
    type: 'numeric',
    prompt: 'Fixture? Write 360 in index form.',
    answer: { value: '2^3 × 3^2 × 5', form: 'index_form' },
    verify: { expression: '2^3 * 3^2 * 5' },
  });
  assert.equal((await blind(index, '2³ × 3² × 5')).result, 'pass');
  assert.equal((await blind(index, '360')).result, 'fail');
  assert.equal((await blind(index, '2^3 × 3^2 × 7')).result, 'fail');
});

test('a minus spaced from its number still counts in the blind check, as marking reads it', async () => {
  const item = draftItem('fixture-spaced-minus', undefined, {
    type: 'numeric',
    prompt: 'Fixture?',
    answer: { value: '3/8' },
    verify: { expression: '3/8' },
  });
  assert.equal((await blind(item, '3 / 8')).result, 'pass');
  assert.equal((await blind(item, '- 3 / 8')).result, 'fail');
  assert.equal((await blind(item, '− 3/8')).result, 'fail');
  const negative = { ...item, answer: { value: '-3/8' } };
  assert.equal((await blind(negative, '- 3 / 8')).result, 'pass');
  assert.equal((await blind(negative, 'The answer is - 3 / 8.')).result, 'pass');
});

test('the blind model is asked to round as the question says', () => {
  const { prompt } = blindAnswerPrompt(mc);
  assert.doesNotMatch(prompt, /accuracy the question asks/);
  const item = { ...mc, type: 'numeric', options: undefined };
  assert.match(blindAnswerPrompt(item).prompt, /accuracy the question asks/);
});

test('an answer stating the declared subject matches, such as "t = (v - u)/a"', async () => {
  const item = draftItem('fixture-subject', undefined, {
    type: 'worked_maths',
    prompt: 'Make t the subject of v = u + at.',
    answer: { expression: '(v - u)/a', subject: 't' },
    verify: { method: 'expression', expression: '(v - u)/a' },
  });
  assert.equal((await blind(item, 't = (v - u)/a')).result, 'pass');
  assert.equal((await blind(item, '(v-u)/a')).result, 'pass');
  assert.equal((await blind(item, 'u = (v - u)/a')).result, 'fail');
  const inverse = draftItem('fixture-inverse', undefined, {
    type: 'worked_maths',
    prompt: 'f(x) = 2x - 3. Find f^-1(x).',
    answer: { expression: '(x + 3)/2', subject: 'f^-1(x)' },
    verify: { method: 'expression', expression: '(x + 3)/2' },
  });
  assert.equal((await blind(inverse, 'f^-1(x) = (x + 3)/2')).result, 'pass');
  const numeric = draftItem('fixture-t', undefined, {
    type: 'numeric',
    prompt: 'Find t.',
    answer: { value: '4', subject: 't' },
    verify: { expression: '4' },
  });
  assert.equal((await blind(numeric, 't = 4')).result, 'pass');
});

test('short answers match any accepted answer, ignoring case, spacing and end punctuation', async () => {
  const item = draftItem('fixture-short', undefined, {
    answer: { accepted: ['Fixture Answer', 'other'] },
  });
  const r = await runBlindAnswer(
    item,
    fakeProvider({ answer: '  fixture   answer. ', confidence: 'high', reasoning: '' }),
    { now: AT },
  );
  assert.equal(r.result, 'pass');
  const wrong = await runBlindAnswer(
    item,
    fakeProvider({ answer: 'fixture answers', confidence: 'high', reasoning: '' }),
    { now: AT },
  );
  assert.equal(wrong.result, 'fail');
});

test('short answers use the answer normaliser: maths notation, any_order and units (#133)', async () => {
  const circle = draftItem('fixture-circle', undefined, {
    answer: { accepted: ['x^2 + y^2 = 36'] },
  });
  assert.equal((await blind(circle, 'x² + y² = 36')).result, 'pass');
  assert.equal((await blind(circle, 'y² + x² = 36')).result, 'fail'); // order matters by default
  const anyOrder = draftItem('fixture-any-order', undefined, {
    answer: { accepted: ['x^2 + y^2 = 36'], any_order: true },
  });
  assert.equal((await blind(anyOrder, 'y² + x² = 36')).result, 'pass');
  assert.equal((await blind(anyOrder, 'x² + y² = 6')).result, 'fail');
  const withUnit = draftItem('fixture-unit', undefined, {
    answer: { accepted: ['12'], units: ['cm'] },
  });
  assert.equal((await blind(withUnit, '12 cm')).result, 'pass');
  assert.equal((await blind(withUnit, '12 m')).result, 'fail');
  assert.equal((await blind(withUnit, '12 centimetres')).result, 'pass'); // F25
  const hex = draftItem('fixture-hex', undefined, {
    answer: { accepted: ['2F'], kind: 'hex' },
  });
  assert.equal((await blind(hex, '0x02f')).result, 'pass'); // F24
  assert.equal((await blind(hex, '2E')).result, 'fail');
});

test('flashcards compare the model answer to the back of the card', async () => {
  const item = draftItem('fixture-card', undefined, {
    type: 'flashcard',
    front: 'Fixture front',
    back: 'Fixture back',
    prompt: undefined,
    answer: undefined,
    marks: undefined,
  });
  const { prompt } = blindAnswerPrompt(item);
  assert.match(prompt, /Fixture front/);
  assert.doesNotMatch(prompt, /Fixture back/);
  const r = await runBlindAnswer(
    item,
    fakeProvider({ answer: 'fixture back', confidence: 'high', reasoning: '' }),
    { now: AT },
  );
  assert.equal(r.result, 'pass');
});

const formulaCard = draftItem('fixture-formula-card', undefined, {
  type: 'flashcard',
  front: 'Fixture formula front',
  back: 'SECRET BACK',
  back_formula: { formula: 'y = m*x + c', conditions: ['m ≠ 0'] },
  prompt: undefined,
  answer: undefined,
  marks: undefined,
});

/** A fake maths engine: records each check and says ok when given === the listed answer. */
function fakeMaths(okFor) {
  const calls = [];
  const maths = async (checks) => {
    calls.push(...checks);
    return checks.map((c) => ({ id: c.id, ok: c.given === okFor }));
  };
  return { maths, calls };
}

test('a formula flashcard asks for calculator notation and conditions, never showing the back', () => {
  const { prompt } = blindAnswerPrompt(formulaCard);
  assert.match(prompt, /Fixture formula front/);
  assert.match(prompt, /calculator notation/);
  assert.match(prompt, /where/);
  assert.doesNotMatch(prompt, /SECRET|m\*x/);
});

test('a formula flashcard passes when the maths engine finds the same formula and every condition is stated', async () => {
  const { maths, calls } = fakeMaths('y = c + x*m');
  const r = await runBlindAnswer(
    formulaCard,
    fakeProvider({ answer: 'y = c + x*m, where m != 0', confidence: 'high', reasoning: '' }),
    { now: AT, maths },
  );
  assert.deepEqual(calls, [
    { id: 'fixture-formula-card', kind: 'formula', expected: 'y = m*x + c', given: 'y = c + x*m' },
  ]);
  assert.equal(r.result, 'pass');
  assert.match(r.check.notes, /maths engine: same formula/);
});

test('a formula flashcard fails when the maths engine finds a different formula', async () => {
  const { maths } = fakeMaths('nothing matches');
  const r = await runBlindAnswer(
    formulaCard,
    fakeProvider({ answer: 'y = m*x - c where m ≠ 0', confidence: 'high', reasoning: '' }),
    { now: AT, maths },
  );
  assert.equal(r.result, 'fail');
  assert.match(r.check.notes, /maths engine: not the same formula/);
});

test('a formula flashcard fails for a person to check when the answer leaves out a condition', async () => {
  const { maths } = fakeMaths('y = m*x + c');
  const r = await runBlindAnswer(
    formulaCard,
    fakeProvider({ answer: 'y = m*x + c', confidence: 'high', reasoning: '' }),
    { now: AT, maths },
  );
  assert.equal(r.result, 'fail');
  assert.match(r.check.notes, /does not state "m ≠ 0": a person must check/);
});

test('a condition must be stated exactly, not as part of a different condition', async () => {
  for (const answer of [
    'y = m*x + c where m != 0.5',
    'y = m*x + c where m != 05',
    'y = m*x + c where km != 0',
  ]) {
    const { maths } = fakeMaths('y = m*x + c');
    const r = await runBlindAnswer(
      formulaCard,
      fakeProvider({ answer, confidence: 'high', reasoning: '' }),
      { now: AT, maths },
    );
    assert.equal(r.result, 'fail', answer);
  }
  const { maths } = fakeMaths('y = m*x + c');
  const ok = await runBlindAnswer(
    formulaCard,
    fakeProvider({
      answer: 'y = m*x + c where c > 1 and m ≠ 0.',
      confidence: 'high',
      reasoning: '',
    }),
    { now: AT, maths },
  );
  assert.equal(ok.result, 'pass');
});

test('worked maths solutions match as a set, in any order', async () => {
  const item = draftItem('fixture-solve', undefined, {
    type: 'worked_maths',
    prompt: 'Fixture?',
    answer: { solutions: ['3', '-2'] },
    verify: { method: 'solve', equation: 'x' },
  });
  const r = await runBlindAnswer(
    item,
    fakeProvider({ answer: 'x = -2, x = 3', confidence: 'high', reasoning: '' }),
    { now: AT },
  );
  assert.equal(r.result, 'pass');
  const missing = await runBlindAnswer(
    item,
    fakeProvider({ answer: '3', confidence: 'high', reasoning: '' }),
    { now: AT },
  );
  assert.equal(missing.result, 'fail');
});

test('worked maths expressions match after removing spaces and multiplication signs', async () => {
  const item = draftItem('fixture-expr', undefined, {
    type: 'worked_maths',
    prompt: 'Fixture?',
    answer: { expression: '(x + 2)(x + 3)' },
    verify: { method: 'expression', expression: 'x' },
  });
  const r = await runBlindAnswer(
    item,
    fakeProvider({ answer: '(x+2)*(x+3)', confidence: 'high', reasoning: '' }),
    { now: AT },
  );
  assert.equal(r.result, 'pass');
});

test('extended answers have no single answer to compare, so they fail and need a person', async () => {
  const item = draftItem('fixture-long', undefined, {
    type: 'extended_answer',
    prompt: 'Fixture essay?',
    answer: undefined,
    mark_scheme_ref: 'fixture-ms',
  });
  const provider = fakeProvider({ answer: 'x', confidence: 'high', reasoning: '' });
  const r = await runBlindAnswer(item, provider, { now: AT });
  assert.equal(r.result, 'fail');
  assert.match(r.check.notes, /no single answer/);
  assert.equal(provider.requests.length, 0);
});

test('the blind answer must come from a different provider from the writer', async () => {
  const p = fakeProvider({ answer: '1', confidence: 'high', reasoning: '' }, 'anthropic');
  await assert.rejects(
    runBlindAnswer(mc, p, { now: AT }),
    /must come from a different provider than the writer \(anthropic\)/,
  );
});

test('the writer provider is read from the grounded-writing check, defaulting to Anthropic', () => {
  assert.equal(writerProviderOf(mc), 'anthropic');
  const byGemini = {
    ...mc,
    verification: {
      ...mc.verification,
      checks: [
        {
          name: 'grounded-writing',
          result: 'pass',
          tool: 'gemini:fixture',
          tool_version: '1',
          at: 'x',
        },
      ],
    },
  };
  assert.equal(writerProviderOf(byGemini), 'gemini');
});

const card = (back) =>
  draftItem('fixture-number-card', undefined, {
    type: 'flashcard',
    front: 'Fixture number front',
    back,
    prompt: undefined,
    answer: undefined,
    marks: undefined,
  });
const said = (answer) => fakeProvider({ answer, confidence: 'high', reasoning: '' });

test('a number flashcard compares the final value of the answer as a number (S4)', async () => {
  const pass = await runBlindAnswer(card('0.1'), said('3/30 = 0.1'), { now: AT });
  assert.equal(pass.result, 'pass');
  const fraction = await runBlindAnswer(card('1/4'), said('5/20 = 1/4'), { now: AT });
  assert.equal(fraction.result, 'pass');
  const wrong = await runBlindAnswer(card('0.1'), said('3/30 = 0.2'), { now: AT });
  assert.equal(wrong.result, 'fail');
});

test('a number flashcard with a unit compares the number, so "20" matches "20 heads" (S4)', async () => {
  assert.equal((await runBlindAnswer(card('20 heads'), said('20'), { now: AT })).result, 'pass');
  assert.equal(
    (await runBlindAnswer(card('£121'), said('121 pounds'), { now: AT })).result,
    'pass',
  );
  assert.equal((await runBlindAnswer(card('20 heads'), said('21'), { now: AT })).result, 'fail');
});

test('a number flashcard refuses a different unit of measure, so "100 km" is not "100 cm" (Codex on #433)', async () => {
  const run = async (back, answer) =>
    (await runBlindAnswer(card(back), said(answer), { now: AT })).result;
  assert.equal(await run('100 cm', '100 km'), 'fail');
  assert.equal(await run('100 cm', '100 m'), 'fail');
  assert.equal(await run('3 hours', '3 minutes'), 'fail');
  assert.equal(await run('5 kg', '5 g'), 'fail');
});

test('a number flashcard accepts the same unit in another spelling, or no unit at all (Codex on #433)', async () => {
  const run = async (back, answer) =>
    (await runBlindAnswer(card(back), said(answer), { now: AT })).result;
  assert.equal(await run('100 cm', '100 centimetres'), 'pass');
  assert.equal(await run('100 cm', '100cm'), 'pass');
  assert.equal(await run('100 cm', '100'), 'pass');
  assert.equal(await run('180°', '180 degrees'), 'pass');
  assert.equal(await run('3 hours', '3 hrs'), 'pass');
  assert.equal(await run('24 cm²', '24 cm^2'), 'pass');
});

test('a decimal or fraction answer with a different unit fails (Copilot and Codex on #433)', async () => {
  const run = async (back, answer) =>
    (await runBlindAnswer(card(back), said(answer), { now: AT })).result;
  assert.equal(await run('3.6 km/h', '3.6 m/s'), 'fail');
  assert.equal(await run('3.6 km/h', '3.6 hours'), 'fail');
  assert.equal(await run('1.5 cm', '1.5 km'), 'fail');
  assert.equal(await run('1/4 cm', '1/4 km'), 'fail');
  assert.equal(await run('3.6 km/h', '3.6 km/h'), 'pass');
  assert.equal(await run('1.5 cm', '1.5 centimetres'), 'pass');
  assert.equal(await run('1/4 cm', '1/4'), 'pass');
  assert.equal(await run('24 cm²', '24 km^2'), 'fail');
  assert.equal(await run('24 cm²', '24 cm^2'), 'pass');
});

test('when the card names a unit, an unknown unit word fails (Codex on #433)', async () => {
  const run = async (back, answer) =>
    (await runBlindAnswer(card(back), said(answer), { now: AT })).result;
  assert.equal(await run('100 cm', '100 inches'), 'fail');
  assert.equal(await run('100 cm', '100 feet'), 'fail');
  assert.equal(await run('100 cm', '100 widgets'), 'fail');
  // The card's own word (or no word at all) still passes; a different word does not.
  assert.equal(await run('20 heads', '20 heads'), 'pass');
  assert.equal(await run('20 heads', '20 head'), 'pass');
  assert.equal(await run('20 heads', '20'), 'pass');
  assert.equal(await run('20 heads', '20 people'), 'fail');
});

test('a percentage passes only against a percentage key; anything else goes to a person (lead ruling, #433)', async () => {
  const run = async (back, answer) =>
    (await runBlindAnswer(card(back), said(answer), { now: AT })).result;
  // Fail closed: a converted form is a mismatch for individual review, never an automatic pass.
  assert.equal(await run('0.1', '10%'), 'fail');
  assert.equal(await run('0.1', '0.1%'), 'fail');
  assert.equal(await run('0.1', '0.1 percent'), 'fail');
  assert.equal(await run('1', '0.00001%'), 'fail');
  assert.equal(await run('0.1', '0.1'), 'pass');
  assert.equal(await run('35%', '35%'), 'pass');
  assert.equal(await run('35%', '35 percent'), 'pass');
  assert.equal(await run('35%', '35'), 'pass');
  const worked = async (answer) =>
    (await runBlindAnswer(workedNumber, said(answer), { now: AT })).result;
  assert.equal(await worked('75%'), 'fail');
  assert.equal(await worked('7500%'), 'fail');
  assert.equal(await worked('75'), 'pass');
});

test('money passes only against a money key or a question that asks for pounds (Codex on #433)', async () => {
  const run = async (back, answer) =>
    (await runBlindAnswer(card(back), said(answer), { now: AT })).result;
  assert.equal(await run('100 cm', '£100'), 'fail');
  assert.equal(await run('100 cm', '$100'), 'fail');
  assert.equal(await run('20 heads', '£20'), 'fail');
  assert.equal(await run('£121', '121 pounds'), 'pass');
  assert.equal(await run('£121', '£121'), 'pass');
  assert.equal(await run('£121', '121'), 'pass');
  assert.equal(await run('£121', '$121'), 'fail');
  assert.equal(await run('£121', '121 dollars'), 'fail');
});

test('a word that changes the value never passes as a unit (Codex on #433)', async () => {
  const run = async (back, answer) =>
    (await runBlindAnswer(card(back), said(answer), { now: AT })).result;
  assert.equal(await run('20 heads', '20 thousand'), 'fail');
  assert.equal(await run('0.1', '0.1 recurring'), 'fail');
  assert.equal(await run('20', '20 thousand'), 'fail');
});

test('a unit on a worked number answer must be the unit the question asks for (Codex on #433)', async () => {
  const item = draftItem('fixture-worked-unit', undefined, {
    type: 'worked_maths',
    prompt: 'How many cm² are there in 3 m²?',
    answer: { expression: '30000' },
    verify: { method: 'expression', expression: '3 * 10000' },
  });
  const run = async (answer) => (await runBlindAnswer(item, said(answer), { now: AT })).result;
  assert.equal(await run('30000 square metres'), 'fail');
  assert.equal(await run('30000 m²'), 'fail');
  assert.equal(await run('30000 thousand'), 'fail');
  assert.equal(await run('30000 cm²'), 'pass');
  assert.equal(await run('30000 square centimetres'), 'pass');
  assert.equal(await run('30000'), 'pass');
});

test('a percentage never stands in for a unit or a counted word (Codex on #433)', async () => {
  const run = async (back, answer) =>
    (await runBlindAnswer(card(back), said(answer), { now: AT })).result;
  assert.equal(await run('100 cm', '10000%'), 'fail');
  assert.equal(await run('20 heads', '2000%'), 'fail');
});

test('a number flashcard answer must be in the same form as the card (Codex on #433)', async () => {
  const run = async (back, answer) =>
    (await runBlindAnswer(card(back), said(answer), { now: AT })).result;
  assert.equal(await run('3/4', '0.75'), 'fail');
  assert.equal(await run('3/4', '6/8'), 'fail');
  assert.equal(await run('3/4', '3/4'), 'pass');
  assert.equal(await run('3/4', '12/16 = 3/4'), 'pass');
  assert.equal(await run('0.125', '1/8'), 'fail');
  assert.equal(await run('0.125', '0.125'), 'pass');
  assert.equal(await run('20', '40/2'), 'fail');
  assert.equal(await run('20', '40/2 = 20'), 'pass');
});

test('a currency answer passes only when nothing but its own unit follows (Codex on #433)', async () => {
  const run = async (back, answer) =>
    (await runBlindAnswer(card(back), said(answer), { now: AT })).result;
  for (const bad of [
    '£121 thousand',
    '£121 recurring',
    '£121 apples',
    '£121%',
    '£121 cm',
    '£121p',
    '$121',
  ]) {
    assert.equal(await run('£121', bad), 'fail', bad);
  }
  assert.equal(await run('£121', '£121'), 'pass');
  assert.equal(await run('£121', '£121 pounds'), 'pass');
  assert.equal(await run('£121', '121 pounds'), 'pass');
  assert.equal(await run('£121', '121'), 'pass');
});

test('a percentage unit must be the whole text after the number (Codex on #433)', async () => {
  const run = async (back, answer) =>
    (await runBlindAnswer(card(back), said(answer), { now: AT })).result;
  assert.equal(await run('35%', '35 thousand percent'), 'fail');
  assert.equal(await run('35%', '35 thousand %'), 'fail');
  assert.equal(await run('35%', '35 recurring per cent'), 'fail');
  assert.equal(await run('35%', '35 percent'), 'pass');
  assert.equal(await run('35%', '35 per cent'), 'pass');
  assert.equal(await run('35%', '35%'), 'pass');
});

test('radians are not degrees (Copilot on #433)', async () => {
  const run = async (back, answer) =>
    (await runBlindAnswer(card(back), said(answer), { now: AT })).result;
  assert.equal(await run('180°', '180 radians'), 'fail');
  assert.equal(await run('2 radians', '2 rad'), 'pass');
});

test('a word flashcard is still compared word for word', async () => {
  const r = await runBlindAnswer(card('chord'), said('secant'), { now: AT });
  assert.equal(r.result, 'fail');
});

const workedNumber = draftItem('fixture-worked-number', undefined, {
  type: 'worked_maths',
  prompt: 'Fixture?',
  answer: { expression: '75' },
  verify: { method: 'expression', expression: '150/2' },
});

test('a worked answer that is a number compares the final value as a number, without the engine (S4)', async () => {
  assert.equal((await runBlindAnswer(workedNumber, said('75'), { now: AT })).result, 'pass');
  assert.equal(
    (await runBlindAnswer(workedNumber, said('150/2 = 75'), { now: AT })).result,
    'pass',
  );
  // Fail closed: money on a key with no unit goes to a person (lead ruling, #433).
  assert.equal((await runBlindAnswer(workedNumber, said('£75'), { now: AT })).result, 'fail');
  assert.equal((await runBlindAnswer(workedNumber, said('£76'), { now: AT })).result, 'fail');
});

test('a worked expression that differs in writing is checked by the maths engine (S4)', async () => {
  const item = draftItem('fixture-worked-expr', undefined, {
    type: 'worked_maths',
    prompt: 'Fixture?',
    answer: { expression: '18*v/5' },
    verify: { method: 'expression', expression: 'v*3600/1000' },
  });
  const calls = [];
  const maths = async (checks) => {
    calls.push(...checks);
    return checks.map((c) => ({ id: c.id, ok: c.answer === '3.6v' }));
  };
  const r = await runBlindAnswer(item, said('3.6v'), { now: AT, maths });
  assert.equal(r.result, 'pass');
  assert.equal(calls[0].kind, 'expression');
  assert.equal(calls[0].expression, '18*v/5');
  assert.match(r.check.notes, /maths engine: same expression/);
  const no = await runBlindAnswer(item, said('3.5v'), { now: AT, maths });
  assert.equal(no.result, 'fail');
});

test('a maths engine error fails the check with a note instead of stopping the run (S4)', async () => {
  const item = draftItem('fixture-engine-down', undefined, {
    type: 'worked_maths',
    prompt: 'Fixture?',
    answer: { expression: '18*v/5' },
    verify: { method: 'expression', expression: 'v*3600/1000' },
  });
  const broken = async () => {
    throw new Error('maths engine exited with code 1');
  };
  const r = await runBlindAnswer(item, said('3.6v'), { now: AT, maths: broken });
  assert.equal(r.result, 'fail');
  assert.match(r.check.notes, /maths engine unavailable, so the answer is not accepted/);
});

test('a number answer must be a whole number value, not an expression or a choice (Codex on #433)', async () => {
  for (const bad of ['75*2', '75^2', '75 or 76', '75, 76']) {
    assert.equal(
      (await runBlindAnswer(workedNumber, said(bad), { now: AT, maths: noMaths })).result,
      'fail',
      bad,
    );
  }
  assert.equal(
    (await runBlindAnswer(workedNumber, said('75 pounds'), { now: AT, maths: noMaths })).result,
    'fail',
  );
  assert.equal(
    (await runBlindAnswer(card('20 heads'), said('20 or 21'), { now: AT })).result,
    'fail',
  );
  assert.equal((await runBlindAnswer(card('0.1'), said('0.1 + 0.2'), { now: AT })).result, 'fail');
});

test('the engine fallback keeps the form the item requires in verify.form (Codex on #433)', async () => {
  const item = draftItem('fixture-factorise', undefined, {
    type: 'worked_maths',
    prompt: 'Factorise 6x^2 + 9x.',
    answer: { expression: '3x(2x + 3)' },
    verify: { method: 'expression', expression: '6x^2 + 9x', form: 'factorised' },
  });
  const calls = [];
  const maths = async (checks) => {
    calls.push(...checks);
    return checks.map((c) => ({ id: c.id, ok: false }));
  };
  await runBlindAnswer(item, said('6x^2 + 9x'), { now: AT, maths });
  assert.equal(calls[0].form, 'factorised');
});

// Codex on #433: the number compare must not accept a wrong answer. Real items from the bank.
const BANK = join(dirname(fileURLToPath(import.meta.url)), '../../content/items');
const bankItems = readdirSync(BANK, { recursive: true })
  .filter((f) => f.endsWith('.json'))
  .flatMap((f) => {
    const data = JSON.parse(readFileSync(join(BANK, f), 'utf8'));
    return Array.isArray(data) ? data : [];
  });
const bankItem = (id) => bankItems.find((i) => i.id === id);

test('a flashcard back with a variable is not a number with a unit (a25-0108, Codex on #433)', async () => {
  const item = bankItem('gcse-maths-h-a25-0108');
  assert.equal(item.back, '2n');
  assert.equal((await blind(item, '2')).result, 'fail');
  assert.equal((await blind(item, '2n')).result, 'pass');
  const y = { ...item, id: 'fixture-35y', back: '35y' };
  assert.equal((await blind(y, '35')).result, 'fail');
});

test('a flashcard answer still matches a back with a real unit or a counted noun', async () => {
  const card = (back) =>
    draftItem('fixture-unit-card', undefined, { type: 'flashcard', front: 'F?', back });
  assert.equal((await blind(card('180°'), '180')).result, 'pass');
  assert.equal((await blind(card('12 cm²'), '12')).result, 'pass');
  assert.equal((await blind(card('20 people'), '20')).result, 'pass');
  assert.equal((await blind(card('20'), '20n')).result, 'fail');
});

test('a numeric worked answer must be in the asked form (n2-0003, Codex on #433)', async () => {
  const item = bankItem('gcse-maths-h-n2-0003');
  assert.equal(item.answer.form, 'improper_fraction');
  assert.equal((await blind(item, '2.4')).result, 'fail');
  assert.equal((await blind(item, '2 2/5')).result, 'fail');
  assert.equal((await blind(item, '12/5')).result, 'pass');
});

// Every item in the bank: its own key passes, and the key with its letter or its form dropped
// does not (lead's ruling on #433).
// Short unit symbols ("100 cm" may be answered "100"); any other 1 to 3 letters are algebra.
// A short unit of measure ("1000 g", "5 kg") is not an algebra letter: dropping it leaves a right
// answer. The exemption is the blind check's own unit list (Codex on #433).
const lettersDropped = (text) => {
  const m = /^\s*(-?\d+(?:\.\d+)?)\s*([a-z]{1,3})\s*$/.exec(String(text));
  return m && !isMeasureUnit(m[2]) ? m[1] : null;
};
const asDecimal = (fraction) => {
  const m = /^(-?\d+)\/(\d+)$/.exec(String(fraction).replace(/\s+/g, ''));
  if (!m) return null;
  const d = Number(m[1]) / Number(m[2]);
  return Number.isFinite(d) && String(d).length < 12 ? String(d) : null;
};

/**
 * Answers that are not provably the key's number (lead ruling on #433: the blind check fails
 * closed): another unit, "thousand", "recurring", a percentage, money, another form, an extra
 * word. Each one must be a mismatch for every number key in the bank.
 */
function mutations(number, tail, sign = '') {
  const out = [
    `${number} thousand`,
    ...(tail ? [`${number} thousand ${tail}`] : []),
    `${number} recurring`,
    `${number} apples`,
    `${number} ${/^k/i.test(tail) ? 'mm' : 'km'}`,
  ];
  if (!/%|per\s?cent/i.test(tail)) out.push(`${number}%`);
  if (!/^(?:£|pounds?)$/i.test(tail)) out.push(`£${number}`);
  out.push(`$${number}`);
  const decimal = asDecimal(number);
  out.push(decimal ?? `${Number(number) * 2}/2`);
  if (!sign) return out;
  // A currency key: every mutation again with the sign in front, plus a unit or letter after it.
  return [
    ...out,
    ...out.filter((m) => !/^[£$]/.test(m)).map((m) => `${sign}${m}`),
    `${sign}${number} cm`,
    `${sign}${number}p`,
    `${sign === '£' ? '$' : '£'}${number}`,
  ];
}

test('every number key in the bank refuses answers that are not provably it (lead ruling, #433)', async () => {
  const wrong = [];
  let keys = 0;
  for (const item of bankItems) {
    let number = null;
    let tail = '';
    let sign = '';
    if (item.type === 'flashcard' && !item.back_formula) {
      const m = /^\s*(£?)\s*(-?\d+(?:\.\d+)?(?:\/\d+)?)\s*(.*?)\s*$/.exec(String(item.back));
      if (m && !lettersDropped(item.back)) [number, tail, sign] = [m[2], m[1] || m[3], m[1]];
    } else if (
      item.type === 'worked_maths' &&
      /^-?\d+(?:\.\d+)?(?:\/\d+)?$/.test(String(item.answer?.expression ?? ''))
    ) {
      number = item.answer.expression;
    }
    if (!number) continue;
    keys += 1;
    for (const answer of mutations(number, tail, sign)) {
      if ((await blind(item, answer)).result === 'pass') wrong.push(`${item.id} "${answer}"`);
    }
  }
  assert.ok(keys > 20, `only ${keys} number keys found`);
  assert.deepEqual(wrong, []);
});

test('every bank item passes with its own key, and fails with its letter or form dropped', async () => {
  const wrong = [];
  const own = [];
  for (const item of bankItems) {
    if (item.type === 'flashcard' && !item.back_formula) {
      if ((await blind(item, item.back)).result !== 'pass') own.push(item.id);
      const dropped = lettersDropped(item.back);
      if (dropped && (await blind(item, dropped)).result === 'pass')
        wrong.push(`${item.id} "${dropped}"`);
    }
    if (item.type === 'worked_maths' && typeof item.answer.expression === 'string') {
      if ((await blind(item, item.answer.expression)).result !== 'pass') own.push(item.id);
      const form = item.answer.form ?? item.verify?.form;
      const decimal = form && /fraction/.test(form) ? asDecimal(item.answer.expression) : null;
      if (decimal && (await blind(item, decimal)).result === 'pass')
        wrong.push(`${item.id} "${decimal}"`);
    }
    if (item.type === 'numeric') {
      if ((await blind(item, item.answer.value)).result !== 'pass') own.push(item.id);
      const decimal =
        item.answer.form && /fraction/.test(item.answer.form) ? asDecimal(item.answer.value) : null;
      if (decimal && (await blind(item, decimal)).result === 'pass')
        wrong.push(`${item.id} "${decimal}"`);
    }
  }
  assert.deepEqual(own, []);
  assert.deepEqual(wrong, []);
});

test('worked maths and number prompts ask for plain calculator notation, never LaTeX (S4)', () => {
  const worked = draftItem('fixture-plain-prompt', undefined, {
    type: 'worked_maths',
    prompt: 'Fixture?',
    answer: { expression: 'x' },
    verify: { method: 'expression', expression: 'x' },
  });
  for (const item of [worked, { ...mc, type: 'numeric', options: undefined }]) {
    const { prompt } = blindAnswerPrompt(item);
    assert.match(prompt, /plain calculator notation/);
    assert.match(prompt, /never LaTeX/);
  }
});

test('an answer written in LaTeX is compared in plain notation (S4)', async () => {
  const solve = draftItem('fixture-latex-solve', undefined, {
    type: 'worked_maths',
    prompt: 'Fixture?',
    answer: { solutions: ['1/2', '-3'] },
    verify: { method: 'solve', equation: 'x' },
  });
  const solved = async (answer, maths) =>
    (await runBlindAnswer(solve, said(answer), { now: AT, maths })).result;
  assert.equal(await solved('$x = \\frac{1}{2}, x = -3$', evaluatingMaths), 'pass');
  assert.equal(await solved('$x = \\frac{1}{3}, x = -3$', evaluatingMaths), 'fail');
  // Converted text is compared only by the maths engine (lead ruling on #510).
  assert.equal(await solved('$x = \\frac{1}{2}, x = -3$', noMaths), 'fail');
  const expr = draftItem('fixture-latex-expr', undefined, {
    type: 'worked_maths',
    prompt: 'Fixture?',
    answer: { expression: '18*v/5' },
    verify: { method: 'expression', expression: 'v*3600/1000' },
  });
  const calls = [];
  const maths = async (checks) => {
    calls.push(...checks);
    return checks.map((c) => ({ id: c.id, ok: c.answer === '((18v)/(5))' }));
  };
  const r = await runBlindAnswer(expr, said('\\frac{18v}{5}'), { now: AT, maths });
  assert.equal(r.result, 'pass');
  assert.equal(calls[0].answer, '((18v)/(5))');
  assert.match(
    r.check.notes,
    /model answered "\\frac\{18v\}\{5\}" \(read as "\(\(18v\)\/\(5\)\)"\)/,
  );
});

test('LaTeX the check cannot read is a mismatch with a note, never a guess (S4, fail closed)', async () => {
  const item = draftItem('fixture-latex-unread', undefined, {
    type: 'worked_maths',
    prompt: 'Fixture?',
    answer: { expression: '2' },
    verify: { method: 'expression', expression: '2' },
  });
  const r = await runBlindAnswer(item, said('\\sqrt[3]{8}'), { now: AT, maths: noMaths });
  assert.equal(r.result, 'fail');
  assert.match(r.check.notes, /LaTeX the check cannot read/);
});

test('fractions next to each other never pass against a key that ran them together (Codex on #510)', async () => {
  const item = draftItem('fixture-latex-adjacent', undefined, {
    type: 'worked_maths',
    prompt: 'Fixture?',
    answer: { expression: 'x+1/23/4' },
    verify: { method: 'expression', expression: 'x+1/23/4' },
  });
  const right = draftItem('fixture-latex-adjacent-right', undefined, {
    type: 'worked_maths',
    prompt: 'Fixture?',
    answer: { expression: 'x+3/8' },
    verify: { method: 'expression', expression: 'x+3/8' },
  });
  const ok = await runBlindAnswer(right, said('x+\\frac{1}{2}\\frac{3}{4}'), {
    now: AT,
    maths: evaluatingMaths,
  });
  assert.equal(ok.result, 'pass');
  const r = await runBlindAnswer(item, said('x+\\frac{1}{2}\\frac{3}{4}'), {
    now: AT,
    maths: evaluatingMaths,
  });
  assert.equal(r.result, 'fail');
});

test('a converted answer is never accepted by matching text, only by the maths engine (lead ruling on #510)', async () => {
  const item = draftItem('fixture-latex-text', undefined, {
    type: 'worked_maths',
    prompt: 'Fixture?',
    answer: { expression: 'x+(1/2)*(3/4)' },
    verify: { method: 'expression', expression: 'x+(1/2)*(3/4)' },
  });
  const r = await runBlindAnswer(item, said('x+\\frac{1}{2}\\frac{3}{4}'), {
    now: AT,
    maths: noMaths,
  });
  assert.equal(r.result, 'fail');
  const numeric = draftItem('fixture-latex-numeric', undefined, {
    type: 'numeric',
    prompt: 'Fixture?',
    answer: { value: '0.375' },
    verify: { expression: '0.375' },
  });
  const by = async (maths) =>
    (await runBlindAnswer(numeric, said('\\frac{3}{8}'), { now: AT, maths })).result;
  assert.equal(await by(evaluatingMaths), 'pass');
  assert.equal(await by(noMaths), 'fail');
});

test('a LaTeX answer on an item the engine cannot compare goes to a person (lead ruling on #510)', async () => {
  const card = draftItem('fixture-latex-card', undefined, {
    type: 'flashcard',
    front: 'Fixture front?',
    back: '3/8',
    answer: undefined,
  });
  const r = await runBlindAnswer(card, said('\\frac{3}{8}'), { now: AT, maths: evaluatingMaths });
  assert.equal(r.result, 'fail');
  assert.match(r.check.notes, /written in LaTeX/);
});

test('a LaTeX plus-minus never passes against one branch of it (Codex on #510)', async () => {
  const item = draftItem('fixture-latex-pm', undefined, {
    type: 'worked_maths',
    prompt: 'Fixture?',
    answer: { expression: 'x-1' },
    verify: { method: 'expression', expression: 'x-1' },
  });
  const r = await runBlindAnswer(item, said('x\\pm1'), { now: AT, maths: evaluatingMaths });
  assert.equal(r.result, 'fail');
  assert.match(r.check.notes, /LaTeX the check cannot read/);
  const negated = draftItem('fixture-latex-negated', undefined, {
    type: 'worked_maths',
    prompt: 'Fixture?',
    answer: { expression: '-x/2+1' },
    verify: { method: 'expression', expression: '-x/2+1' },
  });
  const n = await runBlindAnswer(negated, said('$-(x/2+1)$'), { now: AT, maths: evaluatingMaths });
  assert.equal(n.result, 'fail');
});

test('a repeated solution never stands in for a missing one (Codex on #510)', async () => {
  const item = draftItem('fixture-latex-repeat', undefined, {
    type: 'worked_maths',
    prompt: 'Fixture?',
    answer: { solutions: ['1', '2'] },
    verify: { method: 'solve', equation: 'x' },
  });
  const run = async (answer) =>
    (await runBlindAnswer(item, said(answer), { now: AT, maths: evaluatingMaths })).result;
  assert.equal(await run('$x=1, x=1$'), 'fail');
  assert.equal(await run('$x=2, x=1, x=1$'), 'fail');
  assert.equal(await run('$x=2, x=1$'), 'pass');
});

test('a mixed number in LaTeX is never read as a product (Codex on #510)', async () => {
  const item = draftItem('fixture-latex-mixed', undefined, {
    type: 'numeric',
    prompt: 'Fixture?',
    answer: { value: '1' },
    verify: { expression: '1' },
  });
  const r = await runBlindAnswer(item, said('2\\frac{1}{2}'), { now: AT, maths: evaluatingMaths });
  assert.equal(r.result, 'fail');
});

test('a program-tracing item shows its program to the blind model, unchanged, never the answer (S5 request)', () => {
  const code = 'x ← 3\nfor i ← 1 to 2\n  x ← x * i\nnext i\nprint(x)';
  const item = draftItem('fixture-code', undefined, {
    type: 'short_answer',
    prompt: 'What does this program print?',
    code,
    code_language: 'pseudocode',
    answer: { accepted: ['SECRET-6'] },
  });
  const { prompt } = blindAnswerPrompt(item);
  assert.ok(
    prompt.includes(
      `Question: What does this program print?\nProgram (OCR pseudocode):\n${code}\n`,
    ),
  );
  assert.doesNotMatch(prompt, /SECRET/);
  const lmc = blindAnswerPrompt({ ...item, code: 'INP\nOUT\nHLT', code_language: 'lmc' }).prompt;
  assert.ok(lmc.includes('Little Man Computer program:\nINP\nOUT\nHLT\n'));
});

test('an item without code has the same prompt as before (S5 request)', () => {
  const plain = draftItem('fixture-no-code', undefined, {
    type: 'short_answer',
    prompt: 'Fixture?',
    answer: { accepted: ['x'] },
  });
  assert.doesNotMatch(blindAnswerPrompt(plain).prompt, /Program|Little Man/);
});

// Equations in any form (S4, lead ruling 2026-12-01, for S6): when an item declares
// answer.equation, an equation written another way is compared only by the maths engine's
// `equation` check (same solution set), never by a second text rule. Without the declaration,
// or with any trailing words, it stays a mismatch.
const lineItem = (extra = {}) =>
  draftItem('fixture-line', undefined, {
    answer: { accepted: ['y = -x/2 + 6'], equation: true, ...extra },
  });

/** A fake engine for the `equation` kind: ok only for the listed givens; records every check. */
function equationEngine(sameAs) {
  const calls = [];
  const maths = async (checks) => {
    calls.push(...checks);
    return checks.map((c) => ({ id: c.id, ok: c.kind === 'equation' && sameAs.includes(c.given) }));
  };
  return { maths, calls };
}

const blindWith = (item, answer, maths) =>
  runBlindAnswer(item, fakeProvider({ answer, confidence: 'high', reasoning: '' }), {
    now: AT,
    maths,
  });

test('an equation in another form passes when the maths engine finds the same solution set', async () => {
  const { maths, calls } = equationEngine(['y = -1/2*x + 6', 'x + 2y = 12']);
  for (const answer of ['y = -1/2*x + 6', 'x + 2y = 12']) {
    const r = await blindWith(lineItem(), answer, maths);
    assert.equal(r.result, 'pass', answer);
    assert.match(r.check.notes, /maths engine: same equation/);
  }
  assert.deepEqual(
    calls.map((c) => [c.kind, c.expected, c.given]),
    [
      ['equation', 'y = -x/2 + 6', 'y = -1/2*x + 6'],
      ['equation', 'y = -x/2 + 6', 'x + 2y = 12'],
    ],
  );
});

test('an equation the maths engine finds different fails, with no second text rule', async () => {
  const { maths } = equationEngine([]);
  // A different line, a variable-dependent multiple, and a different written domain: the engine
  // says not the same, so each fails (lead: the last two are must-fails for S6's check).
  for (const answer of ['y = -x/2 + 7', 'x*y + 2*y^2 = 12*y', 'x*y = 1']) {
    const r = await blindWith(lineItem(), answer, maths);
    assert.equal(r.result, 'fail', answer);
    assert.match(r.check.notes, /maths engine: not the same equation/);
  }
  const reciprocal = draftItem('fixture-reciprocal', undefined, {
    answer: { accepted: ['y = 1/x'], equation: true },
  });
  assert.equal((await blindWith(reciprocal, 'xy = 1', maths)).result, 'fail');
});

test('an equation with trailing words never reaches the maths engine and fails', async () => {
  const { maths, calls } = equationEngine([
    'y = -x/2 + 6, valid for x ≥ 0',
    'y = -x/2 + 6 square units',
  ]);
  for (const answer of ['y = -x/2 + 6, valid for x ≥ 0', 'y = -x/2 + 6 square units']) {
    assert.equal((await blindWith(lineItem(), answer, maths)).result, 'fail', answer);
  }
  assert.deepEqual(calls, []);
});

test('an answer that is not exactly one equation never reaches the maths engine', async () => {
  const { maths, calls } = equationEngine(['-x/2 + 6', 'y = -x/2 + 6 = 6 - x/2']);
  assert.equal((await blindWith(lineItem(), '-x/2 + 6', maths)).result, 'fail');
  assert.equal((await blindWith(lineItem(), 'y = -x/2 + 6 = 6 - x/2', maths)).result, 'fail');
  assert.deepEqual(calls, []);
});

test('without answer.equation, an equation in another form stays a mismatch (a form may be asked for)', async () => {
  const { maths, calls } = equationEngine(['y = -1/2*x + 6']);
  const fixed = draftItem('fixture-fixed-form', undefined, {
    answer: { accepted: ['y = -x/2 + 6'] },
  });
  assert.equal((await blindWith(fixed, 'y = -1/2*x + 6', maths)).result, 'fail');
  assert.deepEqual(calls, []);
});

test('the listed equation itself still passes without asking the maths engine', async () => {
  const { maths, calls } = equationEngine([]);
  assert.equal((await blindWith(lineItem(), 'y = -x/2 + 6', maths)).result, 'pass');
  assert.deepEqual(calls, []);
});

test('an equation is not accepted when the maths engine cannot run', async () => {
  const broken = async () => {
    throw new Error('engine down');
  };
  const r = await blindWith(lineItem(), 'x + 2y = 12', broken);
  assert.equal(r.result, 'fail');
  assert.match(r.check.notes, /maths engine: not the same equation/);
});
