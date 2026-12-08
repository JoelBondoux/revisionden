// A-Level verify methods (derivative, integral, compose, inverse, partial_fractions,
// derivative_roots) and the opt-in solve and value options: the schema accepts them and the
// validator sends the right check to the maths engine (services/maths, app.content_check).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createValidators } from './schemas.mjs';
import { liveAnswerChecks, mathsChecks } from './validate.mjs';
import { citation, draft } from './test-helpers.mjs';

const validators = createValidators();
const base = (extra) => ({
  topic: 'alevel-maths-g2',
  difficulty: 2,
  marks: 1,
  source_ref: 'DfE content reference G2',
  checked_by: ['maths-engine', 'author'],
  citations: [citation()],
  verification: draft(),
  ...extra,
});
const worked = (verify, answer, extra = {}) =>
  base({ id: 'w-1', type: 'worked_maths', prompt: 'Q', verify, answer, ...extra });
const numeric = (verify, answer) =>
  base({ id: 'n-1', type: 'numeric', prompt: 'Q', verify, answer });
const schemaOk = (item) => validators.item(item);
const [check] = [(item) => mathsChecks([item])];

test('a derivative item sends the function, not a derivative written by the writer', () => {
  const item = worked(
    { method: 'derivative', function: 'x^2(2x - 3)' },
    { expression: '6x^2 - 6x', subject: 'dy/dx' },
  );
  assert.ok(schemaOk(item), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(item), [
    {
      id: 'w-1',
      kind: 'derivative',
      function: 'x^2(2x - 3)',
      answer: '6x^2 - 6x',
      subject: 'dy/dx',
    },
  ]);
});

test('a derivative can name its variable and order', () => {
  const item = worked(
    { method: 'derivative', function: 't^3', variable: 't', order: 2 },
    { expression: '6t' },
  );
  assert.ok(schemaOk(item));
  assert.deepEqual(check(item), [
    { id: 'w-1', kind: 'derivative', function: 't^3', variable: 't', order: 2, answer: '6t' },
  ]);
});

test('a numeric derivative at a point keeps its rounding and form', () => {
  const item = numeric(
    { method: 'derivative', function: 'ln(x)', at: '3' },
    { value: '0.33', decimal_places: 2 },
  );
  assert.ok(schemaOk(item), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(item), [
    {
      id: 'n-1',
      kind: 'derivative',
      function: 'ln(x)',
      at: '3',
      answer: '0.33',
      decimal_places: 2,
    },
  ]);
  const fraction = numeric(
    { method: 'derivative', function: 'x/(x + 1)', at: '1' },
    { value: '1/4', form: 'fraction' },
  );
  assert.equal(check(fraction)[0].form, 'fraction');
});

test('integrals: indefinite as an expression, definite as a number', () => {
  const indefinite = worked({ method: 'integral', function: '6x^2' }, { expression: '2x^3 + c' });
  assert.ok(schemaOk(indefinite));
  assert.deepEqual(check(indefinite), [
    { id: 'w-1', kind: 'integral', function: '6x^2', answer: '2x^3 + c' },
  ]);
  const definite = numeric(
    { method: 'integral', function: '3x^2', lower: '1', upper: '2' },
    { value: '7' },
  );
  assert.ok(schemaOk(definite));
  assert.deepEqual(check(definite), [
    { id: 'n-1', kind: 'integral', function: '3x^2', lower: '1', upper: '2', answer: '7' },
  ]);
});

