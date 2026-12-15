"""Calculus checks for content: the engine differentiates and integrates the function itself.

Each check takes a dict and returns ``None`` when the answer is right, or the reason it is not.
Bad input raises ``ValueError``. No AI involved.

- ``derivative``: ``function``, ``answer``; optional ``variable`` (default x), ``order`` (1 to 10,
  default 1), ``at`` (a value: the answer is then the derivative's value there) and ``subject``
  (an answer may read ``<subject> = ...``).
- ``integral``: ``function``, ``answer``; optional ``variable``, ``subject``. With ``lower`` and
  ``upper`` it is a definite integral, compared as a value; a limit may be ``infinity`` or
  ``-infinity`` and the function may have no value at a limit, when the integral converges (an
  improper integral that does not, or that cannot be confirmed, is an error). Without, the
  answer is right when its derivative is the function, so any antiderivative passes; it must end
  in a constant of integration (a letter added on its own) unless ``constant`` is false.

- ``derivative_roots``: ``function``, ``solutions``; optional ``variable``, ``order`` and
  ``interval`` ([lower, upper]). The solutions must be exactly the real values, or the values in
  the interval, where that derivative is zero (stationary points for order 1). A derivative that
  is zero endlessly often (sin x) is an error without an interval: a partial set never passes.

- ``tangent``: ``function``, ``at``, ``answer`` (the line, as the right-hand side of y = ...);
  optional ``variable``, ``subject`` and ``normal`` (true: the normal instead).
- ``implicit_derivative``: ``equation`` in two letters, ``answer``; optional ``variable`` (x),
  ``dependent`` (y) and ``point`` (the two coordinates: the answer is then dy/dx there; the point
  must lie on the curve). Without a point the answer is an expression, compared on the curve.
- ``parametric_derivative``: ``x`` and ``y`` in a ``parameter`` (default t), ``answer``; optional
  ``at`` (the answer is then dy/dx at that parameter value).

- ``differential_equation``: ``rhs`` (the equation is dy/dx = rhs, in both letters), ``answer``
  (y in terms of x); optional ``variable``, ``dependent``, ``subject`` and ``through`` (a point:
  the particular solution through it). Without ``through`` the answer is the general solution
  and must hold exactly one arbitrary constant.

In these checks the letter e is Euler's number.
"""

import math
import string

import mpmath

from sympy import (
    Abs, acos, arg, asin, atan, atan2, ceiling, cos, cosh, diff, exp, expand, expand_trig, Expr,
    factor_list,
    FiniteSet, floor, fraction, Function, Heaviside, idiff, ilcm, Integer, Integral, integrate, Interval,
    lambdify, limit, Limit, log, Max, Min, N, nan, nsimplify, oo, pi, Piecewise, Poly,
    preorder_traversal, Rational, rem, S,
    sign, simplify, sin, sinh, solve, solveset, sqrt, Symbol, tan, together, Union, zoo,
)
from sympy.polys.polyerrors import BasePolynomialError
from sympy.simplify.fu import TR8
from sympy.calculus.util import AccumBounds, continuous_domain, function_range, periodicity

from app.equivalence import is_zero, reader, REAL_LETTERS, restricted_parts, same_value

MAX_ORDER = 10


# A-Level calculus works with real numbers: every letter is a real variable. Said once, here,
# for the reader and for every symbol a check names, so ln|x| differentiates to 1/x.


def letter(name: str) -> Symbol:
    """The real variable with this one-letter name: the same symbol the reader produces."""
    return REAL_LETTERS[name]


def differentiate(expr: Expr, x: Symbol, order: int = 1) -> Expr:
    """The derivative for a real variable, with sign(u) written as |u|/u so that the derivative
    of ln|u| reads as u'/u (true wherever the logarithm is defined)."""
    return diff(expr, x, order).replace(sign, lambda inside: Abs(inside) / inside)


def variable_of(check: dict) -> Symbol:
    """The check's variable (default x) as a symbol; it must be one letter."""
    name = check.get("variable", "x")
    if not isinstance(name, str) or len(name) != 1 or not name.isalpha():
        raise ValueError("variable must be one letter")
    return letter(name)


def answer_of(check: dict) -> Expr:
    """The check's answer, read past ``<subject> =`` when the check declares that subject."""
    text = check["answer"]
    subject = check.get("subject")
    if subject and "=" in text:
        left, _, right = text.partition("=")
        if left.replace(" ", "") != subject.replace(" ", ""):
            raise ValueError(f"the answer should start with {subject} =")
        text = right
    return read(text)


def read(text: str, evaluate: bool = True) -> Expr:
    """The one reader for every A-Level method.

    The letter e is Euler's number, as A-Level writes it, and a decimal is the exact fraction it
    writes (2.675 is 2675/1000, never a binary float), so rounding half up is right.
    """
    value = _READ(text)
    # Refused in every input of every method: a value that is not a number (1/0, 0/0).
    if value.has(zoo, nan, oo, -oo):
        raise ValueError(f"{text} is not a number: it divides by zero")
    return value if evaluate else _READ(text, False)


_READ = reader(euler=True, real=True)


def as_written(text: str) -> Expr:
    """The tree as written and nothing else: no refusal that comes from working the text out.

    For a caller that must change what is written before anything is worked out (an angle in
    degrees is converted first: sin(pi) is not zero there) and then makes the not-a-number
    refusal itself, on what it converted. Everyone else uses ``read``."""
    return _READ(text, False)


def piece_domain(piece: Expr, x: Symbol, within=S.Reals):
    """Where one evaluated piece is defined: the only place SymPy is asked for a domain.

    ln|u| is defined where u is defined and not zero. That is decided from the roots of u,
    because SymPy cannot describe "|cos x| > 0" as a set.
    """
    bases = list(piece.args[0].as_powers_dict()) if isinstance(piece, log) else []
    if any(isinstance(base, Abs) for base in bases) and all(
            isinstance(base, Abs) or base.is_positive for base in bases):
        # ln of moduli multiplied or divided (|u|, 1/|u|, 2|u|/|v|): every u defined and not zero.
        domain = within
        for inside in (base.args[0] for base in bases if isinstance(base, Abs)):
            domain = domain & (piece_domain(inside, x, within) - solveset(inside, x, within))
        return domain
    domain = continuous_domain(piece, x, within)
    if piece.is_Pow:
        # SymPy calls x^(1/3) and 0^x continuous everywhere. Point by point (``real_here``) a
        # fractional power of a negative number has no real value here, and nor has 0 to a
        # negative power; a domain must not say otherwise.
        base, exponent = piece.args
        if exponent.is_number and exponent.is_integer is False:
            domain = domain & _not_negative(base, x, within)
        if base.is_zero:
            domain = domain & _not_negative(exponent, x, within)
    return domain


