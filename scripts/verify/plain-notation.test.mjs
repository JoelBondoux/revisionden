import { test } from 'node:test';
import assert from 'node:assert/strict';
import { plainNotation } from './plain-notation.mjs';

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

test('fractions become bracketed calculator division, nested ones too', () => {
  assert.equal(plainNotation('\\frac{3}{8}'), '3/8');
  assert.equal(plainNotation('-\\frac{1}{2}'), '-1/2');
  assert.equal(plainNotation('\\dfrac{x+1}{2}'), '(x+1)/(2)');
  assert.equal(plainNotation('\\frac{1}{\\frac{1}{2}}'), '(1)/((1/2))');
});

test('a fraction inside a longer expression keeps its own brackets (Codex on #510)', () => {
  assert.equal(plainNotation('x+\\frac{1}{2}\\frac{3}{4}'), 'x+(1/2)(3/4)');
  assert.equal(plainNotation('\\frac{3}{8}^{2}'), '(3/8)^2');
  assert.equal(plainNotation('2\\frac{x}{3}'), '2((x)/(3))');
  assert.equal(plainNotation('x = \\frac{1}{2}, x = -\\frac{3}{4}'), 'x = 1/2, x = -3/4');
});

test('roots, powers, signs and constants become calculator notation', () => {
  assert.equal(plainNotation('\\sqrt{2}'), 'sqrt(2)');
  assert.equal(plainNotation('x^{2}+1'), 'x^2+1');
  assert.equal(plainNotation('3 \\times 10^{-4}'), '3 * 10^-4');
  assert.equal(plainNotation('2^{n+1}'), '2^(n+1)');
  assert.equal(plainNotation('3 \\times 4 \\cdot 2 \\div 6'), '3 * 4 * 2 / 6');
  assert.equal(plainNotation('x = 2 \\pm \\sqrt{3}'), 'x = 2 +- sqrt(3)');
  assert.equal(plainNotation('2\\pi r'), '2pi r');
  assert.equal(plainNotation('x \\leq 3, y \\geq 1, z \\neq 0'), 'x <= 3, y >= 1, z != 0');
  assert.equal(plainNotation('\\left(x+1\\right)^{2}'), '(x+1)^2');
});

test('text, unit and spacing commands keep only their words', () => {
  assert.equal(plainNotation('12\\,\\text{cm}^{2}'), '12 cm^2');
  assert.equal(plainNotation('35\\%'), '35%');
  assert.equal(plainNotation('\\pounds 121'), '£121');
  assert.equal(plainNotation('5\\ \\mathrm{kg}'), '5 kg');
});

test('anything it does not understand is null, so the answer is a mismatch (fail closed)', () => {
  for (const text of [
    '\\sqrt[3]{8}',
    'x_{1} = 2',
    '\\mp 3',
    '\\begin{pmatrix}1\\\\2\\end{pmatrix}',
    '\\frac{1}{2',
    '\\binom{5}{2}',
    '{x+1',
  ]) {
    assert.equal(plainNotation(text), null, text);
  }
});
