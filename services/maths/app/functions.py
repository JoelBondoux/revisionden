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

from sympy import Expr, Interval, S, Symbol, diff, singularities, solveset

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


def inverse_value(check: dict) -> Expr:
    """f^-1(at): the value f sends to ``at``, on the branch that holds the domain point."""
    x = variable_of(check)
    if "at" not in check:
        raise ValueError("an inverse compared as a number needs at")
    function = read(check["function"])
    candidates = solveset(function - read(check["at"]), x, domain=S.Reals)
    if not candidates.is_FiniteSet or not candidates:
        raise ValueError(f"could not find where the function equals {check['at']}")
    if len(candidates) == 1:
        return next(iter(candidates))
    if "domain_point" not in check:
        raise ValueError("more than one value maps there: give domain_point to say which branch")
    point = read(check["domain_point"])
    # A branch runs between turning points and breaks in the function (1/x^2 at 0). The right
    # candidate has none of these between it and the domain point.
    boundaries = solveset(diff(function, x), x, domain=S.Reals) | singularities(function, x)
    if point in boundaries:
        raise ValueError("domain_point sits where two branches meet: give a point inside one")
    on_branch = [c for c in candidates
                 if (boundaries & Interval(min(point, c), max(point, c))) == S.EmptySet]
    if len(on_branch) != 1:
        raise ValueError("domain_point does not pick out one value: give a point inside the domain")
    return on_branch[0]


def inverse(check: dict) -> str | None:
    x = variable_of(check)
    function = read(check["function"])
    if "at" in check:
        if same(inverse_value(check), answer_of(check)):
            return None
        return f"{check['answer']} is not f^-1({check['at']})"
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
