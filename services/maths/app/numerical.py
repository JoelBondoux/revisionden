"""Numerical methods for A-Level Mathematics (workstream S6): the trapezium rule and the
Newton-Raphson method. No AI: the engine does the arithmetic the question describes.

``trapezium``: the estimate from equal strips. Given one way: ``function`` (in ``variable``,
default x) with ``lower``, ``upper`` and ``strips``; or ``ordinates`` (the y values, in order) with
the strip ``width``. The function as written must be defined and real on the whole interval.

``newton_raphson``: ``function``, ``start`` and ``steps`` (default 1); the answer is the value
after that many steps of x - f(x)/f'(x). Fractions are followed exactly while they stay short;
anything else is followed to 60 significant figures, and is then only compared as a rounded
number. A gradient of zero, or a step that leaves the function's domain (the last step
included), is an error.

What bounds the work: at most 100 strips and 10 steps; a function of at most 200 operations and
degree 50 as written; and no value above 1e100 (found in floating point before any exact work).
"""
import math

from sympy import Expr, Float, Integer, Interval, N, Rational, S, count_ops, lambdify

from app.calculus import (
    MAX_SUBSTITUTED_DEGREE, differentiate, number_as_written, read, same, value_at, variable_of,
    written_degree, written_domain,
)

MAX_STRIPS = 100
MAX_STEPS = 10
MAX_SIZE = 200            # operations in the function as written
MAX_VALUE = 1e100         # a value above this is refused before any exact work
MAX_EXACT_DIGITS = 60     # a fraction longer than this is followed numerically
PRECISION = 60            # significant figures of a value followed numerically
TIE = Rational(1, 10**30)  # a rounded comparison this close to a tie is not decided
NO_GRADIENT = Rational(1, 10**(PRECISION - 10))   # a gradient this small is not told from zero


def _number(value, name: str) -> Expr:
    """A given that must be a number as written: the one rule (``calculus.number_as_written``)."""
    if isinstance(value, bool) or not isinstance(value, (int, float, str)):
        raise ValueError(f"{name} must be a number")
    return number_as_written(value)


def _whole(value, name: str, low: int, high: int) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or not low <= value <= high:
        raise ValueError(f"{name} must be a whole number from {low} to {high}")
    return value


def _function(check: dict):
    """The function as read and as written, with its variable, after the size bounds."""
    x = variable_of(check)
    if x.name == "e":
        raise ValueError("variable must be one letter, not e (e is Euler's number)")
    text = check.get("function")
    if not isinstance(text, str):
        raise ValueError("function must be given")
    function = read(text)
    written = read(text, evaluate=False)
    if not written.free_symbols <= {x}:
        raise ValueError(f"function must be written in {x} only")
    if count_ops(written) > MAX_SIZE:
        raise ValueError(f"function is too large to follow: more than {MAX_SIZE} operations")
    if written_degree(written) > MAX_SUBSTITUTED_DEGREE:
        raise ValueError(f"function is too large to follow: degree above {MAX_SUBSTITUTED_DEGREE}")
    return x, text, function


def _not_too_large(expr: Expr, x, point: Expr, what: str) -> None:
    """Refuse a value that is out of all proportion, found in floating point so that it costs
    nothing. A floating point error that is not an overflow decides nothing here: the exact
    evaluation that follows makes its own refusal."""
    try:
        value = lambdify(x, expr, "math")(float(point))
    except OverflowError:
        value = math.inf
    except (ValueError, ZeroDivisionError, TypeError):
        return
    if isinstance(value, (int, float)) and not abs(value) <= MAX_VALUE:
        if value != value:        # not a number: the exact evaluation decides
            return
        raise ValueError(f"{what} is too large to follow at {x} = {point}")


