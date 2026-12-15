"""Typed equations of a line and of a plane (workstream S6; read with the matrix reader of S7).

Each check takes a dict and returns ``None`` when the answer is right, or the reason it is not.
Bad input raises ``ValueError``. No AI involved.

- ``line_equation``: ``line``, the expected line as a point plus a parameter times a direction
  (``[[1], [2], [3]] + t*[[2], [0], [-1]]``, or built from named vectors with ``where``);
  ``parameter``, the letter it uses (default t); ``answer``, typed the same way, optionally after
  ``r =``, with any single letter for its parameter. The answer is right when it is a vector of
  the same shape, each entry of degree one at most in one letter, with a direction that is not
  zero and is a multiple of the expected direction, through a point on the expected line. So any
  point on the line and any multiple of the direction but zero is accepted, and nothing else.
- ``plane_equation``: the expected plane as ``plane`` (an equation in x, y and z:
  ``2x + 3y - z = 5``) or as ``normal`` and ``point`` (vectors, which may be named with
  ``where``); ``answer``, a typed equation in x, y and z. The answer is right when it is of
  degree one and is the expected equation times a number that is not zero.

The names in ``where`` belong to the question: an answer is read without them.
"""

import re
from typing import Callable

from sympy import Expr, ImmutableMatrix, Poly, Symbol, nan, oo, preorder_traversal, zoo
from sympy.polys.polyerrors import BasePolynomialError

from app.calculus import letter, read, worked_out
from app.equation import refuse_too_large
from app.equivalence import is_zero
from app.matrices import evaluate, named

SUBJECT = re.compile(r"^\s*[A-Za-z]\s*=(?!=)")
AXES = tuple(letter(name) for name in "xyz")


def _parallel(a: list[Expr], b: list[Expr]) -> bool:
    """One is a multiple of the other (the zero vector is a multiple of anything)."""
    return all(is_zero(a[i] * b[j] - a[j] * b[i]) for i in range(len(a)) for j in range(i + 1, len(a)))


def _point_and_direction(value, letter: Symbol) -> tuple[list[Expr], list[Expr]] | None:
    """(point, direction) when the vector is a point plus the letter times a direction that is
    not zero; None when it is not written that way."""
    try:
        entries = [Poly(entry, letter) for entry in value]
    except BasePolynomialError:
        return None
    if any(entry.degree() > 1 for entry in entries):
        return None
    direction = [entry.coeff_monomial(letter) for entry in entries]
    if all(is_zero(part) for part in direction):
        return None
    point = [entry.coeff_monomial(1) for entry in entries]
    if any(part.is_real is not True for part in [*point, *direction]):
        return None                              # a line of real points only
    return point, direction


def _expected_line(check: dict) -> tuple[ImmutableMatrix, list[Expr], list[Expr]]:
    parameter = check.get("parameter", "t")
    if not isinstance(parameter, str) or len(parameter) != 1 or not parameter.isalpha():
        raise ValueError("parameter must be a single letter")
    names = named(check.get("where"))
    if parameter in names:
        raise ValueError("the parameter cannot be the name of a vector")
    conditions: list = []
    value = evaluate(check["line"], names, conditions)
    if conditions or not isinstance(value, ImmutableMatrix) or 1 not in value.shape:
        raise ValueError("line must be a vector: a point plus the parameter times a direction")
    if value.free_symbols != {Symbol(parameter)}:
        raise ValueError(f"line must use the parameter {parameter} and no other letter")
    parts = _point_and_direction(value, Symbol(parameter))
    if parts is None:
        raise ValueError("line must be a point plus the parameter times a direction that is not zero")
    return value, *parts


