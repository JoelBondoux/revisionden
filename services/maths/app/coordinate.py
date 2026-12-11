"""Coordinate geometry checks for content: the engine builds the line, circle or curve itself.

Each check takes a dict and returns ``None`` when the answer is right, or the reason it is not.
Bad input, and anything the engine cannot decide, raises ``ValueError``: it never passes. No AI
involved. The letters are always x and y. A point is ``[x, y]``; a number may be text ("1/2",
"sqrt(7)"). Everything is read by ``calculus.read``: decimals are exact fractions and the letter e
is Euler's number.

- ``line``: the line is given one way: ``equation``; or ``bisects`` (two points: their
  perpendicular bisector); or ``through`` (a point) with exactly one of ``gradient``,
  ``second_point``, ``parallel_to`` or ``perpendicular_to`` (another line's equation). The
  ``answer`` is the line's equation in any form, and passes when it is that same line: a zero
  multiple, an extra factor or any other curve fails. Optional ``layout``: ``explicit`` (y = ...)
  or ``integer`` (... = 0 with whole-number coefficients). With ``find`` (``gradient``,
  ``y_intercept`` or ``x_intercept``) the answer is that number instead.
- ``circle``: given one way: ``equation``; ``centre`` with ``radius``; ``centre`` with ``through``
  (a point on it); ``diameter`` (its two ends); or ``points`` (three points on it). The ``answer``
  is the circle's equation in any form. With ``find`` (``radius``, ``centre_x`` or ``centre_y``)
  the answer is that number: the engine completes the square. An equation that is not a circle
  (unequal squares, an xy term, a radius squared of zero or less) is an error.
- ``circle_tangent``: a circle (as above) and ``at``, a point that must lie on it. The ``answer``
  is the tangent's equation, with ``layout`` and ``find`` as for ``line``.
- ``intersection``: ``equations`` (two, polynomial in x and y), ``find`` (``x`` or ``y``) and
  ``solutions``: exactly the real values of that coordinate where the two curves meet. Curves
  that meet endlessly often are an error. An equation must be a polynomial as written: one with
  a letter in a denominator, root or function (y = x^2/x) is an error, as it is for a line or
  circle given by its equation.
- ``cartesian``: ``x`` and ``y`` in a ``parameter`` (default t), ``answer`` (an equation in x and
  y). The engine eliminates the parameter (polynomials and fractions of them, and sin, cos and
  tan of the parameter) and the answer must be that curve: a zero multiple, an extra factor or a
  different curve fails. Optional ``parameter_range`` ([lower, upper]). When either coordinate
  has trigonometry both are written in tan(t/2), so a bare parameter beside it (x = t,
  y = sin(t)) is an error. The answer as written must be defined wherever the curve is:
  y = sqrt(x)^4 for the whole of y = x^2 fails, and so does y = x^3/x.

  A parametrisation may trace only part of its curve (x = t^2, y = t^4 gives y = x^2 only for
  x >= 0). The check decides this, and where only part is traced it is an error unless the check
  states the part: ``x_range`` (or ``y_range`` for a curve of the form x = h(y)), a list of
  [lower, upper] stretches with null for no bound, which must be exactly the values the
  parametrisation takes. Where the whole curve is traced a stated range is an error. "Whole" and
  "exactly" are up to a few single points (a hole, an end point). It is decided in two cases: the
  curve is a graph (y = g(x), or x = h(y)), where the part traced is where x (or y) reaches; or
  the parameter is unrestricted and each point of the curve comes from one parameter value (one
  turn of a circle or ellipse). Anything else is an error: the check says it cannot decide.
"""


from sympy import (
    Expr, FiniteSet, Integer, Interval, Poly, S, Symbol, Union, cancel, cos, degree, div, expand,
    expand_trig, factor_list, fraction, oo, pi, resultant, simplify, sin, solve, sqrt, tan,
    together,
)
from sympy.calculus.util import function_range
from sympy.polys.polyerrors import BasePolynomialError, PolynomialError