MAX_PERIODS = 200


def _shifted(points, by: Expr):
    if isinstance(points, Union):
        return Union(*[_shifted(piece, by) for piece in points.args])
    if isinstance(points, Interval):
        return Interval(points.start + by, points.end + by, points.left_open, points.right_open)
    if isinstance(points, FiniteSet):
        return FiniteSet(*[point + by for point in points])
    if points is S.EmptySet:
        return points
    raise NotImplementedError("cannot describe where this is not negative")


def _not_negative(expr: Expr, x: Symbol, within):
    """Where an expression is not negative, inside ``within``.

    SymPy solves an inequality in something periodic for one period only: sin(x) >= 0 comes back
    as [0, pi] whatever interval is asked about. So the one period is laid end to end across
    ``within``. Over all the reals that set cannot be written down here, and it is not decided
    (NotImplementedError): never a guess.
    """
    period = periodicity(expr, x) if x in expr.free_symbols else None
    if period is None or period == 0:
        return solveset(expr >= 0, x, within)
    once = solveset(expr >= 0, x, S.Reals)
    if once is S.Reals or once is S.EmptySet:        # never negative, or always: 2 + sin(x)
        return within if once is S.Reals else once
    if not once.is_subset(Interval(0, period)):
        raise NotImplementedError("cannot describe where this is not negative")
    if not (within.inf.is_finite and within.sup.is_finite):
        raise NotImplementedError("where a periodic power is defined, over all the reals")
    first, last = floor(within.inf / period), ceiling(within.sup / period)
    if last - first > MAX_PERIODS:
        raise NotImplementedError("too many periods to lay end to end")
    return Union(*[_shifted(once, k * period) for k in range(int(first), int(last) + 1)]) & within


def parts_domain(parts, x: Symbol, within, what: str):
    """Where every restricted part is defined: the one place parts are turned into a domain.

    A part with x in it limits x. A part WITHOUT x is never dropped: it is a constant, and it
    must be a real, finite one (sqrt(-1) is not), whether it was written that way or became a
    constant when something was substituted. A constant made of other letters (c) is left as it
    is.
    """
    domain = within
    for piece in parts:
        if x in piece.free_symbols:
            domain = domain & piece_domain(piece, x, within)
        elif piece.has(zoo, nan, oo, -oo) or piece.is_real is False:
            raise ValueError(f"{what} is not defined in the real numbers")
    return domain


def written_domain(text: str, x: Symbol, within=S.Reals):
    """The real values of x (inside ``within``) where the expression AS WRITTEN is defined.

    The one domain decision for every rule. Reading x^3/x gives x^2, which is defined at 0, and
    differentiating ln(x) gives 1/x, which is defined at -1; the written function is defined at
    neither. So the domain is taken from the unevaluated expression (``restricted_parts``).
    """
    return parts_domain(restricted_parts(read(text, evaluate=False)), x, within, text)


def expr_domain(expr: Expr, x: Symbol, within=S.Reals):
    """Where a worked-out expression (the engine's own result) is defined."""
    return parts_domain(restricted_parts(expr), x, within, str(expr))


def inside(part, whole) -> bool | None:
    """Every point of one set is in the other: True, False, or None when it cannot be decided."""
    decided = part.is_subset(whole)
    if decided is not None:
        return bool(decided)
    left_over = part - whole
    if left_over is S.EmptySet:
        return True
    if isinstance(left_over, (FiniteSet, Interval)) or (
            isinstance(left_over, Union) and all(
                isinstance(piece, (FiniteSet, Interval)) for piece in left_over.args)):
        return False
    return None


def typed_answer(check: dict) -> str:
    """The answer as typed, past ``<subject> =`` when the check declares that subject."""
    text = check["answer"]
    return text.partition("=")[2] if check.get("subject") and "=" in text else text


def number_as_written(text) -> Expr:
    """Something that reads as a number is a number as written, or this raises: no letter in it
    (2x/x is not 2, 3 + 0/k is not 3) and real in every part (3 + sqrt(-1) - sqrt(-1) is not 3).
    The one rule for a number in every method: a point, a limit or a radius it is given, and an
    answer that is a number, with or without rounding. Returns the number."""
    text = str(text)
    if read(text, evaluate=False).free_symbols:
        raise ValueError(f"{text} must be a number, with no letter in it")
    written_here(text, {}, text)
    return read(text)


def defined_wherever(typed: str, x: Symbol, where_in, periodic=()) -> bool:
    """The expression AS TYPED is defined at every point of a set: the one rule for "an answer
    with a point removed is not the answer" (2x^2/x is not 2x; ln x is not ln|x|).

    ``where_in(window)`` gives the set inside a window. For periodic functions the sets are
    endless and SymPy cannot always describe them, so they are compared exactly over one common
    period of ``periodic``, which settles every period. Undecided is an error, never a pass.
    """
    try:
        covered = inside(where_in(S.Reals), written_domain(typed, x))
    except NotImplementedError:
        covered = None
    if covered is not None:
        return bool(covered)
    periods = [periodicity(expr, x) for expr in periodic if x in expr.free_symbols]
    if periods and None not in periods:
        for copies in range(1, 13):
            if all((copies * periods[0] / period).is_integer for period in periods):
                window = Interval(0, copies * periods[0])
                decided = inside(where_in(window), written_domain(typed, x, window))
                if decided is not None:
                    return decided
    raise ValueError(f"could not decide where {typed} is defined")


def undefined_somewhere(check: dict, x: Symbol, where_in, periodic, what: str) -> str | None:
    """The failure message when the typed answer is not defined everywhere ``what`` is."""
    if defined_wherever(typed_answer(check), x, where_in, periodic):
        return None
    return f"{check['answer']} is not defined everywhere {what} is"


SCAN = 3600


def _scan_value(function, at: float):
    try:
        value = function(at)
    except (ValueError, ZeroDivisionError, OverflowError, TypeError):
        return None
    return value if isinstance(value, (int, float)) and math.isfinite(value) else None


def _bisect(function, low: float, high: float):
    f_low = _scan_value(function, low)
    for _ in range(80):
        middle = (low + high) / 2
        f_middle = _scan_value(function, middle)
        if f_low is None or f_middle is None:
            return None
        if (f_low < 0) == (f_middle < 0):
            low, f_low = middle, f_middle
        else:
            high = middle
    return (low + high) / 2


