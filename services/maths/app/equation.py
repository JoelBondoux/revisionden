"""Two equations that define the same relation.

``equation``: ``expected`` and ``given``, each exactly one equation (one = sign); optional
``euler`` (true: the letter e is Euler's number). It returns ``None`` when they are the same
relation, or the reason they are not. Unreadable input raises ``ValueError``: it fails closed.

The same relation means two things, both exact:

- one side minus the other, for one equation, is a non-zero CONSTANT multiple of the same for the
  other. So x + 2y = 12, 2y = 12 - x and y = -x/2 + 6 are one relation; y = -x/2 + 7 is not; a
  multiple that depends on a letter is not (xy = x is not y = 1); nor is an extra factor.
- the two are restricted as written in the same way: the same denominators, roots and logarithms
  (``equivalence.restricted_parts``). y = 1/x and xy = 1 are different, because only the first rules
  out x = 0. Denominators are compared by their factors, so 1/x and 2/(2x) restrict alike.

``same_equation(expected, given, euler=False)`` is the same decision as a true or false value.
"""

from math import comb, prod

from sympy import (
    Expr, Function, Poly, Symbol, cancel, expand, factor_list, preorder_traversal,
)
from sympy.polys.polyerrors import BasePolynomialError

from app.calculus import written_degree
from app.equivalence import restricted_parts
from app.equivalence import is_zero, parse


def _zero_set(base: Expr) -> frozenset:
    """What makes a denominator zero: its factors, each written one standard way."""
    try:
        _, factors = factor_list(base)
        out = set()
        for factor, _power in factors:
            if not factor.free_symbols:
                continue
            _content, primitive = Poly(factor).primitive()
            if primitive.LC() < 0:
                primitive = -primitive
            out.add(("zero", primitive.as_expr()))
        return frozenset(out)
    except BasePolynomialError:
        return frozenset({("zero", expand(base))})


def _restrictions(tree: Expr) -> frozenset:
    found: set = set()
    for piece in restricted_parts(tree):
        if not piece.free_symbols:
            if piece.is_real is not True or piece.is_finite is not True:
                raise ValueError("the equation is not defined in the real numbers")
            continue
        if isinstance(piece, Function):                    # ln, tan, an inverse function
            found.add((piece.func.__name__, tuple(expand(arg) for arg in piece.args)))
            continue
        # A power: what it divides by, and any root in it (SymPy may have split (2x)^-1 up).
        denominator = piece.as_numer_denom()[1]
        if denominator.free_symbols:
            found |= _zero_set(denominator)
        for part in preorder_traversal(piece):
            if part.is_Pow and not part.exp.is_Integer and part.base.free_symbols:
                found.add(("root", expand(part.base), abs(part.exp)))
    return frozenset(found)


def refuse_too_large(written) -> None:
    """What bounds the work, checked FIRST and on the sides as written: comparing multiplies both
    sides out, and collecting the restrictions expands what is inside every function, root and
    denominator. The terms all of that would give are counted from the written trees (nothing
    is expanded, factored or simplified to count them) and capped before any other step. The one
    rule for this: anything that multiplies an equation out (app/coordinate.py too) asks here."""
    if max(_terms(side) for side in written) > MAX_TERMS:
        raise ValueError(f"the equation is too large to compare: more than {MAX_TERMS} terms "
                         "when multiplied out")
    # Terms do not see degree: a power of a power is one term of a huge degree, and dividing or
    # factoring it does not finish. The degree is read from the written trees in the same way.
    if max(written_degree(side) for side in written) > MAX_DEGREE:
        raise ValueError(f"the equation is too large to compare: degree above {MAX_DEGREE} "
                         "when multiplied out")


def _relation(text, euler: bool) -> tuple[Expr, frozenset]:
    if not isinstance(text, str) or text.count("=") != 1:
        raise ValueError("an equation needs exactly one = sign")
    left, _, right = text.partition("=")
    written = parse(left, evaluate=False, euler=euler), parse(right, evaluate=False, euler=euler)
    refuse_too_large(written)
    restrictions = _restrictions(written[0]) | _restrictions(written[1])
    sides = parse(left, euler=euler), parse(right, euler=euler)
    difference = sides[0] - sides[1]
    if difference.is_real is False or difference.is_finite is False:
        raise ValueError("the equation is not defined in the real numbers")
    return difference, restrictions


MAX_TERMS = 500
MAX_DEGREE = 50        # the reader's own limit on an exponent


def _terms(expr: Expr) -> int:
    """An upper bound on the terms the expression has when multiplied out, read from how it is
    written (nothing is expanded): sums add, products multiply, a sum of t terms to the power n
    gives at most C(n + t - 1, t - 1). What is inside a function, a root or any other power
    counts in full, since it is expanded too when restrictions are compared."""
    if not expr.args:
        return 1
    inside = [_terms(arg) for arg in expr.args]
    if expr.is_Add:
        return sum(inside)
    if expr.is_Mul:
        return prod(inside)
    if expr.is_Pow and expr.exp.is_Integer and inside[0] > 1:
        power = abs(int(expr.exp))
        return comb(power + inside[0] - 1, inside[0] - 1)
    return max(inside)


def _compare(expected: tuple[Expr, frozenset], given: tuple[Expr, frozenset],
             different: str, restricted: str) -> str | None:
    """The one rule for "the same equation": a constant, non-zero multiple of each other, with
    the same restrictions as written."""
    (expected, expected_limits), (given, given_limits) = expected, given
    if is_zero(expected) or is_zero(given):                # 0 = 0 says nothing
        return different
    multiple = cancel(given / expected)
    if multiple.free_symbols or multiple.is_finite is not True or is_zero(multiple):
        return different
    if not is_zero(given - multiple * expected):
        return different
    if expected_limits != given_limits:
        return restricted
    return None


def equation(check: dict) -> str | None:
    euler = check.get("euler", False)
    return _compare(
        _relation(check["expected"], euler), _relation(check["given"], euler),
        f"{check['given']} is not the same equation as {check['expected']}",
        f"{check['given']} and {check['expected']} are not defined for the same values as written")


def same_curve(curve: Expr, given: str, euler: bool = False) -> bool:
    """True when the typed equation is ``curve = 0`` in some form, by the same one rule.

    For a curve the engine built itself (a line, a circle: a polynomial, defined everywhere).
    It is compared as the expression it is and never printed and read back: SymPy prints arctan
    as atan and Euler's number as E, which the reader does not read. An answer that cannot be
    read, is not a number or is too large to compare is an error, as for any equation."""
    as_read = curve.xreplace({name: Symbol(name.name) for name in curve.free_symbols})
    return _compare((as_read, frozenset()), _relation(given, euler), "different",
                    "restricted") is None


def same_equation(expected: str, given: str, euler: bool = False) -> bool:
    """True when the two equations are the same relation; False for anything else, unreadable
    input included."""
    try:
        return equation({"expected": expected, "given": given, "euler": euler}) is None
    except (ValueError, KeyError, TypeError, ArithmeticError, NotImplementedError,
            BasePolynomialError):
        return False


KINDS = {"equation": equation}
