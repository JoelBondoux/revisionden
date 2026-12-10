"""Multiple-choice matrix questions worked out by the engine (workstream S7). SymPy only, no AI.

A multiple-choice item counts as engine-checked only when the engine derives its answer. The
``matrix_choice`` check gives each option a list of claims in matrix mode (``app/matrices.py``).
It passes only when

- every claim of the keyed option is proved, and
- every other option has at least one claim that is proved false.

So a wrong key fails, a second right option fails, and an option the engine cannot decide fails:
nothing is taken on trust. A claim is one of:

- ``X = Y``: the two sides are the same matrix (same size, every entry equal) or the same number.
  With letters this means equal whatever the letters stand for, so ``A * identity(2) = A`` with
  ``A`` named as ``[[a, b], [c, d]]`` is a statement about every 2 by 2 matrix.
- ``X != Y``: the two sides are proved different (a different size, or an entry that differs; with
  letters, an entry that differs for some values of the letters).
- ``defined(X)``: X has a value. Sizes that do not fit, the inverse of a singular matrix and a value
  that is not a number (``1/0``) do not. When X takes an inverse or divides by something that
  depends on letters, it has a value for some values of the letters and not for others, so the
  claim is not decided either way.
- ``parallel(u, v)``: the column vectors u and v are parallel (one is a multiple of the other).
  ``parallel(M * [[1], [m]], [[1], [m]])`` says the line y = mx is mapped onto itself.
- ``consistent(M, b)``: the equations M v = b have at least one solution (numbers only).
- ``not`` in front of ``defined``, ``parallel`` or ``consistent`` claims the opposite.
- ``... or ...`` between claims: proved when any part is proved, proved false only when every part
  is false for every value of the letters (parts each false at a value of their own prove
  nothing). A side of ``=`` that is not defined makes the claim false.

Each claim is decided as proved, proved false, or not decided; equality is the engine's one exact
rule (``is_zero``), and a difference is proved only by numbers that are clearly apart.
"""

import re
from typing import Callable, Iterator

from sympy import ImmutableMatrix, Integer, Rational, nan, oo, prime, zoo

from app.equivalence import clearly_different, is_zero
from app.matrices import NotDefined, Value, _is_matrix, evaluate, same_value
from app.notation import normalise

MAX_OPTIONS = 6
MAX_CLAIMS = 8
MAX_NAMES = 10
PREDICATE = re.compile(r"^(defined|parallel|consistent)\s*\((.*)\)$", re.DOTALL)


def samples(count: int) -> Iterator[list[Rational]]:
    """Values tried for ``count`` letters when showing two expressions are not always equal: three
    lists, each giving every letter a different non-zero number. A value is never reused, however
    many letters there are, so a difference such as a - i cannot vanish by accident."""
    primes = [Integer(prime(position)) for position in range(1, count + 3)]
    yield primes[:count]
    yield [(-1) ** (position + 1) * primes[position + 1] for position in range(count)]
    yield [(-1) ** position * primes[position + 2] / primes[position] for position in range(count)]


Names = dict[str, Value]


def _split_arguments(text: str) -> list[str]:
    """Split on commas that are not inside brackets."""
    parts, depth, current = [], 0, ""
    for character in text:
        if character in "([":
            depth += 1
        elif character in ")]":
            depth -= 1
        if character == "," and depth == 0:
            parts.append(current)
            current = ""
        else:
            current += character
    return [*parts, current]


def _entries(value: Value) -> list:
    return list(value) if _is_matrix(value) else [value]


def _proved_different(a: Value, b: Value, everywhere: bool = False) -> bool:
    """True when the two values are proved not to be the same: a matrix against a number, sizes
    that differ, or an entry that is clearly different (for some values of any letters). With
    ``everywhere``, only what makes them different for EVERY value of the letters counts: an entry
    whose difference has no letters in it."""
    if _is_matrix(a) != _is_matrix(b):
        return True
    if _is_matrix(a) and a.shape != b.shape:
        return True
    differences = [x - y for x, y in zip(_entries(a), _entries(b))]
    letters = sorted(set().union(*(d.free_symbols for d in differences)), key=str)
    if not letters or everywhere:
        return any(clearly_different(d, 0) for d in differences if not d.free_symbols)
    for sample in samples(len(letters)):
        values = dict(zip(letters, sample))
        for difference in differences:
            at = difference.subs(values)
            if not at.has(nan, zoo) and not at.free_symbols and clearly_different(at, 0):
                return True
    return False


def _value(text: str, names: Names, conditions: list | None = None) -> Value:
    """The value of one side of a claim. A value that is not a number (``1/0``) is not defined."""
    value = evaluate(text, names, conditions)
    if any(entry.has(nan, zoo, oo) for entry in _entries(value)):
        raise NotDefined(f"{text.strip()} is not a number")
    return value


def _compare(left: str, right: str, names: Names, different: bool, everywhere: bool = False) -> bool | None:
    """X = Y, or X != Y when ``different``. Something that does not exist is not equal to anything,
    so X = Y is false. X != Y is then not decided either way: it is no proof that an option is
    right, and no proof that it is wrong. Say that X does not exist with ``not defined(X)``."""
    try:
        a, b = _value(left, names), _value(right, names)
    except NotDefined:
        return None if different else False
    if same_value(a, b):
        return not different
    if _proved_different(a, b, everywhere):
        return different
    return None


def _defined(arguments: list[str], names: Names, everywhere: bool = False) -> bool | None:
    if len(arguments) != 1:
        raise ValueError("defined(...) takes one expression")
    conditions: list = []
    try:
        _value(arguments[0], names, conditions)
    except NotDefined:
        return False
    # An inverse or a division that depends on letters exists for some values and not for others.
    return None if conditions else True


