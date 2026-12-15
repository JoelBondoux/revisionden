"""Numerical methods for A-Level Mathematics (workstream S6): the trapezium rule and the
Newton-Raphson method. No AI: the engine does the arithmetic the question describes.

``trapezium``: the estimate from equal strips. Given one way: ``function`` (in ``variable``,
default x) with ``lower``, ``upper`` and ``strips``; or ``ordinates`` (the y values, in order) with
the strip ``width``. The function as written must be defined and real on the whole interval.

``newton_raphson``: ``function``, ``start`` and ``steps`` (default 1); the answer is the value
after that many steps of x - f(x)/f'(x). Each step is written out exactly,
with the point a fraction, and only then worked out, so nothing is lost when the height nearly
cancels against the point. A step between fractions stays a fraction; a fraction that has grown
long, or any other value, is carried on to 60 significant figures and, separately, to 120, and
is only compared as a rounded number, and only when the two agree. A gradient of zero, or a step that leaves the function's domain (the last step
included), is an error.

What bounds the work: at most 100 strips and 10 steps; a function of at most 200 operations and
degree 50 as written; and no point or value above 1e100 (found in floating point before any exact
work).
"""
import math

from sympy import (
    Expr, Float, Integer, Interval, N, PrecisionExhausted, Rational, S, count_ops, lambdify,
)

from app.calculus import (
    MAX_SUBSTITUTED_DEGREE, differentiate, number_as_written, read, same, value_at, variable_of,
    written_degree, written_domain,
)

MAX_STRIPS = 100
MAX_STEPS = 10
MAX_SIZE = 200            # operations in the function as written
MAX_VALUE = 1e100         # a value above this is refused before any exact work
MAX_EXACT_DIGITS = 60     # a fraction longer than this is followed numerically
PRECISION = 60            # significant figures of a value followed numerically (and twice that)
AGREE = Rational(1, 10**(PRECISION - 12))   # how closely the two precisions must agree, relatively
TIE = Rational(1, 10**30)  # a rounded comparison this close to a tie is not decided
# The keys that make an answer a number to compare as one (content_check.ROUNDING; it imports this
# module, so the names are repeated here and a test holds the two together).
ROUNDING = ("tolerance", "decimal_places", "significant_figures")
MAX_WORKING = 1000        # significant figures SymPy may use to get the figures asked for
SEEN = Rational(1, 10**48)      # what 50 significant figures show of an exact value, with margin
MAX_ROUNDED_EXACT = 10**40      # rounding is decided on 50 significant figures (content_check)
MAX_ROUNDED_NUMERIC = 10**15    # ... and a numerical value is trusted to 48, less 30 for a tie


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
        at = float(point)
        value = math.inf if abs(at) > MAX_VALUE else lambdify(x, expr, "math")(at)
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


def _is_numeric(value: Expr) -> bool:
    return isinstance(value, Float) or value.has(Float)


def _magnitude(value: Expr) -> int:
    """The power of ten of a number's first figure (2 for 123.4, -2 for 0.05), exactly: a
    floating point logarithm puts 0.0999...9 in the wrong decade."""
    value = abs(value if value.is_Rational else Rational(str(N(value, 2 * PRECISION))))
    power = len(str(int(value.p))) - len(str(int(value.q)))
    return power if value >= Rational(10) ** power else power - 1


