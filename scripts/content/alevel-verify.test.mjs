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

test('a second order equation item sends its coefficients and conditions', () => {
  const particular = worked(
    {
      method: 'second_order_equation',
      coefficients: ['1', '-3', '2'],
      conditions: [
        { at: '0', value: '1' },
        { at: '0', gradient: '0' },
      ],
    },
    { expression: '2e^x - e^(2x)', subject: 'y' },
  );
  assert.ok(schemaOk(particular), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(particular), [
    {
      id: 'w-1',
      kind: 'second_order_equation',
      coefficients: ['1', '-3', '2'],
      conditions: [
        { at: '0', value: '1' },
        { at: '0', gradient: '0' },
      ],
      answer: '2e^x - e^(2x)',
      subject: 'y',
    },
  ]);
  const general = worked(
    {
      method: 'second_order_equation',
      coefficients: ['1', '0', '4'],
      rhs: '8',
      variable: 't',
      dependent: 'x',
    },
    { expression: 'A cos(2t) + B sin(2t) + 2', subject: 'x' },
  );
  assert.ok(schemaOk(general), JSON.stringify(validators.item.errors));
  const bad = (verify) => schemaOk(worked(verify, { expression: 'x' }));
  assert.equal(bad({ method: 'second_order_equation' }), false);
  assert.equal(bad({ method: 'second_order_equation', coefficients: ['1', '2'] }), false);
  assert.equal(
    bad({
      method: 'second_order_equation',
      coefficients: ['1', '0', '4'],
      conditions: [{ at: '0', value: '1' }],
    }),
    false,
  );
  assert.equal(
    bad({
      method: 'second_order_equation',
      coefficients: ['1', '0', '4'],
      conditions: [{ at: '0', value: '1', gradient: '1' }, { at: '0' }],
    }),
    false,
  );
  assert.equal(schemaOk({ ...particular, steps: ['x', 'x'] }), false);
});

