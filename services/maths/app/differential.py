"""Second order differential equations with constant coefficients, and a coupled pair of first
order equations (workstream S6). No AI involved.

Each check takes a dict and returns ``None`` when the answer is right, or the reason it is not.
Bad input, and anything the engine does not decide, raises ``ValueError``.

- ``second_order_equation``: ``coefficients`` [a, b, c] (real numbers, a not zero) and ``rhs``
  (a function of the variable, default 0) state a y'' + b y' + c y = rhs; optional ``variable``
  (default x) and ``dependent`` (default y). Without ``conditions`` the answer is the general
  solution; with them (exactly two, each ``{"at": ..., "value": ...}`` or
  ``{"at": ..., "gradient": ...}``) it is the particular solution.
- ``coupled_equations``: ``matrix`` [[a, b], [c, d]] and ``forcing`` [f, g] (default 0, 0) state
  x' = a x + b y + f and y' = c x + d y + g for the ``dependents`` (default x, y) of the
  ``variable`` (default t). ``find`` names the one the answer gives. With ``initial``
  (``{"at": ..., "values": [x0, y0]}``) it is the particular solution, else the general one.

Why a pass is a proof, and not a sample:

- The answer is put into the equation and the two sides are proved equal for every value of the
  variable and of the constants.
- A particular solution: with constant coefficients and a right-hand side defined everywhere,
  the solutions are a particular one plus every combination of two basis solutions, which the
  engine writes down from the roots of the auxiliary equation. Two conditions fix exactly one
  solution when their 2 by 2 determinant on that basis is not zero; when it is zero the check is
  refused (the conditions fit no solution or many), never passed.
- A general solution: the answer must hold exactly two arbitrary constants. Either each
  multiplies a function of the variable (A u + B v + p), and u, v are independent (their
  Wronskian is not zero at a point, so nowhere); or it is the amplitude and phase form
  (R sin(wt + k) + p), which is that form with A = R cos k, B = R sin k, and those reach every
  pair. Any other way of holding the constants (A^2, e^A) is not passed.
- One of a coupled pair: when x' = a x + b y + f with b not zero, y is fixed by x, and x solves
  the pair exactly when it solves x'' - (a + d) x' + (ad - bc) x = f' - d f + b g. That equation
  is checked as above; the starting values give x and x' at the start.
"""

from typing import Callable

from sympy import (
    Abs, Derivative, Expr, N, Poly, S, Symbol, cos, exp, expand_trig, sign, sin, sqrt,
)
from sympy.polys.polyerrors import BasePolynomialError

from app.calculus import (
    MAX_SUBSTITUTED_DEGREE, _letter, answer_of, differentiate, expr_domain, number_as_written,
    piece_domain, read, same,
    typed_answer, value_at, written_degree, written_domain,
)
from app.equivalence import is_zero, restricted_parts

CLEARLY_NOT_ZERO = 1e-9      # only ever used to REFUSE: a value not proved zero yet this small
ORDERS = {"value": 0, "gradient": 1}


def _number(text, what: str) -> Expr:
    if not isinstance(text, str):
        raise ValueError(f"{what} must be a number written as text")
    read(text)                            # the reader's own refusals, in its own words
    try:
        # The one rule for a number: no letter as written (x/x is not 1), real in every part.
        value = number_as_written(text)
    except ValueError as err:
        raise ValueError(f"{what} must be a real number, with no letter in it") from err
    if value.is_real is not True:
        raise ValueError(f"{what} must be a real number")
    return value


def _not_zero(value: Expr, what: str) -> bool:
    """True when the number is not zero, False when it is proved zero; refused in between."""
    if is_zero(value):
        return False
    if not abs(N(value)) > CLEARLY_NOT_ZERO:
        raise ValueError(f"could not decide whether {what} is zero")
    return True


def _forcing(text, x: Symbol, what: str) -> Expr:
    """A right-hand side: a function of the variable only, defined for every real value of it as
    written, so that every solution is defined everywhere too."""
    if not isinstance(text, str):
        raise ValueError(f"{what} must be written as text")
    value = read(text)
    if not value.free_symbols <= {x}:
        raise ValueError(f"{what} must be a function of {x} only")
    if written_degree(read(text, evaluate=False)) > MAX_SUBSTITUTED_DEGREE:
        raise ValueError(f"{what} is too large to check: degree above {MAX_SUBSTITUTED_DEGREE}")
    if _everywhere(lambda: written_domain(text, x)) is not True:
        raise ValueError(f"{what} is not defined for every {x}, so the solutions are not "
                         "decided here")
    return value


def _everywhere(domain: Callable) -> bool | None:
    """True when the domain is every real number, False when it is not, None when not decided."""
    try:
        return domain() == S.Reals
    except NotImplementedError:
        return None


