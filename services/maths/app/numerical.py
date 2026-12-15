"""Numerical methods for A-Level Mathematics (workstream S6): the trapezium rule and the
Newton-Raphson method. No AI: the engine does the arithmetic the question describes.

``trapezium``: the estimate from equal strips. Given one way: ``function`` (in ``variable``,
default x) with ``lower``, ``upper`` and ``strips``; or ``ordinates`` (the y values, in order) with
the strip ``width``. The function as written must be defined and real on the whole interval.

``newton_raphson``: ``function``, ``start`` and ``steps`` (default 1); the answer is the value
after that many steps of x - f(x)/f'(x). Nothing is ever carried as an approximation. A step
between fractions is exact arithmetic. Any other step (cos 1, e^0.5, a surd) keeps the point as
the exact expression it is, and the next step is worked out from that. Only the one rounding rule
turns the last point into figures, so a value that is not a fraction is compared only to
``decimal_places`` or ``significant_figures``. A gradient of zero, a gradient or a domain edge
that cannot be told from the point, or a step that leaves the function's domain (the last step
included), is an error.

What bounds the work: at most 100 strips and 10 steps; a function of at most 200 operations and
degree 50 as written; no point or value above 1e100 (found in floating point before any exact
work); Newton-Raphson fractions of at most 2,000 digits; and a Newton-Raphson point that is not
a fraction of at most 300 operations (it roughly quadruples at every step, and the next size
is estimated before a step is worked out, so live marking's 5 seconds are kept). Rounding is the engine's one rule
(``content_check._rounded``), which is exact and has its own bound (2,000 figures); both methods
hand it an exact value, never an approximation.
"""
import math

from sympy import (
    Add, Expr, FiniteSet, Float, Interval, Mul, N, Pow, PrecisionExhausted, S, Union, acos, acosh,
    asin, asinh, atan, atanh, cos, cosh, count_ops, exp, lambdify, log, oo, preorder_traversal,
    sin, sinh, tan, tanh,
)

from app.calculus import (
    MAX_SUBSTITUTED_DEGREE, differentiate, number_as_written, piece_domain, read, same, value_at,
    variable_of, written_degree, written_domain,
)

MAX_STRIPS = 100
MAX_STEPS = 10
MAX_SIZE = 200            # operations in the function as written
MAX_VALUE = 1e100         # a value above this is refused before any exact work
MAX_EXACT_DIGITS = 2000   # a Newton-Raphson fraction longer than this is not followed
MAX_POINT_SIZE = 300      # operations in a Newton-Raphson point that is not a fraction
SIGN_FIGURES = 15         # figures that must be right before a sign is read from them
MAX_WORKING = 2000        # significant figures SymPy may use to get those figures right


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


def _exact(value: Expr, what: str) -> Expr:
    """Both methods work in exact values, and the one rounding rule (``content_check._rounded``)
    is exact for them: a fraction wherever its digits are, anything else to figures that are
    right or an error. An approximation has no such guarantee, so it is never handed on."""
    if isinstance(value, Float) or value.has(Float):
        raise ValueError(f"{what} is not exact here, so it is not compared")
    return value


def trapezium_value(check: dict) -> Expr:
    ordinates, width = _ordinates(check)
    value = width / 2 * (ordinates[0] + ordinates[-1] + 2 * sum(ordinates[1:-1], S.Zero))
    return _exact(value, "the trapezium rule estimate")


def _compare(check: dict, value: Expr, what: str) -> str | None:
    answer = number_as_written(check["answer"])
    return None if same(value, answer) else f"{check['answer']} is not {what}"


def trapezium(check: dict) -> str | None:
    return _compare(check, trapezium_value(check), "the trapezium rule estimate")


# What a point that is not a fraction is followed through: sums, products, powers and these.
SMOOTH = (Add, Mul, Pow, exp, log, sin, cos, tan, asin, acos, atan, sinh, cosh, tanh, asinh, acosh,
          atanh)


def _smooth(expr: Expr, what: str) -> None:
    """Away from fractions only smooth functions are followed. |x| has a corner and its gradient
    (the sign of x) a jump, and reading a sign off an exact expression that is close to a jump is
    not a decision ``_sign`` makes: it decides a number, not which side of a jump one is on."""
    for part in preorder_traversal(expr):
        if not (part.is_Atom or isinstance(part, SMOOTH)):
            raise ValueError(f"{what} is only followed between fractions: away from them it "
                             f"must be smooth, and {type(part).__name__.lower()} is not")


def _sign(value: Expr, what: str) -> int:
    """Whether an exact number is negative, zero or positive, decided and not guessed.

    A fraction is compared exactly. Anything else is worked out by SymPy's strict evaluation,
    which raises its precision until the figures are right and says so when it cannot: a
    difference that no number of figures tells from zero is an error, never a zero."""
    if value.is_Rational:
        return 1 if value.is_positive else (-1 if value.is_negative else 0)
    if value.free_symbols or value.is_real is not True:
        raise ValueError(f"{what} is not a real number that can be worked out")
    try:
        figures = value.evalf(SIGN_FIGURES, maxn=MAX_WORKING, strict=True)
    except PrecisionExhausted as err:
        raise ValueError(f"{what} cannot be told from zero") from err
    if figures.is_real is not True or figures == 0:
        raise ValueError(f"{what} cannot be told from zero")
    return 1 if figures > 0 else -1


