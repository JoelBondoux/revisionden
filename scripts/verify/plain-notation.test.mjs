import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plainNotation } from './plain-notation.mjs';
import { SAMPLES, evaluate } from './test-evaluate.mjs';

test('text without LaTeX is returned exactly as written', () => {
  for (const text of [
    '75',
    '£121',
    '$121',
    'x = 3, x = -4',
    '3.6 km/h',
    'sqrt(2)/2',
    '(x+3)(x-2)',
  ]) {
    assert.equal(plainNotation(text), text);
  }
});

test('maths delimiters around the whole answer are removed', () => {
  assert.equal(plainNotation('$x^2$'), 'x^2');
  assert.equal(plainNotation('\\(x+1\\)'), 'x+1');
  assert.equal(plainNotation('\\[ 4 \\]'), '4');
});

test('every converted group is bracketed, nested ones too (lead ruling on #510)', () => {
  assert.equal(plainNotation('\\frac{3}{8}'), '(3/8)');
  assert.equal(plainNotation('-\\frac{1}{2}'), '-(1/2)');
  assert.equal(plainNotation('\\dfrac{x+1}{2}'), '((x+1)/(2))');
  assert.equal(plainNotation('\\frac{1}{\\frac{1}{2}}'), '((1)/((1/2)))');
});

test('a converted group next to anything is joined by an explicit * (Codex and lead on #510)', () => {
  assert.equal(plainNotation('x+\\frac{1}{2}\\frac{3}{4}'), 'x+(1/2)*(3/4)');
  assert.equal(plainNotation('\\frac{3}{8}^{2}'), '(3/8)^(2)');
  assert.equal(plainNotation('x\\frac{1}{2}'), 'x*(1/2)');
  assert.equal(plainNotation('x = \\frac{1}{2}, x = -\\frac{3}{4}'), 'x = (1/2), x = -(3/4)');
});

test('roots, powers, signs and constants become calculator notation', () => {
  assert.equal(plainNotation('\\sqrt{2}'), 'sqrt(2)');
  assert.equal(plainNotation('x^{2}+1'), 'x^(2)+1');
  assert.equal(plainNotation('3 \\times 10^{-4}'), '3 * 10^(-4)');
  assert.equal(plainNotation('2^{n+1}'), '2^(n+1)');
  assert.equal(plainNotation('3 \\times 4 \\cdot 2 \\div 6'), '3 * 4 * 2 / 6');
  assert.equal(plainNotation('2\\pi r'), '2*pi*r');
  assert.equal(plainNotation('x \\leq 3, y \\geq 1, z \\neq 0'), 'x <= 3, y >= 1, z != 0');
  assert.equal(plainNotation('\\left(x+1\\right)^{2}'), '(x+1)^(2)');
});

test('text, unit and spacing commands keep only their words', () => {
  assert.equal(plainNotation('12\\,\\text{cm}^{2}'), '12 cm^(2)');
  assert.equal(plainNotation('35\\%'), '35%');
  assert.equal(plainNotation('\\pounds 121'), '£121');
  assert.equal(plainNotation('5\\ \\mathrm{kg}'), '5 kg');
});

test('anything it does not understand is null, so the answer is a mismatch (fail closed)', () => {
  for (const text of [
    '\\sqrt[3]{8}',
    'x_{1} = 2',
    '\\mp 3',
    // \pm is two answers, but the expression check reads +- as minus (Codex on #510).
    'x = 2 \\pm \\sqrt{3}',
    'x\\pm1',
    // A number just before a fraction may be a mixed number (2½), so it is not guessed (Codex on #510).
    '2\\frac{1}{2}',
    '2 \\frac{1}{2}',
    '2\\frac{x}{3}',
    // A command straight after ^ with no braces would lose the power's grouping (Codex on #510).
    '2^\\text{1+1}',
    '2^\\frac{1}{2}',
    'x^\\sqrt{4}',
    '\\begin{pmatrix}1\\\\2\\end{pmatrix}',
    '\\frac{1}{2',
    '\\binom{5}{2}',
    '{x+1',
  ]) {
    assert.equal(plainNotation(text), null, text);
  }
});

test('converting LaTeX keeps the value: each case evaluates to its intended value (lead ruling on #510)', () => {
  const cases = [
    ['x+\\frac{1}{2}\\frac{3}{4}', (x) => x + 3 / 8],
    ['\\frac{3}{8}^{2}', () => 9 / 64],
    ['x\\frac{2}{3}', (x) => (2 * x) / 3],
    ['\\frac{x+1}{x-1}', (x) => (x + 1) / (x - 1)],
    ['\\sqrt{x}\\frac{1}{2}', (x) => Math.sqrt(x) / 2],
    ['x^{2}\\sqrt{4}', (x) => x ** 2 * 2],
    ['\\frac{1}{\\frac{1}{x}}', (x) => x],
    ['-\\frac{3}{4}x', (x) => (-3 * x) / 4],
    ['3\\times\\frac{x}{2}', (x) => (3 * x) / 2],
    ['\\left(x+1\\right)^{2}', (x) => (x + 1) ** 2],
    ['2\\pi x', (x) => 2 * Math.PI * x],
    ['\\frac{\\sqrt{x}}{2}x', (x) => (Math.sqrt(x) / 2) * x],
    ['x^{\\frac{1}{2}}', (x) => Math.sqrt(x)],
  ];
  for (const [latex, intended] of cases) {
    const plain = plainNotation(latex);
    for (const x of SAMPLES) {
      const value = evaluate(plain, x);
      assert.ok(
        value !== null && Math.abs(value - intended(x)) < 1e-9,
        `${latex} read as ${plain}`,
      );
    }
  }
});

test('brackets the model wrote are kept as written, so a leading minus keeps its scope (Codex on #510)', () => {
  assert.equal(plainNotation('$-(x/2+1)$'), '-(x/2+1)');
  assert.equal(plainNotation('-\\left(\\frac{x}{2}+1\\right)'), '-(((x)/(2))+1)');
});