def _basis(a: Expr, b: Expr, c: Expr, x: Symbol) -> tuple[Expr, Expr]:
    """Two independent solutions of a y'' + b y' + c y = 0, from the auxiliary equation."""
    discriminant = b**2 - 4 * a * c
    middle = -b / (2 * a)
    if not _not_zero(discriminant, "the discriminant of the auxiliary equation"):
        return exp(middle * x), x * exp(middle * x)
    if N(discriminant) > 0:
        spread = sqrt(discriminant) / (2 * a)
        return exp((middle + spread) * x), exp((middle - spread) * x)
    turn = sqrt(-discriminant) / (2 * a)
    return exp(middle * x) * cos(turn * x), exp(middle * x) * sin(turn * x)


def _measured(function: Expr, x: Symbol, condition: tuple[Expr, int, Expr]) -> Expr:
    point, order, _ = condition
    return differentiate(function, x, order).subs(x, point) if order else function.subs(x, point)


def _fix_one_solution(conditions, a: Expr, b: Expr, c: Expr, x: Symbol) -> None:
    """Refused unless the two conditions pick out exactly one solution of the equation."""
    u, v = _basis(a, b, c, x)
    first, second = conditions
    determinant = (_measured(u, x, first) * _measured(v, x, second)
                   - _measured(v, x, first) * _measured(u, x, second))
    if not _not_zero(determinant, "the determinant of the conditions"):
        raise ValueError("the conditions do not fix exactly one solution of the equation")


def _independent(u: Expr, v: Expr, x: Symbol) -> bool:
    """Two solutions of the equation with no right-hand side are independent: their Wronskian
    is not zero at 0 (and then nowhere). Not proved either way counts as not independent."""
    wronskian = (u * differentiate(v, x) - differentiate(u, x) * v).subs(x, 0)
    if wronskian.free_symbols or is_zero(wronskian):
        return False
    return bool(abs(N(wronskian)) > CLEARLY_NOT_ZERO)


def _reaches_every_solution(answer: Expr, x: Symbol, constants: set[Symbol]) -> bool:
    """The two constants of an answer that satisfies the equation can give every solution."""
    first, second = sorted(constants, key=str)
    u, v = answer.diff(first), answer.diff(second)
    if not (u.free_symbols | v.free_symbols) & constants:
        return _independent(u, v, x)                      # A u + B v + p
    for size, phase in ((first, second), (second, first)):
        wave = answer.diff(size)
        rest = answer.subs(size, 0)                       # what is left without the amplitude
        if size in wave.free_symbols or (rest.free_symbols & constants) or not same(
                answer, size * wave + rest):
            continue                                      # not R g(x, k) + p(x)
        c, s = Symbol("cos_phase_"), Symbol("sin_phase_")
        spread = expand_trig(wave).subs({cos(phase): c, sin(phase): s})
        if phase in spread.free_symbols:
            continue
        try:
            parts = Poly(spread, c, s)
        except BasePolynomialError:
            continue
        if not parts.is_homogeneous or parts.total_degree() != 1:
            continue
        return _independent(parts.coeff_monomial(c), parts.coeff_monomial(s), x)
    return False


def _solves(a: Expr, b: Expr, c: Expr, forcing: Expr, x: Symbol, check: dict, conditions,
            equation: str) -> str | None:
    """The check's answer against a y'' + b y' + c y = forcing, where forcing is defined for
    every x: the particular solution the two conditions fix, or the general solution."""
    typed, answer = typed_answer(check), answer_of(check)
    # What bounds the work: the answer's powers, read from how it is written, before anything
    # is differentiated or compared.
    if written_degree(read(typed, evaluate=False)) > MAX_SUBSTITUTED_DEGREE:
        raise ValueError(f"{check['answer']} is too large to check: degree above "
                         f"{MAX_SUBSTITUTED_DEGREE}")
    constants = answer.free_symbols - {x}
    # The answer as written is a real function for every x and every value of its constants: a
    # part without x is a number (and must be a real one) or holds a constant, and a constant
    # inside a division, root or function (A/A, sqrt(A)) must be defined for every value of
    # the constant, as cos(k) is.
    defined = _everywhere(lambda: written_domain(typed, x))
    if defined is None:
        raise ValueError(f"could not decide where {check['answer']} is defined")
    for part in restricted_parts(read(typed, evaluate=False)):
        if x in part.free_symbols:
            continue
        if any(_everywhere(lambda: piece_domain(part, constant)) is not True
               for constant in part.free_symbols):
            return f"{check['answer']} is not defined for every value of its constants"
    if not defined:
        return f"{check['answer']} is not defined for every {x}, as the solutions are"
    left = (a * differentiate(answer, x, 2) + b * differentiate(answer, x) + c * answer)
    if not same(left, forcing):
        return f"{check['answer']} does not satisfy {equation}"
    if conditions is None:
        general = (f"{check['answer']} is the general solution only with two arbitrary "
                   "constants that can give every solution")
        if len(constants) != 2 or not _reaches_every_solution(answer, x, constants):
            return general
        return None
    if constants:
        return f"{check['answer']} still holds a constant: the conditions fix every one"
    for condition in conditions:
        point, order, target = condition
        function = differentiate(answer, x, order) if order else answer
        if not same(value_at(function, x, point, "the answer"), target):
            return f"{check['answer']} does not meet the conditions"
    return None


