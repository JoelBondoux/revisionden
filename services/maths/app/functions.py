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

from sympy import (
    count_ops, Expr, FiniteSet, Integer, Interval, Rational, S, Symbol, Union, diff, oo, real_root,
    sign,
    solveset,
)
from sympy.calculus.util import function_range

from app.calculus import (
    CompletenessNotProved,
    answer_of, breaks_in, differentiate, highest_power, inside, number_as_written, parts_domain, piece_domain, read, restricted_parts, roots_in,
    same, typed_answer, undefined_somewhere, value_at, variable_of, written_domain,
)


MAX_COMPOSED = 6
MAX_COMPOSED_POWER = 50      # the reader's own limit on an exponent
MAX_COMPOSED_SIZE = 200


def _composite(check: dict, x: Symbol) -> Expr:
    functions = check["functions"]
    order = check.get("composite", "")
    if not isinstance(order, str) or not order:
        raise ValueError("composite must name the functions in order, for example fg")
    if str(x) in functions:
        raise ValueError("a function cannot have the same name as the variable")
    if len(order) > MAX_COMPOSED:
        raise ValueError(f"composite names at most {MAX_COMPOSED} functions")
    result: Expr = x
    power = 1
    for name in reversed(order):
        if name not in functions:
            raise ValueError(f"{name} is not defined in functions")
        function = read(functions[name])
        # What bounds the work: functions put inside each other multiply their powers and their
        # size. Both are refused from what is written, before anything is expanded or compared.
        power *= highest_power(function)
        result = function.subs(x, result)
        if power > MAX_COMPOSED_POWER or count_ops(result) > MAX_COMPOSED_SIZE:
            raise ValueError(f"the composite {order} is too large to check: powers above "
                             f"{MAX_COMPOSED_POWER} or more than {MAX_COMPOSED_SIZE} operations")
    return result


def compose_value(check: dict) -> Expr:
    """The composite's value at ``at``, for answers compared as rounded numbers."""
    x = variable_of(check)
    if "at" not in check:
        raise ValueError("a composite compared as a number needs at")
    _composite(check, x)   # checks the names
    value = number_as_written(check["at"])
    for name in reversed(check["composite"]):
        # One function at a time, so a value an inner function cannot take is never passed on.
        value = value_at(read(check["functions"][name]), x, value, name,
                         written=check["functions"][name])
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
    if not same(composite, answer):
        return f"{check['answer']} is not {name}({x})"
    return undefined_somewhere(check, x, lambda window: _composite_domain(check, x, window),
                               (composite, answer), f"{name}({x})")


def _composite_domain(check: dict, x: Symbol, within):
    """Where the composite is defined, one function at a time: x must be a value the inner
    function takes, and its result a value the next one takes."""
    domain, inner = within, x
    for name in reversed(check["composite"]):
        text = check["functions"][name]
        # A part that becomes a constant when the inner function is put in is still checked.
        parts = [piece.subs(x, inner) for piece in restricted_parts(read(text, evaluate=False))]
        domain = domain & parts_domain(parts, x, within, f"{name} of {inner}")
        inner = read(text).subs(x, inner)
    return domain


def _intervals(domain) -> list:
    """The separate stretches of a domain, or an error when it is not a few plain intervals."""
    if isinstance(domain, Interval):
        return [domain]
    if isinstance(domain, Union) and all(isinstance(part, Interval) for part in domain.args):
        return list(domain.args)
    raise ValueError("could not work out where the function is defined: declare a domain")


def _turning_points(function: Expr, x: Symbol, stretch: Interval):
    """Where the function changes direction on the stretch: only these end a branch.

    The candidates are every point where the gradient is zero (found completely, or an error:
    ``calculus.roots_in``) and every point where it is not defined: a corner (|x - 1| at 1) or a
    cusp. Between two neighbouring candidates the gradient is continuous and never zero, so it
    keeps one sign there and a single value settles that sign: this is a proof, not a sample. A
    candidate with the same sign on both sides (x = 0 for x^3) is not a change of direction.
    """
    gradient = differentiate(function, x)
    try:
        candidates = roots_in(gradient, x, stretch) | breaks_in(gradient, x, stretch)
    except CompletenessNotProved as not_proved:
        # One to one cannot rest on a set of turning points that is not proved complete.
        raise ValueError(str(not_proved)) from not_proved
    inside = sorted(point for point in candidates if point not in (stretch.start, stretch.end))
    marks = [stretch.start, *inside, stretch.end]
    turning = []
    for place, point in enumerate(inside, start=1):
        before, after = marks[place - 1], marks[place + 1]
        left = point - 1 if before == -oo else (before + point) / 2
        right = point + 1 if after == oo else (point + after) / 2
        if sign(gradient.subs(x, left)) != sign(gradient.subs(x, right)):
            turning.append(point)
    return FiniteSet(*turning)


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
    defined = written_domain(check["function"], x, within)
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
            # Even one shared value means two inputs with one output.
            if (image & other) != S.EmptySet:
                raise ValueError(need)
    return defined


