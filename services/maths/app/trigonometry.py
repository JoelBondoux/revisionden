"""Trigonometry checks for content: the engine solves the triangle or the sector itself.

Each check takes a dict and returns ``None`` when the answer is right, or the reason it is not.
Bad input, and anything the engine cannot decide, raises ``ValueError``: it never passes. No AI
involved. Everything is read by ``calculus.read`` (decimals are exact fractions).

- ``triangle``: sides ``a``, ``b``, ``c`` and the angles opposite them ``A``, ``B``, ``C``. Give
  exactly three, at least one a side, and the ``unit`` of the angles (``degrees`` or ``radians``).
  ``find`` is one of the other three, or ``area``. The engine chooses the cosine rule, the sine
  rule or (1/2)ab sin C itself. Lengths that make no triangle, or angles that reach 180 degrees,
  are errors. Two sides and an angle that is not between them can fit two triangles: that is an
  error unless ``case`` says whether the unknown angle opposite the other given side is ``acute``
  or ``obtuse``.
- ``trig_graph``: ``function`` of the form a + b sin(cx + d) (or cos or tan) in x, and the ``unit``
  x is measured in. ``find``: ``period``, ``amplitude``, ``maximum`` or ``minimum`` (the last three
  not for tan). Anything that is not one plain wave is an error, and it must be one as written:
  3 + 2sin(x)*x/x and 3 + 2sin(x) + 0*tan(x) are errors.
- ``sector``: exactly two of ``radius``, ``angle``, ``arc_length`` and ``area``, with the ``unit``
  of the angle. ``find`` is one of the other two, or ``perimeter`` or ``segment_area``. The angle
  must be more than zero and at most a full turn.
"""

from sympy import (
    Abs, Expr, Function, Poly, S, Symbol, acos, asin, cos, pi, preorder_traversal, simplify, sin,
    sqrt, tan,
)
from sympy.polys.polyerrors import BasePolynomialError

from app.calculus import letter, number_as_written, parts_domain, read, worked_out
from app.equivalence import restricted_parts, same_value

SIDES, ANGLES = ("a", "b", "c"), ("A", "B", "C")
UNITS = ("degrees", "radians")


def _is(relation) -> bool:
    """A SymPy comparison that is known to hold."""
    return relation == True  # noqa: E712  (a SymPy relation, not a Python bool)


def _number(check: dict, name: str) -> Expr:
    text = check[name]
    if not isinstance(text, str):
        raise ValueError(f"{name} must be a number written as text")
    read(text)                               # the reader's own refusals, in its own words
    try:
        return number_as_written(text)       # the engine's one rule: no letter, real in every part
    except ValueError as err:
        raise ValueError(f"{name} must be a real number, with no letter in it") from err


def _positive(check: dict, name: str) -> Expr:
    number = _number(check, name)
    if not _is(number > 0):
        raise ValueError(f"{name} must be more than zero")
    return number


def _unit(check: dict) -> str:
    if check.get("unit") not in UNITS:
        raise ValueError("unit must be degrees or radians")
    return check["unit"]


def _radians(value: Expr, unit: str) -> Expr:
    return value * pi / 180 if unit == "degrees" else value


def _in_unit(value: Expr, unit: str) -> Expr:
    return simplify(value * 180 / pi) if unit == "degrees" else simplify(value)


def _compare(check: dict, value: Expr, what: str) -> str | None:
    # A number as written, like the givens: no letter in it (6x/x is not 6), and real in every
    # part (6 + sqrt(-1) - sqrt(-1) is not 6).
    if same_value(value, number_as_written(check["answer"])):
        return None
    return f"{check['answer']} is not {what}"


# --- triangles --------------------------------------------------------------------------------

def _other(names: tuple[str, ...], *known: str) -> list[str]:
    return [name for name in names if name not in known]


def _angle_from_sides(opposite: Expr, first: Expr, second: Expr) -> Expr:
    return acos((first**2 + second**2 - opposite**2) / (2 * first * second))