def scanned_roots(expr: Expr, x: Symbol, low: float, high: float) -> list[float]:
    """Roots on [low, high] seen by a fine numeric scan: crossings, and places where the curve
    only touches zero (its slope changes sign there).

    The one scan, for every method. It is used only to REFUSE: a root the exact solver did not
    report means its set is incomplete. A scan can show a failure; it never proves a pass.

    Near a root of a high power (sin(x)^6) the curve is so flat that several scan points in a row
    read as zero. Two readings are the same root when the curve also reads zero half way between
    them (or they are closer than a tenth of a step); two separate roots, even on neighbouring
    scan points, have a curve that leaves zero in between.
    """
    function = lambdify(x, expr, "math")
    slope = lambdify(x, diff(expr, x), "math")
    step = (high - low) / SCAN
    seen: list[float] = []

    def zero_at(point: float) -> bool:
        value = _scan_value(function, point)
        return value is not None and abs(value) < 1e-12

    def add(root, limit: float):
        if root is None:
            return
        value = _scan_value(function, root)
        if value is not None and abs(value) < limit:
            seen.append(root)
    for k in range(SCAN + 1):
        a = low + k * step
        f_a = _scan_value(function, a)
        if f_a is not None and abs(f_a) < 1e-12:
            seen.append(a)
        if k == SCAN:
            break
        b = a + step
        f_b = _scan_value(function, b)
        g_a, g_b = _scan_value(slope, a), _scan_value(slope, b)
        if f_a is not None and f_b is not None and (f_a < 0) != (f_b < 0):
            add(_bisect(function, a, b), 1e-7)
        # A turning point is a root only when the curve reads zero there: a shallow dip between
        # two flat roots (x^6 (x - 1/2)^6 at 1/4) is small, and is not a root.
        if g_a is not None and g_b is not None and (g_a < 0) != (g_b < 0):
            add(_bisect(slope, a, b), 1e-12)
    groups: list[list[float]] = []
    for point in sorted(seen):
        if groups and (point - groups[-1][-1] <= step / 10
                       or zero_at((point + groups[-1][-1]) / 2)):
            groups[-1].append(point)
        else:
            groups.append([point])
    return [min(group, key=lambda point: abs(_scan_value(function, point) or 0.0))
            for group in groups]


def breaks_in(expr: Expr, x: Symbol, domain):
    """The points of the domain where the expression is not defined (a finite set, or an error)."""
    missing = domain - piece_domain(expr, x, domain)
    if missing is not S.EmptySet and not missing.is_FiniteSet:
        raise ValueError("the expression is undefined on more than a few single points")
    return missing


class CompletenessNotProved(ValueError):
    """Each root found is a root and the scan saw no other, but "these are ALL the roots" is not
    proved. Never a pass: a check that needs the whole set reports this outcome instead."""

    def __init__(self, roots, why: str):
        super().__init__(f"completeness not proved: {why}")
        self.roots = roots


WAVES = (sin, cos, tan)


def _one_wave(factor: Expr, x: Symbol):
    """(wave, polynomial in a stand-in for it) when the factor is a polynomial in ONE sin, cos or
    tan of a multiple of x plus a constant, with nothing else in x; else None."""
    waves = factor.atoms(*WAVES)
    if len(waves) != 1:
        return None
    [wave] = waves
    stand_in = Symbol("w_", real=True)
    swapped = factor.subs(wave, stand_in)
    try:
        if x in swapped.free_symbols or Poly(wave.args[0], x).degree() != 1:
            return None
        return wave, Poly(swapped, stand_in)
    except BasePolynomialError:
        return None


def _wave_roots(wave: Expr, poly, x: Symbol, domain):
    """Every root in a bounded interval of a polynomial in one wave, by an exact argument with a
    count: the polynomial's real roots r, then every angle with that sine, cosine or tangent,
    listed from the wave's own period. No solver is asked. None when a step cannot be decided.
    """
    if not isinstance(domain, Interval) or not (domain.inf.is_finite and domain.sup.is_finite):
        return None
    rate, shift = Poly(wave.args[0], x).all_coeffs()
    ends = sorted((rate * domain.inf + shift, rate * domain.sup + shift), key=lambda e: float(e))
    period = pi if wave.func == tan else 2 * pi
    found = []
    try:
        if poly.degree() == 1:
            values = [-poly.all_coeffs()[1] / poly.all_coeffs()[0]]
        else:
            values = list(dict.fromkeys(poly.real_roots()))
    except (BasePolynomialError, NotImplementedError):
        return None          # coefficients the root finder cannot order: not proved here
    for value in values:
        if wave.func == tan:
            bases = [atan(value)]
        else:
            inside_range = (value >= -1, value <= 1)
            if any(test not in (True, False, S.true, S.false) for test in inside_range):
                return None
            if not all(bool(test) for test in inside_range):
                continue
            bases = [asin(value), pi - asin(value)] if wave.func == sin else [
                acos(value), -acos(value)]
        for base in bases:
            first, last = ceiling((ends[0] - base) / period), floor((ends[1] - base) / period)
            if not (first.is_Integer and last.is_Integer):
                return None
            for turn in range(int(first), int(last) + 1):
                root = simplify((base + turn * period - shift) / rate)
                inside_domain = domain.contains(root)
                if inside_domain is S.true:
                    found.append(root)
                elif inside_domain is not S.false:
                    return None
    return FiniteSet(*found)


MAX_EXPONENTIAL_DEGREE = 12


def _exponential_roots(factor: Expr, x: Symbol, domain):
    """Every root of a polynomial in ONE e^u, u = rx + s (5 sinh x - 3 cosh x is e^x - 4e^-x),
    by algebra: e^u takes each positive value exactly once, so the roots are the logarithms of
    the polynomial's positive roots, and there are no others. No solver is asked, and the domain
    need not be bounded. None when the factor is not of that form or a step cannot be decided.

    What bounds the work: the polynomial's degree, at most ``MAX_EXPONENTIAL_DEGREE``.
    """
    if any(not isinstance(part, (exp, cosh, sinh)) for part in factor.atoms(Function)):
        return None
    written = factor.rewrite(exp)
    powers = [part.args[0] for part in written.atoms(exp) if x in part.free_symbols]
    stand_in = Symbol("e_", positive=True)
    try:
        if not powers or Poly(powers[0], x).degree() != 1:
            return None
        ratios = [simplify(power / powers[0]) for power in powers]      # exact, never rounded
        if not all(ratio.is_Rational for ratio in ratios):
            return None
        common = ilcm(1, *[int(ratio.q) for ratio in ratios])
        unit = powers[0] / common                          # every power is a whole multiple
        swapped = written.subs({exp(power): stand_in ** int(ratio * common)
                                for power, ratio in zip(powers, ratios)})
        top, bottom = fraction(together(swapped))
        if x in swapped.free_symbols or bottom.is_nonzero is not True:
            return None
        poly = Poly(top, stand_in)
        if poly.free_symbols_in_domain or poly.degree() > MAX_EXPONENTIAL_DEGREE:
            return None
        values = list(dict.fromkeys(poly.real_roots()))
    except (BasePolynomialError, NotImplementedError):
        return None
    rate, shift = Poly(unit, x).all_coeffs()
    found = []
    for value in values:
        if value.is_positive is None:
            return None
        if value.is_positive:
            root = simplify((log(value) - shift) / rate)
            inside_domain = domain.contains(root)
            if inside_domain is S.true:
                found.append(root)
            elif inside_domain is not S.false:
                return None
    return FiniteSet(*found)