from app.calculus import letter, read, real_here, written_domain
from app.equation import MAX_DEGREE, refuse_too_large, same_curve
from app.equivalence import is_zero, restricted_parts

X, Y = letter("x"), letter("y")      # the reader's own real variables
Line = tuple[Expr, Expr, Expr]      # (a, b, c): ax + by + c = 0
Circle = tuple[Expr, Expr, Expr]    # (centre x, centre y, radius squared)


def _zero(value: Expr) -> bool:
    return is_zero(value)


def _number(value, name: str) -> Expr:
    """A real number from JSON (a number, or text such as "1/2" or "sqrt(7)")."""
    if isinstance(value, bool) or not isinstance(value, (int, float, str)):
        raise ValueError(f"{name} must be a number")
    # Real in every part, as written (_read's rule): sqrt(-4)*sqrt(-4) is not accepted as -4.
    try:
        number = _read(str(value))
    except ValueError as err:
        if "real numbers" not in str(err):
            raise
        raise ValueError(f"{name} must be a real number") from err
    if read(str(value), evaluate=False).free_symbols:    # as written: 1 + 0/k is not 1
        raise ValueError(f"{name} must be a real number, with no letter in it")
    try:
        return real_here(number, what=name)
    except ValueError as err:
        raise ValueError(f"{name} must be a real number") from err


def _read(text: str) -> Expr:
    """Read an expression to work with, real in every written part. What bounds the work: its size as written is checked
    first (app/equation.py's one rule), since everything here multiplies out, cancels or solves
    what it reads, and a power of a power is short to write and never finishes expanding."""
    written = read(text, evaluate=False)
    refuse_too_large((written,))
    # Coordinate geometry is in real x and y. Every constant part is real as written, here as in
    # a number field: (x - sqrt(-1))^2 + y^2 = 1 completes the square to an imaginary centre and
    # radius 1, and sqrt(-1) - sqrt(-1) is zero only because two parts that are not real cancel.
    try:
        real_here(written)
    except ValueError as err:
        raise ValueError(f"{text.strip()} is not defined in the real numbers as written") from err
    return read(text)


def _point(value, name: str) -> tuple[Expr, Expr]:
    if not isinstance(value, list) or len(value) != 2:
        raise ValueError(f"{name} must be a point: [x, y]")
    return _number(value[0], name), _number(value[1], name)


def _sides(text: str, name: str) -> tuple[str, str]:
    if not isinstance(text, str) or text.count("=") != 1:
        raise ValueError(f"{name} must be an equation with one = sign")
    left, _, right = text.partition("=")
    return left, right


def _polynomial(text: str, name: str) -> Poly:
    """An equation in x and y as the polynomial left - right, or an error when it is not one."""
    left, right = _sides(text, name)
    # Read as written first: x^2/x reads as x, which is defined at 0, but the written curve is
    # not there. A denominator, root or function of a letter makes it not a polynomial equation.
    written = read(left, evaluate=False), read(right, evaluate=False)
    # What bounds the work: the size is read from what is written, before anything is multiplied
    # out. ((x + y)^50)^50 is one short term of degree 2500 that never finishes expanding.
    refuse_too_large(written)
    for side, tree in zip((left, right), written):
        if any(part.free_symbols for part in restricted_parts(tree)):
            raise ValueError(f"{name} is not a polynomial equation in x and y as written: "
                             f"{side.strip()} is not defined everywhere")
    difference = expand(_read(left) - _read(right))
    if not difference.free_symbols <= {X, Y}:
        raise ValueError(f"{name} must be an equation in x and y only")
    try:
        return Poly(difference, X, Y)
    except PolynomialError as err:
        raise ValueError(f"{name} is not a polynomial equation in x and y") from err


