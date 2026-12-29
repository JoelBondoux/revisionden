"""Matrices for A-Level Further Maths (workstream S7). SymPy only, no AI.

Opt-in, like complex mode: the ordinary parser (``app/equivalence.py``) refuses square brackets,
and nothing here changes that. Only the ``matrix_value`` check kind and working with
``mode: "matrix"`` read them.

A matrix is written by rows: ``[[1, 2], [3, 4]]``; a column vector is ``[[5], [6]]``. Each entry
is an ordinary expression, read by the ordinary parser with its safety limits. Around matrices
an expression may use:

- ``+ - *`` (and writing two things side by side to multiply), a number times a matrix, a matrix
  divided by a number, brackets;
- ``^n`` for a whole-number power of a square matrix, ``^-1`` or ``inv(M)`` for the inverse,
  ``^T`` for the transpose;
- ``det(M)``, ``entry(M, row, column)`` (rows and columns counted from 1), ``rank(M)``,
  ``rows(M)`` and ``cols(M)``, which give numbers, and ``row(M, n)``, one row as a matrix;
- matrices the engine works out itself: ``identity(n)``, ``zero(n)`` or ``zero(rows, columns)``,
  and the standard transformations. In the plane (angles in degrees, anticlockwise):
  ``rotation(angle)`` about the origin; ``reflection(angle)`` in the line through the origin at
  that angle to the x-axis (0 is the x-axis, 45 is y = x, 90 is the y-axis, 135 is y = -x);
  ``enlargement(k)`` or ``enlargement(k, 3)``, centre the origin; ``stretch(kx, ky)`` (scale
  factor kx parallel to the x-axis and ky parallel to the y-axis); ``shearx(k)`` and
  ``sheary(k)``. In three dimensions: ``rotationx(angle)``, ``rotationy(angle)`` and
  ``rotationz(angle)`` about a coordinate axis (right-handed: a quarter turn about z takes the
  x-axis to the y-axis, about x takes y to z, about y takes z to x), and ``mirrorx()``,
  ``mirrory()``, ``mirrorz()`` for reflection in the plane x = 0, y = 0 or z = 0.

A check may name matrices for a question (``A``, ``B``, ``M``, ``v``: single letters); any other
single letter is an unknown, so ``[[a, b], [c, d]]`` is "any 2 by 2 matrix".

Sizes must fit: adding matrices of different sizes, multiplying when the columns of the first do
not match the rows of the second, the inverse of a singular matrix and the determinant of a
matrix that is not square are errors (``NotDefined``), never a guess.
"""

import re
from typing import Callable

from sympy import (
    Abs, Expr, ImmutableMatrix, Integer, N, Rational, Symbol, cos, cosh, count_ops, diag, exp, expand,
    eye, nan, oo, pi, preorder_traversal, simplify, sin, sinh, sqrt, zeros, zoo,
)

from app.equivalence import is_name, is_zero, parse
from app.notation import normalise

MAX_LENGTH = 400
MAX_SIZE = 6
MAX_POWER = 20
# The work an expression can ask for is bounded by its value, however it is written: a matrix of
# letters raised to a power, or multiplied many times, has entries that grow without limit.
MAX_OPS = 3000          # the size of a matrix value: operations in all its entries, multiplied out
MAX_WORK = 200_000      # the size of one multiplication, estimated before it is done
MAX_LETTER_SIZE = 4     # a determinant or inverse of a matrix with letters: at most 4 by 4
TOO_LARGE = "That is too large to work out: use smaller powers or fewer letters"
# The characters of the ordinary reader (an entry is read by it, so |x| is allowed there), plus the
# brackets and commas of a matrix.
ALLOWED = re.compile(r"^[0-9a-zA-Z+\-*/^().|,\[\]\s]+$")
FUNCTIONS = (
    "det", "inv", "entry", "row", "rank", "rows", "cols", "identity", "zero", "rotation", "reflection", "enlargement",
    "stretch", "shearx", "sheary", "rotationx", "rotationy", "rotationz", "mirrorx", "mirrory", "mirrorz",
    "norm", "abs",
)
MAX_NAMES = 10
TOKEN = re.compile(r"\s*(@\d+|\d+(?:\.\d+)?|(?<![\d.])\.\d+|[A-Za-z]+|[-+*/^(),])")