def _harmonic(factor: Expr, x: Symbol):
    """a sin(t) + b cos(t) + c, for one angle t and numbers a, b, c, as R sin(t + alpha) + c:
    one wave, by an identity. None when the factor is not of that form."""
    waves = factor.atoms(*WAVES)
    angles = {wave.args[0] for wave in waves}
    if len(angles) != 1 or {wave.func for wave in waves} != {sin, cos}:
        return None
    [angle] = angles
    s_, c_ = Symbol("s_", real=True), Symbol("c_", real=True)
    try:
        poly = Poly(factor.subs({sin(angle): s_, cos(angle): c_}), s_, c_)
    except BasePolynomialError:
        return None
    a, b, c = poly.coeff_monomial(s_), poly.coeff_monomial(c_), poly.coeff_monomial(1)
    if poly.total_degree() != 1 or any(v.free_symbols or v.is_real is not True for v in (a, b, c)):
        return None
    return sqrt(a**2 + b**2) * sin(angle + atan2(b, a)) + c


def _whole_multiples(top: Expr, x: Symbol):
    """(the numerator in a letter t, the rate g) with x = t/g chosen so that every angle is a
    whole multiple of t plus a constant, which is what the double-angle identities need (in
    degrees the angles read pi x/90 and pi x/180). None when the rates have no common measure."""
    try:
        rates = [Poly(wave.args[0], x).all_coeffs()[0] for wave in top.atoms(*WAVES)
                 if x in wave.args[0].free_symbols and Poly(wave.args[0], x).degree() == 1]
    except BasePolynomialError:
        return None
    if not rates:
        return None
    ratios = [simplify(rate / rates[0]) for rate in rates]              # exact, never rounded
    if not all(ratio.is_Rational for ratio in ratios):
        return None
    common = ilcm(1, *[int(ratio.q) for ratio in ratios])
    rate = rates[0] / common
    t = Symbol("t_", real=True)
    return top.subs(x, t / rate), t, rate


def _reduced(top: Expr, x: Symbol):
    """The numerator, then identically equal forms whose factors each use one wave: tan written
    as sin over cos, sin 2x written out, sin^2 as 1 - cos^2 (and the other way). Every step is
    an identity (checked), so the roots are the same."""
    yield top
    if not top.has(*WAVES):
        return
    plain = fraction(together(top.replace(tan, lambda angle: sin(angle) / cos(angle))))[0]
    forms = [plain, TR8(plain)]          # TR8: products of waves as sums (2 sin x cos x = sin 2x)
    scaled = _whole_multiples(plain, x)
    if scaled is not None:
        in_t, t, rate = scaled
        wider = expand_trig(in_t)
        for form in [wider] + [
                expand(wider.subs(first(angle) ** 2, 1 - second(angle) ** 2))
                for angle in {wave.args[0] for wave in wider.atoms(sin, cos)}
                for first, second in ((sin, cos), (cos, sin))]:
            forms.append(form.subs(t, rate * x))
    for form in forms:
        if form is not top:
            yield form


def roots_in(expr: Expr, x: Symbol, domain):
    """Every root of the expression in the domain, PROVED complete, or an error.

    The numerator is solved factor by factor, and "these are all the roots" is certified only
    where it is proved: a polynomial factor (algebra); a factor that is never zero (e^x); |u|
    (zero where u is); a polynomial in one sin, cos or tan of a multiple of x, on a bounded
    interval (the wave's own period lists every root, with no solver). The numerator is first
    tried in identically equal forms that reduce it to such factors.

    Any other factor (waves mixed together, ln, e^x with x beside it) is still solved, each root
    is a root, and a numeric scan may show the set is short (an error). But that is not a proof,
    so the result is ``CompletenessNotProved``, which carries the roots found: never a pass.
    """
    if is_zero(expr):
        raise ValueError("it is zero everywhere, not at a finite set of values")
    top = fraction(together(expr))[0]
    # First, a proof: the numerator, or an identically equal form of it, whose every factor is
    # settled without the solver. Only when no form can be proved is the solver asked at all.
    found, unproved = None, None
    for form in _reduced(top, x):
        found, unproved = _factor_roots(form, x, domain, solver=False)
        if found is not None:
            break
    if found is None:
        failure = None
        for form in _reduced(top, x):          # the solver settles some forms and not others
            try:
                found, unproved = _factor_roots(form, x, domain, solver=True)
                break
            except CompletenessNotProved:
                raise
            except ValueError as err:
                failure = failure or err
        if found is None:
            raise failure
    undefined = breaks_in(expr, x, domain)
    roots = FiniteSet(*[root for root in found if root not in undefined])
    if unproved is not None:
        raise CompletenessNotProved(roots, unproved)
    return roots


