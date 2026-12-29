# Maths engine

Exact maths checking with SymPy (no AI), served by FastAPI on Google Cloud Run.

## Endpoints

| Method and path       | Body                                                          | Returns                                                    |
| --------------------- | ------------------------------------------------------------- | ---------------------------------------------------------- |
| `GET /health`         |                                                               | `{"status": "ok"}`                                         |
| `POST /equivalent`    | `{"a": "2(x+3)", "b": "2x+6"}`                                | `{"equivalent": true}`                                     |
| `POST /solutions`     | `{"expression": "x^2 = 4", "answers": ["2", "-2"]}`           | `{"correct": true}`                                        |
| `POST /check-working` | `{"lines": ["2x + 3 = 7", "2x = 4", "x = 2"], "expected": …}` | `{"first_wrong_line": null, "final_answer_correct": true}` |

`/check-working` takes up to 50 ordered lines. `first_wrong_line` is the 0-based index of the
first line that does not follow from the line before (`null` when every step is right).
`expected` is optional:

- `{"solutions": ["1/3", "-2"]}` for equations: the last line must be `x = …` (several roots
  joined by `or` or commas) with exactly these values.
- `{"expression": "(x+2)(x+3)", "form": "factorised"}` for expressions; `form` is optional and
  can be `factorised` or `expanded`.
- `{"expression": "(2x + 1)/((x - 1)(x + 2))", "form": "partial_fractions"}` (S6, 2026-12-15):
  the final line must pass the `partial_fractions` content check against that fraction (equal
  to it, written as partial fractions, defined wherever it is), so the fraction copied
  unchanged is not right. `variable` (one letter, default x) names the letter; it is refused
  with any other form, and the form is refused with a `mode` or with `solutions`.
- `{"equation": "y = 2x + 1"}` for an answer that is itself an equation, right in any form
  (`2y = 4x + 2`): only the last line is marked, as the same relation (`app/equation.py`).

Exactly one of the three is given.

## The budget: every check is stopped if it runs too long

No rule on what is typed can say how long SymPy will take: a short number with nested roots can
run for minutes. So all work runs in a separate worker process with a hard budget
(`app/budget.py`), and going over stops the work itself (the worker is killed and replaced), not
just the wait for it.

| Where                                     | Time | Memory (above the loaded engine) | Over budget                                              |
| ----------------------------------------- | ---- | -------------------------------- | -------------------------------------------------------- |
| The service (each request)                | 5 s  | 256 MB                           | `413` with `{"too_large": true, "detail": "too large…"}` |
| `python -m app.content_check` (per check) | 20 s | 256 MB                           | `{"ok": false, "outcome": "over_budget", "error": "…"}`  |

The budget starts when the work is asked for, so time spent waiting for the worker counts: a request still waiting when its 5 s are up is answered `503` with `{"busy": true}` and never starts. The service starts its worker as it starts, so loading the engine is not charged to the first request; replacing a killed worker (10 to 50 ms) is charged to the next one. Over budget or busy is neither right nor wrong. Live, the API treats it as not marked; in content
verification the item fails and the checks after it still run. `MATHS_BUDGET_SECONDS` and
`MATHS_BUDGET_MEMORY_MB` change the numbers without a code change. An ordinary check pays under
a millisecond for this.