def _same_as(curve: Expr, answer) -> bool:
    """The answer is the equation curve = 0 in some form (app/equation.py decides)."""
    if not isinstance(answer, str) or answer.count("=") != 1:
        return False
    # The equation check's own rule, so an answer that is not a number, or is too large to
    # compare, is an error here and never just "wrong". The curve goes as it is: nothing the
    # engine built is printed and read back.
    return same_curve(curve, answer, euler=True)


def _only(check: dict, names: tuple[str, ...], what: str) -> str:
    given = [name for name in names if name in check]
    if len(given) != 1:
        raise ValueError(f"{what} needs exactly one of {', '.join(names)}")
    return given[0]


LINE_FIELDS = ("equation", "bisects", "through", "gradient", "second_point", "parallel_to",
               "perpendicular_to")
CIRCLE_FIELDS = ("equation", "centre", "radius", "through", "diameter", "points")


def _nothing_else(check: dict, fields: tuple[str, ...], used: tuple[str, ...], what: str) -> None:
    """A second, unused way of giving the line or circle is a mistake in the item, not a spare."""
    spare = [name for name in fields if name in check and name not in used]
    if spare:
        raise ValueError(f"{what} is given by {' and '.join(used)}: remove {', '.join(spare)}")


# --- lines ------------------------------------------------------------------------------------

def _line_of_equation(text: str, name: str) -> Line:
    poly = _polynomial(text, name)
    if poly.total_degree() != 1:
        raise ValueError(f"{name} is not the equation of a straight line")
    return poly.coeff_monomial(X), poly.coeff_monomial(Y), poly.coeff_monomial(1)


def _line_through(point: tuple[Expr, Expr], a: Expr, b: Expr) -> Line:
    return a, b, -(a * point[0] + b * point[1])


def _line_of(check: dict) -> Line:
    if "equation" in check or "bisects" in check:
        way = _only(check, ("equation", "bisects", "through"), "a line")
        _nothing_else(check, LINE_FIELDS, (way,), "the line")
        if "equation" in check:
            return _line_of_equation(check["equation"], "equation")
        ends = check["bisects"]
        if not isinstance(ends, list) or len(ends) != 2:
            raise ValueError("bisects must be two points")
        (x0, y0), (x1, y1) = _point(ends[0], "bisects"), _point(ends[1], "bisects")
        if _zero(x1 - x0) and _zero(y1 - y0):
            raise ValueError("bisects needs two different points, not the same point twice")
        return _line_through(((x0 + x1) / 2, (y0 + y1) / 2), x1 - x0, y1 - y0)
    if "through" not in check:
        raise ValueError("a line needs equation, bisects or through")
    point = _point(check["through"], "through")
    way = _only(check, ("gradient", "second_point", "parallel_to", "perpendicular_to"),
                "a line through a point")
    if way == "gradient":
        return _line_through(point, _number(check["gradient"], "gradient"), Integer(-1))
    if way == "second_point":
        other = _point(check["second_point"], "second_point")
        if _zero(other[0] - point[0]) and _zero(other[1] - point[1]):
            raise ValueError("second_point is the same point as through")
        return _line_through(point, other[1] - point[1], point[0] - other[0])
    a, b, _ = _line_of_equation(check[way], way)
    return _line_through(point, a, b) if way == "parallel_to" else _line_through(point, -b, a)


def _line_number(check: dict, line: Line) -> Expr:
    a, b, c = line
    find = check.get("find")
    if find in ("gradient", "y_intercept"):
        if _zero(b):
            raise ValueError(f"a vertical line has no {find.replace('_', ' ')}")
        return -a / b if find == "gradient" else -c / b
    if find == "x_intercept":
        if _zero(a):
            raise ValueError("a horizontal line never crosses the x-axis at one point")
        return -c / a
    raise ValueError("find must be gradient, y_intercept or x_intercept")


