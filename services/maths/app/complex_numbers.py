"""Complex numbers for A-Level Further Maths (workstream S7). SymPy only, no AI.

Complex mode is opt-in. The ordinary parser (``app/equivalence.py``) reads ``i`` and ``e`` as
letters, and nothing here changes that: only the check kinds in ``KINDS`` below read ``i`` as the
imaginary unit and ``e`` as Euler's number. An item asks for them with ``verify.mode: "complex"``.

In complex mode an expression may also use ``abs(z)`` or ``|z|`` (modulus), ``arg(z)`` (the
principal argument, -pi < arg z <= pi), ``re(z)``, ``im(z)`` and ``conj(z)``. Input goes through the
same safety limits as the ordinary parser (allowed characters, length, exponent size, a fixed table
of names, Python builtins switched off). Decimals are read exactly, as fractions.

Check kinds (see ``app/content_check.py``):

- ``complex_value``: ``expression`` and ``answer`` are the same complex number. With
  ``decimal_places``, ``significant_figures`` or ``tolerance`` the value must be real and is
  compared as the real kind ``value`` compares it.
- ``complex_expression``: the same, and the answer must be written in ``form`` when one is given:
  ``cartesian`` (a + bi), ``modulus_argument`` (r(cos t + i sin t)) or ``exponential`` (re^(it)),
  the last two with r > 0 and -pi < t <= pi.
- ``complex_solve``: ``solutions`` are exactly the distinct complex roots of ``equation`` in
  ``variable`` (default z), in any order; each in ``form`` when one is given.
"""

import re
import string
from typing import Callable

from sympy import (
    Abs,
    Add,
    arg,
    cancel,
    conjugate,
    cos,
    E,
    exp,
    Expr,
    fraction,
    gcd,
    I,
    im,
    Mul,
    N,
    pi,
    Poly,
    Pow,
    re as real_part,
    simplify,
    sin,
    Symbol,
    together,
)
from sympy.polys.polyerrors import PolynomialError
from app.equivalence import MAX_LENGTH, clearly_different, is_zero, parse, restricted_parts
from app.notation import normalise

FORMS = ("cartesian", "modulus_argument", "exponential")
# Letters that are not unknowns in complex mode.
RESERVED = {"i": I, "e": E}
COMPLEX_NAMES = {"arg": arg, "re": real_part, "im": im, "conj": conjugate, **RESERVED}
# Signs and ranges (is the modulus positive, is the argument in range) are decided to this many digits.
DIGITS = 60


def parse_complex(text: str, evaluate: bool = True) -> Expr:
    """Parse one untrusted expression in complex mode, or raise ValueError.

    The engine's one reader (``equivalence.parse``) with the names of complex mode added. With
    ``evaluate=False`` the expression keeps the shape it was written in (for form checks).
    """
    return parse(text, evaluate=evaluate, names=COMPLEX_NAMES)


def complex_equal(a: str, b: str) -> bool:
    """True when two expressions are the same complex number (or the same expression in letters)."""
    return is_zero(parse_complex(a) - parse_complex(b))


def _flat(expr: Expr, kind) -> list[Expr]:
    """The arguments of a sum or product, with nested sums or products of the same kind opened up."""
    if not isinstance(expr, kind):
        return [expr]
    return [part for a in expr.args for part in _flat(a, kind)]


def _is_real_number(expr: Expr) -> bool:
    return not expr.free_symbols and is_zero(im(expr))


def _is_positive_real(expr: Expr) -> bool:
    return _is_real_number(expr) and bool(N(real_part(expr), DIGITS) > 0)


def _is_principal(angle: Expr) -> bool:
    """-pi < angle <= pi, decided exactly at the two ends (-pi is out, pi is in)."""
    if not _is_real_number(angle):
        return False
    angle = simplify(real_part(angle))
    if is_zero(angle + pi):
        return False
    if is_zero(angle - pi):
        return True
    return bool(-pi < N(angle, DIGITS)) and bool(N(angle, DIGITS) < pi)


def _plain(expr: Expr) -> bool:
    """No i, no e and no trigonometry: a modulus or a real coefficient as written."""
    return not expr.has(I, E, cos, sin, exp, Abs, arg)


def _cartesian(written: Expr) -> bool:
    kinds = []
    for term in _flat(written, Add):
        if term.has(Add, E, cos, sin, exp, Abs, arg, real_part, im, conjugate):
            return False  # brackets still to multiply out, or another form
        count = sum(1 for part in _flat(term, Mul) if part == I)
        if count > 1 or (term.has(I) and count == 0):
            return False  # i^2, or i inside a power or a root
        if not _is_real_number(term / I if count else term):
            return False
        kinds.append("imaginary" if count else "real")
    return len(kinds) == len(set(kinds))


