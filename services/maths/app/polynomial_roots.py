"""Roots of polynomial equations for A-Level Further Maths (workstream S7). SymPy only, no AI.

Opt-in, like complex mode and matrices: an item opts in with ``verify.mode: "roots"``. Only the
kinds here, and working with ``mode: "roots"``, read these names; the ordinary parser still
refuses them. Roots mode has no reader and no equality rule of its own: it is the engine's one
reader (``equivalence.parse``) with these names added, and values are compared by ``is_zero``.

The engine never solves the equation. It uses the relations between the roots and the
coefficients, which is what the topic is about.

- ``roots(p, x, expression)``: the value of ``expression`` for the roots of the polynomial ``p``
  in ``x`` (degree 2, 3 or 4; ``p`` may be written as an equation). The roots are named
  ``alpha``, ``beta``, ``gamma`` and ``delta``, as many as the degree. The expression must be a
  function of the whole set of roots: it must not change when the roots are renamed, so
  ``alpha - beta`` is refused. Other letters in the coefficients stay letters.
- ``transformed(p, x, m x + c, w)``: the polynomial in ``w`` whose roots are ``m r + c`` for each
  root ``r`` of ``p``, with the same leading coefficient as ``p``. The change must be linear, with
  numbers for m (not 0) and c.

The expression side of a check (``verify.expression``) is read in roots mode. The answer side is
read by the ordinary parser, so an answer can never repeat what it was asked for.

Check kinds:

- ``roots_value``: the answer is the number the expression works out to; rounding and tolerance
  as for the ordinary ``value`` kind.
- ``roots_expression``: the question decides what kind of answer is right. When ``expression``
  is an expression, the answer must be the same expression, whatever its letters stand for. When
  ``expression`` is written as an equation (``transformed(...) = 0``), the answer must be an
  equation too: that one multiplied through by any number other than 0 and arranged in any way
  (``2w^3 + 40w = 8w^2 + 112`` for ``w^3 - 4w^2 + 20w - 56 = 0``). An expression is never right
  for an equation, or the other way round.
"""

from itertools import permutations
from math import comb, prod
from typing import Callable

from sympy import (
    Add, Expr, Integer, Mul, N, Poly, Pow, Symbol, cancel, expand, factor_list, fraction, nan, oo,
    preorder_traversal, together, zoo,
)
from sympy.core.function import AppliedUndef
from sympy.polys.polyerrors import PolynomialError
from sympy.polys.polyfuncs import symmetrize

from app.equivalence import is_zero, parse

ROOT_SYMBOLS = [Symbol(name) for name in ("alpha", "beta", "gamma", "delta")]
MAX_LINES = 50
# The work is bounded before it is done: the degree of an expression in the roots, read off the
# expression as it stands (a power sum of degree 30 in four roots takes seconds to work out).
MAX_ROOT_DEGREE = 16
# Nothing is multiplied out before its size is bounded: the number of terms it could have, read
# off the expression as it stands. (x + a + b + c + d + f + g + h)^50 fits in a line of working
# and has hundreds of millions of terms.
MAX_TERMS = 2000
UNDEFINED = "The expression is not defined for these roots"


def _finite(value: Expr, what: str) -> Expr:
    """A value, a coefficient or a change of roots must be a number or an expression: never 1/0."""
    if value.has(nan, oo, zoo):
        raise ValueError(f"{what} is not a number")
    return value


def _degree_bound(expression: Expr, names: list[Symbol]) -> int:
    """An upper bound for the degree of the expression in the roots, found without multiplying
    anything out. A quotient counts the degrees of its top and bottom together."""
    if expression in names:
        return 1
    if isinstance(expression, Add):
        return max(_degree_bound(term, names) for term in expression.args)
    if isinstance(expression, Mul):
        return sum(_degree_bound(factor, names) for factor in expression.args)
    if isinstance(expression, Pow) and expression.exp.is_Integer:
        return abs(int(expression.exp)) * _degree_bound(expression.base, names)
    return MAX_ROOT_DEGREE + 1 if expression.free_symbols & set(names) else 0



def _terms(expression: Expr) -> int:
    """An upper bound for the number of terms the expression has once it is multiplied out, found
    without multiplying anything out. A sum adds, a product multiplies, and the nth power of t
    terms has at most as many terms as there are products of n of them."""
    if isinstance(expression, Add):
        return sum(_terms(term) for term in expression.args)
    if isinstance(expression, Mul):
        return prod(_terms(factor) for factor in expression.args)
    if isinstance(expression, Pow) and expression.exp.is_Integer:
        inside, power = _terms(expression.base), abs(int(expression.exp))
        return 1 if inside == 1 else comb(inside + power - 1, power)
    return max([1, *(_terms(argument) for argument in expression.args)])