def _factor_roots(top: Expr, x: Symbol, domain, solver: bool):
    """(the roots of every factor, None) when every factor is proved; with ``solver``, a factor
    that cannot be proved is solved and scanned, giving (the roots found, why they are not proved
    complete); without it, (None, None) as soon as one factor cannot be proved."""
    found, unproved = S.EmptySet, None
    for factor, _power in factor_list(top)[1]:
        if x not in factor.free_symbols or factor.is_nonzero:
            continue
        inside = factor.args[0] if isinstance(factor, Abs) else factor
        if inside.is_polynomial(x):
            part = solveset(inside, x, domain)
            if part is not S.EmptySet and not part.is_FiniteSet:
                raise ValueError("the roots are not a finite set of values: declare a domain or "
                                 "interval on which they are")
            found = found | part
            continue
        one_wave = _one_wave(inside, x) or _one_wave(_harmonic(inside, x) or inside, x)
        part = _wave_roots(*one_wave, x, domain) if one_wave else _exponential_roots(
            inside, x, domain)
        if part is not None:
            found = found | part
            continue
        if not solver:
            return None, None
        part = solveset(inside, x, domain)
        if part is not S.EmptySet and not part.is_FiniteSet:
            raise ValueError("the roots are not a finite set of values: declare a domain or "
                             "interval on which they are")
        bounded = domain.inf.is_finite and domain.sup.is_finite
        # sin, ln, e^x and the like can have roots no algebra finds: a bounded interval is
        # needed. Roots and powers alone are algebra; they are still scanned over a wide window.
        if not bounded and inside.has(Function) and not all(
                isinstance(part_, Abs) for part_ in inside.atoms(Function)):
            raise ValueError("declare a domain or interval: the engine can only look for every "
                             "root of this on a bounded interval")
        low = float(domain.inf) if domain.inf.is_finite else -1000.0
        high = float(domain.sup) if domain.sup.is_finite else 1000.0
        exact = [float(root) for root in part]
        tolerance = (high - low) / SCAN
        # The scan can only refuse: a root the solver did not report means its set is short.
        for crossing in scanned_roots(inside, x, low, high):
            if domain.contains(nsimplify(crossing)) is S.false:
                continue
            if all(abs(crossing - root) > tolerance for root in exact):
                raise ValueError("the solver missed a root that a numeric scan can see")
        if inside.has(Function) and not all(
                isinstance(part_, Abs) for part_ in inside.atoms(Function)):
            unproved = (f"no proof that {inside} has no other root in the interval (each root "
                        "given is checked, and a numeric scan found no other)")
        found = found | part
    return found, unproved


def worked_out(part: Expr) -> Expr:
    """A part read as written (evaluate=False), worked out from the inside."""
    if not part.args:
        return part
    return part.func(*[worked_out(argument) for argument in part.args])


def real_here(expr: Expr, values: dict | None = None, what: str = "the expression") -> Expr:
    """The expression's value, accepted only when every part of it is real and finite there.

    ln(-1) - ln(-1) is zero only because two values that are not real cancel, so the total alone
    proves nothing: each part is checked. A part that still holds a letter (a constant k) is
    left alone.
    """
    values = values or {}
    for part in preorder_traversal(expr):
        value = part.subs(values)
        if value.free_symbols:
            continue
        # Only a worked-out value is asked whether it is real. Asked of a part still as written,
        # SymPy raises instead of answering for an unevaluated -1*0 (the 0 in y - 0), and only
        # under some hash seeds, so the same check passed or failed from run to run.
        value = worked_out(value)
        if value.has(zoo, nan, oo, -oo) or value.is_real is not True:
            where = ", ".join(f"{letter} = {number}" for letter, number in values.items())
            raise ValueError(f"{what} is not defined in the real numbers at {where}")
    return expr.subs(values)


def written_here(text: str, values: dict, what: str) -> None:
    """``real_here`` on the expression as the item writes it, before anything cancels."""
    real_here(read(text, evaluate=False), values, what)


def value_at(expr: Expr, x: Symbol, point: Expr, what: str = "the function",
             written: str | None = None) -> Expr:
    """The expression's value at a point, or an error when it is not defined there."""
    if point.free_symbols:
        raise ValueError(f"{what} is not defined at {x} = {point}: the point must be a number")
    def domain_in(within):
        return piece_domain(expr, x, within) if written is None else written_domain(
            written, x, within)
    try:
        domain = domain_in(S.Reals)
    except NotImplementedError:
        # A periodic power's domain cannot be written down over all the reals. One point is
        # asked about, so it is asked inside an interval round that point.
        domain = domain_in(Interval(point - Rational(1, 100), point + Rational(1, 100)))
    if domain.contains(point) is not S.true:
        raise ValueError(f"{what} is not defined at {x} = {point}")
    if written is not None:
        written_here(written, {x: point}, what)
    return real_here(expr, {x: point}, what)


def same(a: Expr, b: Expr) -> bool:
    return same_value(a, b)


def same_on(a: Expr, b: Expr, x: Symbol, domain) -> bool:
    """The two are proved equal at every point of the domain.

    Equal everywhere is the usual proof. The derivative of arcosh(x) is 1/sqrt(x^2 - 1) only for
    x > 1, so that proof cannot exist: there the two are compared on each stretch of the domain,
    with x written as an end of the stretch plus (or minus) a positive amount. That covers the
    whole stretch, so it is still a proof; a domain that is not made of stretches with an end
    (all the reals, a periodic set) gets no second try.
    """
    if same(a, b):
        return True
    pieces = domain.args if isinstance(domain, Union) else (domain,)
    if not all(isinstance(piece, Interval) for piece in pieces):
        return False
    step = Symbol("p_", positive=True)
    for piece in pieces:
        ends = [end for end, finite in ((piece.inf + step, piece.inf.is_finite),
                                        (piece.sup - step, piece.sup.is_finite)) if finite]
        if not any(is_zero((a - b).subs(x, end)) for end in ends):
            return False
    return True


def _function_domain(check: dict, x: Symbol, within=S.Reals):
    """Where the function as written is defined, or the empty set when that cannot be written
    down (so nothing is proved from it)."""
    try:
        return written_domain(check["function"], x, within)
    except NotImplementedError:
        return S.EmptySet


def _order(check: dict) -> int:
    order = check.get("order", 1)
    if isinstance(order, bool) or not isinstance(order, int) or not 1 <= order <= MAX_ORDER:
        raise ValueError(f"order must be a whole number from 1 to {MAX_ORDER}")
    return order


def derivative_value(check: dict) -> Expr:
    """The derivative's value at ``at``, for answers compared as rounded numbers."""
    x = variable_of(check)
    if "at" not in check:
        raise ValueError("a derivative compared as a number needs at")
    function, point = read(check["function"]), number_as_written(check["at"])
    value_at(function, x, point, written=check["function"])
    return value_at(differentiate(function, x, _order(check)), x, point, "the derivative")


MAX_INTEGRAL_POWER = 12


def highest_power(expr: Expr) -> int:
    """The largest whole-number power written anywhere in the expression (1 when there is none)."""
    powers = [abs(int(part.exp)) for part in preorder_traversal(expr)
              if part.is_Pow and part.exp.is_Integer]
    return max(powers, default=1)


# Functions that can jump at a point where they are defined: an antiderivative written with one
# is not trusted across a whole stretch.
JUMPS = (floor, ceiling, sign, Heaviside, Piecewise, atan2, arg)
INFINITE_LIMITS = {"infinity": oo, "-infinity": -oo}      # those words exactly, and only here


def _limit_of_integration(text) -> Expr:
    """A limit of integration: a number as written, or the word infinity or -infinity."""
    if isinstance(text, str) and text.strip() in INFINITE_LIMITS:
        return INFINITE_LIMITS[text.strip()]
    return number_as_written(text)


