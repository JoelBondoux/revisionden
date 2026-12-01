"""Sums of series and Maclaurin series for A-Level Further Maths (workstream S7). SymPy only, no AI.

Opt-in, like complex mode and matrices: an item opts in with ``verify.domain: "series"``. Only the
kinds here, and working with ``domain: "series"``, read these three names; the ordinary parser
still refuses them. Series mode has no reader and no equality rule of its own: it is the engine's
one reader (``equivalence.parse``) with these names added, and values are compared by ``is_zero``.

- ``sum(term, index, from, to)``: the sum of ``term`` as ``index`` runs over the whole numbers
  from ``from`` to ``to``. The index is a single letter. Each limit is a whole number or an
  expression in one other letter (``n``, ``2n``, ``n + 1``). With two numbers the range holds at
  most 1,000 terms and must not run backwards.
- ``maclaurin(f, x, n)``: the Maclaurin series of ``f`` in ``x`` up to and including the term in
  x^n (n from 0 to 12), worked out from the definition: the coefficient of x^k is the k-th
  derivative at 0 over k!. A function with no Maclaurin series (``ln(x)``, ``1/x``, ``sqrt(x)``,
  ``abs(x)``) is refused. ``coefficient(p, x, k)`` is the coefficient of x^k in a polynomial ``p``.
- ``factorial(n)``: n a whole number from 0 to 170.

The expression side of a check (``verify.expression``) is read in series mode. The answer side is
read by the ordinary parser, so an answer can never just repeat the sum it was asked for.

Check kinds:

- ``series_value``: the answer is the number ``expression`` works out to; rounding and tolerance
  as for the ordinary ``value`` kind.
- ``series_expression``: the answer is the same as ``expression`` whatever the letters stand for,
  and is written in ``form`` when one is given: ``factorised`` (a product whose brackets cannot
  be factorised further and have no common factor left in them), ``expanded`` or
  ``partial_fractions``.

A sum the engine cannot add up is never equal to anything: the check fails, it does not guess.
"""

from typing import Callable

from sympy import (
    Add, Derivative, Expr, Integer, Mul, N, Poly, Pow, Subs, Sum, Symbol, cancel, diff, expand, factor_list, fraction,
    nan, oo, simplify, zoo,
)
from sympy import factorial as sympy_factorial
from sympy.core.function import AppliedUndef
from sympy.polys.polyerrors import PolynomialError

from app.equivalence import is_zero, parse

MAX_TERMS = 1000
MAX_DEGREE = 12
MAX_FACTORIAL = 170
MAX_OPERATIONS = 4000
MAX_LINES = 50
FORMS = ("factorised", "expanded", "partial_fractions")


def _whole(value, name: str, least: int, most: int) -> int:
    if not isinstance(value, Integer) or not least <= int(value) <= most:
        raise ValueError(f"{name} needs a whole number from {least} to {most}")
    return int(value)


def _sum(*arguments) -> Expr:
    if len(arguments) != 4:
        raise ValueError("Write a sum as sum(term, index, from, to)")
    term, index, low, high = arguments
    if not isinstance(index, Symbol):
        raise ValueError("The index of a sum is a single letter")
    for limit in (low, high):
        letters = limit.free_symbols
        if index in letters or len(letters) > 1:
            raise ValueError("A limit of a sum is a whole number or an expression in one other letter")
        if not letters and not isinstance(limit, Integer):
            raise ValueError("A limit of a sum must be a whole number")
        if letters and not limit.is_polynomial(*letters):
            raise ValueError("A limit of a sum is a whole number or an expression in one other letter")
    if isinstance(low, Integer) and isinstance(high, Integer):
        if high < low:
            raise ValueError("A sum runs from the lower limit up to the upper limit")
        if high - low >= MAX_TERMS:
            raise ValueError(f"Sums of more than {MAX_TERMS} terms are not supported")
    return Sum(term, (index, low, high))