def _ordinates(check: dict) -> tuple[list[Expr], Expr]:
    if "ordinates" in check:
        if any(key in check for key in ("function", "lower", "upper", "strips")):
            raise ValueError("give ordinates with width, or a function with its limits and "
                             "strips, not both")
        given = check["ordinates"]
        if not isinstance(given, list) or not 2 <= len(given) <= MAX_STRIPS + 1:
            raise ValueError(f"ordinates must be a list of 2 to {MAX_STRIPS + 1} numbers")
        width = _number(check.get("width"), "width")
        if width.is_positive is not True:
            raise ValueError("width must be a positive number")
        return [_number(value, "each ordinate") for value in given], width
    x, text, function = _function(check)
    lower, upper = _number(check.get("lower"), "lower"), _number(check.get("upper"), "upper")
    if (lower < upper) is not S.true:
        raise ValueError("lower must be less than upper")
    strips = _whole(check.get("strips"), "strips", 1, MAX_STRIPS)
    interval = Interval(lower, upper)
    # The estimate is of an integral, so the function as written is defined on all of the
    # interval, not only at the ordinates (1/x from -1 to 2 has no ordinate at 0).
    if not interval.is_subset(written_domain(text, x, interval)):
        raise ValueError(f"{text} is not defined on all of [{lower}, {upper}]")
    width = (upper - lower) / strips
    points = [lower + k * width for k in range(strips + 1)]
    for point in points:
        _not_too_large(function, x, point, "the function")
    return [value_at(function, x, point, written=text) for point in points], width


def trapezium_value(check: dict) -> Expr:
    ordinates, width = _ordinates(check)
    return width / 2 * (ordinates[0] + ordinates[-1] + 2 * sum(ordinates[1:-1], S.Zero))


def _compare(check: dict, value: Expr, what: str) -> str | None:
    answer = number_as_written(check["answer"])
    if isinstance(value, Float) or value.has(Float):
        raise ValueError(f"{what} is not a fraction here: give decimal_places or "
                         "significant_figures to compare it")
    return None if same(value, answer) else f"{check['answer']} is not {what}"


def trapezium(check: dict) -> str | None:
    return _compare(check, trapezium_value(check), "the trapezium rule estimate")


def _short(value: Expr) -> bool:
    """A fraction short enough to keep following exactly."""
    return bool(value.is_Rational) and (
        abs(int(value.p)).bit_length() + int(value.q).bit_length()) * 0.30103 <= MAX_EXACT_DIGITS


def _iterate(check: dict) -> Expr:
    x, text, function = _function(check)
    gradient = differentiate(function, x)
    if "start" not in check:
        raise ValueError("start must be given")
    point = _number(check["start"], "start")
    steps = _whole(check.get("steps", 1), "steps", 1, MAX_STEPS)
    for _ in range(steps):
        _not_too_large(function, x, point, "the function")
        _not_too_large(gradient, x, point, "the gradient")
        height = value_at(function, x, point, written=text)
        slope = value_at(gradient, x, point, "the gradient")
        if not _short(height) or not _short(slope):
            height, slope = N(height, PRECISION), N(slope, PRECISION)
        # Zero, or not told apart from zero at this precision: the tangent never meets the axis.
        if slope == 0 or abs(N(slope, PRECISION)) < NO_GRADIENT:
            raise ValueError(f"the gradient is zero at {x} = {N(point, 8)}: the method cannot "
                             "continue from there")
        point = point - height / slope
        if not _short(point):
            point = N(point, PRECISION)
    # The value after the last step is an approximation to a root of the function as written,
    # so it is in the function's domain like every point before it.
    _not_too_large(function, x, point, "the function")
    value_at(function, x, point, written=text)
    return point


def _decided(value: Expr, check: dict) -> Expr:
    """A value followed numerically is only compared when its rounding is beyond doubt."""
    if not (isinstance(value, Float) or value.has(Float)):
        return value
    places = check.get("decimal_places")
    if places is None:
        figures = check.get("significant_figures")
        if figures is None or value == 0:
            return value
        places = figures - 1 - int(math.floor(math.log10(abs(float(value)))))
    scaled = Rational(str(N(value, PRECISION))) * Rational(10) ** places
    if abs(scaled - (Integer(int(scaled // 1)) + Rational(1, 2))) < TIE:
        raise ValueError("the value is too close to a rounding boundary to decide")
    return value


def newton_raphson_value(check: dict) -> Expr:
    return _decided(_iterate(check), check)


def newton_raphson(check: dict) -> str | None:
    return _compare(check, _iterate(check), "the Newton-Raphson value")


KINDS = {"trapezium": trapezium, "newton_raphson": newton_raphson}
VALUES = {"trapezium": trapezium_value, "newton_raphson": newton_raphson_value}