def integral_value(check: dict) -> Expr:
    """The value of the definite integral from ``lower`` to ``upper``."""
    x = variable_of(check)
    if "lower" not in check or "upper" not in check:
        raise ValueError("a definite integral needs both lower and upper")
    function = read(check["function"])
    lower, upper = (_limit_of_integration(check[end]) for end in ("lower", "upper"))
    if lower == upper and not lower.is_finite:
        raise ValueError("the limits of an integral cannot both be the same infinity")
    low, high = (lower, upper) if lower == Min(lower, upper) else (upper, lower)
    between = Interval(low, high)
    # What bounds the work: integrating by parts once per power. High powers of x times sin, e^x
    # and the like are refused before any integrating is tried.
    if not function.is_polynomial(x) and highest_power(function) > MAX_INTEGRAL_POWER:
        raise ValueError(f"{check['function']} is too large to integrate: powers above "
                         f"{MAX_INTEGRAL_POWER} with a function that is not a polynomial")
    # Asked about the interval itself: a periodic power (sin(x)^(1/3)) has a domain that can be
    # written down inside an interval and not over all the reals.
    proper = low.is_finite and high.is_finite and _defined_on(check, x, between)
    if not proper:
        value = _improper_value(check, function, x, low, high)
        return value if low == lower else -value
    value = integrate(function, (x, lower, upper))
    if value.has(Integral):
        raise ValueError(f"could not integrate {check['function']}")
    return value


def _defined_on(check: dict, x: Symbol, stretch) -> bool:
    try:
        return stretch.is_subset(written_domain(check["function"], x, stretch)) is True
    except NotImplementedError:
        return False


def _improper_value(check: dict, function: Expr, x: Symbol, low: Expr, high: Expr) -> Expr:
    """An improper integral from ``low`` up to ``high``: an infinite limit, or a function with no
    value at a limit. Three things must all hold, or it is an error and never a pass:

    - the function as written is defined everywhere strictly between the limits (1/x^2 from -1
      to 1 is not an integral the antiderivative can be trusted with);
    - an antiderivative has a finite real limit at each end, and the value is their difference.
      It is an antiderivative on the whole stretch by proof, not on SymPy's word: its derivative
      is exactly the function, it is defined all the way between the limits, and it is built
      only from functions that are continuous wherever they are defined (no floor, sign or
      piecewise part that could hide a jump);
    - a numeric integral over the same stretch does not disagree. That check can only refuse.

    The engine's own definite integral is not asked: for some of these it does not finish.
    """
    name = f"the integral of {check['function']} from {check['lower']} to {check['upper']}"
    inside = Interval.open(low, high)
    if not _defined_on(check, x, inside):
        raise ValueError(f"{check['function']} is not defined everywhere between "
                         f"{check['lower']} and {check['upper']}")
    antiderivative = integrate(function, x)
    try:
        trusted = (not antiderivative.has(Integral, *JUMPS)
                   and inside.is_subset(expr_domain(antiderivative, x, inside)) is True
                   and same_on(differentiate(antiderivative, x), function, x, inside))
    except NotImplementedError:          # a domain SymPy cannot write down (Si, Ei and the like)
        trusted = False
    if not trusted:
        raise ValueError(f"could not integrate {check['function']}")
    ends = [limit(antiderivative, x, high, "-"), limit(antiderivative, x, low, "+")]
    if any(end.free_symbols - function.free_symbols or end.is_real is not True
           or end.has(Limit, AccumBounds, oo, -oo, zoo, nan) for end in ends):
        raise ValueError(f"{name} does not have a finite value (it does not converge, or the "
                         "engine cannot show that it does)")
    value = ends[0] - ends[1]
    if not value.free_symbols:
        try:
            numeric = mpmath.quad(lambdify(x, function, "mpmath"),
                                  [mpmath.mpf(str(N(low, 30))) if low.is_finite else -mpmath.inf,
                                   mpmath.mpf(str(N(high, 30))) if high.is_finite else mpmath.inf])
            agrees = abs(complex(numeric) - complex(N(value, 30))) <= 1e-6 * max(1, abs(N(value)))
        except (ValueError, TypeError, ZeroDivisionError, ArithmeticError,
                mpmath.libmp.NoConvergence):
            agrees = False
        if not agrees:
            raise ValueError(f"a numeric check of {name} does not agree with the exact value")
    return value


def derivative(check: dict) -> str | None:
    x = variable_of(check)
    order = _order(check)
    derived = differentiate(read(check["function"]), x, order)
    answer = answer_of(check)
    name = "derivative" if order == 1 else f"derivative of order {order}"
    if "at" in check:
        if same(derivative_value(check), answer):
            return None
        return (f"{check['answer']} is not the {name} of {check['function']} "
                f"at {x} = {check['at']}")
    if not same_on(derived, answer, x, _function_domain(check, x)):
        return f"{check['answer']} is not the {name} of {check['function']}"
    return undefined_somewhere(
        check, x, lambda window: written_domain(check["function"], x, window) & expr_domain(
            derived, x, window), (read(check["function"]), derived, answer), f"the {name}")


def _has_constant(answer: Expr, function: Expr, x: Symbol) -> bool:
    """True when the answer adds a letter of its own: one not in the function, added on its own."""
    extra = answer.free_symbols - function.free_symbols - {x}
    return any(diff(answer, c) != 0 and not diff(answer, c).free_symbols for c in extra)


def integral(check: dict) -> str | None:
    x = variable_of(check)
    function = read(check["function"])
    answer = answer_of(check)
    if "lower" in check or "upper" in check:
        if same(integral_value(check), answer):
            return None
        return (f"{check['answer']} is not the integral of {check['function']} "
                f"from {check['lower']} to {check['upper']}")
    wrong = f"{check['answer']} is not an integral of {check['function']}"
    needs_domain = (f"{check['answer']} is not defined everywhere {check['function']} is: "
                    "state the domain the integral is meant on")
    everywhere = same(differentiate(answer, x), function)
    domain = _function_domain(check, x, _stated_domain(check))
    if not everywhere and not same_on(differentiate(answer, x), function, x, domain):
        # Right on the stretch where the answer exists, and no value on the rest: the item has
        # to say where it is meant (arcosh(x/4) + c for x > 4), as for ln(x) + c. An answer
        # that is wrong where it does exist is simply wrong.
        if _right_where_it_exists(check, differentiate(answer, x), function, x, domain):
            raise ValueError(needs_domain)
        return wrong
    # The answer must be defined wherever the function is, or the item must say where it is
    # meant: ln(x) + c integrates 1/x only for x > 0.
    if not _covers(check, typed_answer(check), function, answer, x):
        if not everywhere:
            # Its derivative matched on the stated domain only, and it has no value there.
            return wrong
        raise ValueError(needs_domain)
    if check.get("constant", True) and not _has_constant(answer, function, x):
        return f"{check['answer']} has no constant of integration"
    return None