Value = Expr | ImmutableMatrix


class NotDefined(ValueError):
    """The expression is read correctly but has no value: sizes that do not fit, the inverse of a
    singular matrix, the determinant of a matrix that is not square."""


def _is_matrix(value) -> bool:
    return isinstance(value, ImmutableMatrix)


def _exists(value: Value) -> Value:
    """The value, when every number in it is a number. 1/0, 0^-1, 0/0 and log(0) are read without
    complaint by the ordinary reader and are not values: a matrix holding one is not a matrix, and
    no later step (rank, an inverse, a product with 0, an entry picked from elsewhere) may swallow
    it. Every value the reader produces passes through here, so the rule holds at every step."""
    entries = value if _is_matrix(value) else [value]
    if any(entry.has(zoo, oo, nan) for entry in entries):
        raise NotDefined("That has no value: it divides by zero or is otherwise not a number")
    return value


# Functions that have a value for every value of what is inside them. Any other function of a
# letter (log, tan, ...) may have none somewhere, so it leaves a condition.
ENTIRE = (sin, cos, exp, sinh, cosh, Abs)


def _restrictions(written: Expr) -> list[Expr]:
    """What an entry AS WRITTEN needs for it to exist and that depends on letters: a divisor (also
    one that later cancels, as in k/k), a power that is not a whole number, or a function that has
    no value somewhere. Read before the ordinary reader simplifies anything."""
    found: list[Expr] = []
    for part in preorder_traversal(written):
        if part.is_Pow:
            base, exponent = part.base.doit(), part.exp.doit()
            if exponent.free_symbols and (base.free_symbols or exponent.free_symbols):
                found.append(part.doit())  # 2^(1/k), k^k: not proved to exist everywhere
            elif base.free_symbols and not (exponent.is_integer and exponent.is_nonnegative):
                found.append(base)
        elif part.is_Function and part.free_symbols and not isinstance(part, ENTIRE):
            found.append(part.doit())
    return found


def _entry(text: str, conditions: list[Expr]) -> Expr:
    """One entry of a matrix, read by the ordinary reader. Whether it is a number is decided from
    the entry AS WRITTEN: the reader simplifies (1/0)^-1 to 0, so every part of what was written is
    checked before anything is cancelled. What it needs of its letters goes to ``conditions``."""
    written = parse(text, evaluate=False, exact=True)
    for part in preorder_traversal(written):
        _exists(part.doit())
    conditions.extend(_restrictions(written))
    return _exists(parse(text, exact=True))


def _literal(text: str, conditions: list[Expr]) -> ImmutableMatrix:
    """``[[a, b], [c, d]]`` as a matrix; every entry goes through the ordinary safe parser."""
    inner = text.strip()[1:-1].strip()
    rows_text = re.findall(r"\[([^\[\]]*)\]", inner)
    leftover = re.sub(r"\[[^\[\]]*\]", "", inner).replace(",", "").strip()
    if not rows_text or leftover:
        raise ValueError(f"Write a matrix by rows, like [[1, 2], [3, 4]]: {text!r}")
    rows = []
    for row in rows_text:
        cells = [cell.strip() for cell in row.split(",")]
        if any(not cell for cell in cells):
            raise ValueError(f"A matrix entry is missing in {text!r}")
        rows.append([_entry(cell, conditions) for cell in cells])
    if len({len(row) for row in rows}) != 1:
        raise ValueError(f"Every row of a matrix needs the same number of entries: {text!r}")
    if len(rows) > MAX_SIZE or len(rows[0]) > MAX_SIZE:
        raise ValueError(f"Matrices larger than {MAX_SIZE} by {MAX_SIZE} are not supported")
    return ImmutableMatrix(rows)