def inverse_value(check: dict) -> Expr:
    """f^-1(at): the one value on the branch that the function sends to ``at``."""
    x = variable_of(check)
    if "at" not in check:
        raise ValueError("an inverse compared as a number needs at")
    function = read(check["function"])
    branch, target = _branch(check, function, x), number_as_written(check["at"])
    try:
        reached = function_range(function, x, branch).contains(target)
    except (NotImplementedError, ValueError):
        reached = None
    found = S.EmptySet if reached is S.false else solveset(function - target, x, domain=branch)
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


def _real_roots(expr: Expr) -> Expr:
    """Odd roots as A-Level means them: the real root, so (-8)^(1/3) is -2."""
    return expr.replace(
        lambda part: part.is_Pow and part.exp.is_Rational and part.exp.q % 2 == 1 and part.exp.q > 1,
        lambda part: real_root(part.base, part.exp.q) ** part.exp.p)


def _in_image(function: Expr, x: Symbol, branch) -> Expr:
    """A value known only to lie in the branch's image: what the inverse is fed."""
    try:
        image = function_range(function, x, branch)
    except (NotImplementedError, ValueError):
        image = S.Reals
    if isinstance(image, Interval) and image.start.is_finite:
        return image.start + Symbol("s_", positive=True) if image.left_open else (
            image.start + Symbol("s_", nonnegative=True))
    if isinstance(image, Interval) and image.end.is_finite:
        return image.end - Symbol("s_", positive=True) if image.right_open else (
            image.end - Symbol("s_", nonnegative=True))
    return Symbol("s_", real=True)


def inverse(check: dict) -> str | None:
    x = variable_of(check)
    function = read(check["function"])
    if "at" in check:
        if same(inverse_value(check), answer_of(check)):
            return None
        return f"{check['answer']} is not f^-1({check['at']})"
    answer = answer_of(check)
    branch = _branch(check, function, x)
    # f(g(b)) = b for every b the inverse is fed: the branch's image, not every real number
    # (sqrt(b^2) is b for b >= 0 only; ln(e^b) is b only when b is real).
    fed = _in_image(function, x, branch)
    if not same(function.subs(x, answer.subs(x, fed)), fed):
        return f"{check['answer']} is not the inverse of {check['function']}"
    # And g must land back on the branch: g(f(a)) = a for values a across it. These samples can
    # only refuse; the proof follows.
    back = _real_roots(answer)
    start = [read(check["domain_point"])] if "domain_point" in check else []
    for value in start + _samples(branch):
        if not same(back.subs(x, function.subs(x, value)), value):
            return (f"{check['answer']} is the wrong branch: "
                    f"f^-1(f({value})) is not {value}")
    # The proof that g's values all lie on the branch. With f one to one on the branch and
    # f(g(b)) = b on its image, g is then the inverse.
    image = function_range(function, x, branch)
    whole = written_domain(check["function"], x)
    try:
        # On every path: g as written must be defined across the whole image (x/sqrt(x) is not
        # sqrt(x): it has no value at 0).
        defined = inside(image, _real_domain(typed_answer(check), x, image))
        if defined is False:
            return f"{check['answer']} is not defined everywhere the inverse is"
        # Where the branch is all of f's domain that is enough, since f(g(b)) = b in the reals
        # already puts g(b) where f is defined. Otherwise g's values must lie on the branch.
        lands = defined if defined is not True or branch == whole else function_range(
            back, x, image).is_subset(branch.closure)
    except (NotImplementedError, ValueError, TypeError) as err:
        if "not defined in the real numbers" in str(err):
            raise
        lands = None
    if lands is False:
        return f"{check['answer']} is the wrong branch: its values are not all on the branch"
    if lands is not True:
        raise ValueError("could not prove that the inverse's values all lie on the branch")
    return None


def _real_domain(text: str, x: Symbol, within):
    """Where an answer is real, reading an odd root as the real root (defined for every real)."""
    parts = []
    for piece in restricted_parts(read(text, evaluate=False)):
        odd_root = piece.is_Pow and piece.exp.is_Rational and piece.exp.q % 2 == 1 and piece.exp.q > 1
        if odd_root and x in piece.free_symbols:
            piece = piece.base if piece.exp > 0 else 1 / piece.base
        parts.append(piece)
    return parts_domain(parts, x, within, text)


KINDS = {"compose": compose, "inverse": inverse}
