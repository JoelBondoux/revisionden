import { describe, expect, it } from 'vitest';
import { ENGINE_COMPUTED_METHODS, liveExpectedAnswer } from './live-expected';

/**
 * F47: live marking must send the maths engine the same reading content checking used
 * (scripts/content/validate.mjs `liveAnswerChecks`): the item's mode, e as Euler's number and real
 * letters for the A-Level methods, and an equation as an equation. Before, only the answer key was
 * sent, so a complex, matrix or roots answer was read as ordinary algebra.
 */
describe('what live marking sends the maths engine (F47)', () => {
  it('sends the mode of a complex, matrix or roots item', () => {
    expect(
      liveExpectedAnswer({ expression: '[[1], [2]]' }, { method: 'expression', mode: 'matrix' }),
    ).toEqual({ expression: '[[1], [2]]', mode: 'matrix' });
    expect(
      liveExpectedAnswer(
        { expression: '3 + 4i' },
        { method: 'expression', mode: 'complex', form: 'cartesian' },
      ),
    ).toEqual({ expression: '3 + 4i', mode: 'complex', form: 'cartesian' });
    expect(
      liveExpectedAnswer({ expression: '7' }, { method: 'expression', mode: 'roots' }),
    ).toEqual({ expression: '7', mode: 'roots' });
  });

  it('reads e as Euler’s number and letters as real for the A-Level methods', () => {
    expect(
      liveExpectedAnswer({ expression: 'e^x + c' }, { method: 'integral', function: 'e^x' }),
    ).toEqual({ expression: 'e^x + c', euler: true, real: true });
    expect(
      liveExpectedAnswer({ solutions: ['0', '2'] }, { method: 'derivative_roots', function: 'f' }),
    ).toEqual({ solutions: ['0', '2'], euler: true, real: true });
  });

  it('marks an answer that is an equation as an equation, in any form', () => {
    expect(liveExpectedAnswer({ expression: 'y = 2x + 1' }, { method: 'line' })).toEqual({
      equation: 'y = 2x + 1',
      euler: true,
    });
    expect(
      liveExpectedAnswer({ expression: 'y = 3x' }, { method: 'expression', expression: 'y' }),
    ).toEqual({ equation: 'y = 3x' });
  });

  it('keeps the form and subject an ordinary answer asks for', () => {
    expect(
      liveExpectedAnswer(
        { expression: '(x + 1)(x + 2)' },
        { method: 'expression', expression: 'x^2 + 3x + 2', form: 'factorised' },
      ),
    ).toEqual({ expression: '(x + 1)(x + 2)', form: 'factorised' });
    expect(
      liveExpectedAnswer(
        { expression: '(v - u)/a', subject: 't' },
        { method: 'expression', expression: '(v - u)/a' },
      ),
    ).toEqual({ expression: '(v - u)/a', subject: 't' });
    expect(
      liveExpectedAnswer(
        { solutions: ['2', '3'], form: 'fraction' },
        { method: 'solve', equation: 'x' },
      ),
    ).toEqual({ solutions: ['2', '3'], form: 'fraction' });
    expect(
      liveExpectedAnswer({ solutions: ['1'] }, { method: 'solve', equation: 'x', euler: true }),
    ).toEqual({ solutions: ['1'], euler: true });
    expect(
      liveExpectedAnswer(
        { solutions: ['1 + i'] },
        { method: 'solve', equation: 'z', mode: 'complex', form: 'cartesian' },
      ),
    ).toEqual({ solutions: ['1 + i'], mode: 'complex', form: 'cartesian' });
  });

  it('has no live check where the engine has none, so the answer is left unmarked', () => {
    // A complex-mode equation, and a typed line or plane (S6 #890: no route on /check-working).
    expect(
      liveExpectedAnswer({ expression: 'z = 1' }, { method: 'expression', mode: 'complex' }),
    ).toBeNull();
    expect(
      liveExpectedAnswer(
        { expression: 'r = [[1], [2], [3]] + t*[[1], [0], [0]]' },
        {
          method: 'line_equation',
          line: 'a + t*b',
        },
      ),
    ).toBeNull();
    expect(
      liveExpectedAnswer(
        { expression: '2x + 3y - z = 5' },
        { method: 'plane_equation', plane: 'p' },
      ),
    ).toBeNull();
  });

  it('lists the line and plane methods as computed by the engine', () => {
    expect(ENGINE_COMPUTED_METHODS).toContain('line_equation');
    expect(ENGINE_COMPUTED_METHODS).toContain('plane_equation');
  });

  it('lists the numerical methods as computed by the engine', () => {
    expect(ENGINE_COMPUTED_METHODS).toContain('trapezium');
    expect(ENGINE_COMPUTED_METHODS).toContain('newton_raphson');
  });
});

describe('partial fractions and equation answers live (F48, Codex on #639)', () => {
  it('asks for partial-fraction form against the question’s fraction, so the unsplit fraction is not right', () => {
    expect(
      liveExpectedAnswer(
        { expression: '2/(x - 1) + 3/(x + 2)' },
        { method: 'partial_fractions', expression: '(5x + 1)/((x - 1)(x + 2))' },
      ),
    ).toEqual({
      expression: '(5x + 1)/((x - 1)(x + 2))',
      form: 'partial_fractions',
      euler: true,
      real: true,
    });
  });

  it('sends the letter when the fraction is not in x', () => {
    expect(
      liveExpectedAnswer(
        { expression: '1/(t - 1) + 1/(t + 1)' },
        { method: 'partial_fractions', expression: '2t/((t - 1)(t + 1))', variable: 't' },
      ),
    ).toEqual({
      expression: '2t/((t - 1)(t + 1))',
      form: 'partial_fractions',
      variable: 't',
      euler: true,
      real: true,
    });
  });

  it('sends an equation-valued answer (a coordinate item) as an equation, not an expression', () => {
    expect(
      liveExpectedAnswer({ expression: 'y = 3x - 1' }, { method: 'line', through: ['(1, 2)'] }),
    ).toEqual({ equation: 'y = 3x - 1', euler: true });
  });

  it('names the two constants of a general solution, so that they can be swapped', () => {
    const second = { method: 'second_order_equation', coefficients: ['1', '5', '6'] };
    const coupled = { method: 'coupled_equations', find: 'x' };
    for (const verify of [second, coupled])
      expect(
        liveExpectedAnswer({ expression: 'A*e^(-2*x) + B*e^(-3*x)', subject: 'y' }, verify),
      ).toEqual({
        expression: 'A*e^(-2*x) + B*e^(-3*x)',
        subject: 'y',
        constants: ['A', 'B'],
        euler: true,
        real: true,
      });
  });

  it('names no constants when the solution is fixed, or for any other method', () => {
    const answer = { expression: 'A*e^x + B*e^(-x)' };
    for (const verify of [
      { method: 'second_order_equation', conditions: [] },
      { method: 'coupled_equations', initial: {} },
      { method: 'expression', expression: 'A*e^x + B*e^(-x)' },
    ])
      expect(liveExpectedAnswer(answer, verify)).not.toHaveProperty('constants');
    expect(
      liveExpectedAnswer({ expression: 'A*e^x' }, { method: 'second_order_equation' }),
    ).not.toHaveProperty('constants');
  });
});