def _in_layout(text: str, layout: str) -> bool:
    left, right = _sides(text, "answer")
    if layout == "explicit":
        return left.strip() == "y" and Y not in _read(right).free_symbols
    # integer: everything on the left, equal to zero, with whole-number coefficients.
    if _read(right) != 0:
        return False
    return all(c.is_integer for c in Poly(expand(_read(left)), X, Y).coeffs())


def _line_answer(check: dict, line: Line) -> str | None:
    if "find" in check:
        if _zero(_line_number(check, line) - _read(check["answer"])):
            return None
        return f"{check['answer']} is not the {check['find'].replace('_', ' ')} of the line"
    layout = check.get("layout")
    if layout is not None and layout not in ("explicit", "integer"):
        raise ValueError("layout must be explicit or integer")
    a, b, c = line
    # The same line, by the one "same equation" rule: a zero multiple, an extra factor, a curve
    # or a form restricted differently as written all fail.
    if not _same_as(a * X + b * Y + c, check["answer"]):
        return f"{check['answer']} is not the line"
    if layout and not _in_layout(check["answer"], layout):
        return f"{check['answer']} is not written in the {layout} layout"
    return None


def line_value(check: dict) -> Expr:
    """The number asked of the line, for answers compared as rounded numbers."""
    return _line_number(check, _line_of(check))


def line(check: dict) -> str | None:
    return _line_answer(check, _line_of(check))


# --- circles ----------------------------------------------------------------------------------

def _positive(value: Expr, what: str) -> Expr:
    if (value > 0) != True:
        raise ValueError(f"{what} must be more than zero: this is not a circle")
    return value


def _circle_of_equation(text: str) -> Circle:
    poly = _polynomial(text, "equation")
    k = poly.coeff_monomial(X**2)
    if (poly.total_degree() != 2 or _zero(k) or not _zero(k - poly.coeff_monomial(Y**2))
            or not _zero(poly.coeff_monomial(X * Y))):
        raise ValueError("equation is not the equation of a circle")
    a, b = -poly.coeff_monomial(X) / (2 * k), -poly.coeff_monomial(Y) / (2 * k)
    return a, b, _positive(simplify(a**2 + b**2 - poly.coeff_monomial(1) / k), "radius squared")


def _circle_of(check: dict) -> Circle:
    way = _only(check, ("equation", "centre", "diameter", "points"), "a circle")
    if way != "centre":
        _nothing_else(check, CIRCLE_FIELDS, (way,), "the circle")
    if way == "equation":
        return _circle_of_equation(check["equation"])
    if way == "centre":
        a, b = _point(check["centre"], "centre")
        if _only(check, ("radius", "through"), "a circle with a centre") == "radius":
            return a, b, _positive(_number(check["radius"], "radius"), "radius") ** 2
        px, py = _point(check["through"], "through")
        return a, b, _positive(simplify((px - a)**2 + (py - b)**2), "radius squared")
    points = check[way]
    count = 2 if way == "diameter" else 3
    if not isinstance(points, list) or len(points) != count:
        raise ValueError(f"{way} must be {count} points")
    points = [_point(p, way) for p in points]
    if way == "diameter":
        (x0, y0), (x1, y1) = points
        a, b = (x0 + x1) / 2, (y0 + y1) / 2
        return a, b, _positive(simplify((x1 - x0)**2 + (y1 - y0)**2) / 4, "radius squared")
    # What bounds the work: the centre is written down directly (the standard formula for the
    # circle through three points), never left to a general solver, which did not finish when
    # each coordinate held a different surd.
    (x1, y1), (x2, y2), (x3, y3) = points
    twice_area = x1 * (y2 - y3) + x2 * (y3 - y1) + x3 * (y1 - y2)
    if _zero(twice_area):
        raise ValueError("points lie on one straight line: no circle passes through them")
    s1, s2, s3 = x1**2 + y1**2, x2**2 + y2**2, x3**2 + y3**2
    a = simplify((s1 * (y2 - y3) + s2 * (y3 - y1) + s3 * (y1 - y2)) / (2 * twice_area))
    b = simplify((s1 * (x3 - x2) + s2 * (x1 - x3) + s3 * (x2 - x1)) / (2 * twice_area))
    return a, b, _positive(simplify((x1 - a)**2 + (y1 - b)**2), "radius squared")