test('compose and inverse send the functions as defined in the question', () => {
  const functions = { f: '2x + 3', g: 'x^2' };
  const composite = worked(
    { method: 'compose', functions, composite: 'gf' },
    { expression: '4x^2 + 12x + 9', subject: 'gf(x)' },
  );
  assert.ok(schemaOk(composite), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(composite), [
    {
      id: 'w-1',
      kind: 'compose',
      functions,
      composite: 'gf',
      answer: '4x^2 + 12x + 9',
      subject: 'gf(x)',
    },
  ]);
  const value = numeric(
    { method: 'compose', functions, composite: 'fg', at: '4' },
    { value: '35' },
  );
  assert.ok(schemaOk(value));
  assert.equal(check(value)[0].at, '4');
  const inverse = worked(
    { method: 'inverse', function: 'x^2', domain_point: '2' },
    { expression: 'sqrt(x)', subject: 'f^-1(x)' },
  );
  assert.ok(schemaOk(inverse), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(inverse), [
    {
      id: 'w-1',
      kind: 'inverse',
      function: 'x^2',
      domain_point: '2',
      answer: 'sqrt(x)',
      subject: 'f^-1(x)',
    },
  ]);
  const inverseValue = numeric({ method: 'inverse', function: '3x - 5', at: '7' }, { value: '4' });
  assert.ok(schemaOk(inverseValue));
  assert.equal(check(inverseValue)[0].kind, 'inverse');
});

test('partial fractions checks the written form', () => {
  const item = worked(
    { method: 'partial_fractions', expression: '(5x + 1)/((x - 1)(x + 2))' },
    { expression: '2/(x - 1) + 3/(x + 2)' },
  );
  assert.ok(schemaOk(item));
  assert.deepEqual(check(item), [
    {
      id: 'w-1',
      kind: 'partial_fractions',
      expression: '(5x + 1)/((x - 1)(x + 2))',
      answer: '2/(x - 1) + 3/(x + 2)',
    },
  ]);
});

test('derivative roots gives solutions, found by the engine from the function', () => {
  const item = worked(
    { method: 'derivative_roots', function: 'x^3 - 12x' },
    { solutions: ['2', '-2'] },
  );
  assert.ok(schemaOk(item), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(item), [
    { id: 'w-1', kind: 'derivative_roots', function: 'x^3 - 12x', solutions: ['2', '-2'] },
  ]);
});

test('solve can ask for real roots only and for e as Euler’s number', () => {
  const item = worked(
    { method: 'solve', equation: 'x^3 + 2 = 10', real: true, euler: true },
    { solutions: ['2'] },
  );
  assert.ok(schemaOk(item), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(item), [
    {
      id: 'w-1',
      kind: 'solve',
      equation: 'x^3 + 2 = 10',
      variable: 'x',
      solutions: ['2'],
      real: true,
      euler: true,
    },
  ]);
  // Unchanged without the options.
  const plain = worked({ method: 'solve', equation: 'x^2 = 4' }, { solutions: ['2', '-2'] });
  assert.deepEqual(Object.keys(check(plain)[0]), [
    'id',
    'kind',
    'equation',
    'variable',
    'solutions',
  ]);
});

test('a numeric expression can read e as Euler’s number', () => {
  const item = numeric({ expression: 'ln(e^3)', euler: true }, { value: '3' });
  assert.ok(schemaOk(item), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(item), [
    { id: 'n-1', kind: 'value', expression: 'ln(e^3)', answer: '3', euler: true },
  ]);
  const plain = numeric({ expression: '2 + 2' }, { value: '4' });
  assert.deepEqual(check(plain), [{ id: 'n-1', kind: 'value', expression: '2 + 2', answer: '4' }]);
});

test('model solution steps are refused where line-by-line checking does not apply', () => {
  // The lines of a differentiation are not equal to one another, so the engine cannot check them.
  const item = worked(
    { method: 'derivative', function: 'x^2' },
    { expression: '2x' },
    { steps: ['x^2', '2x'] },
  );
  assert.equal(schemaOk(item), false);
  // Solving steps are still checked for derivative roots.
  const roots = worked(
    { method: 'derivative_roots', function: 'x^3 - 12x' },
    { solutions: ['2', '-2'] },
    { steps: ['3x^2 - 12 = 0', 'x^2 = 4', 'x = 2 or x = -2'] },
  );
  assert.ok(schemaOk(roots), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(roots)[1], {
    id: 'w-1#steps',
    kind: 'working',
    lines: ['3x^2 - 12 = 0', 'x^2 = 4', 'x = 2 or x = -2'],
    expected: { solutions: ['2', '-2'], euler: true, real: true },
  });
});