def _maclaurin(*arguments) -> Expr:
    if len(arguments) != 3:
        raise ValueError("Write a Maclaurin series as maclaurin(f, x, n)")
    function, variable, degree = arguments
    if not isinstance(variable, Symbol):
        raise ValueError("maclaurin(f, x, n) needs a single letter for x")
    degree = _whole(degree, "maclaurin(f, x, n): n", 0, MAX_DEGREE)
    function = function.doit()
    if function.has(Sum):
        raise ValueError("The Maclaurin series of a sum that cannot be added up is not supported")
    # By the definition: the coefficient of x^k is the k-th derivative at 0 over k!. A function
    # that is not defined at 0, or whose derivative is not, has no Maclaurin series (ln(x), 1/x,
    # sqrt(x), |x|); it is refused, not approximated.
    result, derivative = Integer(0), function
    for power in range(degree + 1):
        if derivative.count_ops() > MAX_OPERATIONS:
            raise ValueError("This Maclaurin series is too long to work out")
        try:
            at_zero = derivative.subs(variable, 0)
        except Exception as err:  # SymPy raises several error types for values that do not exist
            raise ValueError(f"{function} has no Maclaurin series") from err
        if at_zero.has(nan, zoo, oo, -oo) or at_zero.has(Derivative, Subs):
            raise ValueError(f"{function} has no Maclaurin series")
        result += simplify(at_zero) / sympy_factorial(power) * variable**power
        derivative = diff(derivative, variable)
    return result


def _coefficient(*arguments) -> Expr:
    if len(arguments) != 3:
        raise ValueError("Write a coefficient as coefficient(p, x, k)")
    polynomial, variable, power = arguments
    if not isinstance(variable, Symbol):
        raise ValueError("coefficient(p, x, k) needs a single letter for x")
    power = _whole(power, "coefficient(p, x, k): k", 0, 50)
    polynomial = expand(polynomial.doit())
    if not polynomial.is_polynomial(variable):
        raise ValueError("coefficient(p, x, k) needs a polynomial in x")
    return polynomial.coeff(variable, power)


def _factorial(*arguments) -> Expr:
    if len(arguments) != 1:
        raise ValueError("Write a factorial as factorial(n)")
    return sympy_factorial(_whole(arguments[0], "factorial(n): n", 0, MAX_FACTORIAL))


SERIES_NAMES = {"sum": _sum, "maclaurin": _maclaurin, "coefficient": _coefficient, "factorial": _factorial}


def parse_series(text: str) -> Expr:
    """Parse one untrusted expression in series mode and add up what can be added up, or raise
    ValueError. A sum SymPy cannot add up stays in the result as a ``Sum``."""
    try:
        result = parse(text, names=SERIES_NAMES, characters=",")
    except TypeError as err:  # a name used without its brackets, or with something that is not maths
        raise ValueError(f"Could not read expression: {text!r}") from err
    if result.has(AppliedUndef):
        raise ValueError(f"Could not read expression: {text!r}")
    return result.doit()


def _added_up(expr: Expr) -> bool:
    return not expr.has(Sum)


def series_equal(expression: str, answer: str) -> bool:
    """True when ``answer`` (ordinary notation) is the value of ``expression`` (series mode). The
    two may be given either way round."""
    values = []
    for text in (expression, answer):
        try:
            values.append(parse(text, exact=True))
        except ValueError:
            values.append(parse_series(text))
    if not all(_added_up(value) for value in values):
        return False
    return is_zero(values[0] - values[1])


def _answer(text: str) -> Expr:
    """An answer is read by the ordinary parser: it cannot contain a sum or a series to be worked out."""
    return parse(text, exact=True)


# ---- forms ----------------------------------------------------------------------------------------

def _factors(expr: Expr) -> list[Expr]:
    """The factors of a product as it was written, with powers opened to their bases."""
    if isinstance(expr, Mul):
        return [part for argument in expr.args for part in _factors(argument)]
    if isinstance(expr, Pow) and expr.exp.is_number:
        return _factors(expr.base)
    return [expr]


def fully_factorised(text: str) -> bool:
    """True when the expression is written as a product (or a single bracket to a power) whose
    brackets cannot be factorised further and have no common number factor left in them."""
    written = parse(text, evaluate=False)
    if not isinstance(written, (Mul, Pow)):
        return False
    brackets = [factor for factor in _factors(written) if isinstance(factor, Add)]
    if not brackets and not any(isinstance(factor, Symbol) for factor in _factors(written)):
        return False
    for bracket in brackets:
        try:
            content, parts = factor_list(expand(bracket))
        except PolynomialError:
            return False
        if abs(content) != 1 or len(parts) != 1 or parts[0][1] != 1:
            return False
    return True


