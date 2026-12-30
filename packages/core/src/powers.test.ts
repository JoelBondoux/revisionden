import { describe, expect, it } from 'vitest';
import { hasPowers, needsPowerKey, parsePowers, showsPowers, type PowerPart } from './powers';

/** Writes parts back as text with {…} for each superscript, to compare easily. */
const show = (parts: PowerPart[]): string =>
  parts.map((p) => (p.kind === 'text' ? p.text : `{${show(p.parts)}}`)).join('');
const sup = (text: string) => show(parsePowers(text));

describe('powers shown as superscripts (F9)', () => {
  it('raises a whole number, a letter or a signed number', () => {
    expect(sup('Solve x^2 + 11x + 24 = 0')).toBe('Solve x{2} + 11x + 24 = 0');
    expect(sup('x^n')).toBe('x{n}');
    expect(sup('10^-3')).toBe('10{-3}');
    expect(sup('10^−3')).toBe('10{−3}');
    expect(sup('2^10 = 1024')).toBe('2{10} = 1024');
  });

  it('raises a bracket without its brackets', () => {
    expect(sup('10^(2 + 8)')).toBe('10{2 + 8}');
    expect(sup('3.2 × 10^(8+2)')).toBe('3.2 × 10{8+2}');
    expect(sup('8^(2/3)')).toBe('8{2/3}');
    expect(sup('x^((a+b)c)')).toBe('x{(a+b)c}');
  });

  it('raises only the power, not what follows it', () => {
    expect(sup('(2x)^2')).toBe('(2x){2}');
    expect(sup('x^2y')).toBe('x{2}y');
    expect(sup('p^3q')).toBe('p{3}q');
  });

  it('reads a^b^c as a to the power b^c (right to left, as in maths)', () => {
    expect(sup('a^b^c')).toBe('a{b{c}}');
    expect(sup('2^3^2')).toBe('2{3{2}}');
  });

  it('gives a bracketed power its own power too (2^(3)^2 is 2 to the power 3^2)', () => {
    expect(sup('2^(3)^2')).toBe('2{3{2}}');
    // A compound power raised again keeps its brackets: x to the power (a+b)², not a+b².
    expect(sup('x^(a+b)^2 + 1')).toBe('x{(a+b){2}} + 1');
    expect(sup('x^(2y)^3')).toBe('x{(2y){3}}');
  });

  it('reads powers inside a raised bracket too', () => {
    expect(sup('e^(x^2)')).toBe('e{x{2}}');
  });

  it('leaves text without a power untouched', () => {
    const text = 'What is a tangent? Think: 3 × 4 = 12.';
    expect(parsePowers(text)).toEqual([{ kind: 'text', text }]);
    expect(hasPowers(text)).toBe(false);
    expect(hasPowers('x^2')).toBe(true);
  });

  it('leaves a caret with nothing to raise as it is', () => {
    expect(sup('Press ^ then 2')).toBe('Press ^ then 2');
    expect(sup('x^')).toBe('x^');
    expect(sup('x^(2')).toBe('x^(2');
  });

  it('shows powers in every subject except computing, where ^ is a real symbol', () => {
    expect(showsPowers('gcse-maths')).toBe(true);
    expect(showsPowers('gcse-maths-h-a1')).toBe(true);
    expect(showsPowers(undefined)).toBe(true);
    expect(showsPowers('a-level-computer-science')).toBe(false);
    expect(showsPowers('gcse-computing-topic-1')).toBe(false);
  });
});

describe('where the Power key is shown (owner, 2026-12-30)', () => {
  const asks = (topicId: string, prompt: string, unit?: string) =>
    needsPowerKey({ topicId, prompt, unit });

  it('is on every maths question, so it never hints that the answer has a power', () => {
    expect(asks('gcse-maths-h-a1', 'Work out 3 + 4')).toBe(true);
    expect(asks('alevel-maths-p1-a1', 'Work out 3 + 4')).toBe(true);
    expect(asks('alevel-further-maths-cp1', 'Work out 3 + 4')).toBe(true);
    // Further Maths topic ids are written "alevel-fm-…".
    expect(asks('alevel-fm-h1', 'Work out 3 + 4')).toBe(true);
  });

  it('is on another subject only when the question or its unit has a power', () => {
    expect(asks('gcse-physics-1-1', 'Give your answer in m/s².')).toBe(true);
    expect(asks('gcse-physics-1-1', 'Use E = 0.5mv^2.')).toBe(true);
    expect(asks('gcse-physics-1-1', 'Find the volume.', 'cm^3')).toBe(true);
    expect(asks('gcse-physics-1-1', 'Find the volume.', 'cm³')).toBe(true);
    expect(asks('gcse-chemistry-1-1', 'Which reactant is reduced: Mg + Fe²⁺?')).toBe(true);
    expect(asks('gcse-physics-1-1', 'Give your answer in standard form.')).toBe(true);
    expect(asks('gcse-physics-1-1', 'Find the time.', 's')).toBe(false);
    expect(asks('gcse-biology-1-1', 'Which part of the brain is injured?')).toBe(false);
    expect(asks('gcse-french-1-1', 'Write « maison » in English.')).toBe(false);
  });

  it('is never on computing, where ^ is a real symbol', () => {
    expect(asks('alevel-computer-science-1', 'What is 2^3?')).toBe(false);
    // Computing topic ids are written "alevel-cs-…".
    expect(asks('alevel-cs-ocr-1-4-1-g', 'What is 2^3?')).toBe(false);
  });
});