def _solve_triangle(check: dict) -> tuple[dict, dict]:
    """Every side and every angle (in radians) of the triangle the check gives."""
    given_sides = [name for name in SIDES if name in check]
    given_angles = [name for name in ANGLES if name in check]
    if len(given_sides) + len(given_angles) != 3 or not given_sides:
        raise ValueError("a triangle needs exactly three of its sides and angles, "
                         "at least one of them a side")
    case = check.get("case")
    if case not in (None, "acute", "obtuse"):
        raise ValueError("case must be acute or obtuse")
    sides = {name: _positive(check, name) for name in given_sides}
    angles = {}
    if given_angles:
        unit = _unit(check)
        for name in given_angles:
            angles[name] = _radians(_positive(check, name), unit)
            if not _is(angles[name] < pi):
                raise ValueError(f"angle {name} must be less than 180 degrees")
    ambiguous = False
    if len(sides) == 3:
        a, b, c = (sides[name] for name in SIDES)
        if not (_is(a + b > c) and _is(a + c > b) and _is(b + c > a)):
            raise ValueError("these three lengths do not make a triangle")
    elif len(sides) == 2:
        [angle_name] = given_angles
        [missing] = _other(SIDES, *given_sides)
        first, second = (sides[name] for name in given_sides)
        if angle_name.lower() == missing:      # the angle between the two sides: cosine rule
            sides[missing] = sqrt(first**2 + second**2 - 2 * first * second * cos(
                angles[angle_name]))
        else:                                   # an angle opposite one of them: sine rule
            opposite = sides[angle_name.lower()]
            [other_side] = _other(tuple(given_sides), angle_name.lower())
            sine = sides[other_side] * sin(angles[angle_name]) / opposite
            if _is(sine > 1):
                raise ValueError("no triangle has these two sides and this angle")
            if not _is(sine <= 1):
                raise ValueError("could not tell whether these make a triangle")
            acute = asin(sine)
            fits = [candidate for candidate in ([acute] if _is(sine >= 1) else [acute, pi - acute])
                    if _is(angles[angle_name] + candidate < pi)]
            if not fits:
                raise ValueError("no triangle has these two sides and this angle")
            if len(fits) == 2:
                ambiguous = True
                if case is None:
                    raise ValueError("two triangles fit these two sides and this angle: say "
                                     "which with case (acute or obtuse)")
                chosen = fits[0] if case == "acute" else fits[1]
            else:
                chosen = fits[0]
            angles[other_side.upper()] = chosen
            last = pi - angles[angle_name] - chosen
            sides[missing] = opposite * sin(last) / sin(angles[angle_name])
    else:
        [side_name] = given_sides
        [missing_angle] = _other(ANGLES, *given_angles)
        last = pi - sum(angles.values())
        if not _is(last > 0):
            raise ValueError("the two angles reach 180 degrees, so there is no triangle")
        angles[missing_angle] = last
        ratio = sides[side_name] / sin(angles[side_name.upper()])
        for name in _other(SIDES, side_name):
            sides[name] = ratio * sin(angles[name.upper()])
    if case is not None and not ambiguous:
        raise ValueError("case is only for two sides and an angle that fit two triangles")
    for name in ANGLES:
        if name not in angles:
            others = _other(SIDES, name.lower())
            angles[name] = _angle_from_sides(sides[name.lower()], sides[others[0]], sides[others[1]])
    return sides, angles


def triangle_value(check: dict) -> Expr:
    find = check.get("find")
    if find not in (*SIDES, *ANGLES, "area"):
        raise ValueError("find must be a side (a, b, c), an angle (A, B, C) or area")
    if find in check:
        raise ValueError(f"{find} is given, so it cannot be what the question asks for")
    unit = _unit(check) if find in ANGLES else None
    sides, angles = _solve_triangle(check)
    if find == "area":
        return simplify(sides["a"] * sides["b"] * sin(angles["C"]) / 2)
    if find in SIDES:
        return simplify(sides[find])
    return _in_unit(angles[find], unit)


def triangle(check: dict) -> str | None:
    return _compare(check, triangle_value(check), f"{check['find']} for this triangle")


# --- sectors ----------------------------------------------------------------------------------

SECTOR_GIVEN = ("radius", "angle", "arc_length", "area")


def sector_value(check: dict) -> Expr:
    given = [name for name in SECTOR_GIVEN if name in check]
    if len(given) != 2:
        raise ValueError("a sector needs exactly two of radius, angle, arc_length and area")
    unit = _unit(check)
    find = check.get("find")
    if find not in (*SECTOR_GIVEN, "perimeter", "segment_area"):
        raise ValueError("find must be radius, angle, arc_length, area, perimeter or segment_area")
    if find in given:
        raise ValueError(f"{find} is given, so it cannot be what the question asks for")
    known = {name: _positive(check, name) for name in given}
    if "angle" in known:
        known["angle"] = _radians(known["angle"], unit)
    if "radius" in known and "angle" in known:
        radius, angle = known["radius"], known["angle"]
    elif "radius" in known:
        radius = known["radius"]
        angle = known["arc_length"] / radius if "arc_length" in known else 2 * known["area"] / radius**2
    elif "angle" in known:
        angle = known["angle"]
        radius = known["arc_length"] / angle if "arc_length" in known else sqrt(2 * known["area"] / angle)
    else:
        radius = 2 * known["area"] / known["arc_length"]
        angle = known["arc_length"] / radius
    if not _is(angle <= 2 * pi):
        raise ValueError("the angle of a sector must be at most a full turn")
    answers = {
        "radius": radius,
        "angle": _in_unit(angle, unit),
        "arc_length": radius * angle,
        "area": radius**2 * angle / 2,
        "perimeter": 2 * radius + radius * angle,
        "segment_area": radius**2 * (angle - sin(angle)) / 2,
    }
    return simplify(answers[find])


