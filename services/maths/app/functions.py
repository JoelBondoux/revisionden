"""Composite and inverse function checks, worked out from the functions' own definitions.

Each check returns ``None`` when the answer is right, or the reason it is not. Bad input raises
``ValueError``. No AI involved.

- ``compose``: ``functions`` (a name to its rule, for example ``{"f": "2x + 3", "g": "x^2"}``),
  ``composite`` (``"fg"`` means f(g(x)): the right-hand function is applied first), ``answer``;
  optional ``variable``, ``at`` (the answer is then the composite's value there) and ``subject``.
- ``inverse``: ``function``, ``answer``; optional ``variable``, ``subject``, ``at`` (the answer is
  then the value of the inverse there), ``domain_point`` and ``domain`` ([lower, upper]). The
  inverse is taken on one branch: the stretch of the function's domain around ``domain_point`` on
  which it is one to one. A branch ends at turning points, which belong to it, and at breaks in
  the function, which do not. With no domain point the function must be one to one on its whole
  domain (within ``domain``, if declared), or the check is an error. A value the branch never
  reaches is an error. An expression g passes when f(g(x)) = x for real x and g(f(a)) = a for
  values a across the branch.
"""

from sympy import Expr, FiniteSet, Integer, Interval, Rational, S, Symbol, Union, diff, solveset
from sympy.calculus.util import continuous_domain, function_range

from app.calculus import answer_of, read, same, value_at, variable_of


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
    _composite(check, x)   # checks the names
    value = read(check["at"])
    for name in reversed(check["composite"]):
        # One function at a time, so a value an inner function cannot take is never passed on.
        value = value_at(read(check["functions"][name]), x, value, name)
    return value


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


def _intervals(domain) -> list:
    """The separate stretches of a domain, or an error when it is not a few plain intervals."""
    if isinstance(domain, Interval):
        return [domain]
    if isinstance(domain, Union) and all(isinstance(part, Interval) for part in domain.args):
        return list(domain.args)
    raise ValueError("could not work out where the function is defined: declare a domain")


def _turning_points(function: Expr, x: Symbol, stretch: Interval):
    turning = solveset(diff(function, x), x, domain=stretch)
    if turning != S.EmptySet and not turning.is_FiniteSet:
        raise ValueError("the function turns endlessly often: declare a domain it is one to one on")
    return turning


def _branch(check: dict, function: Expr, x: Symbol):
    """Where the function is one to one: the branch holding the domain point, or its whole domain.

    A branch ends at turning points, which belong to it, and at breaks in the function (x = 0 for
    1/x^2), which do not. Without a domain point the function must be one to one on its whole
    domain (inside the declared ``domain``, if there is one).
    """
    within = S.Reals
    if "domain" in check:
        ends = check["domain"]
        if not isinstance(ends, list) or len(ends) != 2:
            raise ValueError("domain must be two ends: [lower, upper]")
        within = Interval(read(ends[0]), read(ends[1]))
    defined = continuous_domain(function, x, within)
    stretches = _intervals(defined)
    if "domain_point" in check:
        point = read(check["domain_point"])
        home = next((stretch for stretch in stretches if point in stretch), None)
        if home is None:
            raise ValueError("domain_point is not in the function's domain")
        turning = _turning_points(function, x, home)
        if point in turning:
            raise ValueError("domain_point sits on a turning point, where two branches meet: "
                             "give a point inside one branch")
        below = [t for t in turning if t < point]
        above = [t for t in turning if t > point]
        return Interval(max(below) if below else home.start, min(above) if above else home.end,
                        left_open=home.left_open and not below,
                        right_open=home.right_open and not above)
    need = "the function is not one to one: give domain_point or domain to say which branch"
    images = []
    for stretch in stretches:
        if _turning_points(function, x, stretch) - FiniteSet(stretch.start, stretch.end):
            raise ValueError(need)
        images.append(function_range(function, x, stretch))
    for i, image in enumerate(images):
        for other in images[i + 1:]:
            overlap = image & other
            if overlap != S.EmptySet and not overlap.is_FiniteSet:
                raise ValueError(need)
    return defined


def inverse_value(check: dict) -> Expr:
    """f^-1(at): the one value on the branch that the function sends to ``at``."""
    x = variable_of(check)
    if "at" not in check:
        raise ValueError("an inverse compared as a number needs at")
    function = read(check["function"])
    found = solveset(function - read(check["at"]), x, domain=_branch(check, function, x))
    if found == S.EmptySet:
        raise ValueError(f"{check['at']} is not a value of the function on this branch, "
                         "so the inverse is not defined there")
    if not found.is_FiniteSet or len(found) != 1:
        raise ValueError(f"could not find the one value the function sends to {check['at']}")
    return next(iter(found))


def _samples(branch) -> list[Expr]:
    """A few values inside each stretch of the branch, to test an inverse expression on."""
    points = []
    for stretch in _intervals(branch):
        low, high = stretch.start, stretch.end
        if low.is_finite and high.is_finite:
            points += [low + (high - low) * Rational(k, 4) for k in (1, 2, 3)]
        elif low.is_finite:
            points += [low + k for k in (Rational(1, 2), 2, 5)]
        elif high.is_finite:
            points += [high - k for k in (Rational(1, 2), 2, 5)]
        else:
            points += [Integer(-3), Rational(1, 2), Integer(4)]
    return points


def inverse(check: dict) -> str | None:
    x = variable_of(check)
    function = read(check["function"])
    if "at" in check:
        if same(inverse_value(check), answer_of(check)):
            return None
        return f"{check['answer']} is not f^-1({check['at']})"
    answer = answer_of(check)
    branch = _branch(check, function, x)
    # f(g(x)) = x, for real x (ln(e^x) is x only when x is real).
    real = Symbol(str(x), real=True)
    if not same(function.subs(x, answer).subs(x, real), real):
        return f"{check['answer']} is not the inverse of {check['function']}"
    # And g must land back on the branch: g(f(a)) = a for values a across it.
    start = [read(check["domain_point"])] if "domain_point" in check else []
    for value in start + _samples(branch):
        if not same(answer.subs(x, function.subs(x, value)), value):
            return (f"{check['answer']} is the wrong branch: "
                    f"f^-1(f({value})) is not {value}")
    return None


KINDS = {"compose": compose, "inverse": inverse}