def _lift_literals(text: str, conditions: list[Expr]) -> tuple[str, list[ImmutableMatrix]]:
    """Replace each matrix literal with a placeholder ``@n`` and return the matrices."""
    matrices: list[ImmutableMatrix] = []
    out, i = "", 0
    while i < len(text):
        if text[i] == "]":
            raise ValueError(f"Unmatched ] in {text!r}")
        if text[i] != "[":
            out += text[i]
            i += 1
            continue
        depth, j = 0, i
        while j < len(text):
            depth += {"[": 1, "]": -1}.get(text[j], 0)
            if depth > 2:
                raise ValueError(f"Write a matrix by rows, like [[1, 2], [3, 4]]: {text!r}")
            if depth == 0:
                break
            j += 1
        if depth != 0:
            raise ValueError(f"Unmatched [ in {text!r}")
        matrices.append(_literal(text[i:j + 1], conditions))
        out += f" @{len(matrices) - 1} "
        i = j + 1
    return out, matrices


class _Reader:
    """A small reader for expressions around matrices (see the module notes for the grammar)."""

    def __init__(self, text: str, matrices: list[ImmutableMatrix], names: dict[str, Value] | None = None):
        self.matrices = matrices
        self.names = names or {}
        # What had to be non-zero for the value to exist but depends on letters: the determinant of
        # an inverse, a divisor. Empty when the value exists whatever the letters stand for.
        self.conditions: list[Expr] = []
        self.tokens: list[str] = []
        position = 0
        text = text.rstrip()
        while position < len(text):
            match = TOKEN.match(text, position)
            if not match:
                raise ValueError(f"Could not read {text[position:].strip()!r}")
            token = match.group(1)
            # A decimal may leave out its leading zero: .5 is 0.5.
            self.tokens.append(f"0{token}" if token[0] == "." else token)
            position = match.end()
        self.at = 0

    def peek(self) -> str | None:
        return self.tokens[self.at] if self.at < len(self.tokens) else None

    def take(self, expected: str | None = None) -> str:
        token = self.peek()
        if token is None or (expected is not None and token != expected):
            raise ValueError(f"Expected {expected or 'more'} but found {token or 'the end'}")
        self.at += 1
        return token

    def read(self) -> Value:
        value = self.sum()
        if self.peek() is not None:
            raise ValueError(f"Could not read {self.peek()!r}")
        return value

    def sum(self) -> Value:
        value = self.product()
        while self.peek() in ("+", "-"):
            sign = self.take()
            other = self.product()
            if _is_matrix(value) != _is_matrix(other):
                raise ValueError("A matrix and a number cannot be added")
            if _is_matrix(value) and value.shape != other.shape:
                raise NotDefined(f"Matrices of sizes {_size(value)} and {_size(other)} cannot be added")
            value = value + other if sign == "+" else value - other
        return value

    def starts_factor(self) -> bool:
        token = self.peek()
        return token is not None and (token == "(" or token[0] == "@" or token[0].isalnum())

    def product(self) -> Value:
        value = self.signed()
        while self.peek() in ("*", "/") or self.starts_factor():
            operator = self.take() if self.peek() in ("*", "/") else "*"
            other = self.signed()
            if operator == "/":
                if _is_matrix(other):
                    raise ValueError("Dividing by a matrix is not defined: multiply by its inverse")
                if is_zero(other):
                    raise NotDefined("Cannot divide by zero")
                if other.free_symbols:
                    self.conditions.append(other)
                value = _bounded(ImmutableMatrix(value / other)) if _is_matrix(value) else value / other
            elif _is_matrix(value) and _is_matrix(other):
                if value.cols != other.rows:
                    raise NotDefined(
                        f"A {_size(value)} matrix cannot multiply a {_size(other)} matrix: the columns "
                        "of the first must match the rows of the second")
                value = _times(value, other)
            elif _is_matrix(value) or _is_matrix(other):
                value = _bounded(ImmutableMatrix(value * other))
            else:
                value = value * other
        return value

    def signed(self) -> Value:
        if self.peek() == "-":
            self.take()
            return -self.signed()
        if self.peek() == "+":
            self.take()
            return self.signed()
        return self.power()

    def power(self) -> Value:
        # Every value passes through here on its way into the expression: a literal, a name, a
        # bracket, a function, a power. Sums and products of values that exist also exist.
        return _exists(self.raised())

    def raised(self) -> Value:
        base = _exists(self.atom())
        if self.peek() != "^":
            return base
        self.take("^")
        if self.peek() == "T":
            self.take()
            if not _is_matrix(base):
                raise ValueError("Only a matrix has a transpose")
            return base.T
        exponent = self.whole_number()
        if not _is_matrix(base):
            if exponent < 0 and base.free_symbols:
                self.conditions.append(base)
            return base**exponent
        return _matrix_power(base, exponent, self.conditions)

    def whole_number(self) -> int:
        bracket = self.peek() == "("
        if bracket:
            self.take("(")
        sign = -1 if self.peek() == "-" else 1
        if sign == -1:
            self.take("-")
        token = self.take()
        if not token.isdigit():
            raise ValueError("A power here must be a whole number, -1 for the inverse, or T")
        if bracket:
            self.take(")")
        if int(token) > MAX_POWER:
            raise ValueError(f"Powers larger than {MAX_POWER} are not supported")
        return sign * int(token)

    def atom(self) -> Value:
        token = self.take()
        if token == "(":
            value = self.sum()
            self.take(")")
            return value
        if token[0] == "@":
            return self.matrices[int(token[1:])]
        if token[0].isdigit():
            return Rational(token)
        if token == "pi":
            return pi
        if token in FUNCTIONS or is_name(token):
            return self.function(token)
        if len(token) == 1 and token.isalpha():
            return self.names.get(token, Symbol(token))
        raise ValueError(f"Unknown name {token!r}")

    def function(self, name: str) -> Value:
        self.take("(")
        arguments: list[Value] = []
        if self.peek() != ")":
            arguments.append(self.sum())
            while self.peek() == ",":
                self.take(",")
                arguments.append(self.sum())
        self.take(")")
        return _call(name, arguments, self.conditions)