def _modulus_argument(written: Expr) -> bool:
    factors = _flat(written, Mul)
    brackets = [f for f in factors if isinstance(f, Add)]
    if len(brackets) != 1 or len(brackets[0].args) != 2:
        return False
    cosine = [t for t in brackets[0].args if isinstance(t, cos)]
    others = [t for t in brackets[0].args if not isinstance(t, cos)]
    if len(cosine) != 1 or len(others) != 1:
        return False
    parts = _flat(others[0], Mul)
    sines = [p for p in parts if isinstance(p, sin)]
    if len(parts) != 2 or len(sines) != 1 or I not in parts:
        return False
    angle = cosine[0].args[0]
    if not is_zero(angle - sines[0].args[0]) or not _is_principal(angle):
        return False
    modulus = [f for f in factors if f is not brackets[0]]
    return all(_plain(m) for m in modulus) and _is_positive_real(Mul(*modulus))


def _exponential(written: Expr) -> bool:
    factors = _flat(written, Mul)
    powers = [f for f in factors if (isinstance(f, Pow) and f.base == E) or isinstance(f, exp)]
    if len(powers) != 1:
        return False
    exponent = powers[0].exp if isinstance(powers[0], Pow) else powers[0].args[0]
    if not exponent.has(I) or not _is_principal(simplify(exponent / I)):
        return False
    modulus = [f for f in factors if f is not powers[0]]
    return all(_plain(m) for m in modulus) and _is_positive_real(Mul(*modulus))


_FORM_CHECKS: dict[str, Callable[[Expr], bool]] = {
    "cartesian": _cartesian,
    "modulus_argument": _modulus_argument,
    "exponential": _exponential,
}


def in_complex_form(text: str, form: str) -> bool:
    """True when the text, as written, is in the named form (see the module notes)."""
    if form not in _FORM_CHECKS:
        raise ValueError(f"unknown complex form {form!r}: use one of {', '.join(FORMS)}")
    if form == "cartesian":
        # SymPy works some functions out as it reads them (abs(3 + 4i) becomes 5), so look at the
        # text itself: a + bi is written with numbers, roots and i only.
        words = set(re.findall(r"[a-zA-Z]{2,}", normalise(text)))
        if "|" in text or not words <= {"sqrt", "pi"}:
            return False
    return _FORM_CHECKS[form](parse_complex(text, evaluate=False))


def root_polynomial(equation: str, unknown: Symbol) -> Poly:
    """The polynomial whose roots are exactly the roots of the equation, each once.

    Only an equation that is a polynomial in the unknown once fractions are cleared has a root
    set the engine can count: the polynomial's degree is the number of roots, with no solver
    involved. Anything else (``exp(z) = 1`` has infinitely many roots, and a solver returns one) is
    refused, and so is an equation that applies a function to the unknown as it is written, even
    if that would cancel on reading (``z + arg(z) - arg(z) = 0``: arg(0) is not defined). A value
    where a denominator written in the equation is 0 is never a root."""
    sides = equation.split("=")
    if len(sides) > 2:
        raise ValueError(f"Use exactly one = sign: {equation!r}")
    written = [parse_complex(side, evaluate=False) for side in sides]
    values = [parse_complex(side) for side in sides]
    expression = values[0] - (values[1] if len(values) == 2 else 0)
    if expression.free_symbols - {unknown}:
        raise ValueError("complex roots must be numbers")

    def polynomial(part: Expr) -> Poly:
        refused = ValueError(
            f"{equation!r} is not a polynomial equation in {unknown}, so the engine cannot be sure it has every root")
        if not part.is_polynomial(unknown):
            raise refused
        try:
            result = Poly(part, unknown, extension=True)
        except PolynomialError as err:
            raise refused from err
        if result.gens != (unknown,):
            raise refused
        return result

    numerator, denominator = fraction(cancel(together(expression)))
    result = polynomial(numerator)
    if result.is_zero:
        raise ValueError(f"every number satisfies {equation!r}")
    result = result.sqf_part()
    # What the equation is, is decided from the equation as written. A function of the unknown
    # (arg, a modulus, exp, a root, ...) makes it not a polynomial equation even when it would
    # cancel on reading, because it may not be defined where the rest has a root. Every written
    # denominator rules out its own zeros, cancelled or not.
    denominators = [polynomial(denominator)]
    for side in written:
        for part in restricted_parts(side):
            if unknown not in part.free_symbols:
                continue
            top, bottom = fraction(part)
            if unknown in top.free_symbols:  # a function of the unknown, or a root or power of it
                raise ValueError(
                    f"{equation!r} is not a polynomial equation in {unknown}, so the engine cannot be sure it has "
                    "every root")
            denominators.append(polynomial(bottom))
    for bottom in denominators:
        result = result.quo(gcd(result, bottom))
    return result.monic()