def line_equation(check: dict) -> str | None:
    expected, point, direction = _expected_line(check)
    typed = check["answer"]
    if not isinstance(typed, str):
        raise ValueError("answer must be text")
    text = SUBJECT.sub("", typed, count=1)
    if "=" in text:
        raise ValueError("an equation of a line is written r = a point plus a parameter times a direction")
    conditions: list = []
    value = evaluate(text, None, conditions)        # without the question's names
    if conditions:
        raise ValueError("the answer divides by something that depends on a letter")
    wrong = f"{typed} is not an equation of the line"
    if not isinstance(value, ImmutableMatrix) or value.shape != expected.shape:
        return wrong
    if len(value.free_symbols) != 1:
        return wrong                                 # a point (no parameter) or a plane (two)
    (letter,) = value.free_symbols
    parts = _point_and_direction(value, letter)
    if parts is None:
        return wrong
    between = [mine - theirs for mine, theirs in zip(parts[0], point)]
    return None if _parallel(parts[1], direction) and _parallel(between, direction) else wrong


def _side(text: str) -> Expr:
    """One side of a plane's equation, read by the one A-Level reader and accepted only when
    every part of it as written is a real number wherever the letters are: no division by a
    letter (x/x is not 1), no function of a letter, and no number that is not real, even where
    it would cancel."""
    value = read(text)
    for part in preorder_traversal(read(text, evaluate=False)):
        if part.free_symbols:
            # With a letter in it, a part is a letter, a sum, a product or a whole power: no
            # division by a letter, and no function of one (ln(y) - ln(y) is not 0 where y is
            # not positive, so the equation would not be the whole plane).
            if part.is_Pow:
                power = worked_out(part.exp)
                if part.exp.free_symbols or not (power.is_Integer and power > 0):
                    raise ValueError("an equation of a plane does not divide by a letter "
                                     "or take a root of one")
            elif not (part.is_Symbol or part.is_Add or part.is_Mul):
                raise ValueError("an equation of a plane does not take a function of a letter")
            continue
        number = worked_out(part)
        if number.has(zoo, nan, oo, -oo) or number.is_real is not True:
            raise ValueError(f"{text} is not a real number everywhere")
    return value


def _plane(text: str) -> list[Expr] | None:
    """[a, b, c, d] for ax + by + cz = d, or None when the text is not such an equation."""
    if text.count("=") != 1:
        return None
    left, right = text.split("=")
    # What bounds the work: the one size rule of app/equation.py, on the sides as written,
    # before anything is multiplied out.
    refuse_too_large((read(left, evaluate=False), read(right, evaluate=False)))
    difference = _side(left) - _side(right)
    if not difference.free_symbols <= set(AXES):
        return None
    try:
        poly = Poly(difference, *AXES)
    except BasePolynomialError:
        return None
    normal = [poly.coeff_monomial(axis) for axis in AXES]
    if poly.total_degree() != 1 or all(is_zero(part) for part in normal):
        return None
    return [*normal, -poly.coeff_monomial(1)]


def _expected_plane(check: dict) -> list[Expr]:
    stated = [key for key in ("plane", "normal", "point") if key in check]
    if stated == ["plane"]:
        if not isinstance(check["plane"], str):
            raise ValueError("plane must be an equation written as text")
        plane = _plane(check["plane"])
        if plane is None:
            raise ValueError("plane must be an equation of degree one in x, y and z")
        return plane
    if stated != ["normal", "point"]:
        raise ValueError("state the plane as plane (an equation), or as normal and point")
    names = named(check.get("where"))
    conditions: list = []
    normal, point = (evaluate(check[key], names, conditions) for key in ("normal", "point"))
    for vector in (normal, point):
        if (conditions or not isinstance(vector, ImmutableMatrix) or sorted(vector.shape) != [1, 3]
                or vector.free_symbols or any(entry.is_real is not True for entry in vector)):
            raise ValueError("normal and point must each be a vector of three real numbers")
    if all(is_zero(part) for part in normal):
        raise ValueError("the normal of a plane is not the zero vector")
    return [*normal, sum(n * p for n, p in zip(normal, point))]


def plane_equation(check: dict) -> str | None:
    expected = _expected_plane(check)
    typed = check["answer"]
    if not isinstance(typed, str):
        raise ValueError("answer must be text")
    answer = _plane(typed)
    if answer is None or not _parallel(answer, expected):
        return f"{typed} is not an equation of the plane"
    return None


KINDS: dict[str, Callable[[dict], str | None]] = {
    "line_equation": line_equation, "plane_equation": plane_equation}