def _small(expression: Expr, what: str) -> Expr:
    if _terms(expression) > MAX_TERMS:
        raise ValueError(f"{what} is too large to multiply out: write it more simply")
    return expression


def _polynomial(polynomial: Expr, variable, name: str) -> Poly:
    if not isinstance(variable, Symbol) or variable in ROOT_SYMBOLS:
        raise ValueError(f"{name} needs a single letter for the unknown")
    if polynomial.free_symbols & set(ROOT_SYMBOLS):
        raise ValueError("alpha, beta, gamma and delta name the roots; they cannot be coefficients")
    _finite(polynomial, "A coefficient of the polynomial")
    _small(polynomial, "The polynomial")
    try:
        result = Poly(expand(polynomial), variable)
    except PolynomialError as err:
        raise ValueError(f"{name} needs a polynomial in {variable}") from err
    if result.free_symbols_in_domain & {variable} or not polynomial.is_polynomial(variable):
        raise ValueError(f"{name} needs a polynomial in {variable}")
    if not 2 <= result.degree() <= 4:
        raise ValueError(f"{name} needs a quadratic, cubic or quartic in {variable}")
    return result


def _roots(*arguments) -> Expr:
    if len(arguments) != 3:
        raise ValueError("Write roots(p, x, expression)")
    polynomial, variable, expression = arguments
    poly = _polynomial(polynomial, variable, "roots(p, x, expression)")
    degree = poly.degree()
    names, unused = ROOT_SYMBOLS[:degree], set(ROOT_SYMBOLS[degree:])
    if expression.free_symbols & (unused | {variable}):
        raise ValueError(f"A polynomial of degree {degree} has {degree} roots: use {', '.join(map(str, names))} only")
    _finite(expression, "The expression")
    if _degree_bound(expression, names) > MAX_ROOT_DEGREE:
        raise ValueError(f"An expression of degree more than {MAX_ROOT_DEGREE} in the roots is not supported")
    _small(expression, "The expression")
    elementary = _relations(poly)
    # In lowest terms: (alpha^3 - beta^3)/(alpha - beta) is a function of the roots although its
    # top and bottom each change sign when the roots are renamed. Whether a bottom AS WRITTEN can
    # be 0 is a separate question, answered from the line as written (_written_roots).
    numerator, denominator = fraction(cancel(together(expression)))
    parts = [_for_the_roots(part, names, elementary) for part in (numerator, denominator)]
    if is_zero(parts[1]):
        raise ValueError(UNDEFINED)
    return cancel(parts[0] / parts[1])


def _relations(poly: Poly) -> list[Expr]:
    """The sum of the products of the roots taken k at a time is (-1)^k a_(n-k)/a_n."""
    coefficients = poly.all_coeffs()
    return [(-1) ** k * coefficients[k] / coefficients[0] for k in range(1, poly.degree() + 1)]


def _for_the_roots(part: Expr, names: list[Symbol], elementary: list[Expr]) -> Expr:
    """The value of a polynomial in the roots that does not change when the roots are renamed."""
    if not part.is_polynomial(*names):
        raise ValueError("roots(p, x, expression) needs an expression built from the roots by + - * / and powers")
    in_elementary, remainder, definitions = symmetrize(expand(part), names, formal=True)
    if remainder != 0:
        raise ValueError("The expression must not change when the roots are renamed (alpha - beta does)")
    return in_elementary.subs({symbol: elementary[k] for k, (symbol, _) in enumerate(definitions)})