def circle_value(check: dict) -> Expr:
    """The number asked of the circle, for answers compared as rounded numbers."""
    a, b, r2 = _circle_of(check)
    numbers = {"radius": sqrt(r2), "centre_x": a, "centre_y": b}
    if check.get("find") not in numbers:
        raise ValueError("find must be radius, centre_x or centre_y")
    return numbers[check["find"]]


def circle(check: dict) -> str | None:
    if "find" in check:
        if _zero(circle_value(check) - _read(check["answer"])):
            return None
        return f"{check['answer']} is not the {check['find'].replace('_', ' ')} of the circle"
    a, b, r2 = _circle_of(check)
    # The same circle is a non-zero multiple of (x - a)^2 + (y - b)^2 - r^2, and nothing else.
    if not _same_as(expand((X - a)**2 + (Y - b)**2 - r2), check["answer"]):
        return f"{check['answer']} is not the circle"
    return None


def _tangent_of(check: dict) -> Line:
    a, b, r2 = _circle_of(check)
    if "at" not in check:
        raise ValueError("a tangent needs at: the point where it touches the circle")
    px, py = _point(check["at"], "at")
    if not _zero((px - a)**2 + (py - b)**2 - r2):
        raise ValueError("at is not on the circle, so there is no tangent there")
    # The tangent is at right angles to the radius, whose direction is (px - a, py - b).
    return _line_through((px, py), px - a, py - b)


def circle_tangent_value(check: dict) -> Expr:
    return _line_number(check, _tangent_of(check))


def circle_tangent(check: dict) -> str | None:
    return _line_answer(check, _tangent_of(check))


# --- where two curves meet --------------------------------------------------------------------

MAX_MEETING_POINTS = 36


def _prove_complete(polys: list[Expr], wanted: Symbol, other: Symbol, values: list[Expr]) -> None:
    """The solver's meeting points are every one, or an error: its word is never taken for it.

    Eliminating the other letter gives one polynomial whose real roots hold every value where
    the curves can meet. Each root is either a value the solver found, or is shown to have no
    real point on both curves there (the two curves, at that value, share no real root). A root
    that is neither means a meeting point was lost.
    """
    unproved = "could not prove that every meeting point was found"
    eliminant = resultant(polys[0], polys[1], other)
    if eliminant == 0:
        raise ValueError("the two curves meet endlessly often")
    try:
        roots = list(dict.fromkeys(Poly(eliminant, wanted).real_roots()))
        for root in roots:
            if any(_zero(root - value) for value in values):
                continue
            here = [Poly(poly.subs(wanted, root), other, extension=True) for poly in polys]
            shared = here[0].gcd(here[1])
            if shared.degree() > 0 and shared.count_roots() > 0:
                raise ValueError(unproved)
    except (BasePolynomialError, NotImplementedError, TypeError) as err:
        raise ValueError(unproved) from err
    if any(not any(_zero(root - value) for root in roots) for value in values):
        raise ValueError(unproved)