def _matrix_argument(name: str, arguments: list[Value], count: int = 1) -> ImmutableMatrix:
    if len(arguments) != count or not _is_matrix(arguments[0]):
        raise ValueError(f"{name}(...) needs a matrix")
    return arguments[0]


def _whole(name: str, value: Value, least: int, most: int) -> int:
    if _is_matrix(value) or not isinstance(simplify(value), Integer) or not least <= int(value) <= most:
        raise ValueError(f"{name}(...) needs a whole number from {least} to {most}")
    return int(value)


def _numbers(name: str, arguments: list[Value], counts: tuple[int, ...]) -> list[Expr]:
    if len(arguments) not in counts or any(_is_matrix(a) for a in arguments):
        wanted = " or ".join(str(c) for c in counts)
        raise ValueError(f"{name}(...) needs {wanted} number{'s' if counts != (1,) else ''}")
    return arguments


def _turn(angle: Expr) -> tuple[Expr, Expr]:
    """The cosine and sine of an angle given in degrees, exactly."""
    radians = angle * pi / 180
    return simplify(cos(radians)), simplify(sin(radians))


def _scalar(name: str, arguments: list[Value]) -> Value:
    """Numbers worked from the numbers a matrix expression gives, so that a length, a distance or
    an angle can be found from the vectors themselves. norm is the magnitude of a vector of
    numbers; abs is the modulus of a number, letters allowed. Any other name is one the ordinary
    reader knows (sqrt, arccos, cos, ...; ``equivalence.is_name`` says which, this module keeps no
    list): it takes one number with no letter in it and has a value only where the result is a
    real number."""
    if name == "norm":
        vector = _matrix_argument(name, arguments)
        if 1 not in vector.shape:
            raise ValueError("norm(...) needs a row or column vector")
        if vector.free_symbols:
            raise ValueError("norm(...) needs a vector of numbers")
        # A magnitude is of real numbers: with sqrt(-1) as an entry the squares would cancel.
        if any(entry.has(zoo, nan, oo, -oo) or entry.is_real is not True for entry in vector):
            raise NotDefined("norm(...) has a value only for a vector of real numbers")
        return simplify(sqrt(sum(entry**2 for entry in vector)))
    (number,) = _numbers(name, arguments, (1,))
    if name == "abs":
        return Abs(number)
    if number.free_symbols:
        raise ValueError(f"{name}(...) needs a number, with no letter in it")
    applied = parse(f"{name}(q)")
    value = applied.subs(next(iter(applied.free_symbols)), number)
    if value.has(zoo, nan, oo, -oo) or value.is_real is not True:
        raise NotDefined(f"{name}(...) of that number has no value in the real numbers")
    return value


