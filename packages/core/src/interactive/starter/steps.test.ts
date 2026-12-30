import { describe, expect, it } from 'vitest';
import { bankItem, isRight } from './bank.test-helper';
import { STEP_LIMIT, applyStep, isSpent, stepAnswer, steps, stepValue, valueText } from './steps';

/** The labels a pupil who knows the method would tap, in order. */
const WINS: Record<string, string[]> = {
  'alevel-maths-b1-0101': ['Cube root', 'Square'],
  'alevel-maths-b1-0102': ['Fourth root', 'Cube'],
  'alevel-maths-b1-0103': ['Fifth root', 'Cube'],
  'alevel-maths-b1-0104': ['Cube root', 'Square', '1 ÷ the number'],
  'alevel-maths-b1-0107': ['+ 1/2', '+ 2'],
  'gcse-physics-1-1-1-t-gpe-find-gravitational-potential-energy-01': [
    '× 10 (height)',
    '× 12 (field strength)',
  ],
  'gcse-physics-1-1-1-t-gpe-find-gravitational-field-strength-01': ['÷ 2 (mass)', '÷ 11 (height)'],
  'gcse-physics-1-1-1-t-kinetic-energy-find-kinetic-energy-01': ['Square', '× 12 (mass)', '× 0.5'],
  'gcse-chemistry-1-1-1-0102': ['× 10,000', '÷ 1,000'],
  'gcse-cs-ocr-1-2-3-a-0101': ['× 1,000'],
  'gcse-cs-ocr-1-2-3-a-0102': ['÷ 8', '÷ 1,000'],
};
const play = (id: string, labels: string[]) =>
  labels.map((label) => {
    const at = steps[id]!.cards.findIndex((c) => c.label === label);
    expect(at, `${id}: ${label}`).toBeGreaterThanOrEqual(0);
    return at;
  });

describe('calculation steps for starter questions', () => {
  it('has a winning play for every puzzle', () => {
    expect(Object.keys(WINS).sort()).toEqual(Object.keys(steps).sort());
  });

  it.each(Object.entries(WINS))('%s: the right method gives the item’s own answer', (id, win) => {
    const played = play(id, win);
    expect(isRight(id, stepAnswer(steps[id]!, played))).toBe(true);
  });

  it.each(Object.keys(WINS))('%s: no single other card, and no untouched start, is right', (id) => {
    const puzzle = steps[id]!;
    expect(stepAnswer(puzzle, [])).toBeNull();
    puzzle.cards.forEach((card, at) => {
      if (WINS[id]!.length === 1 && card.label === WINS[id]![0]) return;
      // The item accepts 1,024 as well as 1,000 (tested below).
      if (id === 'gcse-cs-ocr-1-2-3-a-0101' && card.label === '× 1,024') return;
      expect(isRight(id, stepAnswer(puzzle, [at])), card.label).toBe(false);
    });
  });

  it.each(Object.keys(WINS))('%s: starts from, and names, only the item’s numbers', (id) => {
    const prompt = bankItem(id).prompt.replace(/(\d)[ ,](?=\d{3})/g, '$1');
    const numbers = prompt.match(/\d+(\.\d+)?/g)!.map(Number);
    // The power of 5 is built up from nothing, so it starts at 0.
    if (id !== 'alevel-maths-b1-0107') expect(numbers).toContain(steps[id]!.start);
    for (const card of steps[id]!.cards) if (card.once) expect(numbers).toContain(card.n);
  });

  it('plays a named quantity once, so mass cannot stand in for speed when both are 12', () => {
    const puzzle = steps['gcse-physics-1-1-1-t-kinetic-energy-find-kinetic-energy-01']!;
    const mass = puzzle.cards.findIndex((c) => c.label === '× 12 (mass)');
    const square = puzzle.cards.findIndex((c) => c.label === 'Square');
    expect(isSpent(puzzle, [], mass)).toBe(false);
    expect(isSpent(puzzle, [mass], mass)).toBe(true);
    expect(isSpent(puzzle, [square], square)).toBe(false);
  });

  it('takes 1 GB as 1,024 MB too, as the item does', () => {
    const id = 'gcse-cs-ocr-1-2-3-a-0101';
    expect(isRight(id, stepAnswer(steps[id]!, play(id, ['× 1,024'])))).toBe(true);
  });

  it('writes a fraction when the question asks for one, and a decimal when there is none', () => {
    const id = 'alevel-maths-b1-0104';
    expect(stepAnswer(steps[id]!, play(id, ['1 ÷ the number']))).toBe('1/8');
    expect(stepAnswer(steps[id]!, play(id, ['Square root']))).toBe('2.828427125');
    expect(valueText(2.5, true)).toBe('5/2');
    expect(valueText(4, true)).toBe('4');
  });

  it('squares the speed, not the running product', () => {
    const id = 'gcse-physics-1-1-1-t-kinetic-energy-find-kinetic-energy-01';
    expect(isRight(id, stepAnswer(steps[id]!, play(id, ['× 12 (mass)', 'Square', '× 0.5'])))).toBe(
      false,
    );
  });

  it('refuses a step that would run off the end, and keeps a long run short', () => {
    expect(applyStep(STEP_LIMIT, { label: '', op: 'mul', n: 10 })).toBeNull();
    expect(applyStep(1 / STEP_LIMIT, { label: '', op: 'div', n: 10 })).toBeNull();
    expect(applyStep(0, { label: '', op: 'mul', n: 2 })).toBe(0);
  });

  it('writes values plainly: grouped to read, ungrouped to mark', () => {
    expect(valueText(20000)).toBe('20,000');
    expect(valueText(0.1 + 0.2)).toBe('0.3');
    expect(valueText(1234.5678)).toBe('1,234.5678');
    const id = 'gcse-chemistry-1-1-1-0102';
    expect(stepValue(steps[id]!, play(id, ['× 10,000']))).toBe(20000);
    expect(stepAnswer(steps[id]!, play(id, ['× 10,000']))).toBe('20000');
  });
});