test('the schema refuses a method with the wrong fields', () => {
  assert.equal(schemaOk(worked({ method: 'derivative' }, { expression: '2x' })), false);
  assert.equal(
    schemaOk(worked({ method: 'derivative', function: 'x^2', order: 0 }, { expression: '2x' })),
    false,
  );
  assert.equal(
    schemaOk(numeric({ method: 'integral', function: 'x', lower: '1' }, { value: '1' })),
    false,
  );
  assert.equal(schemaOk(numeric({ method: 'derivative', function: 'x^2' }, { value: '4' })), false);
  assert.equal(
    schemaOk(worked({ method: 'compose', functions: {}, composite: 'fg' }, { expression: 'x' })),
    false,
  );
  assert.equal(schemaOk(worked({ method: 'made_up', function: 'x' }, { expression: 'x' })), false);
});

test('a fact can be proved by an A-Level engine check', () => {
  const item = worked(
    { method: 'derivative', function: '4e^(3x)' },
    { expression: '12e^(3x)' },
    {
      facts: [
        {
          statement: 'e^(kx) differentiates to k e^(kx).',
          ask: 'What is the derivative of e^(kx) with respect to x?',
          engine: { kind: 'derivative', function: 'e^(k x)', answer: 'k e^(k x)' },
        },
      ],
    },
  );
  assert.ok(schemaOk(item), JSON.stringify(validators.item.errors));
  const madeUp = structuredClone(item);
  madeUp.facts[0].engine.kind = 'made_up';
  assert.equal(schemaOk(madeUp), false);
});

test('tangent, implicit and parametric items send the curve as the question gives it', () => {
  const line = worked(
    { method: 'tangent', function: 'x^2 + 3x', at: '1' },
    { expression: '5x - 1', subject: 'y' },
  );
  assert.ok(schemaOk(line), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(line), [
    { id: 'w-1', kind: 'tangent', function: 'x^2 + 3x', at: '1', answer: '5x - 1', subject: 'y' },
  ]);
  const normal = worked(
    { method: 'tangent', function: 'x^2', at: '2', normal: true },
    { expression: '-x/4 + 9/2', subject: 'y' },
  );
  assert.ok(schemaOk(normal));
  assert.equal(check(normal)[0].normal, true);

  const implicit = numeric(
    { method: 'implicit_derivative', equation: 'x^2 + y^2 = 25', point: ['3', '4'] },
    { value: '-3/4', form: 'fraction' },
  );
  assert.ok(schemaOk(implicit), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(implicit), [
    {
      id: 'n-1',
      kind: 'implicit_derivative',
      equation: 'x^2 + y^2 = 25',
      point: ['3', '4'],
      answer: '-3/4',
      form: 'fraction',
    },
  ]);
  const implicitExpression = worked(
    { method: 'implicit_derivative', equation: 'x^2 + y^2 = 25' },
    { expression: '-x/y', subject: 'dy/dx' },
  );
  assert.ok(schemaOk(implicitExpression), JSON.stringify(validators.item.errors));

  const parametric = numeric(
    { method: 'parametric_derivative', x: 't^2', y: '2t', at: '4' },
    { value: '1/4', form: 'fraction' },
  );
  assert.ok(schemaOk(parametric), JSON.stringify(validators.item.errors));
  assert.equal(check(parametric)[0].kind, 'parametric_derivative');
  const parametricExpression = worked(
    { method: 'parametric_derivative', x: 't^2', y: '2t' },
    { expression: '1/t', subject: 'dy/dx' },
  );
  assert.ok(schemaOk(parametricExpression));

  // Wrong shapes are refused.
  assert.equal(
    schemaOk(
      numeric(
        { method: 'implicit_derivative', equation: 'x^2 + y^2 = 25', point: ['3'] },
        { value: '1' },
      ),
    ),
    false,
  );
  assert.equal(
    schemaOk(worked({ method: 'tangent', function: 'x^2' }, { expression: 'x' })),
    false,
  );
  assert.equal(
    schemaOk(numeric({ method: 'parametric_derivative', x: 't', y: 't' }, { value: '1' })),
    false,
  );
  assert.equal(schemaOk({ ...line, steps: ['x', 'x'] }), false);
});

