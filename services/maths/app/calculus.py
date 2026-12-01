"""Calculus checks for content: the engine differentiates and integrates the function itself.

Each check takes a dict and returns ``None`` when the answer is right, or the reason it is not.
Bad input raises ``ValueError``. No AI involved.

- ``derivative``: ``function``, ``answer``; optional ``variable`` (default x), ``order`` (1 to 10,
  default 1), ``at`` (a value: the answer is then the derivative's value there) and ``subject``
  (an answer may read ``<subject> = ...``).
- ``integral``: ``function``, ``answer``; optional ``variable``, ``subject``. With ``lower`` and
  ``upper`` it is a definite integral, compared as a value. Without, the answer is right when its
  derivative is the function, so any antiderivative passes; it must end in a constant of
  integration (a letter added on its own) unless ``constant`` is false.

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

import string

from sympy import (
    Abs, diff, Expr, Function, idiff, Integral, integrate, Interval, Max, Min, nan, oo,
    preorder_traversal, S, sign, solve, solveset, Symbol, zoo,
)
from sympy.calculus.util import continuous_domain

from app.equivalence import is_zero, parse, same_value

MAX_ORDER = 10


# A-Level calculus works with real numbers: every letter is a real variable. Said once, here,
# for the reader and for every symbol a check names, so ln|x| differentiates to 1/x.
REAL_LETTERS = {name: Symbol(name, real=True) for name in string.ascii_letters}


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
    return parse(text, evaluate=evaluate, exact=True, euler=True, functions=REAL_LETTERS)


def _evaluated(tree: Expr) -> Expr:
    """An unevaluated tree, evaluated in the ordinary way."""
    return tree.func(*[_evaluated(arg) for arg in tree.args]) if tree.args else tree


def restricted_parts(tree: Expr):
    """The parts of an unevaluated expression that limit where it is defined, each evaluated.

    The one list of what "restricted as written" means: every power with a negative or
    fractional (or non-numeric) exponent, so every denominator and root, and every function
    applied to something (ln, tan, an inverse trig function). Whether a part would cancel when
    the whole expression is read makes no difference.
    """
    for part in preorder_traversal(tree):
        if part.is_Pow and part.exp.is_Integer and part.exp > 0:
            continue
        if part.is_Pow or isinstance(part, Function):
            yield part.func(*[_evaluated(arg) for arg in part.args])


def written_domain(text: str, x: Symbol, within=S.Reals):
    """The real values of x (inside ``within``) where the expression AS WRITTEN is defined.

    The one domain decision for every rule. Reading x^3/x gives x^2, which is defined at 0, and
    differentiating ln(x) gives 1/x, which is defined at -1; the written function is defined at
    neither. So the domain is taken from the unevaluated expression (``restricted_parts``).
    """
    domain = within
    for piece in restricted_parts(read(text, evaluate=False)):
        if x not in piece.free_symbols:
            if piece.has(zoo, nan, oo, -oo) or piece.is_real is False:
                raise ValueError(f"{text} is not defined in the real numbers")
            continue
        domain = domain & continuous_domain(piece, x, within)
    return domain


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
    domain = continuous_domain(expr, x, S.Reals) if written is None else written_domain(written, x)
    if domain.contains(point) is not S.true:
        raise ValueError(f"{what} is not defined at {x} = {point}")
    if written is not None:
        written_here(written, {x: point}, what)
    return real_here(expr, {x: point}, what)


def same(a: Expr, b: Expr) -> bool:
    return same_value(a, b)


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
    function, point = read(check["function"]), read(check["at"])
    value_at(function, x, point, written=check["function"])
    return value_at(differentiate(function, x, _order(check)), x, point, "the derivative")


def integral_value(check: dict) -> Expr:
    """The value of the definite integral from ``lower`` to ``upper``."""
    x = variable_of(check)
    if "lower" not in check or "upper" not in check:
        raise ValueError("a definite integral needs both lower and upper")
    function, lower, upper = read(check["function"]), read(check["lower"]), read(check["upper"])
    if Interval(Min(lower, upper), Max(lower, upper)).is_subset(written_domain(check["function"], x)) is not True:
        raise ValueError(f"{check['function']} is not defined all the way from "
                         f"{check['lower']} to {check['upper']}")
    value = integrate(function, (x, lower, upper))
    if value.has(Integral):
        raise ValueError(f"could not integrate {check['function']}")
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
    if same(derived, answer):
        return None
    return f"{check['answer']} is not the {name} of {check['function']}"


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
    if not same(differentiate(answer, x), function):
        return f"{check['answer']} is not an integral of {check['function']}"
    if check.get("constant", True) and not _has_constant(answer, function, x):
        return f"{check['answer']} has no constant of integration"
    return None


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
    found = solveset(differentiate(function, x, order), x, domain=written_domain(check["function"], x, _interval(check)))
    if not found.is_FiniteSet:
        # A periodic derivative is zero endlessly often: never accept part of the set.
        raise ValueError("the derivative is not zero at a finite set of values: give an interval "
                         "on which it is")
    given = [read(s) for s in check["solutions"]]
    # Compared as sets, by value: every root is given and every given value is a root.
    if all(any(same(e, g) for g in given) for e in found) and all(
            any(same(g, e) for e in found) for g in given):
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
    point = read(check["at"])
    height = value_at(function, x, point, written=check["function"])
    gradient = value_at(differentiate(function, x), x, point, "the gradient")
    name = "tangent"
    if check.get("normal"):
        name = "normal"
        if is_zero(gradient):
            raise ValueError("the normal there is vertical, so it has no equation y = ...")
        gradient = -1 / gradient
    line = gradient * (x - point) + height
    if same(line, answer_of(check)):
        return None
    return f"{check['answer']} is not the {name} to y = {check['function']} at {x} = {check['at']}"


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
    at = dict(zip((x, y), (read(v) for v in check["point"])))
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
    """Two forms of dy/dx can differ off the curve yet agree on it: compare on each branch."""
    x = variable_of(check)
    y = _letter(check, "dependent", "y")
    left, _, right = check["equation"].partition("=")
    curve = read(left) - (read(right) if right else 0)
    try:
        branches = solve(curve, y)
    except NotImplementedError:
        branches = []
    if not branches:
        raise ValueError(f"could not compare {check['answer']} with dy/dx on {check['equation']}: "
                         "the curve cannot be solved for the dependent letter")
    return all(same(value.subs(y, branch), answer.subs(y, branch)) for branch in branches)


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
    point = read(check["at"])
    value_at(x_of, t, point, "x", written=check["x"])
    value_at(y_of, t, point, "y", written=check["y"])
    run, rise = value_at(across, t, point, "dx/dt"), value_at(up, t, point, "dy/dt")
    if is_zero(run):
        raise ValueError(f"dx/dt is zero at {t} = {check['at']}, so there is no gradient there")
    return rise / run


def parametric_derivative(check: dict) -> str | None:
    if same(parametric_value(check), answer_of(check)):
        return None
    where = f" at {check.get('parameter', 't')} = {check['at']}" if "at" in check else ""
    return f"{check['answer']} is not dy/dx for x = {check['x']}, y = {check['y']}{where}"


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
    if len(arbitrary) == 1 and diff(answer, next(iter(arbitrary))) != 0:
        return None
    return f"{check['answer']} is a general solution only with one arbitrary constant"


KINDS = {
    "differential_equation": differential_equation,
    "derivative": derivative,
    "integral": integral,
    "derivative_roots": derivative_roots,
    "tangent": tangent,
    "implicit_derivative": implicit_derivative,
    "parametric_derivative": parametric_derivative,
}
