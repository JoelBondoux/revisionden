/**
 * F47: what live marking sends the maths engine (`POST /check-working`, `expected`) for a worked
 * item. One definition for the API and for content checking (scripts/content/validate.mjs
 * `liveAnswerChecks`), so a model answer that passes content checking is marked right live.
 */

/** Verify methods whose answer is a list of solutions, not one expression. */
export const ENGINE_SOLUTION_METHODS: readonly string[] = [
  'solve',
  'derivative_roots',
  'intersection',
  'trig_solve',
];

/**
 * A-Level methods the engine works out from the item's own fields (services/maths: calculus.py,
 * functions.py, partial_fractions.py, coordinate.py, sequences.py, trigonometry.py, differential.py, vectors.py,
 * numerical.py).
 * Their answers are read with e as Euler's number and letters as real.
 */
export const ENGINE_COMPUTED_METHODS: readonly string[] = [
  'derivative',
  'integral',
  'compose',
  'inverse',
  'partial_fractions',
  'derivative_roots',
  'tangent',
  'implicit_derivative',
  'parametric_derivative',
  'differential_equation',
  'second_order_equation',
  'coupled_equations',
  'line',
  'circle',
  'circle_tangent',
  'intersection',
  'cartesian',
  'binomial',
  'choose',
  'sequence',
  'series_sum',
  'arithmetic',
  'geometric',
  'triangle',
  'sector',
  'trig_graph',
  'trig_solve',
  'harmonic_form',
  'small_angle',
  // S6: numerical methods (numerical.py), numeric answers only.
  'trapezium',
  'newton_raphson',
  // S6 (#890): a typed vector line or plane, checked in content only.
  'line_equation',
  'plane_equation',
];

/** Methods the engine checks in content but has no live route for (S6 #890). */
const NO_LIVE_ROUTE: readonly string[] = ['line_equation', 'plane_equation'];

export interface LiveAnswer {
  expression?: string;
  solutions?: string[];
  form?: string;
  subject?: string;
}

export interface LiveVerify {
  method?: string;
  mode?: string;
  form?: string;
  euler?: boolean;
  [field: string]: unknown;
}

export interface LiveExpected {
  expression?: string;
  solutions?: string[];
  equation?: string;
  form?: string;
  subject?: string;
  /** F48: the fraction's letter, with form partial_fractions, when it is not x. */
  variable?: string;
  mode?: string;
  euler?: true;
  real?: true;
  /** The two arbitrary constants of a general solution: a learner may name them either way round. */
  constants?: string[];
}

/** Methods whose answer is a general solution unless this field of `verify` fixes the constants. */
const GENERAL_SOLUTION_UNLESS: Readonly<Record<string, string>> = {
  second_order_equation: 'conditions',
  coupled_equations: 'initial',
};

/** The two capital letters that stand for the constants of a general solution, if it is one. */
function arbitraryConstants(expression: string, verify: LiveVerify): string[] | undefined {
  const fixedBy = GENERAL_SOLUTION_UNLESS[verify.method ?? ''];
  if (fixedBy === undefined || verify[fixedBy] !== undefined) return undefined;
  const letters = [...new Set(expression.match(/[A-Z]/g))].sort();
  return letters.length === 2 ? letters : undefined;
}

/**
 * The engine's `expected` for a worked item's answer, or null when the engine has no live check for
 * it (a complex-mode equation, a typed line or plane): the answer is then left unmarked, never
 * marked wrong (as with no engine, F12).
 */
export function liveExpectedAnswer(answer: LiveAnswer, verify: LiveVerify): LiveExpected | null {
  const method = verify.method ?? '';
  if (NO_LIVE_ROUTE.includes(method)) return null;
  const computed = ENGINE_COMPUTED_METHODS.includes(method);
  const live: Pick<LiveExpected, 'mode' | 'euler' | 'real'> = verify.mode
    ? { mode: verify.mode }
    : computed
      ? { euler: true, real: true }
      : {};
  if (answer.solutions !== undefined) {
    if (verify.mode === 'complex') {
      return {
        solutions: answer.solutions,
        mode: 'complex',
        ...(verify.form ? { form: verify.form } : {}),
      };
    }
    if (computed && ENGINE_SOLUTION_METHODS.includes(method)) {
      return { solutions: answer.solutions, euler: true, real: true };
    }
    return {
      solutions: answer.solutions,
      ...(verify.euler ? { euler: true as const } : {}),
      ...(answer.form ? { form: answer.form } : {}),
    };
  }
  if (method === 'partial_fractions' && typeof verify.expression === 'string') {
    // F48 (S6 #910): the engine marks the final line with the partial_fractions content check
    // against the question's fraction, so the unsplit fraction is not accepted.
    const variable = typeof verify.variable === 'string' ? verify.variable : undefined;
    return {
      expression: verify.expression,
      form: 'partial_fractions',
      ...(variable && variable !== 'x' ? { variable } : {}),
      ...(answer.subject ? { subject: answer.subject } : {}),
      euler: true,
      real: true,
    };
  }
  const expression = answer.expression ?? '';
  if (expression.includes('=')) {
    // An equation is compared as a relation; complex mode has no equation reader.
    if (verify.mode === 'complex') return null;
    return { equation: expression, ...(live.euler ? { euler: true as const } : {}) };
  }
  const form = answer.form ?? (method === 'expression' ? verify.form : undefined);
  const constants = arbitraryConstants(expression, verify);
  return {
    expression,
    ...live,
    ...(constants ? { constants } : {}),
    ...(form ? { form } : {}),
    ...(answer.subject ? { subject: answer.subject } : {}),
  };
}