def sector(check: dict) -> str | None:
    return _compare(check, sector_value(check), f"the {check['find'].replace('_', ' ')}")


# --- graphs of sine, cosine and tangent ---------------------------------------------------------

def _restricted_as_written(tree: Expr):
    """The parts ``restricted_parts`` lists (denominators, roots, functions), left as written."""
    for part in preorder_traversal(tree):
        if part.is_Pow and part.exp.is_Integer and part.exp > 0:
            continue
        if part.is_Pow or isinstance(part, Function):
            yield part


def _plain_as_written(text: str, what: str, form: str, waves: int | None = None) -> None:
    """The expression AS WRITTEN is nothing but the plain form: no letter in a denominator, root
    or other function, and (for a graph) one wave written once.

    3 + 2sin(x)*x/x and 3 + 2sin(x) + 0*tan(x) both read as 3 + 2sin(x), but as written neither
    is defined everywhere, so the engine would be answering for a different function."""
    written = read(text, evaluate=False)
    # Real in every part as written: a constant that is not real does not cancel away.
    try:
        parts_domain([part for part in restricted_parts(written) if not part.free_symbols],
                     letter("x"), S.Reals, text)
    except ValueError as err:
        raise ValueError(f"every number in {what} must be real as written") from err
    # Counted on the tree as written, with nothing worked out: worked out, sin(x + pi) is
    # -sin(x), a product, and would not be seen as the one wave it is.
    hidden = [part for part in _restricted_as_written(written)
              if part.free_symbols and not isinstance(part, (sin, cos, tan))]
    inside = [part for wave in written.atoms(sin, cos, tan)
              for part in _restricted_as_written(wave.args[0]) if part.free_symbols]
    count = sum(1 for part in _restricted_as_written(written)
                if isinstance(part, (sin, cos, tan)))
    if hidden or inside or (waves is not None and count != waves):
        raise ValueError(f"{what} must have the form {form} as written")


def trig_graph_value(check: dict) -> Expr:
    """Period, amplitude, greatest or least value of a + b f(cx + d), f one of sin, cos, tan."""
    unit = _unit(check)
    find = check.get("find")
    if find not in ("period", "amplitude", "maximum", "minimum"):
        raise ValueError("find must be period, amplitude, maximum or minimum")
    x = letter("x")
    function = read(check["function"])
    if not function.free_symbols <= {x}:
        raise ValueError("the function must be written in x only")
    # The wave as written: SymPy rewrites tan(x + pi/2) as -cot(x) and 2sin(x + pi) as -2sin(x),
    # which are the same graphs but no longer the form the item wrote.
    written = read(check["function"], evaluate=False)
    waves = written.atoms(sin, cos, tan)
    if len(waves) != 1:
        raise ValueError("the function must have exactly one sin, cos or tan in it, as written")
    _plain_as_written(check["function"], "the function", "a + b sin(cx + d)", waves=1)
    [wave] = waves
    stand_in = Symbol("w_", real=True)
    try:
        outside = Poly(worked_out(written.xreplace({wave: stand_in})), stand_in)
        inside = Poly(worked_out(wave.args[0]), x)
    except BasePolynomialError as err:
        raise ValueError("the function must have the form a + b sin(cx + d)") from err
    if outside.degree() != 1 or inside.degree() != 1 or outside.free_symbols_in_domain:
        raise ValueError("the function must have the form a + b sin(cx + d), or with cos or tan")
    b, a = outside.all_coeffs()
    rate = inside.all_coeffs()[0]
    full_turn = (360 if unit == "degrees" else 2 * pi) / (2 if wave.func == tan else 1)
    if find == "period":
        return simplify(full_turn / Abs(rate))
    if wave.func == tan:
        raise ValueError("a tangent graph has no amplitude, greatest value or least value")
    return simplify({"amplitude": Abs(b), "maximum": a + Abs(b), "minimum": a - Abs(b)}[find])


def trig_graph(check: dict) -> str | None:
    return _compare(check, trig_graph_value(check), f"the {check['find']} of the graph")


KINDS = {"triangle": triangle, "sector": sector, "trig_graph": trig_graph}
VALUES = {"triangle": triangle_value, "sector": sector_value, "trig_graph": trig_graph_value}