test('a coupled equations item sends the pair, which one is found and the start', () => {
  const particular = worked(
    {
      method: 'coupled_equations',
      matrix: [
        ['1', '2'],
        ['3', '2'],
      ],
      find: 'x',
      initial: { at: '0', values: ['2', '1'] },
    },
    { expression: '6e^(4t)/5 + 4e^(-t)/5', subject: 'x' },
  );
  assert.ok(schemaOk(particular), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(particular), [
    {
      id: 'w-1',
      kind: 'coupled_equations',
      matrix: [
        ['1', '2'],
        ['3', '2'],
      ],
      find: 'x',
      initial: { at: '0', values: ['2', '1'] },
      answer: '6e^(4t)/5 + 4e^(-t)/5',
      subject: 'x',
    },
  ]);
  const general = worked(
    {
      method: 'coupled_equations',
      matrix: [
        ['0', '-1'],
        ['1', '0'],
      ],
      forcing: ['t', '0'],
      variable: 't',
      dependents: ['p', 'q'],
      find: 'q',
    },
    { expression: 'A sin(t) - B cos(t) + t', subject: 'q' },
  );
  assert.ok(schemaOk(general), JSON.stringify(validators.item.errors));
  const bad = (verify) => schemaOk(worked(verify, { expression: 'x' }));
  const matrix = [
    ['1', '2'],
    ['3', '2'],
  ];
  assert.equal(bad({ method: 'coupled_equations', matrix }), false);
  assert.equal(bad({ method: 'coupled_equations', find: 'x' }), false);
  assert.equal(bad({ method: 'coupled_equations', matrix: [['1', '2']], find: 'x' }), false);
  assert.equal(
    bad({ method: 'coupled_equations', matrix, find: 'x', initial: { at: '0', values: ['1'] } }),
    false,
  );
  assert.equal(schemaOk({ ...particular, steps: ['x', 'x'] }), false);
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

// Coordinate geometry (services/maths/app/coordinate.py): the engine builds the line, circle,
// tangent or Cartesian curve from the question.
test('a line item sends how the line is given, never the line itself', () => {
  const item = worked(
    { method: 'line', through: ['2', '5'], perpendicular_to: 'y = 2x - 7', layout: 'explicit' },
    { expression: 'y = -x/2 + 6' },
  );
  assert.ok(schemaOk(item), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(item), [
    {
      id: 'w-1',
      kind: 'line',
      through: ['2', '5'],
      perpendicular_to: 'y = 2x - 7',
      layout: 'explicit',
      answer: 'y = -x/2 + 6',
    },
  ]);
  for (const verify of [
    { method: 'line', through: ['1', '3'], gradient: '2' },
    { method: 'line', through: ['1', '3'], second_point: ['2', '5'] },
    { method: 'line', through: ['1', '3'], parallel_to: '3x + 4y = 12', layout: 'integer' },
    {
      method: 'line',
      bisects: [
        ['1', '2'],
        ['5', '4'],
      ],
    },
  ]) {
    assert.ok(schemaOk(worked(verify, { expression: 'y = 2x + 1' })), JSON.stringify(verify));
  }
  const gradient = numeric(
    { method: 'line', equation: '3x + 4y = 12', find: 'gradient' },
    { value: '-3/4', form: 'fraction' },
  );
  assert.ok(schemaOk(gradient), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(gradient), [
    {
      id: 'n-1',
      kind: 'line',
      equation: '3x + 4y = 12',
      find: 'gradient',
      answer: '-3/4',
      form: 'fraction',
    },
  ]);
  // A worked line gives an equation and a numeric line names the number it wants.
  const wrong = [
    worked({ method: 'line', equation: 'y = x', find: 'gradient' }, { expression: '1' }),
    numeric({ method: 'line', equation: 'y = x' }, { value: '1' }),
    numeric({ method: 'line', equation: 'y = x', find: 'slope' }, { value: '1' }),
    worked({ method: 'line', through: ['1'], gradient: '2' }, { expression: 'y = 2x' }),
    worked({ method: 'line', through: ['1', '3'], slope: '2' }, { expression: 'y = 2x' }),
    worked(
      { method: 'line', through: ['1', '3'], gradient: '2', layout: 'neat' },
      { expression: 'y = 2x' },
    ),
  ];
  for (const item of wrong) assert.equal(schemaOk(item), false, JSON.stringify(item.verify));
});

test('a circle item sends the centre and radius, or the equation to complete the square on', () => {
  const equation = worked(
    {
      method: 'circle',
      diameter: [
        ['0', '0'],
        ['6', '8'],
      ],
    },
    { expression: '(x - 3)^2 + (y - 4)^2 = 25' },
  );
  assert.ok(schemaOk(equation), JSON.stringify(validators.item.errors));
  assert.equal(check(equation)[0].kind, 'circle');
  for (const verify of [
    { method: 'circle', centre: ['2', '-3'], radius: '5' },
    { method: 'circle', centre: ['1', '1'], through: ['4', '5'] },
    {
      method: 'circle',
      points: [
        ['0', '0'],
        ['6', '0'],
        ['0', '8'],
      ],
    },
  ]) {
    assert.ok(schemaOk(worked(verify, { expression: 'x^2 + y^2 = 1' })), JSON.stringify(verify));
  }
  const radius = numeric(
    { method: 'circle', equation: 'x^2 + y^2 - 4x + 6y - 12 = 0', find: 'radius' },
    { value: '5' },
  );
  assert.ok(schemaOk(radius), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(radius), [
    {
      id: 'n-1',
      kind: 'circle',
      equation: 'x^2 + y^2 - 4x + 6y - 12 = 0',
      find: 'radius',
      answer: '5',
    },
  ]);
  assert.equal(
    schemaOk(
      numeric({ method: 'circle', equation: 'x^2 + y^2 = 1', find: 'area' }, { value: '1' }),
    ),
    false,
  );
  assert.equal(
    schemaOk(
      worked(
        {
          method: 'circle',
          points: [
            ['0', '0'],
            ['6', '0'],
          ],
        },
        { expression: 'x' },
      ),
    ),
    false,
  );
});

test('a tangent to a circle sends the circle and the point', () => {
  const tangent = worked(
    { method: 'circle_tangent', centre: ['0', '0'], radius: '5', at: ['3', '4'] },
    { expression: '3x + 4y = 25' },
  );
  assert.ok(schemaOk(tangent), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(tangent), [
    {
      id: 'w-1',
      kind: 'circle_tangent',
      centre: ['0', '0'],
      radius: '5',
      at: ['3', '4'],
      answer: '3x + 4y = 25',
    },
  ]);
  const gradient = numeric(
    { method: 'circle_tangent', equation: 'x^2 + y^2 = 25', at: ['3', '4'], find: 'gradient' },
    { value: '-0.75' },
  );
  assert.ok(schemaOk(gradient), JSON.stringify(validators.item.errors));
  assert.equal(
    schemaOk(
      worked(
        { method: 'circle_tangent', centre: ['0', '0'], radius: '5' },
        { expression: 'x = 5' },
      ),
    ),
    false,
  );
});

test('an intersection item sends both curves and its answer is the list of coordinates', () => {
  const item = worked(
    { method: 'intersection', equations: ['y = x + 1', 'x^2 + y^2 = 25'], find: 'x' },
    { solutions: ['3', '-4'] },
  );
  assert.ok(schemaOk(item), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(item), [
    {
      id: 'w-1',
      kind: 'intersection',
      equations: ['y = x + 1', 'x^2 + y^2 = 25'],
      find: 'x',
      solutions: ['3', '-4'],
    },
  ]);
  assert.equal(
    schemaOk(
      worked({ method: 'intersection', equations: ['y = x'], find: 'x' }, { solutions: ['1'] }),
    ),
    false,
  );
  assert.equal(
    schemaOk(
      worked({ method: 'intersection', equations: ['y = x', 'y = 1'] }, { solutions: ['1'] }),
    ),
    false,
  );
});

test('a Cartesian equation item sends the parametric equations and any restriction', () => {
  const item = worked(
    { method: 'cartesian', x: 't^2', y: 't^4', x_range: [['0', null]] },
    { expression: 'y = x^2' },
  );
  assert.ok(schemaOk(item), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(item), [
    {
      id: 'w-1',
      kind: 'cartesian',
      x: 't^2',
      y: 't^4',
      x_range: [['0', null]],
      answer: 'y = x^2',
    },
  ]);
  const ranged = worked(
    {
      method: 'cartesian',
      x: '2p',
      y: 'p^2',
      parameter: 'p',
      parameter_range: ['0', '3'],
      y_range: [['0', '9']],
    },
    { expression: 'x^2 = 4y' },
  );
  assert.ok(schemaOk(ranged), JSON.stringify(validators.item.errors));
  assert.equal(
    schemaOk(
      worked(
        { method: 'cartesian', x: 't', y: 't', x_range: ['0', null] },
        { expression: 'y = x' },
      ),
    ),
    false,
  );
  assert.equal(schemaOk(worked({ method: 'cartesian', x: 't' }, { expression: 'y = x' })), false);
});

test('coordinate geometry items take no line-by-line steps', () => {
  for (const [verify, answer] of [
    [{ method: 'line', through: ['1', '3'], gradient: '2' }, { expression: 'y = 2x + 1' }],
    [{ method: 'circle', centre: ['0', '0'], radius: '1' }, { expression: 'x^2 + y^2 = 1' }],
    [{ method: 'cartesian', x: 't', y: 't^2' }, { expression: 'y = x^2' }],
    [{ method: 'intersection', equations: ['y = x', 'y = 1'], find: 'x' }, { solutions: ['1'] }],
  ]) {
    assert.ok(schemaOk(worked(verify, answer)), JSON.stringify(validators.item.errors));
    assert.equal(schemaOk(worked(verify, answer, { steps: ['x', 'x'] })), false);
  }
});

test('a fact can be proved by a coordinate geometry check', () => {
  const item = worked(
    { method: 'line', through: ['1', '3'], gradient: '2' },
    { expression: 'y = 2x + 1' },
    {
      facts: [
        {
          statement: 'A line at right angles to a line of gradient 2 has gradient -1/2.',
          ask: 'What is the gradient of a line at right angles to a line of gradient 2?',
          engine: {
            kind: 'line',
            through: ['0', '0'],
            perpendicular_to: 'y = 2x',
            find: 'gradient',
            answer: '-1/2',
          },
        },
      ],
    },
  );
  assert.ok(schemaOk(item), JSON.stringify(validators.item.errors));
});

// Sequences and series (services/maths/app/sequences.py): the engine expands, adds up and steps
// through the sequence itself.
test('a binomial item sends the expression to expand, never the expansion', () => {
  const expansion = worked(
    { method: 'binomial', expression: '(1 + 2x)^8', terms: 3 },
    { expression: '1 + 16x + 112x^2' },
  );
  assert.ok(schemaOk(expansion), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(expansion), [
    {
      id: 'w-1',
      kind: 'binomial',
      expression: '(1 + 2x)^8',
      terms: 3,
      answer: '1 + 16x + 112x^2',
    },
  ]);
  const coefficient = numeric(
    { method: 'binomial', expression: '(2 + 3x)^5', find: 'coefficient', power: 2 },
    { value: '720' },
  );
  assert.ok(schemaOk(coefficient), JSON.stringify(validators.item.errors));
  assert.equal(check(coefficient)[0].kind, 'binomial');
  const approximation = numeric(
    {
      method: 'binomial',
      expression: '(1 + 2x)^(1/2)',
      find: 'approximation',
      terms: 3,
      at: '0.01',
    },
    { value: '1.010', decimal_places: 3 },
  );
  assert.ok(schemaOk(approximation), JSON.stringify(validators.item.errors));
  assert.ok(
    schemaOk(
      numeric(
        { method: 'binomial', expression: '(4 - 3x)^(-1)', find: 'valid_below' },
        { value: '4/3' },
      ),
    ),
  );
  // A numeric binomial names what it wants; a worked one is the expansion.
  assert.equal(
    schemaOk(numeric({ method: 'binomial', expression: '(1 + x)^3' }, { value: '1' })),
    false,
  );
  assert.equal(
    schemaOk(
      worked(
        { method: 'binomial', expression: '(1 + x)^3', find: 'coefficient', power: 1 },
        { expression: '3' },
      ),
    ),
    false,
  );
  assert.equal(
    schemaOk(
      numeric({ method: 'binomial', expression: '(1 + x)^3', find: 'middle' }, { value: '1' }),
    ),
    false,
  );
  assert.ok(schemaOk(numeric({ method: 'choose', n: 7, r: 3 }, { value: '35' })));
  assert.ok(schemaOk(numeric({ method: 'choose', n: 5 }, { value: '120' })));
  assert.equal(schemaOk(numeric({ method: 'choose', n: '7', r: 3 }, { value: '35' })), false);
});

test('sequence and series items send the rule, the limits and what to find', () => {
  const cases = [
    [{ method: 'sequence', nth_term: '3n + 2', find: 'term', n: 10 }, '32'],
    [{ method: 'sequence', first: '2', next: '3x - 1', find: 'term', n: 4 }, '41'],
    [{ method: 'sequence', first: '2', next: '1/(1 - x)', find: 'period' }, '3'],
    [{ method: 'series_sum', term: '2r + 1', lower: 1, upper: 10 }, '120'],
    [{ method: 'series_sum', term: '(1/2)^k', index: 'k', lower: 1, upper: 'infinity' }, '1'],
    [{ method: 'arithmetic', first: '5', difference: '3', find: 'sum', n: 20 }, '670'],
    [{ method: 'arithmetic', terms: { 3: '11', 7: '27' }, find: 'difference' }, '4'],
    [
      { method: 'arithmetic', first: '5', difference: '3', find: 'number_of_terms', last: '62' },
      '20',
    ],
    [{ method: 'arithmetic', first: '5', difference: '3', find: 'least_n', sum_above: '100' }, '8'],
    [{ method: 'geometric', first: '8', ratio: '1/2', find: 'sum_to_infinity' }, '16'],
    [
      { method: 'geometric', terms: { 1: '3', 3: '12' }, ratio_sign: 'negative', find: 'ratio' },
      '-2',
    ],
    [{ method: 'geometric', first: '3', ratio: '2', find: 'least_n', term_above: '1000' }, '10'],
  ];
  for (const [verify, value] of cases) {
    const item = numeric(verify, { value });
    assert.ok(
      schemaOk(item),
      `${JSON.stringify(verify)} ${JSON.stringify(validators.item.errors)}`,
    );
    const { method, ...fields } = verify;
    assert.deepEqual(check(item), [{ id: 'n-1', kind: method, ...fields, answer: value }]);
  }
  const wrong = [
    { method: 'sequence', nth_term: '3n', find: 'term', n: 2.5 },
    { method: 'sequence', nth_term: '3n', find: 'sum', n: 2 },
    { method: 'sequence', nth_term: '3n', behaviour: 'increasing' },
    { method: 'series_sum', term: 'r', lower: 1 },
    { method: 'series_sum', term: 'r', lower: 1, upper: 'lots' },
    { method: 'arithmetic', first: '5', difference: '3' },
    { method: 'arithmetic', first: '5', difference: '3', find: 'sum_to_infinity' },
    { method: 'geometric', first: '5', ratio: '3', find: 'difference' },
    { method: 'geometric', terms: { 1: '3', 3: '12' }, ratio_sign: 'up', find: 'ratio' },
  ];
  for (const verify of wrong) {
    assert.equal(schemaOk(numeric(verify, { value: '1' })), false, JSON.stringify(verify));
  }
});

test('an nth-term formula is a worked answer, and these methods take no steps', () => {
  const formulas = [
    [{ method: 'arithmetic', first: '5', difference: '3', find: 'nth_term' }, '3n + 2'],
    [{ method: 'arithmetic', first: '5', difference: '3', find: 'sum_formula' }, 'n(3n + 7)/2'],
    [{ method: 'geometric', first: '3', ratio: '2', find: 'nth_term' }, '3*2^(n - 1)'],
    [{ method: 'binomial', expression: '(2 + 3x)^3' }, '8 + 36x + 54x^2 + 27x^3'],
  ];
  for (const [verify, expression] of formulas) {
    const item = worked(verify, { expression });
    assert.ok(
      schemaOk(item),
      `${JSON.stringify(verify)} ${JSON.stringify(validators.item.errors)}`,
    );
    assert.equal(check(item)[0].answer, expression);
    assert.equal(schemaOk(worked(verify, { expression }, { steps: ['x', 'x'] })), false);
  }
  assert.equal(
    schemaOk(
      worked(
        { method: 'arithmetic', first: '5', difference: '3', find: 'sum', n: 3 },
        { expression: '24' },
      ),
    ),
    false,
  );
});

test('a fact can be proved by a sequence check, including how a sequence behaves', () => {
  const item = numeric(
    { method: 'sequence', nth_term: '3n + 2', find: 'term', n: 10 },
    { value: '32' },
  );
  item.facts = [
    {
      statement: 'The sequence with nth term 3n + 2 is increasing.',
      ask: 'Is the sequence with nth term 3n + 2 increasing, decreasing or neither?',
      engine: { kind: 'sequence', nth_term: '3n + 2', behaviour: 'increasing' },
    },
  ];
  assert.ok(schemaOk(item), JSON.stringify(validators.item.errors));
});

// Trigonometry, part A (services/maths/app/trigonometry.py): triangles, sectors and graphs.
test('triangle, sector and graph items send what the question gives and what to find', () => {
  const cases = [
    [{ method: 'triangle', a: '5', b: '7', C: '60', unit: 'degrees', find: 'c' }, 'sqrt(39)'],
    [{ method: 'triangle', a: '3', b: '4', c: '5', find: 'area' }, '6'],
    [
      { method: 'triangle', a: '7', b: '10', A: '30', unit: 'degrees', case: 'obtuse', find: 'B' },
      '134.4',
    ],
    [{ method: 'sector', radius: '6', angle: 'pi/3', unit: 'radians', find: 'arc_length' }, '2pi'],
    [{ method: 'sector', radius: '5', arc_length: '6', unit: 'radians', find: 'angle' }, '1.2'],
    [{ method: 'trig_graph', function: '3 + 2sin(4x)', unit: 'degrees', find: 'period' }, '90'],
  ];
  for (const [verify, value] of cases) {
    const item = numeric(verify, { value });
    assert.ok(
      schemaOk(item),
      `${JSON.stringify(verify)} ${JSON.stringify(validators.item.errors)}`,
    );
    const { method, ...fields } = verify;
    assert.deepEqual(check(item), [{ id: 'n-1', kind: method, ...fields, answer: value }]);
  }
  const rounded = numeric(
    { method: 'triangle', a: '5', b: '7', C: '60', unit: 'degrees', find: 'A' },
    { value: '43.9', decimal_places: 1 },
  );
  assert.ok(schemaOk(rounded), JSON.stringify(validators.item.errors));
  assert.equal(check(rounded)[0].decimal_places, 1);
  const wrong = [
    { method: 'triangle', a: '5', b: '7', C: '60', unit: 'degrees' },
    { method: 'triangle', a: '5', b: '7', C: '60', unit: 'turns', find: 'c' },
    { method: 'triangle', a: '5', b: '7', C: '60', unit: 'degrees', find: 'd' },
    { method: 'triangle', a: '5', b: '7', C: '60', unit: 'degrees', case: 'wide', find: 'c' },
    { method: 'sector', radius: '6', angle: 'pi/3', find: 'area' },
    { method: 'sector', radius: '6', angle: 'pi/3', unit: 'radians', find: 'volume' },
    { method: 'trig_graph', function: 'sin(x)', unit: 'degrees', find: 'wavelength' },
    { method: 'trig_graph', function: 'sin(x)', find: 'period' },
  ];
  for (const verify of wrong) {
    assert.equal(schemaOk(numeric(verify, { value: '1' })), false, JSON.stringify(verify));
  }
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

// Trigonometry, part B (services/maths/app/trigonometry.py): equations, R cos(x - alpha), small angles.
test('trig equation, harmonic form and small-angle items send the question as written', () => {
  const solve = worked(
    {
      method: 'trig_solve',
      equation: 'sin(x) = 1/3',
      interval: ['0', '360'],
      unit: 'degrees',
      decimal_places: 1,
    },
    { solutions: ['19.5', '160.5'] },
  );
  assert.ok(schemaOk(solve), JSON.stringify(validators.item.errors));
  assert.deepEqual(check(solve), [
    {
      id: 'w-1',
      kind: 'trig_solve',
      equation: 'sin(x) = 1/3',
      interval: ['0', '360'],
      unit: 'degrees',
      decimal_places: 1,
      solutions: ['19.5', '160.5'],
    },
  ]);
  assert.ok(
    schemaOk(
      worked(
        {
          method: 'trig_solve',
          equation: 'sin(x) = 0',
          interval: ['0', '2pi'],
          unit: 'radians',
          ends: 'open',
        },
        { solutions: ['pi'] },
      ),
    ),
  );
  const harmonic = numeric(
    {
      method: 'harmonic_form',
      expression: '3cos(x) + 4sin(x)',
      target: 'cos_minus',
      unit: 'degrees',
      find: 'alpha',
    },
    { value: '53.13', decimal_places: 2 },
  );
  assert.ok(schemaOk(harmonic), JSON.stringify(validators.item.errors));
  assert.equal(check(harmonic)[0].kind, 'harmonic_form');
  const limit = numeric(
    { method: 'small_angle', expression: '(1 - cos(4x))/(x sin(3x))' },
    { value: '8/3' },
  );
  assert.ok(schemaOk(limit), JSON.stringify(validators.item.errors));
  const approximation = worked(
    { method: 'small_angle', expression: 'cos(2x)' },
    { expression: '1 - 2x^2' },
  );
  assert.ok(schemaOk(approximation), JSON.stringify(validators.item.errors));
  assert.equal(check(approximation)[0].answer, '1 - 2x^2');
  const wrong = [
    worked(
      { method: 'trig_solve', equation: 'sin(x) = 0', interval: ['0', '360'] },
      { solutions: ['0'] },
    ),
    worked(
      { method: 'trig_solve', equation: 'sin(x) = 0', interval: ['0'], unit: 'degrees' },
      { solutions: ['0'] },
    ),
    worked(
      {
        method: 'trig_solve',
        equation: 'sin(x) = 0',
        interval: ['0', '360'],
        unit: 'degrees',
        ends: 'ajar',
      },
      { solutions: ['0'] },
    ),
    worked(
      { method: 'trig_solve', equation: 'sin(x) = 0', interval: ['0', '360'], unit: 'degrees' },
      { solutions: ['0'] },
      { steps: ['x', 'x'] },
    ),
    numeric(
      {
        method: 'harmonic_form',
        expression: '3cos(x) + 4sin(x)',
        target: 'tan_plus',
        unit: 'degrees',
        find: 'R',
      },
      { value: '5' },
    ),
    numeric(
      {
        method: 'harmonic_form',
        expression: '3cos(x) + 4sin(x)',
        target: 'cos_minus',
        unit: 'degrees',
      },
      { value: '5' },
    ),
    numeric({ method: 'small_angle' }, { value: '1' }),
  ];
  for (const item of wrong) assert.equal(schemaOk(item), false, JSON.stringify(item.verify));
});

// Numerical methods (services/maths/app/numerical.py): the trapezium rule and Newton-Raphson.
test('trapezium and Newton-Raphson items send what the question gives', () => {
  const cases = [
    [{ method: 'trapezium', function: 'x^2', lower: '0', upper: '2', strips: 4 }, '2.75'],
    [
      { method: 'trapezium', function: 'e^t', lower: '0', upper: '1', strips: 2, variable: 't' },
      '1',
    ],
    [{ method: 'trapezium', ordinates: ['2', '3.5', '4.1', '3.2'], width: '0.5' }, '5.1'],
    [{ method: 'newton_raphson', function: 'x^3 - 2x - 5', start: '2' }, '2.1'],
    [
      { method: 'newton_raphson', function: 't^2 - 2', start: '1', steps: 2, variable: 't' },
      '17/12',
    ],
  ];
  for (const [verify, value] of cases) {
    const item = numeric(verify, { value });
    assert.ok(
      schemaOk(item),
      `${JSON.stringify(verify)} ${JSON.stringify(validators.item.errors)}`,
    );
    const { method, ...fields } = verify;
    assert.deepEqual(check(item), [{ id: 'n-1', kind: method, ...fields, answer: value }]);
  }
  const rounded = numeric(
    { method: 'newton_raphson', function: 'cos(x) - x', start: '1', steps: 2 },
    { value: '0.7391', decimal_places: 4 },
  );
  assert.ok(schemaOk(rounded), JSON.stringify(validators.item.errors));
  assert.equal(check(rounded)[0].decimal_places, 4);
  const wrong = [
    { method: 'trapezium' },
    { method: 'trapezium', function: 'x^2', lower: '0', upper: '2' },
    { method: 'trapezium', function: 'x^2', lower: '0', strips: 4 },
    { method: 'trapezium', function: 'x^2', lower: '0', upper: '2', strips: 0 },
    { method: 'trapezium', function: 'x^2', lower: '0', upper: '2', strips: 101 },
    { method: 'trapezium', function: 'x^2', lower: '0', upper: '2', strips: 2.5 },
    { method: 'trapezium', ordinates: ['2', '3'] },
    { method: 'trapezium', ordinates: ['2'], width: '1' },
    { method: 'trapezium', ordinates: ['2', '3'], width: '1', function: 'x^2' },
    { method: 'trapezium', ordinates: ['2', '3'], width: '1', strips: 1 },
    { method: 'newton_raphson', function: 'x^2 - 2' },
    { method: 'newton_raphson', start: '1' },
    { method: 'newton_raphson', function: 'x^2 - 2', start: '1', steps: 0 },
    { method: 'newton_raphson', function: 'x^2 - 2', start: '1', steps: 11 },
    { method: 'newton_raphson', function: 'x^2 - 2', start: '1', find: 'root' },
  ];
  for (const verify of wrong) {
    assert.equal(schemaOk(numeric(verify, { value: '1' })), false, JSON.stringify(verify));
  }
});
