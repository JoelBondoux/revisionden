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
- ``det(M)`` and ``entry(M, row, column)`` (rows and columns counted from 1), which give numbers.

Sizes must fit: adding matrices of different sizes, multiplying when the columns of the first do
not match the rows of the second, the inverse of a singular matrix and the determinant of a
matrix that is not square are errors, never a guess.
"""

import re
from typing import Callable

from sympy import Expr, ImmutableMatrix, N, Rational, Symbol, count_ops, expand, simplify

from app.equivalence import is_zero, parse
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
FUNCTIONS = ("det", "inv", "entry")
TOKEN = re.compile(r"\s*(@\d+|\d+(?:\.\d+)?|[A-Za-z]+|[-+*/^(),])")

Value = Expr | ImmutableMatrix


def _is_matrix(value) -> bool:
    return isinstance(value, ImmutableMatrix)


def _literal(text: str) -> ImmutableMatrix:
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
        rows.append([parse(cell, exact=True) for cell in cells])
    if len({len(row) for row in rows}) != 1:
        raise ValueError(f"Every row of a matrix needs the same number of entries: {text!r}")
    if len(rows) > MAX_SIZE or len(rows[0]) > MAX_SIZE:
        raise ValueError(f"Matrices larger than {MAX_SIZE} by {MAX_SIZE} are not supported")
    return ImmutableMatrix(rows)


def _lift_literals(text: str) -> tuple[str, list[ImmutableMatrix]]:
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
        matrices.append(_literal(text[i:j + 1]))
        out += f" @{len(matrices) - 1} "
        i = j + 1
    return out, matrices


class _Reader:
    """A small reader for expressions around matrices (see the module notes for the grammar)."""

    def __init__(self, text: str, matrices: list[ImmutableMatrix]):
        self.matrices = matrices
        self.tokens: list[str] = []
        position = 0
        text = text.rstrip()
        while position < len(text):
            match = TOKEN.match(text, position)
            if not match:
                raise ValueError(f"Could not read {text[position:].strip()!r}")
            self.tokens.append(match.group(1))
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
                raise ValueError(f"Matrices of sizes {_size(value)} and {_size(other)} cannot be added")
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
                    raise ValueError("Cannot divide by zero")
                value = _bounded(ImmutableMatrix(value / other)) if _is_matrix(value) else value / other
            elif _is_matrix(value) and _is_matrix(other):
                if value.cols != other.rows:
                    raise ValueError(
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
        base = self.atom()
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
            return base**exponent
        return _matrix_power(base, exponent)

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
        if token in FUNCTIONS:
            return self.function(token)
        if len(token) == 1 and token.isalpha():
            return Symbol(token)
        raise ValueError(f"Unknown name {token!r}")

    def function(self, name: str) -> Value:
        self.take("(")
        matrix = self.sum()
        if not _is_matrix(matrix):
            raise ValueError(f"{name}(...) needs a matrix")
        if name == "entry":
            self.take(",")
            row = self.whole_number()
            self.take(",")
            column = self.whole_number()
            self.take(")")
            if not (1 <= row <= matrix.rows and 1 <= column <= matrix.cols):
                raise ValueError(f"A {_size(matrix)} matrix has no entry in row {row}, column {column}")
            return matrix[row - 1, column - 1]
        self.take(")")
        if matrix.rows != matrix.cols:
            raise ValueError(f"Only a square matrix has {'a determinant' if name == 'det' else 'an inverse'}")
        return simplify(_determinant(matrix)) if name == "det" else _matrix_power(matrix, -1)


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


def _matrix_power(matrix: ImmutableMatrix, exponent: int) -> ImmutableMatrix:
    if matrix.rows != matrix.cols:
        raise ValueError("Only a square matrix can be raised to a power")
    matrix = _bounded(matrix)
    if exponent < 0:
        _letters_fit(matrix, "The inverse")
        if is_zero(_determinant(matrix)):
            raise ValueError("A singular matrix (determinant 0) has no inverse")
        matrix, exponent = _bounded(ImmutableMatrix(matrix.inv())), -exponent
    result = ImmutableMatrix.eye(matrix.rows)
    for _ in range(exponent):
        result = _times(result, matrix)
    return result


def evaluate(text: str) -> Value:
    """The value of an expression with matrices: a matrix, or a number or expression."""
    text = normalise(text)
    if not text.strip():
        raise ValueError("Expression is empty")
    if len(text) > MAX_LENGTH:
        raise ValueError(f"Expression is longer than {MAX_LENGTH} characters")
    if not ALLOWED.match(text):
        raise ValueError(f"Unsupported characters in expression: {text!r}")
    lifted, matrices = _lift_literals(text)
    if "|" in lifted:
        raise ValueError("Bars are read only inside a matrix entry: write det(A) for a determinant")
    value = _Reader(lifted, matrices).read()
    return ImmutableMatrix(value.applyfunc(simplify)) if _is_matrix(value) else simplify(value)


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
    return first_wrong, same_value(values[-1], evaluate(expected["expression"])), None


def _value(check: dict) -> str | None:
    value, answer = evaluate(check["expression"]), evaluate(check["answer"])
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