def _written_roots(*arguments) -> Expr:
    """roots(p, x, expression) read AS WRITTEN, before anything cancels: every denominator written
    in the expression must be non-zero for the roots, whichever root each name stands for.
    ``(1/alpha)(alpha)`` reads as 1 once it is cancelled, and has no value when a root is 0."""
    if len(arguments) != 3:
        return Integer(1)  # the evaluated reading has already refused it
    polynomial, variable, expression = arguments
    poly = _polynomial(polynomial.doit(), variable, "roots(p, x, expression)")
    names = ROOT_SYMBOLS[:poly.degree()]
    elementary = _relations(poly)
    for part in preorder_traversal(expression):
        if not isinstance(part, Pow) or not (exponent := part.exp.doit()).is_number or not exponent.is_negative:
            continue
        bottom = fraction(together(part.base.doit()))[0]
        if is_zero(bottom):
            raise ValueError(UNDEFINED)
        # A product is 0 only when a factor is 0, so each different factor is looked at once.
        for factor, _ in factor_list(bottom)[1]:
            if not factor.free_symbols & set(names):
                continue  # a letter of the polynomial: it stands for values where this is not 0
            # The factor for every way of naming the roots: none of them may be 0, so their
            # product, which does not change when the roots are renamed, must not be 0.
            every_naming = {factor.subs(dict(zip(names, order)), simultaneous=True) for order in permutations(names)}
            if sum(_degree_bound(one, names) for one in every_naming) > MAX_ROOT_DEGREE:
                raise ValueError(
                    f"A denominator of degree more than {MAX_ROOT_DEGREE} over all the roots is not supported")
            if is_zero(_for_the_roots(Mul(*every_naming), names, elementary)):
                raise ValueError(UNDEFINED)
    return Integer(1)


def _transformed(*arguments) -> Expr:
    if len(arguments) != 4:
        raise ValueError("Write transformed(p, x, m x + c, w)")
    polynomial, variable, change, new = arguments
    poly = _polynomial(polynomial, variable, "transformed(p, x, m x + c, w)")
    if not isinstance(new, Symbol) or new == variable or new in ROOT_SYMBOLS or new in poly.free_symbols:
        raise ValueError("transformed(p, x, m x + c, w) needs a new single letter for w")
    _finite(change, "The change of roots")
    _small(change, "The change of roots")
    try:
        line = Poly(change, variable)
    except PolynomialError as err:
        raise ValueError("The change of roots must be linear: m x + c") from err
    if line.degree() != 1 or change.free_symbols != {variable}:
        raise ValueError("The change of roots must be linear, m x + c, with numbers for m (not 0) and c")
    scale, shift = line.all_coeffs()
    return expand(scale ** poly.degree() * poly.as_expr().subs(variable, (new - shift) / scale))


ROOT_NAMES = {**{str(symbol): symbol for symbol in ROOT_SYMBOLS}, "roots": _roots, "transformed": _transformed}
# The same names for the reading that keeps what was written: only the denominators are looked at.
WRITTEN_NAMES = {**ROOT_NAMES, "roots": _written_roots, "transformed": lambda *arguments: Integer(1)}


def _read(text: str) -> Expr:
    try:
        result = parse(text, names=ROOT_NAMES, characters=",")
    except TypeError as err:  # a name used without its brackets, or given something that is not maths
        raise ValueError(f"Could not read expression: {text!r}") from err
    if result.has(AppliedUndef):
        raise ValueError(f"Could not read expression: {text!r}")
    parse(text, evaluate=False, names=WRITTEN_NAMES, characters=",")
    return result


def _equation_inside(text: str) -> str:
    """Rewrite ``p = q`` inside the first argument of roots(...) or transformed(...) as ``p - (q)``."""
    out, depth, start = "", 0, None
    index = 0
    while index < len(text):
        character = text[index]
        if character == "(":
            depth += 1
            if depth == 1 and (out.rstrip().endswith("roots") or out.rstrip().endswith("transformed")):
                start = len(out) + 1
        elif character == ")":
            depth -= 1
        if character == "=" and depth == 1 and start is not None:
            # Up to the comma that ends the first argument.
            end, inner = index + 1, 0
            while end < len(text) and not (text[end] == "," and inner == 0):
                inner += {"(": 1, ")": -1}.get(text[end], 0)
                end += 1
            out = f"{out[:start]}({out[start:]}) - ({text[index + 1:end]})"
            index, start = end, None
            continue
        if character == "," and depth == 1:
            start = None
        out += character
        index += 1
    return out


def parse_roots(text: str) -> Expr:
    """Parse one untrusted expression in roots mode, or raise ValueError. Root names outside
    ``roots(...)`` have no value, so they are refused."""
    result = _read(_equation_inside(text))
    if result.free_symbols & set(ROOT_SYMBOLS):
        raise ValueError("alpha, beta, gamma and delta only have a meaning inside roots(p, x, expression)")
    return _finite(result, "The value")


def roots_equal(expression: str, answer: str) -> bool:
    """True when ``answer`` (ordinary notation) has the value of ``expression`` (roots mode)."""
    return is_zero(parse_roots(expression) - parse(answer, exact=True))