test('a differential equation item sends the equation and the point', () => {
  const particular = worked(
    { method: 'differential_equation', rhs: '2y', through: ['0', '3'] },
    { expression: '3e^(2x)', subject: 'y' },
  );
  assert.ok(schemaOk(particular), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(particular), [
    {
      id: 'w-1',
      kind: 'differential_equation',
      rhs: '2y',
      through: ['0', '3'],
      answer: '3e^(2x)',
      subject: 'y',
    },
  ]);
  const general = worked(
    { method: 'differential_equation', rhs: '-2(T - 20)', variable: 't', dependent: 'T' },
    { expression: '20 + A e^(-2t)', subject: 'T' },
  );
  assert.ok(schemaOk(general), JSON.stringify(validators.item.errors));
  assert.equal(schemaOk(worked({ method: 'differential_equation' }, { expression: 'x' })), false);
  assert.equal(
    schemaOk(
      worked({ method: 'differential_equation', rhs: '2y', through: ['0'] }, { expression: 'x' }),
    ),
    false,
  );
  assert.equal(schemaOk({ ...particular, steps: ['x', 'x'] }), false);
});

test('derivative roots can declare the interval the roots must lie in', () => {
  const item = worked(
    { method: 'derivative_roots', function: 'sin(x)', interval: ['0', '2pi'] },
    { solutions: ['pi/2', '3pi/2'] },
  );
  assert.ok(schemaOk(item), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(item), [
    {
      id: 'w-1',
      kind: 'derivative_roots',
      function: 'sin(x)',
      interval: ['0', '2pi'],
      solutions: ['pi/2', '3pi/2'],
    },
  ]);
  const oneEnd = worked(
    { method: 'derivative_roots', function: 'sin(x)', interval: ['0'] },
    { solutions: ['pi/2'] },
  );
  assert.equal(schemaOk(oneEnd), false);
});

test('an inverse can declare the domain the function is one to one on', () => {
  const value = numeric(
    { method: 'inverse', function: 'sin(x)', at: '1/2', domain: ['-pi/2', 'pi/2'] },
    { value: 'pi/6' },
  );
  assert.ok(schemaOk(value), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(value)[0].domain, ['-pi/2', 'pi/2']);
  const expression = worked(
    { method: 'inverse', function: 'x^2', domain: ['0', '5'] },
    { expression: 'sqrt(x)', subject: 'f^-1(x)' },
  );
  assert.ok(schemaOk(expression), JSON.stringify(validators.item.errors));
  assert.equal(
    schemaOk(
      numeric({ method: 'inverse', function: 'x^2', at: '4', domain: ['0'] }, { value: '2' }),
    ),
    false,
  );
});