def intersection(check: dict) -> str | None:
    equations = check["equations"]
    if not isinstance(equations, list) or len(equations) != 2:
        raise ValueError("equations must be two equations")
    if check.get("find") not in ("x", "y"):
        raise ValueError("find must be x or y")
    wanted = X if check["find"] == "x" else Y
    read_polys = [_polynomial(text, "an equation") for text in equations]
    # What bounds the work: two curves of degrees m and n meet in up to m*n points.
    if read_polys[0].total_degree() * read_polys[1].total_degree() > MAX_MEETING_POINTS:
        raise ValueError(f"the curves are too large to intersect: they could meet in more than "
                         f"{MAX_MEETING_POINTS} points")
    polys = [poly.as_expr() for poly in read_polys]
    found = solve(polys, [X, Y], dict=True)
    values: list[Expr] = []
    for point in found:
        if set(point) != {X, Y} or any(v.free_symbols for v in point.values()):
            raise ValueError("the two curves meet endlessly often")
        real = [v.is_real for v in point.values()]
        if None in real:
            raise ValueError("could not tell whether a meeting point is real")
        if all(real) and not any(_zero(point[wanted] - v) for v in values):
            values.append(point[wanted])
    _prove_complete(polys, wanted, Y if wanted == X else X, values)
    given = [_read(text) for text in check["solutions"]]
    if len(given) == len(values) and all(any(_zero(g - v) for v in values) for g in given) and all(
            any(_zero(g - v) for g in given) for v in values):
        return None
    return f"{check['solutions']} do not match where the curves meet"


# --- parametric to Cartesian ------------------------------------------------------------------

def _parameter(check: dict) -> Symbol:
    name = check.get("parameter", "t")
    if not isinstance(name, str) or len(name) != 1 or not name.isalpha() or name in "xye":
        raise ValueError("parameter must be one letter, not x, y or e")
    return letter(name)


NOT_THE_PARAMETER = "only sin, cos and tan of the parameter itself can be eliminated"


def _angle_degree(expr: Expr, t: Symbol) -> int:
    """What bounds the work of expanding the trigonometry: an upper bound on the degree in
    tan(t/2) that the expansion gives, read from the expression before anything is expanded.
    cos(kt) and sin(kt) are degree 2|k|, tan(kt) twice that; products add, powers multiply, sums
    take the larger. cos(1000000t) is 13 characters and its expansion does not finish.

    An angle must be kt for a whole number k, plus at most a rational multiple of pi: anything
    else cannot be eliminated, and is refused here, unexpanded (a function of a function or a
    sum of many terms did not finish expanding either)."""
    if expr == t:
        return 1
    if not expr.args:
        return 0
    if expr.func in (sin, cos, tan):
        constant, rest = expr.args[0].as_independent(t, as_Add=True)
        multiple, angle = rest.as_coeff_Mul()
        if angle != t or not multiple.is_Integer or not (constant / pi).is_Rational:
            raise ValueError(NOT_THE_PARAMETER)
        return (4 if expr.func == tan else 2) * abs(int(multiple))
    inside = [_angle_degree(argument, t) for argument in expr.args]
    if expr.is_Mul:
        return sum(inside)
    if expr.is_Pow and expr.exp.is_Integer:
        return inside[0] * abs(int(expr.exp))
    return max(inside)


def _rational(expr: Expr, t: Symbol, u: Symbol, trig: bool) -> Expr:
    """The expression as a fraction of polynomials in u: u is t, or tan(t/2) when ``trig``.

    ``trig`` is decided once for both coordinates (either has sin, cos or tan), so u means the
    same thing in each. A coordinate that then still holds the bare parameter (x = t beside
    y = sin(t)) cannot be written in tan(t/2), and is refused."""
    if trig:
        expr = expand_trig(expr.replace(tan, lambda angle: sin(angle) / cos(angle)))
        expr = expr.subs({cos(t): (1 - u**2) / (1 + u**2), sin(t): 2 * u / (1 + u**2)})
        if expr.has(sin, cos) or t in expr.free_symbols:
            raise ValueError(NOT_THE_PARAMETER)
    else:
        expr = expr.subs(t, u)
    expr = cancel(together(expr))
    if not expr.is_rational_function(u):
        raise ValueError("the parameter cannot be eliminated from this by the engine")
    return expr


def _size(expr: Expr, u: Symbol) -> int:
    """The degree of a fraction of polynomials: the larger of its top and bottom degrees."""
    top, bottom = fraction(expr)
    return max(degree(top, u), degree(bottom, u))


