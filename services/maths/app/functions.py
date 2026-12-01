"""Composite and inverse function checks, worked out from the functions' own definitions.

Each check returns ``None`` when the answer is right, or the reason it is not. Bad input raises
``ValueError``. No AI involved.

- ``compose``: ``functions`` (a name to its rule, for example ``{"f": "2x + 3", "g": "x^2"}``),
  ``composite`` (``"fg"`` means f(g(x)): the right-hand function is applied first), ``answer``;
  optional ``variable``, ``at`` (the answer is then the composite's value there) and ``subject``.
- ``inverse``: ``function``, ``answer``; optional ``variable``, ``subject``, ``at`` (the answer is
  then the value of the inverse there) and ``domain_point``. The answer g is the inverse when
  f(g(x)) = x. Where f is not one to one (x^2), give ``domain_point``, any value a in f's stated
  domain: g(f(a)) must then be a, which picks the right branch.
"""

from sympy import Expr, Interval, S, Symbol, diff, solveset

from app.calculus import answer_of, read, same, variable_of


def _composite(check: dict, x: Symbol) -> Expr:
    functions = check["functions"]
    order = check.get("composite", "")
    if not isinstance(order, str) or not order:
        raise ValueError("composite must name the functions in order, for example fg")
    if str(x) in functions:
        raise ValueError("a function cannot have the same name as the variable")
    result: Expr = x
    for name in reversed(order):
        if name not in functions:
            raise ValueError(f"{name} is not defined in functions")
        result = read(functions[name]).subs(x, result)
    return result


def compose_value(check: dict) -> Expr:
    """The composite's value at ``at``, for answers compared as rounded numbers."""
    x = variable_of(check)
    if "at" not in check:
        raise ValueError("a composite compared as a number needs at")
    return _composite(check, x).subs(x, read(check["at"]))


def compose(check: dict) -> str | None:
    x = variable_of(check)
    composite = _composite(check, x)
    answer = answer_of(check)
    name = check["composite"]
    if "at" in check:
        if same(compose_value(check), answer):
            return None
        return f"{check['answer']} is not {name}({check['at']})"
    if same(composite, answer):
        return None
    return f"{check['answer']} is not {name}({x})"


def _inverse_value(check: dict, function: Expr, x: Symbol) -> str | None:
    """The answer is f^-1(at): f(answer) = at, on the branch that holds the domain point."""
    target = read(check["at"])
    answer = answer_of(check)
    wrong = f"{check['answer']} is not f^-1({check['at']})"
    if not same(function.subs(x, answer), target):
        return wrong
    candidates = solveset(function - target, x, domain=S.Reals)
    if candidates.is_FiniteSet and len(candidates) == 1:
        return None
    if "domain_point" not in check:
        raise ValueError("more than one value maps there: give domain_point to say which branch")
    point = read(check["domain_point"])
    if not candidates.is_FiniteSet:
        raise ValueError(f"could not find where the function equals {check['at']}")
    # The right candidate is the one on the same side of every turning point as the domain point:
    # no stationary point of f lies between them.
    turning = solveset(diff(function, x), x, domain=S.Reals)
    between = Interval(min(point, answer), max(point, answer), left_open=True, right_open=True)
    return None if (turning & between) == S.EmptySet else wrong


def inverse(check: dict) -> str | None:
    x = variable_of(check)
    function = read(check["function"])
    if "at" in check:
        return _inverse_value(check, function, x)
    answer = answer_of(check)
    if not same(function.subs(x, answer), x):
        return f"{check['answer']} is not the inverse of {check['function']}"
    if "domain_point" in check:
        point = read(check["domain_point"])
        if not same(answer.subs(x, function.subs(x, point)), point):
            return (f"{check['answer']} is the wrong branch: "
                    f"f^-1(f({check['domain_point']})) is not {check['domain_point']}")
    return None


KINDS = {"compose": compose, "inverse": inverse}