def _column(text: str, names: Names) -> ImmutableMatrix:
    value = _value(text, names)
    if not _is_matrix(value) or value.cols != 1:
        raise ValueError(f"{text.strip()} is not a column vector")
    return value


def _parallel(arguments: list[str], names: Names, everywhere: bool = False) -> bool | None:
    if len(arguments) != 2:
        raise ValueError("parallel(u, v) takes two column vectors")
    u, v = (_column(a, names) for a in arguments)
    if u.rows != v.rows:
        raise ValueError("parallel(u, v) needs two column vectors of the same size")
    zero = ImmutableMatrix([[0]])
    minors = [ImmutableMatrix([[u[i] * v[j] - u[j] * v[i]]]) for i in range(u.rows) for j in range(i + 1, u.rows)]
    if all(is_zero(minor[0]) for minor in minors):
        return True
    return False if any(_proved_different(minor, zero, everywhere) for minor in minors) else None


def _consistent(arguments: list[str], names: Names, everywhere: bool = False) -> bool | None:
    if len(arguments) != 2:
        raise ValueError("consistent(M, b) takes a matrix and a column vector")
    matrix, column = _value(arguments[0], names), _column(arguments[1], names)
    if not _is_matrix(matrix) or matrix.rows != column.rows:
        raise ValueError("consistent(M, b) needs a matrix and a column vector with as many rows")
    if matrix.free_symbols or column.free_symbols:
        raise ValueError("consistent(M, b) needs numbers, not letters")
    return matrix.rank(iszerofunc=is_zero) == matrix.row_join(column).rank(iszerofunc=is_zero)


PREDICATES: dict[str, Callable[[list[str], Names, bool], bool | None]] = {
    "defined": _defined, "parallel": _parallel, "consistent": _consistent}


def decide(claim: str, names: Names | None = None) -> bool | None:
    """True when the claim is proved, False when it is proved false, None when the engine cannot
    decide. A claim the engine cannot read raises ValueError."""
    names = names or {}
    parts = re.split(r"\s+or\s+", f" {normalise(claim)} ")
    if len(parts) == 1:
        return _decide_one(claim, parts[0], names)
    # Either/or: proved when any part is proved. A claim with letters is a statement about every
    # value of them, so it is proved false only by ONE value at which every part is false. Parts
    # that are each false at a value of their own prove nothing; the engine looks for no shared
    # value, so it counts only parts that are false for every value (sizes that differ, something
    # that does not exist, entries that differ by a number).
    results = [_decide_one(claim, part, names) for part in parts]
    if True in results:
        return True
    if not all(result is False for result in results):
        return None
    return False if all(_decide_one(claim, part, names, everywhere=True) is False for part in parts) else None


def _decide_one(claim: str, text: str, names: Names, everywhere: bool = False) -> bool | None:
    text = text.strip()
    negated = re.match(r"^not\s+(.*)$", text, re.DOTALL)
    if negated:
        inner = PREDICATE.match(negated.group(1).strip())
        if not inner:
            raise ValueError(f"'not' goes in front of defined(...), parallel(...) or consistent(...): {claim!r}")
        result = PREDICATES[inner.group(1)](_split_arguments(inner.group(2)), names, everywhere)
        return None if result is None else not result
    predicate = PREDICATE.match(text)
    if predicate:
        return PREDICATES[predicate.group(1)](_split_arguments(predicate.group(2)), names, everywhere)
    if text.count("=") != 1:
        raise ValueError(f"A claim is X = Y, X != Y, defined(X), parallel(u, v) or consistent(M, b): {claim!r}")
    different = "!=" in text
    left, right = text.split("!=" if different else "=")
    if not left.strip() or not right.strip():
        raise ValueError(f"A claim needs something on each side of the = sign: {claim!r}")
    return _compare(left, right, names, different, everywhere)


def _names(where) -> Names:
    if where is None:
        return {}
    if not isinstance(where, dict) or len(where) > MAX_NAMES:
        raise ValueError(f"'where' names up to {MAX_NAMES} matrices, each with a single letter")
    names: Names = {}
    for name, text in where.items():
        if not isinstance(name, str) or len(name) != 1 or not name.isalpha() or not isinstance(text, str):
            raise ValueError("'where' names each matrix with a single letter")
        conditions: list = []
        names[name] = _value(text, names, conditions)  # a later name may use the earlier ones
        if conditions:
            raise ValueError(f"'where' may not name an inverse or a division that depends on letters ({name}): "
                             "write the inverse in the claim")
    return names


def _choice(check: dict) -> str | None:
    options, answer = check.get("options"), check.get("answer")
    if not isinstance(options, list) or not 2 <= len(options) <= MAX_OPTIONS:
        raise ValueError(f"a matrix_choice check needs 2 to {MAX_OPTIONS} options")
    for claims in options:
        if (not isinstance(claims, list) or not 1 <= len(claims) <= MAX_CLAIMS
                or not all(isinstance(c, str) for c in claims)):
            raise ValueError(f"every option needs 1 to {MAX_CLAIMS} claims")
    if isinstance(answer, bool) or not isinstance(answer, int) or not 0 <= answer < len(options):
        raise ValueError("answer must be the position of the keyed option, counted from 0")
    names = _names(check.get("where"))
    decided = [[decide(claim, names) for claim in claims] for claims in options]
    for claim, result in zip(options[answer], decided[answer]):
        if result is not True:
            return f"the keyed option is not proved: {claim} is {'false' if result is False else 'not decided'}"
    for position, results in enumerate(decided):
        if position != answer and False not in results:
            return (f"option {position + 1} is not proved wrong, so the keyed option may not be the only "
                    "right answer")
    return None


KINDS: dict[str, Callable[[dict], str | None]] = {"matrix_choice": _choice}
