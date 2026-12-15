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
- ``trig_solve``: ``equation`` in one letter, ``interval`` ([lower, upper]) and ``unit``; optional
  ``ends`` (``closed``, the default, ``open``, ``left_open``, ``right_open``) and
  ``decimal_places`` or ``significant_figures``. ``solutions`` must be exactly the solutions in
  the interval. Each must satisfy the equation as written; the exact set is cross-checked against
  a fine numeric scan, and a mismatch is an error. A rounded solution within rounding of an end
  is an error unless ``ends`` is stated.
- ``harmonic_form``: ``expression`` a cos x + b sin x (plus a constant), the ``target`` form
  (``cos_minus`` for R cos(x - alpha), ``cos_plus``, ``sin_plus``, ``sin_minus``) and ``unit``.
  ``find``: ``R``, ``alpha`` (between 0 and a right angle, else an error), ``maximum``, ``minimum``.
  The expression must have that form as written: 3cos(x) + 4sin(x) + 0/x is an error.
- ``small_angle``: ``expression`` in sin, cos and tan of multiples of x. The engine replaces
  sin kx and tan kx by kx and cos kx by 1 - (kx)^2/2; the answer is the result. Each angle must
  be a multiple of x as written, and the answer as written must be defined wherever the
  expression is for small angles (within 0.1 of zero): 2x^3/x is not 2x^2.
- ``sector``: exactly two of ``radius``, ``angle``, ``arc_length`` and ``area``, with the ``unit``
  of the angle. ``find`` is one of the other two, or ``perimeter`` or ``segment_area``. The angle
  must be more than zero and at most a full turn.