def _curve(px: Expr, py: Expr, u: Symbol) -> tuple[Expr, int]:
    """The one polynomial in x and y that the curve satisfies, and how many times it is traced."""
    if u not in px.free_symbols and u not in py.free_symbols:
        raise ValueError("x and y do not change with the parameter: this is a point, not a curve")
    tops = [fraction(together(letter - value))[0] for letter, value in ((X, px), (Y, py))]
    _, factors = factor_list(resultant(tops[0], tops[1], u), X, Y)
    held = [(f, power) for f, power in factors if cancel(f.subs({X: px, Y: py})) == 0]
    if len(held) != 1:
        raise ValueError("could not eliminate the parameter to one curve")
    curve, power = held[0]
    by_x = degree(curve, Y) and _size(px, u) / degree(curve, Y)
    by_y = degree(curve, X) and _size(py, u) / degree(curve, X)
    if {count for count in (by_x, by_y) if count} != {power}:
        raise ValueError("could not tell how many times the parameter traces the curve")
    return curve, power


def _parameter_domain(check: dict):
    if "parameter_range" not in check:
        return S.Reals
    ends = check["parameter_range"]
    if not isinstance(ends, list) or len(ends) != 2:
        raise ValueError("parameter_range must be two ends: [lower, upper]")
    low, high = _number(ends[0], "parameter_range"), _number(ends[1], "parameter_range")
    if (low < high) != True:
        raise ValueError("parameter_range must run from a lower end to a higher end")
    return Interval(low, high)


def _stated(check: dict, name: str):
    """The stated range as a set: a list of [lower, upper] stretches, null meaning no bound."""
    stretches = check[name]
    if not isinstance(stretches, list) or not stretches:
        raise ValueError(f"{name} must be a list of [lower, upper] stretches")
    parts = []
    for stretch in stretches:
        if not isinstance(stretch, list) or len(stretch) != 2:
            raise ValueError(f"{name} must be a list of [lower, upper] stretches")
        low = -oo if stretch[0] is None else _number(stretch[0], name)
        high = oo if stretch[1] is None else _number(stretch[1], name)
        if (low < high) != True:
            raise ValueError(f"each stretch of {name} must run from a lower end to a higher end")
        parts.append(Interval(low, high))
    return Union(*parts)


def _plain(image) -> bool:
    parts = image.args if isinstance(image, Union) else (image,)
    return all(isinstance(part, (Interval, FiniteSet)) for part in parts)


def _part_traced(check: dict, curve: Expr, traced: int, t: Symbol):
    """(axis name, the values the parametrisation reaches on it), or None for the whole curve."""
    domain = _parameter_domain(check)
    # Traced only where both parametric equations are defined as written.
    for text in (check["x"], check["y"]):
        domain = written_domain(text, t, domain)
    if degree(curve, Y) == 1:
        axis, reach = "x", _read(check["x"])
    elif degree(curve, X) == 1:
        axis, reach = "y", _read(check["y"])
    else:
        # Not a graph. Each point comes from one parameter value only when the curve is traced
        # once, and then an unrestricted parameter reaches all of it (bar a few single points).
        missing = S.Reals - domain
        if "parameter_range" in check or traced != 1 or not (
                missing.is_empty or missing.is_FiniteSet):
            raise ValueError("the engine cannot decide whether this traces the whole curve")
        return None
    image = function_range(reach, t, domain)
    if not _plain(image):
        raise ValueError(f"could not work out the values {axis} takes")
    gap = S.Reals - image
    if gap.is_empty or gap.is_FiniteSet:
        return None
    return axis, image