def _comparable(value: Expr, check: dict, numeric: bool | None = None) -> Expr:
    """A value is only compared to a rounding it can be trusted to: not so large that the rounded
    digit is beyond the figures held, and, when followed numerically, not on a rounding boundary."""
    places = check.get("decimal_places")
    if places is None:
        figures = check.get("significant_figures")
        if figures is None or value == 0:
            return value
        places = figures - 1 - _magnitude(value)
    numeric = _is_numeric(value) if numeric is None else numeric
    scaled = (Rational(str(N(value, 2 * PRECISION))) if _is_numeric(value) else value
              ) * Rational(10) ** places
    if scaled.is_real is not True or abs(scaled) >= (
            MAX_ROUNDED_NUMERIC if numeric else MAX_ROUNDED_EXACT):
        raise ValueError("the value is too large to compare to that accuracy")
    distance = abs(scaled - (Integer(int(scaled // 1)) + Rational(1, 2)))
    # A numerical value is not trusted within TIE of a boundary. An exact value is right wherever
    # it is, but the shared rounding (content_check._rounded) reads it to 50 significant figures:
    # a value that is off a boundary by less than those figures show would be rounded as if on it.
    if (distance < TIE) if numeric else (0 < distance < max(abs(scaled), Integer(1)) * SEEN):
        raise ValueError("the value is too close to a rounding boundary to decide")
    return value


def trapezium_value(check: dict) -> Expr:
    ordinates, width = _ordinates(check)
    value = width / 2 * (ordinates[0] + ordinates[-1] + 2 * sum(ordinates[1:-1], S.Zero))
    if value.is_Rational or not any(key in check for key in ROUNDING):
        return _comparable(value, check)
    # Surds and logarithms that nearly cancel: the estimate is settled to figures that are right
    # (or refused) before the shared rounding, which works on 50 figures, sees it.
    return _comparable(Rational(str(_to(value, 2 * PRECISION))), check, numeric=True)


def _compare(check: dict, value: Expr, what: str) -> str | None:
    answer = number_as_written(check["answer"])
    if _is_numeric(value):
        raise ValueError(f"{what} is not a fraction here: give decimal_places or "
                         "significant_figures to compare it")
    return None if same(value, answer) else f"{check['answer']} is not {what}"


def trapezium(check: dict) -> str | None:
    return _compare(check, trapezium_value(check), "the trapezium rule estimate")


def _short(value: Expr) -> bool:
    """A fraction short enough to keep following exactly."""
    return bool(value.is_Rational) and (
        abs(int(value.p)).bit_length() + int(value.q).bit_length()) * 0.30103 <= MAX_EXACT_DIGITS


def _to(value: Expr, precision: int) -> Expr:
    """An exact expression worked out to this many significant figures, or an error: SymPy raises
    its working precision until the figures asked for are right, and says so when it cannot
    (a difference it cannot tell from zero)."""
    try:
        return value.evalf(precision, maxn=MAX_WORKING, strict=True)
    except PrecisionExhausted as err:
        raise ValueError("the value cannot be followed accurately enough to compare it") from err


def _iterate(check: dict, precision: int) -> tuple[Expr, bool]:
    """The value after the steps, and whether every step was exact. Exactness is recorded, not
    read off the value.

    Each step is written out exactly, as point - f(point)/f'(point) with the point a fraction,
    and only then worked out to the precision asked for. Rounding the height first would lose
    everything it has in common with the point (x - 1 from 32^50, and x - e from far further
    than any fixed precision reaches). The one approximation is the point carried to the next
    step, and the caller follows two precisions to see that it does not matter."""
    x, text, function = _function(check)
    gradient = differentiate(function, x)
    if "start" not in check:
        raise ValueError("start must be given")
    point = _number(check["start"], "start")
    steps = _whole(check.get("steps", 1), "steps", 1, MAX_STEPS)
    all_exact = True
    for _ in range(steps):
        _not_too_large(function, x, point, "the function")
        _not_too_large(gradient, x, point, "the gradient")
        height = value_at(function, x, point, written=text)
        slope = value_at(gradient, x, point, "the gradient")
        # Zero, or not told apart from zero: the tangent never meets the axis.
        if slope == 0 or _to(slope, 15) == 0:
            raise ValueError(f"the gradient is zero at {x} = {N(point, 8)}: the method cannot "
                             "continue from there")
        point = point - height / slope
        if not point.is_Rational:
            all_exact = False
            point = Rational(str(_to(point, precision)))
        elif not _short(point):
            all_exact = False
            point = Rational(str(N(point, precision)))
    # The value after the last step is an approximation to a root of the function as written,
    # so it is in the function's domain like every point before it.
    _not_too_large(function, x, point, "the function")
    value_at(function, x, point, written=text)
    return point, all_exact


def _followed(check: dict) -> tuple[Expr, bool]:
    """The value after the steps. A numerical value is followed at two precisions, and is only
    claimed when they agree: a subtraction that cancels (10^70 - (10^70 - e)) loses figures
    silently at one precision, and shows as a disagreement between two."""
    low, exact = _iterate(check, PRECISION)
    if exact:
        return low, True
    high, _ = _iterate(check, 2 * PRECISION)
    # Agreement is judged at the scale the answer is compared at. Significant figures are
    # relative: 5e-60 and -4e-120 are close, and share no figure (the true step was exactly 0).
    # Decimal places and a tolerance are absolute, and there the same two do agree, on 0.
    scale = abs(high) if "significant_figures" in check else max(abs(high), Integer(1))
    if abs(high - low) > scale * AGREE:
        raise ValueError("the value cannot be followed accurately enough to compare it")
    return high, False


def newton_raphson_value(check: dict) -> Expr:
    value, exact = _followed(check)
    tolerance = check.get("tolerance")
    if not exact and tolerance is not None and not tolerance > 10 * max(abs(value), 1) * AGREE:
        raise ValueError("the tolerance is finer than the value is known: it was followed "
                         "numerically, so give a wider tolerance or a rounding")
    return _comparable(value, check, numeric=not exact)


def newton_raphson(check: dict) -> str | None:
    value, exact = _followed(check)
    if not exact:
        raise ValueError("the Newton-Raphson value is not a fraction here: give decimal_places "
                         "or significant_figures to compare it")
    return _compare(check, value, "the Newton-Raphson value")


KINDS = {"trapezium": trapezium, "newton_raphson": newton_raphson}
VALUES = {"trapezium": trapezium_value, "newton_raphson": newton_raphson_value}