def _terms(expr: Expr) -> list[Expr]:
    """The terms of a sum as written; a number times a bracketed sum is opened into its terms."""
    if isinstance(expr, Add):
        return [part for argument in expr.args for part in _terms(argument)]
    if isinstance(expr, Mul):
        sums = [argument for argument in expr.args if isinstance(argument, Add)]
        others = [argument for argument in expr.args if not isinstance(argument, Add)]
        if len(sums) == 1 and all(other.is_number for other in others):
            return [Mul(*others) * part for part in _terms(sums[0])]
    return [expr]


def in_partial_fractions(text: str) -> bool:
    """True when the expression is written in partial fractions: a sum of terms, each a polynomial
    or a fraction whose denominator is a power of one bracket that cannot be factorised, with a
    numerator of lower degree than that bracket."""
    written = parse(text, evaluate=False)
    terms = [cancel(term.doit()) for term in _terms(written)]
    denominators = [fraction(term)[1] for term in terms]
    letters = set().union(*(denominator.free_symbols for denominator in denominators))
    if not letters:
        return all(term.is_polynomial() for term in terms)
    if len(letters) != 1:
        return False
    (letter,) = letters
    for term in terms:
        numerator, denominator = fraction(term)
        if not denominator.has(letter):
            if not term.is_polynomial(letter):
                return False
            continue
        try:
            _, parts = factor_list(denominator, letter)
            top = Poly(numerator, letter)
        except PolynomialError:
            return False
        if len(parts) != 1 or top.degree() >= Poly(parts[0][0], letter).degree():
            return False
    return True


def in_series_form(text: str, form: str | None) -> bool:
    if form is None:
        return True
    if form not in FORMS:
        raise ValueError(f"unknown series form {form!r}")
    if form == "factorised":
        return fully_factorised(text)
    if form == "partial_fractions":
        return in_partial_fractions(text)
    value = parse(text, exact=True)
    return expand(value) == value


# ---- check kinds ----------------------------------------------------------------------------------

def _value(check: dict) -> str | None:
    value, answer = parse_series(check["expression"]), _answer(check["answer"])
    wrong = f"{check['answer']} is not the value of {check['expression']}"
    if not _added_up(value):
        return f"{check['expression']} could not be added up"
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
    form = check.get("form")
    if form is not None and form not in FORMS:
        raise ValueError(f"unknown series form {form!r}")
    value, answer = parse_series(check["expression"]), _answer(check["answer"])
    if not _added_up(value):
        return f"{check['expression']} could not be added up"
    if not is_zero(value - answer):
        return f"{check['answer']} is not {check['expression']}"
    if not in_series_form(check["answer"], form):
        return f"{check['answer']} is not written in {form.replace('_', ' ')} form"
    return None


def check_series_working(lines: list[str], expected: dict) -> tuple[int | None, bool | None, bool | None]:
    """Lines of working with ``domain: "series"``.

    Returns (index of the first line that does not follow from the one before, or None; whether
    the final answer is correct, or None when no answer is expected; the form flag). Each line
    must have the same value as the line before; a line may still contain a sum. The final line
    is an answer only when it is written without sums or series (the ordinary parser reads it),
    has the value of ``expected["expression"]`` and is in ``expected["form"]`` when one is given.
    The form flag is False for a right value in the wrong form, True when both are right, and
    None when no form was asked or the value is wrong.
    """
    if not lines:
        raise ValueError("Give at least one line of working")
    if len(lines) > MAX_LINES:
        raise ValueError(f"Give at most {MAX_LINES} lines of working")
    if "solutions" in expected:
        raise ValueError("series working has an expression as its answer, not solutions")
    form = expected.get("form")
    if form is not None and form not in FORMS:
        raise ValueError(f"unknown series form {form!r}")
    values = [parse_series(line) for line in lines]
    first_wrong = next(
        (i for i in range(1, len(values))
         if not (_added_up(values[i - 1]) and _added_up(values[i]) and is_zero(values[i - 1] - values[i]))),
        None)
    if "expression" not in expected:
        return first_wrong, None, None
    wanted = parse_series(expected["expression"])
    try:
        final = _answer(lines[-1])
    except ValueError:
        return first_wrong, False, None  # the last line still has a sum or a series in it
    if not _added_up(wanted) or not is_zero(final - wanted):
        return first_wrong, False, None
    if form is None:
        return first_wrong, True, None
    in_form = in_series_form(lines[-1], form)
    return first_wrong, in_form, in_form


KINDS: dict[str, Callable[[dict], str | None]] = {"series_value": _value, "series_expression": _expression}