def roots_match(equation: str, answers: list[str], variable: str = "z") -> bool:
    """True when the answers are exactly the distinct complex roots of the equation, in any order.

    Exact: the equation's roots are the roots of one polynomial (``root_polynomial``), so their
    number is its degree; each answer is proved to be a root of it, and the answers are proved
    to be different from one another. A value that is merely close to a root is not a root."""
    if variable in RESERVED or len(variable) != 1 or variable not in string.ascii_letters:
        raise ValueError(f"{variable!r} cannot be the unknown in complex mode")
    unknown = Symbol(variable)
    polynomial = root_polynomial(equation, unknown)
    given = [parse_complex(a) for a in answers]
    if any(g.free_symbols for g in given):
        raise ValueError("complex roots must be numbers")
    if len(_distinct(given)) != len(given) or len(given) != polynomial.degree():
        return False
    return all(is_zero(polynomial.as_expr().subs(unknown, g)) for g in given)


def _distinct(values: list[Expr]) -> list[Expr]:
    """The values with repeats removed. Two values are one root when they are proved equal and two
    roots when they are proved different; if neither can be proved, the check is refused."""
    kept: list[Expr] = []
    for value in values:
        if any(is_zero(value - other) for other in kept):
            continue
        if not all(clearly_different(value, other) for other in kept):
            raise ValueError("could not tell whether two of the roots are the same")
        kept.append(value)
    return kept


def _value(check: dict) -> str | None:
    rounding = [k for k in ("decimal_places", "significant_figures", "tolerance") if k in check]
    if not rounding:
        if complex_equal(check["expression"], check["answer"]):
            return None
        return f"{check['answer']} is not the value of {check['expression']}"
    value, answer = parse_complex(check["expression"]), parse_complex(check["answer"])
    if not _is_real_number(value) or not _is_real_number(answer):
        return f"{check['expression']} is not a real number, so it cannot be rounded"
    # Compare real values exactly as the real kind `value` does.
    from app.content_check import _exact_decimal, _rounded

    value, answer = simplify(real_part(value)), simplify(real_part(answer))
    if "tolerance" in check:
        ok = abs(N(value - answer)) <= check["tolerance"]
    else:
        ok = _rounded(value, check) == _exact_decimal(answer)
    return None if ok else f"{check['answer']} is not the value of {check['expression']}"


def _form_error(text: str, form: str | None) -> str | None:
    if form is None or in_complex_form(text, form):
        return None
    return f"{text} is not written in {form.replace('_', '-')} form"


def _expression(check: dict) -> str | None:
    if check.get("form") is not None and check["form"] not in FORMS:
        raise ValueError(f"unknown complex form {check['form']!r}")
    if not complex_equal(check["expression"], check["answer"]):
        return f"{check['answer']} is not {check['expression']}"
    return _form_error(check["answer"], check.get("form"))


def _solve(check: dict) -> str | None:
    if check.get("form") is not None and check["form"] not in FORMS:
        raise ValueError(f"unknown complex form {check['form']!r}")
    if not roots_match(check["equation"], check["solutions"], check.get("variable", "z")):
        return f"solutions {check['solutions']} are not exactly the complex roots of {check['equation']}"
    for solution in check["solutions"]:
        error = _form_error(solution, check.get("form"))
        if error:
            return error
    return None


ALTERNATIVES = re.compile(r"\s+or\s+|,")
MAX_LINES = 50


def _line_polynomial(line) -> Poly | None:
    """The polynomial whose roots are exactly the roots of a line of equations in one unknown (see
    ``root_polynomial``); None when the line has no unknown or more than one."""
    _, _, equations, sides_text = line
    symbols = set().union(*((lhs - rhs).free_symbols for lhs, rhs in equations))
    if len(symbols) != 1:
        return None
    (unknown,) = symbols
    result = None
    for index in range(len(equations)):
        part = root_polynomial(f"{sides_text[2 * index]} = {sides_text[2 * index + 1]}", unknown)
        result = part if result is None else Poly((result * part).as_expr(), unknown, extension=True).sqf_part()
    return result.monic()


def _same_set(a: list[Expr], b: list[Expr]) -> bool:
    """True when two lists of numbers are the same set, each match proved exactly."""
    return all(any(is_zero(x - y) for y in b) for x in a) and all(any(is_zero(y - x) for x in a) for y in b)