"""

from sympy import (
    Abs, Expr, Function, Interval, Poly, Rational, S, Symbol, acos, asin, atan, cancel, cos, cot,
    nan, oo, pi, preorder_traversal, simplify, sin, sqrt, tan, together, zoo,
)
from sympy.polys.polyerrors import BasePolynomialError

from app.calculus import (
    SCAN, CompletenessNotProved, as_written, defined_wherever, highest_power, letter, number_as_written,
    parts_domain, read, roots_in, scanned_roots, worked_out, written_domain,
)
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


def _compare(check: dict, value: Expr, what: str, number: bool = True) -> str | None:
    # A number as written, like the givens: no letter in it (6x/x is not 6), and real in every
    # part (6 + sqrt(-1) - sqrt(-1) is not 6). An answer that is an expression in the letter
    # (a small-angle approximation) is read as one; where it is defined is its method's check.
    answer = number_as_written(check["answer"]) if number else read(check["answer"])
    if same_value(value, answer):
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


# --- trigonometric equations in an interval ---------------------------------------------------

TRIG = (sin, cos, tan)
MAX_TURNS = 12          # of any one wave across the interval
MAX_WAVE_POWER = 6
ENDS = {"closed": (False, False), "open": (True, True), "left_open": (True, False),
        "right_open": (False, True)}


def _letter(check: dict) -> Symbol:
    name = check.get("variable", "x")
    if not isinstance(name, str) or len(name) != 1 or not name.isalpha() or name == "e":
        raise ValueError("variable must be one letter, not e")
    return letter(name)


def _worked_in_radians(tree: Expr, unit: str) -> Expr:
    """A tree as written, worked out from the inside with every angle turned into radians FIRST.

    In degrees sin(x + pi) is the sine of (x + 3.14...) degrees. Worked out before the angle is
    converted, SymPy uses the radian identity and makes it -sin(x), a different equation.
    A cotangent that working out produces (tan(x + pi/2)) is written as cos over sin.
    """
    if not tree.args:
        return tree
    parts = [_worked_in_radians(part, unit) for part in tree.args]
    if isinstance(tree, TRIG) and unit == "degrees":
        parts = [parts[0] * pi / 180]
    worked = tree.func(*parts)
    # Not a number anywhere: asked of every part once its angles are converted, since a part
    # that is infinite can vanish from the whole (1/tan(90) in degrees works out to 0).
    if worked.has(zoo, nan, oo, -oo):
        raise ValueError("the equation is not a number everywhere: it divides by zero")
    return worked.replace(cot, lambda angle: cos(angle) / sin(angle))


def trig_solutions(check: dict) -> list[Expr]:
    """Exactly the solutions of the equation in the interval, proved complete or an error."""
    solutions, gap = _solutions(check)
    if gap is not None:
        raise gap
    return solutions


def _solutions(check: dict):
    """(the solutions found, None when they are proved to be all of them, else why not)."""
    unit, x = _unit(check), _letter(check)
    text = check["equation"]
    if not isinstance(text, str) or text.count("=") != 1:
        raise ValueError("equation must have exactly one = sign")
    left, _, right = text.partition("=")
    # The equation in radians, from what is written: angles are converted before anything is
    # worked out, so no radian identity is used on an angle given in degrees, and no constant is
    # called zero because it would be zero in radians (sin(pi) in degrees is not). The refusal
    # of what is not a number is made there too, on every part after the conversion.
    written = as_written(left), as_written(right)
    in_radians = _worked_in_radians(written[0], unit) - _worked_in_radians(written[1], unit)
    if not in_radians.free_symbols <= {x} or not any(
            x in wave.free_symbols for wave in in_radians.atoms(*TRIG)):
        raise ValueError(f"equation must be a trigonometric equation in {x} only")
    stand_ins = {wave: Symbol(f"w{n}_") for n, wave in enumerate(in_radians.atoms(*TRIG))}
    if unit == "degrees" and x in in_radians.subs(stand_ins).free_symbols:
        raise ValueError("with degrees, the unknown may only appear inside sin, cos and tan")
    if same_value(in_radians, read("0")):
        raise ValueError("the equation is true for every value, so it has no set of solutions")
    ends = check.get("interval")
    if not isinstance(ends, list) or len(ends) != 2:
        raise ValueError("interval must be two ends: [lower, upper]")
    low, high = (_number({"end": end}, "end") for end in ends)
    if not _is(low < high):
        raise ValueError("interval must run from a lower end to a higher end")
    if check.get("ends", "closed") not in ENDS:
        raise ValueError("ends must be closed, open, left_open or right_open")
    left_open, right_open = ENDS[check.get("ends", "closed")]
    span = Interval(low, high, left_open, right_open)
    # What bounds the work, refused before any solving: every angle is a multiple of the unknown
    # plus a constant; the interval holds only so many turns of any wave (each turn is a few
    # solutions, and the scan must be fine enough to see them all); and powers stay small.
    for wave in in_radians.atoms(*TRIG):
        if not wave.free_symbols:
            continue                            # sin(1) is a number, not a wave
        try:
            inside = Poly(wave.args[0], x)
        except BasePolynomialError as err:
            raise ValueError(f"each angle must be a multiple of {x} plus a constant") from err
        if inside.degree() != 1:
            raise ValueError(f"each angle must be a multiple of {x} plus a constant")
        turns = Abs(inside.all_coeffs()[0]) * (high - low) / (2 * pi)
        if not _is(turns <= MAX_TURNS):
            raise ValueError(f"too many turns of {wave.func.__name__} in the interval to solve: "
                             f"more than {MAX_TURNS}")
    if highest_power(in_radians) > MAX_WAVE_POWER:
        raise ValueError(f"the equation is too large to solve: powers above {MAX_WAVE_POWER}")
    # Every root on the interval, by the one root finder (calculus.roots_in): factor by factor,
    # (2 sin x + 1)(sin x - 1) = 0 is two plain equations, each checked against the scan.
    gap = None
    try:
        found = roots_in(in_radians, x, span)
    except CompletenessNotProved as not_proved:
        gap, found = not_proved, not_proved.roots
    except ValueError as err:
        raise ValueError("the engine could not solve this equation completely on the "
                         f"interval: {err}") from err
    # A solution must satisfy the equation as written: every part real and finite there.
    parts = [_worked_in_radians(piece, unit) for side in written
             for piece in _restricted_as_written(side)]
    kept, ruled_out = [], []
    for solution in found:
        values = [part.subs(x, solution) for part in parts]
        if all(value.is_real is not False and not value.has(zoo, nan, oo, -oo) for value in values):
            kept.append(simplify(solution))
        else:
            ruled_out.append(float(solution))
    # Cross-check by scanning: the exact set must be the whole set, or it is an error.
    low_f, high_f = float(low), float(high)
    tolerance = (high_f - low_f) / SCAN
    # An open end that is itself a root is left out, and so is its trace in the scan. A root
    # that is merely close to an open end is inside the interval and stays.
    def root_at(end: Expr) -> bool:
        value = in_radians.subs(x, end)
        return not value.has(zoo, nan, oo, -oo) and same_value(value, read("0"))
    drop_low, drop_high = left_open and root_at(low), right_open and root_at(high)
    # A value ruled out as written (sin(2x) sin(x)/sin(x) at 0) is still a root of the worked-out
    # equation the scan reads: the scan's trace of it is not a missing solution.
    scanned = [root for root in scanned_roots(in_radians, x, low_f, high_f)
               if not (drop_low and abs(root - low_f) < tolerance / 10)
               and not (drop_high and abs(root - high_f) < tolerance / 10)
               and not any(abs(root - value) < tolerance / 10 for value in ruled_out)]
    exact = [float(solution) for solution in kept]
    if len(scanned) != len(exact) or any(
            min((abs(root - value) for value in exact), default=1) > tolerance for root in scanned):
        raise ValueError("could not prove that the set of solutions is complete on the interval")
    return sorted(kept, key=float), gap


def _near_an_end(check: dict, solutions: list[Expr], steps: list) -> bool:
    low, high = (float(_number({"end": end}, "end")) for end in check["interval"])
    return any(abs(float(s) - low) < step or abs(float(s) - high) < step
               for s, step in zip(solutions, steps))


def trig_solve(check: dict) -> str | None:
    solutions, gap = _solutions(check)
    given = [read(text) for text in check["solutions"]]
    wrong = f"{check['solutions']} are not the solutions of {check['equation']} in the interval"
    rounding = [key for key in ("decimal_places", "significant_figures") if key in check]
    if len(rounding) > 1:
        raise ValueError("give decimal_places or significant_figures, not both")
    if not rounding:
        if len(given) == len(solutions) and all(
                any(same_value(g, s) for s in solutions) for g in given) and all(
                any(same_value(s, g) for g in given) for s in solutions):
            return _certified(gap)
        return wrong
    from app.content_check import _exact_decimal, _rounded     # the one rounding rule

    rounded = [_rounded(solution, check) for solution in solutions]
    steps = [abs(float(r.as_tuple().exponent and 10 ** r.as_tuple().exponent or 1)) for r in rounded]
    if "ends" not in check and _near_an_end(check, solutions, steps):
        raise ValueError("a solution is within rounding of an end of the interval: say with "
                         "ends whether the ends are included")
    written = [_exact_decimal(g) for g in given]
    # An answer that is not a terminating decimal is not a rounded value (and does not sort).
    if not any(g.is_nan() for g in written) and sorted(rounded) == sorted(written):
        return _certified(gap)
    return wrong


def _certified(gap) -> None:
    """The answers match every solution found: a pass only when that set is proved complete."""
    if gap is not None:
        raise gap
    return None


# --- a cos x + b sin x as R cos(x - alpha) ----------------------------------------------------

TARGETS = {
    # target: (sign of the cos coefficient, sign of the sin coefficient, alpha from (p, q))
    "cos_minus": (1, 1, lambda p, q: atan(q / p)),       # R cos(x - alpha)
    "cos_plus": (1, -1, lambda p, q: atan(-q / p)),      # R cos(x + alpha)
    "sin_plus": (1, 1, lambda p, q: atan(p / q)),        # R sin(x + alpha)
    "sin_minus": (-1, 1, lambda p, q: atan(-p / q)),     # R sin(x - alpha)
}


def harmonic_form_value(check: dict) -> Expr:
    unit = _unit(check)
    find = check.get("find")
    if find not in ("R", "alpha", "maximum", "minimum"):
        raise ValueError("find must be R, alpha, maximum or minimum")
    if check.get("target") not in TARGETS:
        raise ValueError("target must be cos_minus, cos_plus, sin_plus or sin_minus")
    x = _letter(check)
    expression = read(check["expression"])
    if not expression.atoms(*TRIG) == {cos(x), sin(x)}:
        raise ValueError(f"expression must have the form a cos({x}) + b sin({x})")
    written = read(check["expression"], evaluate=False)
    if written.atoms(*TRIG) != {cos(x), sin(x)}:           # 0*tan(x) is still written there
        raise ValueError(f"expression must have the form a cos({x}) + b sin({x}) as written")
    _plain_as_written(check["expression"], "expression", f"a cos({x}) + b sin({x})")
    c, s_ = Symbol("c_"), Symbol("s_")
    try:
        poly = Poly(expression.subs({cos(x): c, sin(x): s_}), c, s_)
    except BasePolynomialError as err:
        raise ValueError("expression must have the form a cos(x) + b sin(x)") from err
    p, q, constant = poly.coeff_monomial(c), poly.coeff_monomial(s_), poly.coeff_monomial(1)
    if poly.total_degree() != 1 or any(v.free_symbols or v.is_real is not True
                                       for v in (p, q, constant)):
        raise ValueError("expression must have the form a cos(x) + b sin(x), with numbers a and b")
    sign_p, sign_q, alpha_of = TARGETS[check["target"]]
    if not (_is(p * sign_p > 0) and _is(q * sign_q > 0)):
        raise ValueError("this target does not give alpha between 0 and a right angle for "
                         "this expression: choose the one that does")
    size = sqrt(p**2 + q**2)
    answers = {"R": size, "alpha": _in_unit(alpha_of(p, q), unit), "maximum": constant + size,
               "minimum": constant - size}
    return simplify(answers[find])


def harmonic_form(check: dict) -> str | None:
    return _compare(check, harmonic_form_value(check), f"{check['find']} for this form")


# --- small-angle approximations ---------------------------------------------------------------

MAX_SMALL_POWER = 12


def small_angle_approximation(check: dict) -> Expr:
    """The expression with sin kx and tan kx replaced by kx, and cos kx by 1 - (kx)^2/2."""
    x = _letter(check)
    expression = read(check["expression"])
    # The expression as written is real somewhere among small angles: asked here, so that the
    # exact answer and the rounded one (which never reaches ``small_angle``) are held to it alike.
    if written_domain(check["expression"], x, SMALL) is S.EmptySet:
        raise ValueError(f"{check['expression']} is not defined for any small angle")
    waves = expression.atoms(*TRIG)
    if not expression.free_symbols <= {x} or not waves:
        raise ValueError(f"expression must contain sin, cos or tan of a multiple of {x}")
    # What bounds the work: the powers multiplied out once the waves are replaced.
    if highest_power(expression) > MAX_SMALL_POWER:
        raise ValueError(f"the expression is too large to approximate: powers above "
                         f"{MAX_SMALL_POWER}")
    # Each angle a multiple of the letter as written: sin(x^2/x) reads as sin(x) but is not it.
    for wave in read(check["expression"], evaluate=False).atoms(*TRIG):
        if any(part.free_symbols for part in restricted_parts(wave.args[0])):
            raise ValueError(f"each angle must be a multiple of {x} as written")
    swaps = {}
    for wave in waves:
        angle = wave.args[0]
        multiple = cancel(angle / x)
        if multiple.free_symbols or multiple.is_real is not True or multiple == 0:
            raise ValueError(f"each angle must be a multiple of {x}")
        swaps[wave] = 1 - angle**2 / 2 if wave.func == cos else angle
    # ... and a multiple of the letter as written: sin(x + pi) is worked out to -sin(x), whose
    # angle is a multiple, but the angle the item wrote is x + pi.
    for wave in read(check["expression"], evaluate=False).atoms(*TRIG):
        multiple = cancel(worked_out(wave.args[0]) / x)
        if multiple.free_symbols or multiple.is_real is not True or multiple == 0:
            raise ValueError(f"each angle must be a multiple of {x} as written")
    result = cancel(together(expression.subs(swaps)))
    if result.has(zoo, nan, oo, -oo):
        raise ValueError("the approximation is not defined")
    return result


def small_angle_value(check: dict) -> Expr:
    value = small_angle_approximation(check)
    if value.free_symbols:
        raise ValueError("the approximation is not a number, so it cannot be rounded")
    return value


SMALL = Interval.open(-Rational(1, 10), Rational(1, 10))     # "small": within 0.1 of zero


def small_angle(check: dict) -> str | None:
    wrong = _compare(check, small_angle_approximation(check), "the small-angle approximation",
                     number=False)
    if wrong is not None:
        return wrong
    # The answer as written is defined wherever the expression is, for small angles: 2x^3/x is
    # not 2x^2. Where the expression itself is not defined (sin(3x)/x at 0) nothing is asked.
    x = _letter(check)
    if not defined_wherever(
            check["answer"], x,
            lambda window: written_domain(check["expression"], x, SMALL.intersect(window))):
        return f"{check['answer']} is not defined everywhere the expression is"
    return None


KINDS = {
    "triangle": triangle,
    "sector": sector,
    "trig_graph": trig_graph,
    "trig_solve": trig_solve,
    "harmonic_form": harmonic_form,
    "small_angle": small_angle,
}
VALUES = {
    "triangle": triangle_value,
    "sector": sector_value,
    "trig_graph": trig_graph_value,
    "harmonic_form": harmonic_form_value,
    "small_angle": small_angle_value,
}