// Codex review of the train with #493: content checking and live marking must agree.
test('the answer form is sent with every computed method, and the model answer is put through live marking', () => {
  const item = worked(
    { method: 'derivative', function: '0.1x' },
    { expression: '1/10', form: 'fraction', subject: 'dy/dx' },
  );
  assert.ok(schemaOk(item), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(item), [
    {
      id: 'w-1',
      kind: 'derivative',
      function: '0.1x',
      answer: '1/10',
      subject: 'dy/dx',
      form: 'fraction',
    },
  ]);
  assert.deepEqual(liveAnswerChecks([item]), [
    {
      id: 'w-1#live',
      kind: 'working',
      lines: ['1/10'],
      // How content checking read the item, and the same options sent to live marking.
      live: { euler: true, real: true },
      expected: {
        expression: '1/10',
        form: 'fraction',
        subject: 'dy/dx',
        euler: true,
        real: true,
      },
    },
  ]);
  const roots = worked(
    { method: 'derivative_roots', function: 'x^2 - 0.3x' },
    { solutions: ['3/20'], form: 'fraction' },
  );
  assert.equal(check(roots)[0].form, 'fraction');
  // Every worked item with an expression answer gets the live check, whatever its method.
  const plain = worked(
    { method: 'expression', expression: '2(x + 1)', form: 'expanded' },
    { expression: '2x + 2' },
  );
  const [live] = liveAnswerChecks([plain]);
  assert.deepEqual(live.expected, { expression: '2x + 2', form: 'expanded' });
  // A GCSE item is read the plain way: no options are sent.
  assert.deepEqual(live.live, {});
  // An answer that is itself an equation is put through live marking as an equation.
  const line = worked(
    { method: 'tangent', function: 'x^2', at: '1' },
    { expression: 'y = 2x - 1' },
  );
  assert.deepEqual(liveAnswerChecks([line]), [
    {
      id: 'w-1#live',
      kind: 'working',
      lines: ['y = 2x - 1'],
      live: { euler: true, real: true },
      expected: { equation: 'y = 2x - 1', euler: true },
    },
  ]);
});

test('an indefinite integral can state the domain it is meant on, open at either end', () => {
  const item = worked(
    { method: 'integral', function: '1/x', domain: ['0', null] },
    { expression: 'ln(x) + c' },
  );
  assert.equal(schemaOk(item), true);
  assert.deepEqual(check(item), [
    { id: 'w-1', kind: 'integral', function: '1/x', domain: ['0', null], answer: 'ln(x) + c' },
  ]);
  assert.equal(
    schemaOk(
      worked({ method: 'integral', function: '1/x', domain: ['0'] }, { expression: 'ln(x) + c' }),
    ),
    false,
  );
});

test('a worked item in complex mode gets the live check in complex mode, with its form', () => {
  // Working reads complex mode (S7), so the model answer typed as one line must pass the check a
  // learner's answer gets: the same mode and the same form, never the ordinary reader.
  const complex = worked(
    { method: 'expression', expression: 'conj(3 + 4i)', mode: 'complex', form: 'cartesian' },
    { expression: '3 - 4i' },
  );
  assert.ok(schemaOk(complex), JSON.stringify(validators.item.errors));
  assert.deepEqual(liveAnswerChecks([complex]), [
    {
      id: `${complex.id}#live`,
      kind: 'working',
      lines: ['3 - 4i'],
      live: { mode: 'complex' },
      expected: { expression: '3 - 4i', form: 'cartesian', mode: 'complex' },
    },
  ]);
  const plain = worked(
    { method: 'expression', expression: 'conj(3 + 4i)', mode: 'complex' },
    { expression: '3 - 4i' },
  );
  assert.deepEqual(liveAnswerChecks([plain])[0].expected, {
    expression: '3 - 4i',
    mode: 'complex',
  });
});

test('model-solution steps are read the way the answer was: e as Euler’s number where the item says so', () => {
  const solve = {
    ...worked({ method: 'solve', equation: 'x = ln(e)', euler: true }, { solutions: ['1'] }),
    steps: ['x = ln(e)', 'x = 1'],
  };
  assert.ok(schemaOk(solve), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(solve)[1], {
    id: 'w-1#steps',
    kind: 'working',
    lines: ['x = ln(e)', 'x = 1'],
    expected: { solutions: ['1'], euler: true },
  });
  // Stationary points are an A-Level method: its steps are read with e and real letters.
  const roots = {
    ...worked({ method: 'derivative_roots', function: 'e^x - x' }, { solutions: ['0'] }),
    steps: ['e^x - 1 = 0', 'x = 0'],
  };
  assert.deepEqual(check(roots)[1].expected, { solutions: ['0'], euler: true, real: true });
  // Without the option nothing is added.
  const plain = {
    ...worked({ method: 'solve', equation: '2x = 4' }, { solutions: ['2'] }),
    steps: ['2x = 4', 'x = 2'],
  };
  assert.deepEqual(check(plain)[1].expected, { solutions: ['2'] });
});