def _call(name: str, arguments: list[Value], conditions: list[Expr]) -> Value:
    if name not in FUNCTIONS or name in ("norm", "abs"):
        return _scalar(name, arguments)
    if name in ("det", "inv", "rank", "rows", "cols"):
        matrix = _matrix_argument(name, arguments)
        if name == "rows":
            return Integer(matrix.rows)
        if name == "cols":
            return Integer(matrix.cols)
        if name == "rank":
            if matrix.free_symbols:
                raise ValueError("rank(...) needs a matrix of numbers")
            return Integer(matrix.rank(iszerofunc=is_zero))
        if matrix.rows != matrix.cols:
            raise NotDefined(f"Only a square matrix has {'a determinant' if name == 'det' else 'an inverse'}")
        return simplify(_determinant(matrix)) if name == "det" else _matrix_power(matrix, -1, conditions)
    if name == "entry":
        matrix = _matrix_argument(name, arguments, 3)
        if any(_is_matrix(a) or not isinstance(simplify(a), Integer) for a in arguments[1:]):
            raise ValueError("entry(M, row, column) needs a whole-number row and column")
        row, column = int(arguments[1]), int(arguments[2])
        if not (1 <= row <= matrix.rows and 1 <= column <= matrix.cols):
            raise ValueError(f"A {_size(matrix)} matrix has no entry in row {row}, column {column}")
        return matrix[row - 1, column - 1]
    if name == "row":
        matrix = _matrix_argument(name, arguments, 2)
        if _is_matrix(arguments[1]) or not isinstance(simplify(arguments[1]), Integer):
            raise ValueError("row(M, n) needs a whole-number row")
        if not 1 <= int(arguments[1]) <= matrix.rows:
            raise ValueError(f"A {_size(matrix)} matrix has no row {int(arguments[1])}")
        return ImmutableMatrix(matrix.row(int(arguments[1]) - 1))
    if name == "identity":
        (size,) = _numbers(name, arguments, (1,))
        return ImmutableMatrix(eye(_whole(name, size, 1, MAX_SIZE)))
    if name == "zero":
        sizes = [_whole(name, a, 1, MAX_SIZE) for a in _numbers(name, arguments, (1, 2))]
        return ImmutableMatrix(zeros(sizes[0], sizes[-1]))
    if name in ("mirrorx", "mirrory", "mirrorz"):
        _numbers(name, arguments, (0,))
        return ImmutableMatrix(diag(*[-1 if axis == name[-1] else 1 for axis in "xyz"]))
    if name == "enlargement":
        numbers = _numbers(name, arguments, (1, 2))
        size = _whole(name, numbers[1], 2, 3) if len(numbers) == 2 else 2
        return ImmutableMatrix(numbers[0] * eye(size))
    if name == "stretch":
        kx, ky = _numbers(name, arguments, (2,))
        return ImmutableMatrix([[kx, 0], [0, ky]])
    (number,) = _numbers(name, arguments, (1,))
    if name == "shearx":
        return ImmutableMatrix([[1, number], [0, 1]])
    if name == "sheary":
        return ImmutableMatrix([[1, 0], [number, 1]])
    c, s = _turn(number)
    if name == "rotation":
        return ImmutableMatrix([[c, -s], [s, c]])
    if name == "reflection":
        c2, s2 = _turn(2 * number)
        return ImmutableMatrix([[c2, s2], [s2, -c2]])
    if name == "rotationx":
        return ImmutableMatrix([[1, 0, 0], [0, c, -s], [0, s, c]])
    if name == "rotationy":
        return ImmutableMatrix([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    return ImmutableMatrix([[c, -s, 0], [s, c, 0], [0, 0, 1]])  # rotationz


def _ops(value) -> int:
    return max(1, count_ops(value))


def _bounded(matrix: ImmutableMatrix) -> ImmutableMatrix:
    """The matrix with every entry multiplied out, refused when it is larger than ``MAX_OPS``."""
    if sum(_ops(entry) for entry in matrix) > MAX_OPS:
        raise ValueError(TOO_LARGE)
    matrix = ImmutableMatrix(matrix.applyfunc(expand))
    if sum(_ops(entry) for entry in matrix) > MAX_OPS:
        raise ValueError(TOO_LARGE)
    return matrix


def _times(a: ImmutableMatrix, b: ImmutableMatrix) -> ImmutableMatrix:
    """The matrix product, refused before it is worked out when it would be too much work."""
    work = sum(_ops(a[i, k]) * _ops(b[k, j]) for i in range(a.rows) for k in range(a.cols) for j in range(b.cols))
    if work > MAX_WORK:
        raise ValueError(TOO_LARGE)
    return _bounded(a * b)


def _letters_fit(matrix: ImmutableMatrix, what: str) -> None:
    if matrix.free_symbols and matrix.rows > MAX_LETTER_SIZE:
        raise ValueError(f"{what} of a matrix with letters that is larger than "
                         f"{MAX_LETTER_SIZE} by {MAX_LETTER_SIZE} is not supported")


def _determinant(matrix: ImmutableMatrix) -> Expr:
    _letters_fit(matrix, "The determinant")
    return matrix.det()


def _size(matrix: ImmutableMatrix) -> str:
    return f"{matrix.rows} by {matrix.cols}"


def _matrix_power(matrix: ImmutableMatrix, exponent: int, conditions: list[Expr] | None = None) -> ImmutableMatrix:
    if matrix.rows != matrix.cols:
        raise NotDefined("Only a square matrix can be raised to a power")
    matrix = _bounded(matrix)
    if exponent < 0:
        _letters_fit(matrix, "The inverse")
        determinant = _determinant(matrix)
        if is_zero(determinant):
            raise NotDefined("A singular matrix (determinant 0) has no inverse")
        if conditions is not None and simplify(determinant).free_symbols:
            conditions.append(determinant)
        matrix, exponent = _bounded(ImmutableMatrix(matrix.inv())), -exponent
    result = ImmutableMatrix.eye(matrix.rows)
    for _ in range(exponent):
        result = _times(result, matrix)
    return result


def evaluate(text: str, names: dict[str, Value] | None = None, conditions: list[Expr] | None = None) -> Value:
    """The value of an expression with matrices: a matrix, or a number or expression. ``names``
    gives the matrices a question has named (single letters). ``conditions``, when given, receives
    everything that had to be non-zero for the value to exist and depends on letters (the
    determinant of an inverse, a divisor, also one written inside a matrix entry): the value is
    proved to exist only when there are none."""
    if any(len(name) != 1 or not name.isalpha() for name in names or {}):
        raise ValueError("A matrix is named with a single letter")
    text = normalise(text)
    if not text.strip():
        raise ValueError("Expression is empty")
    if len(text) > MAX_LENGTH:
        raise ValueError(f"Expression is longer than {MAX_LENGTH} characters")
    if not ALLOWED.match(text):
        raise ValueError(f"Unsupported characters in expression: {text!r}")
    written: list[Expr] = []
    lifted, matrices = _lift_literals(text, written)
    if "|" in lifted:
        raise ValueError("Bars are read only inside a matrix entry: write det(A) for a determinant")
    reader = _Reader(lifted, matrices, names)
    value = reader.read()
    if conditions is not None:
        conditions.extend(written + reader.conditions)
    return ImmutableMatrix(value.applyfunc(simplify)) if _is_matrix(value) else simplify(value)


def named(where) -> dict[str, Value]:
    """The matrices a question names (``where``: a single letter each, up to ``MAX_NAMES``). A
    later name may use the earlier ones. One rule, for every check that names matrices."""
    if where is None:
        return {}
    if not isinstance(where, dict) or len(where) > MAX_NAMES:
        raise ValueError(f"'where' names up to {MAX_NAMES} matrices, each with a single letter")
    names: dict[str, Value] = {}
    for name, text in where.items():
        if not isinstance(name, str) or len(name) != 1 or not name.isalpha() or not isinstance(text, str):
            raise ValueError("'where' names each matrix with a single letter")
        conditions: list = []
        names[name] = evaluate(text, names, conditions)
        if conditions:
            raise ValueError(f"'where' may not name an inverse or a division that depends on letters ({name}): "
                             "write the inverse in the claim")
    return names


def same_value(a: Value, b: Value) -> bool:
    """Two matrices are the same when they have the same size and every entry is the same value
    by the engine's one equality rule; a matrix is never a number."""
    if _is_matrix(a) != _is_matrix(b):
        return False
    if not _is_matrix(a):
        return is_zero(a - b)
    return a.shape == b.shape and all(is_zero(x - y) for x, y in zip(a, b))


def matrix_equal(a: str, b: str) -> bool:
    """True when two expressions give the same matrix (same size, every entry equal) or number."""
    return same_value(evaluate(a), evaluate(b))


def check_matrix_working(lines: list[str], expected: dict) -> tuple[int | None, bool | None, None]:
    """Lines of working with ``mode: "matrix"``: each line must have the same value as the line
    before, and the last line the value of ``expected["expression"]`` (if given)."""
    if not lines:
        raise ValueError("Give at least one line of working")
    if len(lines) > 50:
        raise ValueError("Give at most 50 lines of working")
    if "solutions" in expected:
        raise ValueError("matrix working has an expression as its answer, not solutions")
    values = [evaluate(line) for line in lines]
    first_wrong = next((i for i in range(1, len(values)) if not same_value(values[i - 1], values[i])), None)
    if "expression" not in expected:
        return first_wrong, None, None
    names = named(expected.get("where"))
    return first_wrong, same_value(values[-1], evaluate(expected["expression"], names)), None


def _value(check: dict) -> str | None:
    # The named matrices belong to the question: a typed answer is read without them, so one
    # that only repeats the question (norm(u)) is not its value.
    value, answer = evaluate(check["expression"], named(check.get("where"))), evaluate(check["answer"])
    rounding = [k for k in ("decimal_places", "significant_figures", "tolerance") if k in check]
    if rounding:
        if _is_matrix(value) or _is_matrix(answer) or value.free_symbols or answer.free_symbols:
            return f"{check['expression']} is not a number, so it cannot be rounded"
        from app.content_check import _exact_decimal, _rounded

        if "tolerance" in check:
            ok = abs(N(value - answer)) <= check["tolerance"]
        else:
            ok = _rounded(value, check) == _exact_decimal(answer)
    else:
        ok = same_value(value, answer)
    return None if ok else f"{check['answer']} is not the value of {check['expression']}"


KINDS: dict[str, Callable[[dict], str | None]] = {"matrix_value": _value}