def _inside(domain, x, point: Expr, what: str) -> None:
    """A point that is not a fraction is inside a domain only when it is clear of every edge.

    SymPy's own membership test compares at a precision of its choosing, which is no proof for a
    point 10^-80 from an edge. Here each edge is decided by ``_sign``; a domain that is not made
    of stretches and single points with numbers for ends is not decided at all."""
    here = f"{x} = {N(point, 8)}"
    pieces = domain.args if isinstance(domain, Union) else (domain,)
    for piece in pieces:
        if isinstance(piece, FiniteSet):
            if any(_sign(point - member, f"how far {here} is from {member}") == 0
                   for member in piece.args):
                return
        elif isinstance(piece, Interval):
            if _on_the_side(point, piece.start, piece.left_open, 1, here) and _on_the_side(
                    point, piece.end, piece.right_open, -1, here):
                return
        elif piece is not S.EmptySet:
            raise ValueError(f"where {what} is defined cannot be decided at {here}")
    raise ValueError(f"{what} is not defined at {here}")


def _on_the_side(point: Expr, edge: Expr, is_open: bool, side: int, here: str) -> bool:
    """The point is on the inner side of one end of a stretch (side 1: the left end)."""
    if edge in (oo, -oo):
        return True
    sign = _sign(point - edge, f"how far {here} is from the edge of the domain at {edge}")
    return sign == side or (sign == 0 and not is_open)


def _whole_domain(make):
    try:
        return make()
    except NotImplementedError as err:
        raise ValueError("where the function is defined cannot be written down, so a point "
                         "that is not a fraction cannot be placed in it") from err


_TOO_LARGE = ("the point is too large to follow exactly: more than "
              f"{MAX_POINT_SIZE} operations after a step")


def _iterate(check: dict) -> Expr:
    """The value after the steps, exactly.

    Nothing is rounded, so nothing is lost. Between fractions a step is exact arithmetic,
    however long the fractions are (x - 1 from 32^50). A step that meets anything else (cos 1,
    e^0.5, a surd) keeps the point as that exact expression, and the next step is worked out
    from it (lead ruling 2026-12-15: nothing is carried as an approximation). For such a point
    the two decisions a step needs are made by ``_sign``: that it is inside the domain, clear of
    every edge, and that the gradient is not zero."""
    x, text, function = _function(check)
    gradient = differentiate(function, x)
    if "start" not in check:
        raise ValueError("start must be given")
    point = _number(check["start"], "start")
    steps = _whole(check.get("steps", 1), "steps", 1, MAX_STEPS)

    def height_at(point: Expr) -> Expr:
        _not_too_large(function, x, point, "the function")
        if not point.is_Rational:
            _smooth(function, "the function")
            _smooth(read(text, evaluate=False), "the function")
            _smooth(gradient, "the gradient")
            _inside(_whole_domain(lambda: written_domain(text, x)), x, point, "the function")
        return value_at(function, x, point, written=text)

    # The point goes into the next one once for every x in the function and its gradient, and
    # once as itself.
    copies = 1 + sum(part == x for expr in (function, gradient) for part in preorder_traversal(expr))
    for _ in range(steps):
        # What bounds the work: a step whose point would be too large is not worked out at all
        # (working it out only to refuse it took up to 26 seconds). Twice the bound, because
        # parts of an estimate can cancel; the point itself is held to the bound below.
        if not point.is_Rational and copies * count_ops(point) > 2 * MAX_POINT_SIZE:
            raise ValueError(_TOO_LARGE)
        height = height_at(point)
        _not_too_large(gradient, x, point, "the gradient")
        if not point.is_Rational:
            _inside(_whole_domain(lambda: piece_domain(gradient, x, S.Reals)), x, point,
                    "the gradient")
        slope = value_at(gradient, x, point, "the gradient")
        here = f"{x} = {N(point, 8)}"
        if _sign(slope, f"the gradient at {here}") == 0:
            raise ValueError(f"the gradient is zero at {here}: the method cannot continue "
                             "from there")
        point = point - height / slope
        if point.is_Rational:
            # What bounds the work: a cubic triples the digits at every step.
            if (abs(int(point.p)).bit_length() + int(point.q).bit_length()
                    ) * 0.30103 > MAX_EXACT_DIGITS:
                raise ValueError("the fractions are too long to follow exactly: more than "
                                 f"{MAX_EXACT_DIGITS} digits")
        elif point.is_real is not True or count_ops(point) > MAX_POINT_SIZE:
            # ... and a point that is not a fraction roughly quadruples.
            raise ValueError(_TOO_LARGE)
    # The value after the last step is an approximation to a root of the function as written,
    # so it is in the function's domain like every point before it.
    height_at(point)
    return point


def newton_raphson_value(check: dict) -> Expr:
    value = _exact(_iterate(check), "the Newton-Raphson value")
    # A value that is not a fraction is an expression nested once for every step. The one
    # rounding rule works it out to figures that are right; a tolerance is judged on a few
    # figures of a difference, and an exact answer would have to equal the expression itself.
    if not value.is_Rational and check.get("decimal_places") is None and check.get(
            "significant_figures") is None:
        raise ValueError("the Newton-Raphson value is not a fraction here: give decimal_places "
                         "or significant_figures to compare it")
    return value


def newton_raphson(check: dict) -> str | None:
    return _compare(check, newton_raphson_value(check), "the Newton-Raphson value")


KINDS = {"trapezium": trapezium, "newton_raphson": newton_raphson}
VALUES = {"trapezium": trapezium_value, "newton_raphson": newton_raphson_value}
