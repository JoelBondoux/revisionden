"""Complex numbers for A-Level Further Maths (workstream S7). SymPy only, no AI.

Complex mode is opt-in. The ordinary parser (``app/equivalence.py``) reads ``i`` and ``e`` as
letters, and nothing here changes that: only the check kinds in ``KINDS`` below read ``i`` as the
imaginary unit and ``e`` as Euler's number. An item asks for them with ``verify.domain: "complex"``.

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
    E,
    Expr,
    I,
    Mul,
    N,
    Pow,
    Symbol,
    arg,
    conjugate,
    cos,
    exp,
    expand,
    im,
    pi,
    re as real_part,
    simplify,
    sin,
    solve,
)
from sympy.parsing.sympy_parser import parse_expr, rationalize

from app.equivalence import (
    ALLOWED,
    FUNCTIONS,
    MAX_LENGTH,
    SCIENTIFIC_LITERAL,
    TRANSFORMATIONS,
    _bars,
    _check_powers,
    _sympy_core,
)
from app.notation import normalise

FORMS = ("cartesian", "modulus_argument", "exponential")
COMPLEX_FUNCTIONS = {**FUNCTIONS, "arg": arg, "re": real_part, "im": im, "conj": conjugate}
# Letters that are not unknowns in complex mode.
RESERVED = {"i": I, "e": E}
# Two values are the same when they agree to this many decimal places (worked out to 60 digits).
DIGITS = 60
CLOSE = 10**-40


def _names() -> dict:
    names: dict = {letter: Symbol(letter) for letter in string.ascii_letters}
    names.update(COMPLEX_FUNCTIONS)
    names.update(RESERVED)
    return names


def _check_text(text: str) -> None:
    if not text.strip():
        raise ValueError("Expression is empty")
    if len(text) > MAX_LENGTH:
        raise ValueError(f"Expression is longer than {MAX_LENGTH} characters")
    if not ALLOWED.match(text):
        raise ValueError(f"Unsupported characters in expression: {text!r}")
    if SCIENTIFIC_LITERAL.search(text):
        raise ValueError("Write standard form as a x 10^n, not with e")
    for word in re.findall(r"[a-zA-Z]+", text):
        if len(word) > 1 and word not in COMPLEX_FUNCTIONS:
            raise ValueError(f"Unknown name {word!r}: use single letters for unknowns")


def parse_complex(text: str, evaluate: bool = True) -> Expr:
    """Parse one untrusted expression in complex mode, or raise ValueError.

    With ``evaluate=False`` the expression keeps the shape it was written in (for form checks).
    """
    text = normalise(text)
    _check_text(text)
    text = _bars(text)
    def read(flag: bool) -> Expr:
        result = parse_expr(
            text,
            local_dict=_names(),
            global_dict={"__builtins__": {}, **_sympy_core()},
            transformations=TRANSFORMATIONS + (rationalize,),
            evaluate=flag,
        )
        if not isinstance(result, Expr):  # a bare function name such as "arg"
            raise ValueError(f"Could not read expression: {text!r}")
        return result

    try:
        # Read the shape first and check its powers BEFORE anything is evaluated, so that input
        # such as 9^9^9 is refused instead of being worked out.
        written = read(False)
        _check_powers(written)
        return read(True) if evaluate else written
    except ValueError:
        raise
    except Exception as err:  # SymPy raises many error types for malformed input
        raise ValueError(f"Could not read expression: {text!r}") from err


def _is_zero(difference: Expr) -> bool:
    """True when the expression is zero: exactly if SymPy can show it, else to 40 decimal places."""
    if difference.free_symbols:
        return simplify(expand(difference)) == 0
    if simplify(difference) == 0:
        return True
    value = N(difference, DIGITS)
    return bool(abs(value) < CLOSE)


def complex_equal(a: str, b: str) -> bool:
    """True when two expressions are the same complex number (or the same expression in letters)."""
    return _is_zero(parse_complex(a) - parse_complex(b))


def _flat(expr: Expr, kind) -> list[Expr]:
    """The arguments of a sum or product, with nested sums or products of the same kind opened up."""
    if not isinstance(expr, kind):
        return [expr]
    return [part for a in expr.args for part in _flat(a, kind)]


def _is_real_number(expr: Expr) -> bool:
    return not expr.free_symbols and _is_zero(im(expr))


def _is_positive_real(expr: Expr) -> bool:
    return _is_real_number(expr) and bool(N(real_part(expr), DIGITS) > 0)


def _is_principal(angle: Expr) -> bool:
    """-pi < angle <= pi, decided exactly at the two ends (-pi is out, pi is in)."""
    if not _is_real_number(angle):
        return False
    angle = simplify(real_part(angle))
    if _is_zero(angle + pi):
        return False
    if _is_zero(angle - pi):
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
    if not _is_zero(angle - sines[0].args[0]) or not _is_principal(angle):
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


def _equation(text: str) -> Expr:
    parts = text.split("=")
    if len(parts) == 1:
        return parse_complex(text)
    if len(parts) != 2:
        raise ValueError(f"Use exactly one = sign: {text!r}")
    return parse_complex(parts[0]) - parse_complex(parts[1])


def roots_match(equation: str, answers: list[str], variable: str = "z") -> bool:
    """True when the answers are exactly the distinct complex roots of the equation, in any order."""
    if variable in RESERVED or len(variable) != 1 or variable not in string.ascii_letters:
        raise ValueError(f"{variable!r} cannot be the unknown in complex mode")
    try:
        expected = [N(root, DIGITS) for root in solve(_equation(equation), Symbol(variable))]
    except NotImplementedError as err:
        raise ValueError(f"could not solve {equation!r}") from err
    given = [N(parse_complex(a), DIGITS) for a in answers]
    if any(g.free_symbols for g in given) or any(e.free_symbols for e in expected):
        raise ValueError("complex roots must be numbers")

    def distinct(values: list) -> list:
        kept: list = []
        for value in values:
            if not any(abs(value - other) < CLOSE for other in kept):
                kept.append(value)
        return kept

    expected = distinct(expected)
    if len(distinct(given)) != len(given) or len(given) != len(expected):
        return False
    return all(any(abs(e - g) < CLOSE for g in given) for e in expected)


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


KINDS: dict[str, Callable[[dict], str | None]] = {
    "complex_value": _value,
    "complex_expression": _expression,
    "complex_solve": _solve,
}