def _conditions(stated, x: Symbol) -> list[tuple[Expr, int, Expr]]:
    if not isinstance(stated, list) or len(stated) != 2:
        raise ValueError("conditions must be exactly two")
    conditions = []
    for condition in stated:
        kinds = [kind for kind in ORDERS if isinstance(condition, dict) and kind in condition]
        if len(kinds) != 1 or "at" not in condition:
            raise ValueError('each condition is {"at": ..., "value": ...} or '
                             '{"at": ..., "gradient": ...}')
        conditions.append((_number(condition["at"], f"the value of {x} in a condition"),
                           ORDERS[kinds[0]], _number(condition[kinds[0]], "a condition")))
    return conditions


def second_order_equation(check: dict) -> str | None:
    x, y = _letter(check, "variable", "x"), _letter(check, "dependent", "y")
    if y == x:
        raise ValueError("dependent must be a different letter from the variable")
    stated = check["coefficients"]
    if not isinstance(stated, list) or len(stated) != 3:
        raise ValueError("coefficients must be three numbers: a, b, c of a y'' + b y' + c y")
    a, b, c = (_number(text, "each coefficient") for text in stated)
    if is_zero(a):
        raise ValueError("the first coefficient is zero, so the equation is not second order")
    forcing = _forcing(check.get("rhs", "0"), x, "rhs")
    equation = (f"({stated[0]}) {y}'' + ({stated[1]}) {y}' + ({stated[2]}) {y} = "
                f"{check.get('rhs', '0')}")
    conditions = None
    if "conditions" in check:
        conditions = _conditions(check["conditions"], x)
        _fix_one_solution(conditions, a, b, c, x)
    if y in read(typed_answer(check), evaluate=False).free_symbols:      # even where it cancels
        raise ValueError(f"the answer must give {y} in terms of {x} only")
    return _solves(a, b, c, forcing, x, check, conditions, equation)


def coupled_equations(check: dict) -> str | None:
    t = _letter(check, "variable", "t")
    names = check.get("dependents", ["x", "y"])
    if not isinstance(names, list) or len(names) != 2:
        raise ValueError("dependents must be two letters")
    letters = [_letter({"dependent": name}, "dependent", "x") for name in names]
    if len({t, *letters}) != 3:
        raise ValueError("the variable and the two dependents must be three different letters")
    rows = check["matrix"]
    if not (isinstance(rows, list) and len(rows) == 2
            and all(isinstance(row, list) and len(row) == 2 for row in rows)):
        raise ValueError("matrix must be two rows of two numbers")
    (a, b), (c, d) = ([_number(text, "each number of the matrix") for text in row] for row in rows)
    stated = check.get("forcing", ["0", "0"])
    if not isinstance(stated, list) or len(stated) != 2:
        raise ValueError("forcing must be two functions of the variable")
    f, g = (_forcing(text, t, "each forcing term") for text in stated)
    if check.get("find") not in names:
        raise ValueError(f"find must name the one the answer gives: {names[0]} or {names[1]}")
    found = names.index(check["find"])
    if found == 1:          # the same pair with the two equations, and the two letters, swapped
        a, b, c, d, f, g = d, c, b, a, g, f
    mine, other = letters[found], letters[1 - found]
    if is_zero(b):
        raise ValueError(f"the equation for {mine} does not hold {other}: it is a first order "
                         "equation on its own (differential_equation)")
    # Eliminating the other one: mine'' - (a + d) mine' + (ad - bc) mine = f' - d f + b g.
    forcing = differentiate(f, t) - d * f + b * g
    if forcing.has(Derivative, sign, Abs) or _everywhere(
            lambda: expr_domain(forcing, t)) is not True:
        raise ValueError("the forcing terms cannot be differentiated for every value of "
                         f"{t}, so the solutions are not decided here")
    equation = (f"d{names[0]}/d{t} = {rows[0][0]} {names[0]} + {rows[0][1]} {names[1]} + "
                f"{stated[0]}, d{names[1]}/d{t} = {rows[1][0]} {names[0]} + {rows[1][1]} "
                f"{names[1]} + {stated[1]}")
    conditions = None
    if "initial" in check:
        start = check["initial"]
        if not (isinstance(start, dict) and isinstance(start.get("values"), list)
                and len(start["values"]) == 2 and "at" in start):
            raise ValueError('initial is {"at": ..., "values": [two numbers]}')
        at = _number(start["at"], f"the starting value of {t}")
        values = [_number(text, "each starting value") for text in start["values"]]
        mine0, other0 = values[found], values[1 - found]
        conditions = [(at, 0, mine0), (at, 1, a * mine0 + b * other0 + f.subs(t, at))]
        _fix_one_solution(conditions, S.One, -(a + d), a * d - b * c, t)
    if set(letters) & read(typed_answer(check), evaluate=False).free_symbols:
        raise ValueError(f"the answer must give {check['find']} in terms of {t} only")
    return _solves(S.One, -(a + d), a * d - b * c, forcing, t, check, conditions, equation)


KINDS: dict[str, Callable[[dict], str | None]] = {
    "second_order_equation": second_order_equation,
    "coupled_equations": coupled_equations,
}