`expected` can also say how the item reads what is typed, both false by default: `euler: true`
(the letter e is Euler's number) and `real: true` (every letter is a real number). A-Level items
are content-checked with both, so live marking must send both for them
(`docs/VERIFICATION.md`, "Live marking reads the item the way content checking did").

- `form` can also be an answer form (`app/forms.py`): `fraction`, `simplest_fraction`,
  `improper_fraction` (lowest terms, never a mixed number), `standard_form` (1 ≤ A < 10) or `index_form` (different primes with powers). The answer must
  then have the right value and be written that way: `360` is not index form.

Everyday notation is read first (`app/notation.py`, matching `packages/core`'s answer
normaliser): `×`, `·` and `x` between numbers are times, superscripts are powers, `−` and dashes
are minus, thousands separators are dropped between groups of exactly three digits, `√` is a
square root (`2√2`, `√(x + 1)`), and one `±` in an equation is its two solutions (F27).

`final_answer_correct` is `null` when no `expected` answer is given. Unreadable or unsafe input
returns 400; for `/check-working` the body also names the line, `unreadable_line` (0-based), so
the student can be asked to retype it (F27).

How steps are compared: expressions must be identical; equations in one unknown must have the
same solutions (so losing a root, as in `x^2 = 9` to `x = 3`, is caught); equations in several
letters (rearranging a formula) must be constant multiples of each other.
Decimals are read exactly (as fractions) everywhere, not only in working: `parse` in
`app/equivalence.py` is the engine's one way in for an expression, and nothing it returns holds a
floating-point number. So `0.1 + 0.2` equals `0.3`, `(6*1.6)*10^10` equals `(6*10^2)*(1.6*10^8)`,
and `1/3` never equals `0.3333333333`, on every path. Rounding (`decimal_places`,
`significant_figures`) takes the exact value and rounds half up; a `tolerance` is still a
tolerance. The rounding itself is exact (`content_check._rounded`, the one rule, used by every
method that rounds): a fraction is rounded in whole number arithmetic, and any other value is
worked out to figures that are right, and to more of them until it is clear of a rounding
boundary. A value that cannot be told from a boundary is an error. New code that reads an expression calls `parse` and compares with `same_value`; tests
fail if a second reader or a second equality rule appears.

## Input safety

Input is untrusted. After the notation above is rewritten, only digits, single letters, `sqrt sin cos tan log ln exp pi abs sinh cosh tanh arsinh arcosh artanh arcsin arccos arctan sec cosec cot`, `+ - * / ^ ( ) |`,
`.` and spaces are allowed, at most 200 characters per expression. Python builtins are switched
off during parsing, scientific-notation literals and powers inside exponents are refused, and
numeric exponents are capped at 50, so input like `9^9^9^9` cannot hang the service. Implicit
multiplication (`3x`, `(x+1)(x+2)`) and `^` for powers are understood.

## Modulus

`abs(2x - 1)` and `|2x - 1|` are the same modulus. Bars pair up from left to right, so
`|x - 1||x + 1|` is a product of two moduli; bars inside bars are refused because `||x| - 3|` can
be read two ways (write the inner one as `abs(...)`). An equation with a modulus is solved over
the real numbers (`|2x - 1| = 5` gives 3 and -2), and so is a line of working: a step with a
modulus on either side of it is compared over the reals, every other step as before. Letters are not assumed real, so `|x|^2` is not
treated as `x^2`. Typed bars are read by the engine only: the short-answer text normaliser in
`packages/core` does not rewrite them.

## Complex mode (opt-in)

`app/complex_numbers.py`. The ordinary parser reads `i` and `e` as letters, and that does not
change: GCSE and A-Level Maths items are unaffected (tested). Only three check kinds read `i` as
the imaginary unit and `e` as Euler's number, and an item asks for them with
`verify.mode: "complex"`:

| Kind                 | Item                                 | Passes when                                                                                         |
| -------------------- | ------------------------------------ | --------------------------------------------------------------------------------------------------- |
| `complex_value`      | numeric                              | the answer is the value of the expression (rounded as usual if asked; a rounded value must be real) |
| `complex_expression` | worked maths, `method: "expression"` | the answer is the same complex number, written in `verify.form` if one is set                       |
| `complex_solve`      | worked maths, `method: "solve"`      | the solutions are exactly the distinct complex roots, in any order (each in `verify.form` if set)   |

In complex mode an expression may use `abs(z)` or `|z|`, `arg(z)` (principal value,
-π < arg z ≤ π), `re(z)`, `im(z)` and `conj(z)`. Forms: `cartesian` (a + bi: a real part and a real
multiple of `i`, nothing left to multiply out), `modulus_argument` (`r(cos t + i sin t)`) and
`exponential` (`r e^(i t)`), the last two with r > 0 and -π < t ≤ π, so
`3(cos(3pi/2) + i sin(3pi/2))` is refused where `-pi/2` is the principal argument. Write products
with a space or `*` between letters (`i y`, `i pi/2`). Complex mode has no reader or
equality rule of its own: it is the ordinary reader (`parse`) with these names added, and values
are compared by the one exact rule (`is_zero`), so nothing is equal because it is close (a long
decimal is never `pi` or `sqrt(2)`). A root set is checked without a
solver: the equation must be a polynomial in the unknown once fractions are cleared, its roots
are the roots of one polynomial (each once, leaving out any value where a written denominator is
0), and their number is that polynomial's degree. The answers are right when there are that many,
each is proved to be a root, and they are proved different from one another. An equation that is
not a polynomial (`exp(z) = 1` has infinitely many roots) is refused. That is decided from the
equation as written: a function of the unknown makes it not a polynomial even when it would
cancel on reading (`z + arg(z) - arg(z) = 0`), and every written denominator rules out its own
zeros, cancelled or not. The list of what counts as restricted as written is one function,
`restricted_parts` in `app/equivalence.py`, shared with the A-Level Maths checks. The same input limits apply, and powers are checked before anything is worked
out. Lines of working (`check_working`, `POST /check-working`) are read in complex mode when the
expected answer has `mode: "complex"` (a mode sent as `domain` is refused, never ignored): expression lines follow when they are the same complex
number, equation lines in one unknown when they have the same complex roots (the same root polynomial,
so no solver is used here either). A final root set is
written `z = ... or z = ...`, with the same letter for every root and each root once. A whole line
obeys the length limit of one expression before it is split into alternatives, an equation line
with no unknown or more than one never follows, and a value that is not a number (`1/0`) is never
a right answer. When a `form` is asked, the reply also carries
`final_answer_form_ok`: `false` means the value is right but the form is not (the answer is still
marked not correct, so the app can say "right value, but give it in the form a + bi"), `true`
means both are right. The field is left out when no complex form was asked, so replies for real
working are unchanged. The API and app side of live marking (sending `mode` and `form`) is a
separate piece of work.

## sec, cosec and cot

`sec(x)`, `cosec(x)` and `cot(x)`, and the hyperbolic `sech(x)`, `cosech(x)` and `coth(x)`, are
read under those names only (`csc`, `csch`, `arcsec`, `arsech` and so on are refused), and always
with brackets. The hyperbolic three are rewritten in the same way, to `(1/cosh(x))`, `(1/sinh(x))`
and `(cosh(x)/sinh(x))`; one table holds all six. They are not functions of their own: before anything
is read the text is rewritten to the reciprocal, `(1/cos(x))`, `(1/sin(x))` and
`(cos(x)/sin(x))`. So no check can treat `sec(x)` and `1/cos(x)` differently, evaluated or as
written; where the reciprocal is not defined (`sec(pi/2)`) the name is not a number either; and a
routine that looks at what was written sees the division by `cos(x)`. Names may sit inside names
(`sec(cot(x))`); a tower that would write out to more than 2,000 characters is refused. Write a
power after the bracket, `sec(x)^2` (as for `sin(x)^2`). A formula check keeps the names whole
too: `is_name` in `app/equivalence.py` is the one rule for which runs of letters are names. An
error message quotes what was typed, never the rewritten text.

## Hyperbolic and inverse functions

`sinh cosh tanh`, `arsinh arcosh artanh` and `arcsin arccos arctan` are read under those names
only (`asinh`, `atan`, `csch` and so on are refused; `sech`, `cosech` and `coth` are read as
reciprocals, see above). Exact values (`arcsin(1/2)` is `pi/6`) and
the standard identities (`cosh(x)^2 - sinh(x)^2` is 1, `sinh(x)` is `(exp(x) - exp(-x))/2`) are
recognised. A number such as `artanh(1/2)` equals its logarithm `ln(3)/2`, on every path: one
function (`same_value` in `app/equivalence.py`) decides "the same value" for expression checks,
lines of working, final answers, solution sets and formulas, so they cannot disagree. The logarithmic form
in a letter (`arsinh(x)` against `ln(x + sqrt(x^2 + 1))`) is not recognised: check it at numbers.

## Matrices (opt-in)

`app/matrices.py`. The ordinary parser refuses square brackets, and that does not change. An item
opts in with `verify.mode: "matrix"`; the check kind is `matrix_value` (numeric items and
worked maths with `method: "expression"`).

- A matrix is written by rows: `[[1, 2], [3, 4]]`; a column vector is `[[5], [6]]`. Entries are
  ordinary expressions, read by the ordinary parser.
- A leading `+` or `-` sign is read. An entry may use every character the ordinary reader takes
  (so `|x|` is allowed inside an entry); bars outside an entry are refused: write `det(A)`.
- `+ - *`, a number times a matrix, a matrix divided by a number, brackets, and two things written
  side by side to multiply. `^n` (whole-number power of a square matrix), `^-1` or `inv(M)`,
  `^T`, `det(M)` and `entry(M, row, column)` (counted from 1).
- Two matrices are equal when they are the same size and every entry is equal. A 1 by 1 matrix is
  not a number.
- Sizes that do not fit, a singular inverse, a determinant of a non-square matrix, and anything
  else that is not defined are errors, not guesses. Matrices up to 6 by 6, powers up to 20. The work is bounded by the value, however it is written: a
  product or power whose entries would be too large (a matrix of letters to a high power) is
  refused before it is worked out, and a determinant or inverse of a matrix with letters is at
  most 4 by 4. With letters, an inverse is refused when the determinant is proved to be 0; the
  letters otherwise stand for values where it is not 0, which the question must state.
- Lines of working and a typed final answer are checked with `mode: "matrix"` on the expected
  answer (`check_working`, `POST /check-working`): each line must have the same value as the one
  before. A matrix answer has no `form` and no `solutions`.
- Numbers about a matrix: `rank(M)`, `rows(M)`, `cols(M)`; one row as a matrix: `row(M, n)`. Matrices the engine works out itself:
  `identity(n)`, `zero(n)` or `zero(rows, columns)`, and the standard transformations, with angles
  in degrees, anticlockwise: `rotation(angle)` about the origin; `reflection(angle)` in the line
  through the origin at that angle to the x-axis (0 is the x-axis, 45 is y = x, 90 is the y-axis,
  135 is y = -x); `enlargement(k)` or `enlargement(k, 3)`; `stretch(kx, ky)`; `shearx(k)`,
  `sheary(k)`; in three dimensions `rotationx(angle)`, `rotationy(angle)`, `rotationz(angle)`
  (right-handed: a quarter turn about z takes the x-axis to the y-axis) and `mirrorx()`,
  `mirrory()`, `mirrorz()` for reflection in the plane x = 0, y = 0 or z = 0.
- A check may name matrices (`where: {"A": "[[1, 1], [0, 1]]"}`, single letters, at most 10, a
  later one may use an earlier one). Any other single letter is an unknown, so `[[a, b], [c, d]]`
  stands for any 2 by 2 matrix. `matrix_value` and the expected side of a working check take
  `where` as `matrix_choice` does: `check_working` and, since 2026-12-15, the live route
  (`POST /check-working` with `"expected": {"mode": "matrix", "expression": "u + v", "where":
{"u": "[[1], [2]]", "v": "[[3], [4]]"}}`; `where` without `mode: "matrix"` is refused with 422).
  Before that date the route dropped `where` without saying so. The answer and the lines of
  working are read without the names, so an answer cannot be "A".
- Numbers worked from vectors (S6, 2026-12-11): `norm(v)` is the magnitude of a row or column
  vector of real numbers (refused for a vector with a letter or an entry that is not real, or for
  a matrix that is not a vector);
  `abs(n)` is the modulus of a number (letters allowed); and any function the ordinary reader
  knows (`sqrt`, `arccos`, `cos`, `ln`, ...: one list, `equivalence.is_name`) takes one number
  with no letter in it, not a matrix, and has a value only where the result is a real number
  (`sqrt` of a negative number and `arccos` outside -1 to 1 are not defined); `pi` is the
  number. A dot product is a 1 by 1 matrix, not a number, so it is read with `entry`: the angle
  between two vectors is `arccos(entry(u^T*v, 1, 1)/(norm(u)*norm(v)))`, in radians.

### Equations of a line and of a plane (`line_equation`, `plane_equation`)

`app/vectors.py` (S6). Both are engine check kinds for a typed answer.

- `line_equation`: `line` is the expected line, a point plus a parameter times a direction
  (`[[1], [2], [3]] + t*[[2], [0], [-1]]`; the vectors may be named with `where`); `parameter` is
  its letter (default `t`). The answer is typed the same way, optionally after `r =`, with any
  one letter as its parameter. It is right when it is a vector of the same shape, of degree one
  at most in its one letter, whose direction is not zero and is a multiple of the expected
  direction, through a point on the expected line. Any point on the line and any multiple of the
  direction are accepted; a point alone, a plane (two letters) and a curve are wrong.
- `plane_equation`: the expected plane is `plane` (an equation in x, y and z, `2x + 3y - z = 5`)
  or `normal` and `point` (vectors of three numbers, which may be named with `where`). The answer
  is a typed equation in x, y and z, arranged any way. It is right when it is of degree one and is
  the expected equation times a number that is not zero. An equation that divides by a letter
  (`x/x`), takes a function or a root of a letter (`ln(y) - ln(y)`), or holds a number that is not
  real is refused, not marked. So is one too large to
  multiply out (the size rule of the `equation` check: 500 terms, degree 50, counted as written).
- Not checked here: a line as a Cartesian equation or as `(r - a) x b = 0`, and a plane in vector
  form (`r . n = d`, or a point plus two parameters). Those are not accepted as typed answers yet.

### Multiple choice worked out by the engine (`matrix_choice`)

`app/matrix_choice.py`. A multiple-choice item is engine-checked only when the engine derives its
answer. The item gives each option a list of claims (`verify.options`, with `verify.mode:
"matrix"`), and the check passes only when **every claim of the keyed option is proved and every
other option has a claim that is proved false**. A wrong key fails, a second right option fails,
and an option the engine cannot decide fails.

| Claim              | Proved when                                                                                |
| ------------------ | ------------------------------------------------------------------------------------------ |
| `X = Y`            | Same size and every entry equal, by the one equality rule; with letters, for every value   |
| `X != Y`           | A different size, or an entry that is clearly different (with letters: for some values)    |
| `defined(X)`       | X has a value (sizes fit, no inverse of a singular matrix)                                 |
| `parallel(u, v)`   | Column vectors u and v are multiples of each other (`parallel(M*d, d)`: an invariant line) |
| `consistent(M, b)` | The equations M v = b have a solution (numbers only: the ranks of M and of M with b agree) |
| `not ...`          | In front of `defined`, `parallel` or `consistent`: the opposite is proved                  |
| `... or ...`       | Any part is proved (proved false only when every part is false for every value of letters) |

`defined(X)` is undecided when X exists for some values of a letter and not for others: an inverse or a
divisor with letters, also a divisor written inside a matrix entry (`[[1/k]]`, even `[[k/k]]`), a power of a
letter that is not a whole number, or `log`/`tan` of a letter. A side of `=` that is not defined makes the claim false; a side of `!=` that is not defined leaves
the claim undecided, so it can be neither the key nor a wrong option. Numbers are used only to prove two values different (clearly apart at 60 digits, or an exact
fraction that is not 0), never to prove them equal. A value that is not a number (`1/0`) is not
defined in any claim. Whether an inverse (or a division) that depends on letters is defined is not
decided either way: it exists for some values of the letters and not for others. An equation with
such an inverse is a statement wherever the inverse exists, and `where` may not name one. The zero
vector counts as parallel to every vector.

## Roots of polynomial equations (opt-in)

`app/polynomial_roots.py`. An item opts in with `verify.mode: "roots"`; the check kinds are
`roots_value` (numeric items) and `roots_expression` (worked maths with `method: "expression"`).
Roots mode is the ordinary reader with a few names added, and values are compared by the one exact
rule. **The engine never solves the equation**: it uses the relations between the roots and the
coefficients, which is what the topic is.

- `roots(p, x, expression)`: the value of `expression` for the roots of the quadratic, cubic or
  quartic `p` in `x` (which may be written as an equation). The roots are named `alpha`, `beta`,
  `gamma`, `delta`, as many as the degree. The expression must be a function of the whole set of
  roots: one that changes when the roots are renamed (`alpha - beta`) is refused, as is one that
  leaves a root's name out of a symmetric pattern. Other letters in the coefficients stay letters,
  so `roots(x^2 + p x + q, x, alpha^2 + beta^2)` is `p^2 - 2q`. With letters the answer is for
  the general case: the letters stand for values where the equation keeps its degree and the
  answer exists (`-p/q` needs q not 0), which the question must state; what is 0 for every value
  is refused. An expression of degree more than 16 in the roots is refused before any work is
  done, and a coefficient or value that is not a number (`1/0`) is refused everywhere. So is a polynomial, an expression or a change of roots that could
  multiply out to more than 2000 terms (`(x + a + b + c)^50`). A quotient is taken in lowest terms, so
  `(alpha^3 - beta^3)/(alpha - beta)` is a function of the roots; its bottom as written must still not be 0.
- `transformed(p, x, m x + c, w)`: the polynomial in `w` whose roots are `m r + c` for each root
  `r` of `p`, with the same leading coefficient as `p`. The change must be linear, with numbers
  for `m` (not 0) and `c`.
- `verify.expression` is read in roots mode. **The answer is read by the ordinary parser**, so it
  cannot repeat what it was asked for.
- The question decides what kind of answer is right. `verify.expression` written as an expression
  asks for the same expression. Written as an equation (`transformed(...) = 0`) it asks for an
  equation: that one multiplied through by any number other than 0 and arranged in any way. An
  expression is never right for an equation, or the other way round, and `0 = 0` is never right.
- Lines of working (`check_working`, `POST /check-working` with `mode: "roots"`): an expression
  follows from an expression with the same value, an equation from the same equation multiplied
  through; an expression never follows from an equation. No `form`, no `solutions`.

## Content checks

`python -m app.content_check` reads `{"checks": [...]}` on stdin and writes results to stdout.
`pnpm content:validate` uses it to verify every maths answer in `content/`.

A-Level kinds (`app/calculus.py`, `app/functions.py`, `app/partial_fractions.py`): `derivative`,
`integral`, `derivative_roots`, `tangent`, `implicit_derivative`, `parametric_derivative`,
`differential_equation`,
`compose`, `inverse` and `partial_fractions`; and (`app/differential.py`) `second_order_equation`
and `coupled_equations`. The engine works the
answer out from the function it is given; the letter e is Euler's number in them. `solve` takes
`real` (real roots only) and `solve` and `value` take `euler`; both are off by default. Fields and
rules: `docs/VERIFICATION.md`, "A-Level verify methods".

Coordinate geometry kinds (`app/coordinate.py`): `line`, `circle`, `circle_tangent`,
`intersection` and `cartesian`. The engine builds the line, circle, tangent or Cartesian curve
from how the question gives it, and an answer passes only when it is that same curve. A
parametrisation that traces only part of its curve must state the part (`x_range` or `y_range`),
which the engine checks; what it cannot decide is an error.

Sequences and series kinds (`app/sequences.py`): `binomial`, `choose`, `sequence`, `series_sum`,
`arithmetic` and `geometric`. The engine expands (a + bx)^n, follows a recurrence in exact
fractions, adds a sum term by term and finds the terms of an arithmetic or geometric sequence. A
sum to infinity or a binomial approximation outside its condition is an error.

Trigonometry kinds (`app/trigonometry.py`): `triangle` (the engine chooses the sine rule, cosine
rule or area formula; the ambiguous case must say which triangle), `sector` (arc length, area,
perimeter, segment) and `trig_graph` (period, amplitude, greatest and least value of one wave).
Angles carry their unit, degrees or radians. `trig_solve` gives exactly the solutions of an equation in an
interval and proves the set complete against a numeric scan; `harmonic_form` writes a cos x + b sin x
as R cos(x - alpha) and its relatives; `small_angle` substitutes the small-angle approximations.

Numerical methods (`app/numerical.py`): `trapezium` (the estimate from equal strips, from a function with
its limits and number of strips or from ordinates with the strip width) and `newton_raphson` (the value after
a number of steps from a start, exactly: fractions by exact arithmetic, anything else as an exact
expression that only the one rounding rule turns into figures; a zero gradient is an error). Fields and rules: `docs/VERIFICATION.md`.

`equation` (`app/equation.py`): two equations define the same relation (one is a non-zero constant
multiple of the other, and both are restricted as written in the same way). `same_equation(a, b)`
is the same decision in Python.

## Question templates

`app/templates/` writes maths items from templates, correct by construction: SymPy builds the
question, answer, steps and explanation from seeded parameters, and every instance is
cross-checked by the content checks and an independent recheck before it is written.
`pnpm content:templates` builds them; `python -m app.templates.build --check` fails if the
committed items are stale. How to add one: `docs/TEMPLATES.md`.

## Computer Science templates

`app/templates/alevel_cs.py` (strand 1, data representation) and `alevel_cs_boolean.py`
(strand 2, Boolean algebra) write A-Level Computer Science items from the CS engine; each
template's recheck confirms the answer by a second method. See `docs/TEMPLATES.md`.

## Computer Science engine

`app/cs/` (workstream S5, A-Level Computer Science, OCR H446) computes CS
answers by code, with no AI:

- `bases.py`: binary and hexadecimal conversion, sign and magnitude, two's complement, column
  addition (carries, carry out, overflow), two's complement subtraction, logical, arithmetic and
  circular shifts, AND/OR/XOR masks, and answer matching (`same_bits` needs every bit written;
  `same_hex` reads by value).
- `floating.py`: normalised floating point with a two's complement mantissa and exponent, the
  binary point after the mantissa's first bit; exact values (`Fraction`), so a value that cannot be
  held exactly is refused rather than rounded.
- `logic.py`: Boolean expressions in OCR's notation (appendix 5d) and every alternative it
  accepts, truth tables, equivalence, shortest sum of products (SymPy's Quine-McCluskey, checked
  against our own truth-table evaluator), `is_simplest` for marking, Karnaugh maps in Gray code
  order, and half and full adders.

- `pseudocode.py`: an interpreter for OCR's exam reference pseudocode (appendix 5d): variables
  and `global`, casting, `print`, `input` from a supplied list, `for`/`next` (with `step`),
  `while`, `do`/`until`, `if`/`elseif`/`else`, `switch`/`case`, arithmetic (`MOD`, `DIV`, `^`),
  comparison and logical operators, `.length`, `.substring`, functions and procedures with
  `byVal`/`byRef`, recursion and arrays of any dimension. `run` gives the output, the final
  variables and a trace for trace tables: `{line, name, value, cell}` per assignment (`cell` is
  the storage written, the caller's for a byRef parameter) and `{line, output}` per print. No
  Python `eval`; a step limit stops runaway loops. Not yet: files and classes.

- `tracers.py`: every intermediate state of bubble, insertion, merge and quick sort, linear and
  binary search, array stacks and queues (linear or circular, with overflow, underflow, full
  and empty recorded), binary search tree traversals and search paths, Dijkstra and A* (A* refuses a heuristic that
  is not consistent, or a goal whose heuristic is not 0). The
  conventions the specification does not fix (first-item pivot, `mid = (low + high) DIV 2`,
  alphabetical tie-breaks and so on) are listed in the module; a question that depends on one
  states it.
- `lmc.py`: Little Man Computer assembler and simulator with OCR's mnemonics and the
  alternatives appendix 5d accepts, labels, 100 mailboxes and a trace.

Not yet: a content-check kind so `pnpm content:validate` re-runs CS answers (with the first CS
items).

## Run and test

```bash
cd services/maths
pip install -r requirements-dev.txt
python -m pytest -q          # includes the 90% line and branch coverage gate
uvicorn app.main:app --reload
./smoke-test.sh              # builds the Docker image and checks /health and /check-working
```

The image's base is the official `python:3.13-slim` pulled through Google's Docker Hub mirror
(`mirror.gcr.io/library/python`) and pinned by digest (F55), because Docker Hub refuses anonymous
pulls from CI runners. To move to a newer base, read the `docker-content-digest` header of
`https://mirror.gcr.io/v2/library/python/manifests/3.13-slim` (Accept: OCI image index) and update
the `FROM` line; `scripts/maths-dockerfile.test.mjs` checks the base is never a bare Docker Hub name.