def _right_where_it_exists(check: dict, derived: Expr, function: Expr, x: Symbol, domain) -> bool:
    """The answer's derivative is the function on the part of the domain where the answer as
    typed has a value, and that part is a real stretch of the domain (not nothing, not points)."""
    try:
        where = domain & written_domain(typed_answer(check), x)
    except (NotImplementedError, ValueError):
        return False
    if where.is_empty is not False or where.is_FiniteSet or where == domain:
        return False
    return same_on(derived, function, x, where)


def _covers(check: dict, typed: str, function: Expr, answer: Expr, x: Symbol) -> bool:
    """The answer, as typed, is defined everywhere the function is (inside the stated domain)."""
    stated = _stated_domain(check)
    try:
        return defined_wherever(typed, x, lambda window: written_domain(
            check["function"], x, stated & window), (function, answer))
    except ValueError as err:
        if "not defined in the real numbers" in str(err):
            raise
        return False


def _stated_domain(check: dict):
    """The reals, or the open stretch the check declares as ``domain``: [lower, upper], null for
    no bound."""
    ends = check.get("domain")
    if ends is None:
        return S.Reals
    if not isinstance(ends, list) or len(ends) != 2:
        raise ValueError("domain must be two ends: [lower, upper], with null for no bound")
    lower = -oo if ends[0] is None else read(ends[0])
    upper = oo if ends[1] is None else read(ends[1])
    if not (lower < upper) == True:  # noqa: E712  (a SymPy relation, not a bool)
        raise ValueError("domain must run from a lower end to a larger upper end")
    return Interval.open(lower, upper)


def _interval(check: dict):
    """The reals, or the closed interval the check declares as [lower, upper]."""
    ends = check.get("interval")
    if ends is None:
        return S.Reals
    if not isinstance(ends, list) or len(ends) != 2:
        raise ValueError("interval must be two ends: [lower, upper]")
    lower, upper = (read(end) for end in ends)
    if not (lower < upper) == True:  # noqa: E712  (a SymPy relation, not a bool)
        raise ValueError("interval must run from a lower end to a larger upper end")
    return Interval(lower, upper)


def derivative_roots(check: dict) -> str | None:
    """The solutions are every real value, or every value in ``interval``, where it is zero."""
    x = variable_of(check)
    order = _order(check)
    function = read(check["function"])
    # Only where the function itself is defined: ln(x) - x^2/2 has no stationary point at -1.
    # A corner (|x| at 0) is not a stationary point: the gradient is not defined there.
    gap = None
    try:
        found = roots_in(differentiate(function, x, order), x,
                         written_domain(check["function"], x, _interval(check)))
    except CompletenessNotProved as not_proved:
        gap, found = not_proved, not_proved.roots
    given = [read(s) for s in check["solutions"]]
    # Compared as sets, by value: every root is given and every given value is a root.
    if all(any(same(e, g) for g in given) for e in found) and all(
            any(same(g, e) for e in found) for g in given):
        if gap is not None:
            raise gap       # every value given is a root, but "all of them" is not proved
        return None
    name = "derivative" if order == 1 else f"derivative of order {order}"
    return f"{check['solutions']} are not where the {name} of {check['function']} is zero"


def _letter(check: dict, key: str, default: str) -> Symbol:
    name = check.get(key, default)
    if not isinstance(name, str) or len(name) != 1 or not name.isalpha():
        raise ValueError(f"{key} must be one letter")
    return letter(name)


def tangent(check: dict) -> str | None:
    """The answer is the tangent (or, with ``normal``, the normal) at ``at``, as y = this."""
    x = variable_of(check)
    function = read(check["function"])
    point = number_as_written(check["at"])
    height = value_at(function, x, point, written=check["function"])
    gradient = value_at(differentiate(function, x), x, point, "the gradient")
    name = "tangent"
    if check.get("normal"):
        name = "normal"
        if is_zero(gradient):
            raise ValueError("the normal there is vertical, so it has no equation y = ...")
        gradient = -1 / gradient
    line = gradient * (x - point) + height
    if not same(line, answer_of(check)):
        return (f"{check['answer']} is not the {name} to y = {check['function']} "
                f"at {x} = {check['at']}")
    return undefined_somewhere(check, x, lambda window: window, (), f"the {name}")


def implicit_value(check: dict) -> Expr:
    """dy/dx on the curve ``equation``: an expression in both letters, or its value at ``point``."""
    x = variable_of(check)
    y = _letter(check, "dependent", "y")
    if y == x:
        raise ValueError("dependent must be a different letter from the variable")
    left, _, right = check["equation"].partition("=")
    curve = read(left) - (read(right) if right else 0)
    slope = idiff(curve, y, x)
    if "point" not in check:
        return slope
    at = dict(zip((x, y), (number_as_written(v) for v in check["point"])))
    if not all(v.is_real for v in at.values()):
        raise ValueError("the point must be two real numbers")
    # Each side must be real there on its own: ln(-1) = ln(-1) is not a point of ln(x) = ln(y).
    for side in (left, right):
        if side.strip():
            written_here(side, at, "the equation")
    if not is_zero(curve.subs(at)):
        raise ValueError(f"the point {check['point']} is not on the curve {check['equation']}")
    return real_here(slope, at, "dy/dx")


def _on_the_curve(check: dict, value: Expr, answer: Expr) -> bool:
    """Two forms of dy/dx can differ off the curve yet agree on it.

    Proved by algebra for a polynomial curve: the difference, over a common denominator, must be
    a multiple of the curve's polynomial. Any other curve is an error: solving it for branches
    could miss one, and a missed branch would be a silent assumption.
    """
    x = variable_of(check)
    y = _letter(check, "dependent", "y")
    left, _, right = check["equation"].partition("=")
    curve = read(left) - (read(right) if right else 0)
    top = fraction(together(value - answer))[0]
    if not (curve.is_polynomial(x, y) and top.is_polynomial(x, y)):
        raise ValueError(f"could not compare {check['answer']} with dy/dx on {check['equation']}: "
                         "the engine only compares on the curve when it is a polynomial one")
    return rem(top, curve, x, y) == 0 or rem(top, curve, y, x) == 0


def implicit_derivative(check: dict) -> str | None:
    value = implicit_value(check)
    answer = answer_of(check)
    if same(value, answer):
        return None
    if "point" in check:
        return f"{check['answer']} is not dy/dx on {check['equation']} at {tuple(check['point'])}"
    if _on_the_curve(check, value, answer):
        return None
    return f"{check['answer']} is not dy/dx on {check['equation']}"