def _lost_by_answer(check: dict, sides: tuple[str, str], t: Symbol) -> str | None:
    """The reason the answer AS WRITTEN leaves out part of the curve, or None when it does not.

    y = sqrt(x)^4 simplifies to y = x^2 but is only there for x >= 0. Where the written answer
    is not defined (for x, then for y) is compared with the values the parametrisation reaches:
    even one point lost fails, the engine's rule everywhere (2x^2/x is not 2x). Anything that
    cannot be decided is an error."""
    domain = _parameter_domain(check)
    for text in (check["x"], check["y"]):
        domain = written_domain(text, t, domain)
    for symbol, name in ((X, "x"), (Y, "y")):
        allowed = S.Reals
        for side in sides:
            allowed = written_domain(side, symbol, allowed)
        gap = S.Reals - allowed
        if gap.is_empty:
            continue
        reach = function_range(_read(check[name]), t, domain)
        if not _plain(reach) or not _plain(gap):
            raise ValueError(f"could not tell whether the answer covers every value {name} takes")
        missed = reach.intersect(gap)
        if not missed.is_empty:
            return (f"{check['answer']} is only part of the curve: as written it is not defined "
                    f"for {name} in {missed}")
    return None


MAX_PARAMETRIC_DEGREE = 8


def cartesian(check: dict) -> str | None:
    t = _parameter(check)
    u = Symbol("u_")
    px, py = _read(check["x"]), _read(check["y"])
    if not (px.free_symbols | py.free_symbols) <= {t}:
        raise ValueError("x and y must be written in the parameter only")
    trig = px.has(sin, cos, tan) or py.has(sin, cos, tan)
    if trig and max(_angle_degree(px, t), _angle_degree(py, t)) > MAX_DEGREE:
        raise ValueError("the curve is too large to eliminate the parameter from: its "
                         f"trigonometry expands to a degree above {MAX_DEGREE}")
    rx, ry = _rational(px, t, u, trig), _rational(py, t, u, trig)
    # What bounds the work: eliminating the parameter grows with these degrees.
    if max(_size(rx, u), _size(ry, u)) > MAX_PARAMETRIC_DEGREE:
        raise ValueError(f"the curve is too large to eliminate the parameter from: degree above "
                         f"{MAX_PARAMETRIC_DEGREE}")
    curve, traced = _curve(rx, ry, u)
    part = _part_traced(check, curve, traced, t)
    stated = [name for name in ("x_range", "y_range") if name in check]
    if part is None and stated:
        raise ValueError("this traces the whole curve: do not state a range")
    if part is not None and stated != [f"{part[0]}_range"]:
        raise ValueError(f"this traces only part of the curve, where {part[0]} is in {part[1]}: "
                         f"state it as {part[0]}_range")

    left, right = _sides(check["answer"], "answer")
    wrong = f"{check['answer']} is not the curve"
    lost = _lost_by_answer(check, (left, right), t)
    if lost is not None:
        return lost
    top = fraction(cancel(together(_read(left) - _read(right))))[0]
    if top == 0 or not top.free_symbols <= {X, Y} or not top.is_polynomial(X, Y):
        return wrong
    quotient, remainder = div(top, curve, X, Y)
    if remainder != 0 or quotient.free_symbols or quotient == 0:   # another curve, extra factor
        return wrong
    if part is not None:
        axis, image = part
        if not image.closure.symmetric_difference(_stated(check, f"{axis}_range").closure).is_empty:
            return f"{axis}_range is not the part of the curve this traces: {axis} is in {image}"
    return None


def _clean_errors(work):
    """SymPy's own polynomial errors become ValueError, so one odd check never stops a run."""
    def run(check: dict):
        try:
            return work(check)
        except BasePolynomialError as err:
            raise ValueError(f"the engine could not work this out: {err}") from err
    return run


KINDS = {
    "line": _clean_errors(line),
    "circle": _clean_errors(circle),
    "circle_tangent": _clean_errors(circle_tangent),
    "intersection": _clean_errors(intersection),
    "cartesian": _clean_errors(cartesian),
}
VALUES = {
    "line": _clean_errors(line_value),
    "circle": _clean_errors(circle_value),
    "circle_tangent": _clean_errors(circle_tangent_value),
}