def _same_equation(difference: Expr, expected: Expr) -> bool:
    """True when ``difference = 0`` is ``expected = 0`` multiplied through by a number that is not 0."""
    if is_zero(expected) or is_zero(difference):
        return False
    ratio = cancel(difference / expected)
    return not ratio.free_symbols and not is_zero(ratio) and is_zero(difference - ratio * expected)


def _top_level_sides(text: str) -> list[str]:
    """Split on = signs that are not inside brackets (a polynomial may be written as an equation
    inside roots(...) and transformed(...))."""
    sides, depth, current = [], 0, ""
    for character in text:
        depth += {"(": 1, ")": -1}.get(character, 0)
        if character == "=" and depth == 0:
            sides.append(current)
            current = ""
        else:
            current += character
    return [*sides, current]


def _written(text: str, read: Callable[[str], Expr]) -> tuple[str, Expr]:
    """A line, an answer or an expected answer: ("expression", value) or ("equation", left - right)."""
    sides = _top_level_sides(text)
    if len(sides) == 1:
        return "expression", read(text)
    if len(sides) != 2 or not sides[0].strip() or not sides[1].strip():
        raise ValueError(f"Use exactly one = sign: {text!r}")
    return "equation", read(sides[0]) - read(sides[1])


def _answer(text: str) -> tuple[str, Expr]:
    """An answer is read by the ordinary parser: it cannot contain roots(...) or transformed(...)."""
    return _written(text, lambda side: parse(side, exact=True))


def _expected(text: str) -> tuple[str, Expr]:
    """What the item asks for, read in roots mode. Written with ``= 0`` it asks for an equation."""
    return _written(text, parse_roots)


def _matches(answer: tuple[str, Expr], expected: tuple[str, Expr]) -> bool:
    """The question decides whether the answer is an equation. An expression must be the same
    expression. An equation must be the expected one multiplied through by a number that is not 0."""
    if answer[0] != expected[0]:
        return False
    if expected[0] == "equation":
        return _same_equation(answer[1], expected[1])
    return is_zero(answer[1] - expected[1])


def _value(check: dict) -> str | None:
    value, answer = parse_roots(check["expression"]), parse(check["answer"], exact=True)
    wrong = f"{check['answer']} is not the value of {check['expression']}"
    rounding = [k for k in ("decimal_places", "significant_figures", "tolerance") if k in check]
    if not rounding:
        return None if is_zero(value - answer) else wrong
    if value.free_symbols or answer.free_symbols:
        return f"{check['expression']} is not a number, so it cannot be rounded"
    from app.content_check import _exact_decimal, _rounded

    if "tolerance" in check:
        ok = abs(N(value - answer)) <= check["tolerance"]
    else:
        ok = _rounded(value, check) == _exact_decimal(answer)
    return None if ok else wrong


def _expression(check: dict) -> str | None:
    if _matches(_answer(check["answer"]), _expected(check["expression"])):
        return None
    return f"{check['answer']} is not {check['expression']}"


def check_roots_working(lines: list[str], expected: dict) -> tuple[int | None, bool | None, None]:
    """Lines of working with ``mode: "roots"``.

    Each line is an expression or an equation. An expression follows from an expression with the
    same value; an equation follows from an equation that is the same one multiplied through by a
    number other than 0; an expression never follows from an equation, or the other way round.
    The final line is right when it matches ``expected["expression"]`` as a ``roots_expression``
    answer does (an equation when that is written with ``= 0``), and it is read by the ordinary parser.
    """
    if not lines:
        raise ValueError("Give at least one line of working")
    if len(lines) > MAX_LINES:
        raise ValueError(f"Give at most {MAX_LINES} lines of working")
    if "solutions" in expected or expected.get("form") is not None:
        raise ValueError("roots working has an expression as its answer, with no form and no solutions")
    read = [_written(line, parse_roots) for line in lines]

    def follows(before: tuple[str, Expr], after: tuple[str, Expr]) -> bool:
        if before[0] != after[0]:
            return False
        if before[0] == "expression":
            return is_zero(before[1] - after[1])
        return _same_equation(after[1], before[1])

    first_wrong = next((i for i in range(1, len(read)) if not follows(read[i - 1], read[i])), None)
    if "expression" not in expected:
        return first_wrong, None, None
    try:
        final = _answer(lines[-1])
    except ValueError:
        return first_wrong, False, None  # the last line still has roots(...) or transformed(...) in it
    return first_wrong, _matches(final, _expected(expected["expression"])), None


KINDS: dict[str, Callable[[dict], str | None]] = {"roots_value": _value, "roots_expression": _expression}