def _read_line(text: str) -> tuple[str, Expr | None, list[tuple[Expr, Expr]], list[str]]:
    """A line of working: an expression, or equations joined by ``or`` or commas. Returns the text,
    the expression (or None), the equations, and the text of each equation's two sides."""
    text = normalise(text)
    # The whole line obeys the limit every expression obeys, before it is split into alternatives:
    # the work a line can ask for is bounded by its length.
    if len(text) > MAX_LENGTH:
        raise ValueError(f"Expression is longer than {MAX_LENGTH} characters")
    if "=" not in text:
        return text, parse_complex(text), [], []
    equations, sides_text = [], []
    for part in ALTERNATIVES.split(text):
        sides = part.split("=")
        if len(sides) != 2:
            raise ValueError(f"Each equation needs exactly one = sign: {part!r}")
        equations.append((parse_complex(sides[0]), parse_complex(sides[1])))
        sides_text.extend(side.strip() for side in sides)
    return text, None, equations, sides_text


def _line_follows(before, after) -> bool:
    if (before[1] is None) != (after[1] is None):
        return False  # an expression never follows from an equation, or the other way round
    if before[1] is not None:
        return is_zero(before[1] - after[1])
    # The same roots: the two lines have the same root polynomial. No solver is involved.
    polynomial_before, polynomial_after = _line_polynomial(before), _line_polynomial(after)
    if polynomial_before is None or polynomial_after is None or polynomial_before.gens != polynomial_after.gens:
        return False
    if polynomial_before.degree() != polynomial_after.degree():
        return False
    difference = Poly(polynomial_before.as_expr() - polynomial_after.as_expr(), *polynomial_before.gens)
    return all(is_zero(coefficient) for coefficient in difference.all_coeffs())


def _final(line, expected: dict) -> tuple[bool, bool | None]:
    """(final answer correct, form ok). The answer is correct only with the right value AND the
    asked form; form ok is False for a right value in the wrong form, True when both are right,
    and None when no form was asked or the value is wrong."""
    form = expected.get("form")
    text, expression, equations, sides_text = line
    if "solutions" in expected:
        if not equations:
            return False, None
        values, written, letters = [], [], set()
        for index, (lhs, rhs) in enumerate(equations):
            # Each equation must state a value: <letter> = <number>, either way round. Which side is
            # the letter is decided from the line AS WRITTEN: "z^2/z = 0" reads as z = 0 only after
            # cancelling, and is not defined at 0, so it states no root.
            left, right = (parse_complex(sides_text[2 * index + k], evaluate=False) for k in (0, 1))
            if isinstance(left, Symbol) and not right.free_symbols:
                values.append(rhs)
                written.append(sides_text[2 * index + 1])
                letters.add(left)
            elif isinstance(right, Symbol) and not left.free_symbols:
                values.append(lhs)
                written.append(sides_text[2 * index])
                letters.add(right)
            else:
                return False, None
        if len(letters) != 1:
            return False, None  # the roots of one unknown, not a different letter for each
        wanted = [parse_complex(s) for s in expected["solutions"]]
        repeated = any(is_zero(x - y) for i, x in enumerate(values) for y in values[:i])
        if repeated or len(values) != len(wanted) or not _same_set(values, wanted):
            return False, None
    else:
        if expression is None or not is_zero(expression - parse_complex(expected["expression"])):
            return False, None
        written = [text]
    if form is None:
        return True, None
    in_form = all(in_complex_form(w, form) for w in written)
    return in_form, in_form


def check_complex_working(lines: list[str], expected: dict) -> tuple[int | None, bool | None, bool | None]:
    """Lines of working in complex mode (``expected["mode"] == "complex"``).

    Returns (index of the first line that does not follow from the one before, or None; whether
    the final answer is correct, or None when no answer is expected; the form flag from
    ``_final``). Expression lines follow when they are the same complex number; equation lines in
    one unknown follow when they have the same complex roots.
    """
    if not lines:
        raise ValueError("Give at least one line of working")
    if len(lines) > MAX_LINES:
        raise ValueError(f"Give at most {MAX_LINES} lines of working")
    if expected.get("form") is not None and expected["form"] not in FORMS:
        raise ValueError(f"unknown complex form {expected['form']!r}: use one of {', '.join(FORMS)}")
    read = [_read_line(text) for text in lines]
    first_wrong = next((i for i in range(1, len(read)) if not _line_follows(read[i - 1], read[i])), None)
    if "solutions" not in expected and "expression" not in expected:
        return first_wrong, None, None
    correct, form_ok = _final(read[-1], expected)
    return first_wrong, correct, form_ok


KINDS: dict[str, Callable[[dict], str | None]] = {
    "complex_value": _value,
    "complex_expression": _expression,
    "complex_solve": _solve,
}