def parametric_value(check: dict) -> Expr:
    """dy/dx for x and y given in a parameter: an expression in it, or its value at ``at``."""
    t = _letter(check, "parameter", "t")
    x_of, y_of = read(check["x"]), read(check["y"])
    across, up = differentiate(x_of, t), differentiate(y_of, t)
    if "at" not in check:
        return up / across
    point = number_as_written(check["at"])
    value_at(x_of, t, point, "x", written=check["x"])
    value_at(y_of, t, point, "y", written=check["y"])
    run, rise = value_at(across, t, point, "dx/dt"), value_at(up, t, point, "dy/dt")
    if is_zero(run):
        raise ValueError(f"dx/dt is zero at {t} = {check['at']}, so there is no gradient there")
    return rise / run


def parametric_derivative(check: dict) -> str | None:
    value, answer = parametric_value(check), answer_of(check)
    if not same(value, answer):
        where = f" at {check.get('parameter', 't')} = {check['at']}" if "at" in check else ""
        return f"{check['answer']} is not dy/dx for x = {check['x']}, y = {check['y']}{where}"
    if "at" in check:
        return None
    t = _letter(check, "parameter", "t")
    return undefined_somewhere(
        check, t, lambda window: written_domain(check["x"], t, window) & written_domain(
            check["y"], t, window) & expr_domain(value, t, window),
        (read(check["x"]), read(check["y"]), answer), "dy/dx")


MAX_SUBSTITUTED_DEGREE = 50      # the reader's own limit on an exponent


def written_degree(expr: Expr) -> int:
    """An upper bound on the degree an expression would have if multiplied out, read from how it
    is written (nothing is expanded): powers multiply, products add, sums take the larger."""
    if expr.is_Symbol:
        return 1
    if not expr.args:
        return 0
    inside = [written_degree(arg) for arg in expr.args]
    if expr.is_Mul:
        return sum(inside)
    if expr.is_Pow and expr.exp.is_Integer:
        return inside[0] * abs(int(expr.exp))
    return max(inside)


def differential_equation(check: dict) -> str | None:
    """The answer y(x) solves dy/dx = ``rhs``: through a point, or with one arbitrary constant."""
    x = variable_of(check)
    y = _letter(check, "dependent", "y")
    if y == x:
        raise ValueError("dependent must be a different letter from the variable")
    rhs = read(check["rhs"])
    answer = answer_of(check)
    if y in answer.free_symbols:
        raise ValueError(f"the answer must give {y} in terms of {x} only")
    equation = f"d{y}/d{x} = {check['rhs']}"
    # What bounds the work: putting the answer into the equation multiplies their powers. The
    # degree that gives is read from how they are written and capped before anything is compared.
    if written_degree(rhs.subs(y, answer)) > MAX_SUBSTITUTED_DEGREE:
        raise ValueError(f"{check['answer']} in {equation} is too large to check: degree above "
                         f"{MAX_SUBSTITUTED_DEGREE} once the answer is put in")
    if not same(differentiate(answer, x), rhs.subs(y, answer)):
        return f"{check['answer']} does not satisfy {equation}"
    if "through" in check:
        x0, y0 = (read(v) for v in check["through"])
        if not (x0.is_real and y0.is_real):
            raise ValueError("through must be a point with two real coordinates")
        # The solution, its gradient and the equation must all be defined at the point.
        typed = check["answer"].partition("=")[2] if check.get("subject") and "=" in check[
            "answer"] else check["answer"]
        height = value_at(answer, x, x0, "the answer", written=typed)
        value_at(differentiate(answer, x), x, x0, "the answer's gradient")
        written_here(check["rhs"], {x: x0, y: y0}, equation)
        real_here(rhs, {x: x0, y: y0}, equation)
        if same(height, y0):
            return None
        return f"{check['answer']} does not pass through {tuple(check['through'])}"
    arbitrary = answer.free_symbols - rhs.free_symbols - {x}
    general = f"{check['answer']} is a general solution only with one arbitrary constant"
    if len(arbitrary) != 1 or diff(answer, next(iter(arbitrary))) == 0:
        return general
    typed = check["answer"].partition("=")[2] if check.get("subject") and "=" in check[
        "answer"] else check["answer"]
    if _reaches_every_value(typed, answer, check["rhs"], x, y, next(iter(arbitrary))):
        return None
    return general + " that can give every solution (c^2 and e^c cannot be negative)"


def _allowed(text: str, at: dict, letter: Symbol):
    """The real values of one letter where the written expression is defined, the others fixed.

    None when some part without that letter is not a real number at the fixed values.
    """
    parts = [piece.subs(at) for piece in restricted_parts(read(text, evaluate=False))]
    if any(letter not in piece.free_symbols and piece.free_symbols for piece in parts):
        return None
    try:
        return parts_domain(parts, letter, S.Reals, text)
    except ValueError:
        return None


def _reaches_every_value(typed: str, answer: Expr, rhs: str, x: Symbol, y: Symbol,
                         constant: Symbol) -> bool:
    """At one x, the family reaches every y the equation allows, except a few single values.

    Decided exactly at the first x where it can be: the values the answer takes as the constant
    runs over the real numbers (its range) against the y for which the equation is defined. A
    whole stretch of values missed (y < 0 for e^(x + c)) means solutions are lost. Single values
    missed (y = 0 for -1/(x + c)) are the usual separate solutions and are allowed. This shows
    the family is real and loses no stretch of solutions at that x; it is not a proof for every
    x, which is recorded as a limit of the check. If it cannot be decided at any x, an error.
    """
    for x0 in (Integer(1), Integer(2), Rational(1, 2), Integer(3), Integer(-1), Integer(0)):
        try:
            constants = _allowed(typed, {x: x0}, constant)
            allowed = _allowed(rhs, {x: x0}, y)
            if constants is None or allowed is None or constants is S.EmptySet:
                continue
            reached = function_range(answer.subs(x, x0), constant, constants)
            missed = allowed - reached
        except (NotImplementedError, ValueError, TypeError):
            continue
        if missed is S.EmptySet or missed.is_FiniteSet:
            return True
        if isinstance(missed, (Interval, Union)):
            return False
    raise ValueError("could not show that the answer is real and reaches every solution: give "
                     "the point the curve passes through (through)")


KINDS = {
    "differential_equation": differential_equation,
    "derivative": derivative,
    "integral": integral,
    "derivative_roots": derivative_roots,
    "tangent": tangent,
    "implicit_derivative": implicit_derivative,
    "parametric_derivative": parametric_derivative,
}
