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

- ``derivative_roots``: ``function``, ``solutions``; optional ``variable``, ``order``. The
  solutions must be exactly the real values where that derivative is zero (stationary points
  for order 1).

In these checks the letter e is Euler's number.
"""

from sympy import Expr, Integral, Symbol, diff, integrate, simplify, solve

from app.equivalence import parse

MAX_ORDER = 10


def variable_of(check: dict) -> Symbol:
    """The check's variable (default x) as a symbol; it must be one letter."""
    name = check.get("variable", "x")
    if not isinstance(name, str) or len(name) != 1 or not name.isalpha():
        raise ValueError("variable must be one letter")
    return Symbol(name)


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


def read(text: str) -> Expr:
    """Parse an expression for calculus: the letter e is Euler's number, as A-Level writes it."""
    return parse(text, euler=True)


def same(a: Expr, b: Expr) -> bool:
    return simplify(a - b) == 0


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
    return diff(read(check["function"]), x, _order(check)).subs(x, read(check["at"]))


def integral_value(check: dict) -> Expr:
    """The value of the definite integral from ``lower`` to ``upper``."""
    x = variable_of(check)
    if "lower" not in check or "upper" not in check:
        raise ValueError("a definite integral needs both lower and upper")
    value = integrate(read(check["function"]), (x, read(check["lower"]), read(check["upper"])))
    if value.has(Integral):
        raise ValueError(f"could not integrate {check['function']}")
    return value


def derivative(check: dict) -> str | None:
    x = variable_of(check)
    order = _order(check)
    derived = diff(read(check["function"]), x, order)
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
    if not same(diff(answer, x), function):
        return f"{check['answer']} is not an integral of {check['function']}"
    if check.get("constant", True) and not _has_constant(answer, function, x):
        return f"{check['answer']} has no constant of integration"
    return None


def derivative_roots(check: dict) -> str | None:
    x = variable_of(check)
    order = _order(check)
    found = solve(diff(read(check["function"]), x, order), x)
    expected = {simplify(s) for s in found if s.is_real is not False}
    given = {simplify(read(s)) for s in check["solutions"]}
    if expected == given:
        return None
    name = "derivative" if order == 1 else f"derivative of order {order}"
    return f"{check['solutions']} are not where the {name} of {check['function']} is zero"


KINDS = {"derivative": derivative, "integral": integral, "derivative_roots": derivative_roots}
