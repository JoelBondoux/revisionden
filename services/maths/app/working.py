"""Checks ordered lines of working: which line first stops following from the one before?

A line is either an expression (``x^2 + 5x + 6``) or one or more equations joined by ``or``
or commas (``x = 1/3 or x = -2``).

- Two expressions follow when they are identical.
- Two equations in one unknown follow when they have the same solutions.
- Two equations in several letters (rearranging a formula) follow when one is a non-zero
  constant multiple of the other; when the answer declares a letter subject, the multiple may be
  any non-zero expression without that letter (dividing by ``a`` to make ``t`` the subject).
- Switching between an expression and an equation does not follow.

An expected answer may declare its ``subject`` (``t``, ``f^-1(x)``): a final line written as
``<subject> = RHS`` then answers with RHS. A subject in function notation, which is not a letter,
is read as its RHS, and follows from a line ``y = E`` when E is the same as RHS.
"""

import re
from dataclasses import dataclass
from itertools import product
from math import prod

from sympy import (
    Expr,
    FiniteSet,
    Mul,
    Pow,
    S,
    Symbol,
    Union,
    expand,
    factor_list,
    simplify,
    solveset,
)
from sympy.polys.polyerrors import PolynomialError

from app.equation import same_equation
from app.equivalence import _evaluated, is_name, parse, reader, same_value, writes_modulus
from app.forms import FORMS, in_form
from app.notation import normalise

MAX_LINES = 50
# At most this many ways to read a final line of letter-to-letter alternatives (a = x).
MAX_READINGS = 64
ALTERNATIVES = re.compile(r"\s+or\s+|,")


@dataclass(frozen=True)
class Equation:
    lhs: Expr
    rhs: Expr

    @property
    def zero_form(self) -> Expr:
        return self.lhs - self.rhs


@dataclass(frozen=True)
class Line:
    text: str
    expression: Expr | None = None
    equations: tuple[Equation, ...] = ()
    states_subject: bool = False

    @property
    def is_equation(self) -> bool:
        return bool(self.equations)

    @property
    def symbols(self) -> set[Symbol]:
        if self.expression is not None:
            return set(self.expression.free_symbols)
        found: set[Symbol] = set()
        for eq in self.equations:
            found |= eq.zero_form.free_symbols
        return found


class UnreadableLine(ValueError):
    """A line of working the engine cannot read (F27): the student is told which, and how to
    type it; it is never marked wrong."""

    def __init__(self, line: int, reason: str):
        super().__init__(f"Line {line + 1} could not be read: {reason}")
        self.line = line


def _parse_lines(lines: list[str], subject: str | None, read=parse) -> list["Line"]:
    parsed = []
    for index, text in enumerate(lines):
        try:
            parsed.append(_parse_line(text, subject, read))
        except ValueError as err:
            raise UnreadableLine(index, str(err)) from err
    return parsed


@dataclass(frozen=True)
class WorkingResult:
    first_wrong_line: int | None
    final_answer_correct: bool | None
    # Complex mode only: False for a right value in the wrong form, True when value and form are
    # both right, None when no form was asked (or outside complex mode).
    final_answer_form_ok: bool | None = None


LETTER = re.compile(r"[A-Za-z]")


def _squash(text: str) -> str:
    return re.sub(r"\s+", "", text)


def without_subject(text: str, subject: str | None) -> str | None:
    """RHS when ``text`` reads ``<subject> = RHS`` (spaces ignored), else None."""
    if not subject:
        return None
    left, sep, right = text.partition("=")
    if not sep or "=" in right or not right.strip() or _squash(left) != _squash(subject):
        return None
    return right.strip()


def _parse_line(text: str, subject: str | None = None, read=parse) -> Line:
    text = normalise(text)
    rhs = without_subject(text, subject)
    if rhs is not None and not LETTER.fullmatch(_squash(subject or "")):
        return Line(text=text, expression=read(rhs), states_subject=True)
    if "=" not in text:
        return Line(text=text, expression=read(text))
    equations = []
    for part in ALTERNATIVES.split(text):
        sides = part.split("=")
        if len(sides) != 2:
            raise ValueError(f"Each equation needs exactly one = sign: {part!r}")
        equations.append(Equation(read(sides[0]), read(sides[1])))
    return Line(text=text, equations=tuple(equations))


def _same_values(a: Expr, b: Expr) -> bool:
    return same_value(a, b)


def _same_sets(a, b) -> bool:
    if isinstance(a, FiniteSet) and isinstance(b, FiniteSet):
        return all(any(_same_values(x, y) for y in b) for x in a) and all(
            any(_same_values(y, x) for x in a) for y in b
        )
    return a == b


def _has_modulus(line: Line) -> bool:
    # From the line as written: a modulus that cancels still makes the line one about real numbers.
    return writes_modulus(line.text)


def _solution_set(line: Line, variable: Symbol, real: bool = False):
    """The line's solutions: over the complex numbers, or the real numbers when ``real`` is set.

    A modulus equation is about a real unknown (SymPy cannot invert a modulus over the complex
    numbers), so a step with a modulus on either side of it is compared over the reals.
    """
    domain = S.Reals if real else S.Complexes
    return Union(*(solveset(eq.zero_form, variable, domain=domain) for eq in line.equations))


def _equations_follow(before: Line, after: Line, subject: Symbol | None = None) -> bool:
    symbols = before.symbols | after.symbols
    if not symbols:
        truth = [all(_same_values(eq.lhs, eq.rhs) for eq in ln.equations) for ln in (before, after)]
        return truth[0] == truth[1]
    if len(symbols) == 1:
        (variable,) = symbols
        real = _has_modulus(before) or _has_modulus(after)
        return _same_sets(_solution_set(before, variable, real), _solution_set(after, variable, real))
    if len(before.equations) != 1 or len(after.equations) != 1:
        return False
    ratio = simplify(before.equations[0].zero_form / after.equations[0].zero_form)
    if ratio == 0:
        return False
    if subject is not None:
        return subject not in ratio.free_symbols
    return not ratio.free_symbols


def _states_the_same_subject(before: Line, after: Line) -> bool:
    """``y = E`` then ``f^-1(x) = RHS``: follows when E is RHS."""
    if len(before.equations) != 1:
        return False
    eq = before.equations[0]
    sides = [(eq.lhs, eq.rhs), (eq.rhs, eq.lhs)]
    return any(isinstance(a, Symbol) and _same_values(b, after.expression) for a, b in sides)


def _follows(before: Line, after: Line, subject: Symbol | None = None) -> bool:
    if after.states_subject and before.is_equation:
        return _states_the_same_subject(before, after)
    if before.is_equation != after.is_equation:
        return False
    if before.is_equation:
        return _equations_follow(before, after, subject)
    return _same_values(before.expression, after.expression)


def _solved_values(eq: Equation) -> list[Expr]:
    """The possible values in ``x = value`` (either way round). A value may use other letters
    (``x = 2a``) but never the unknown itself. With a letter on each side (``a = x``) either
    letter may be the unknown, so both are candidates."""
    values = []
    if isinstance(eq.lhs, Symbol) and eq.lhs not in eq.rhs.free_symbols:
        values.append(eq.rhs)
    if isinstance(eq.rhs, Symbol) and eq.rhs not in eq.lhs.free_symbols:
        values.append(eq.lhs)
    return values


def _written_factors(tree: Expr) -> list[Expr]:
    """The factors of a product as written. A power counts its base's factors once: repeating a
    factor cannot change whether it splits, and copying it would let ``((1^50)^50)^50`` make
    millions of entries (Codex on #595). The work grows with the length of the line only."""
    if isinstance(tree, Mul):
        return [f for arg in tree.args for f in _written_factors(arg)]
    if isinstance(tree, Pow) and tree.exp.is_Integer and tree.exp > 0:
        return _written_factors(tree.base)
    return [tree]


def _irreducible(factor: Expr) -> bool:
    """A factor that cannot be factorised further over the integers: its coefficients have no
    common factor and it does not split. A factor that is not a polynomial is left as it is."""
    try:
        content, parts = factor_list(factor)
    except PolynomialError:
        return True
    if abs(content) != 1 or len(parts) != 1:
        return False
    power = parts[0][1]
    # (x + 1)^(1/2) or x^n is left as written; only a whole power above 1 splits further.
    return not (power.is_Integer and power > 1) if hasattr(power, "is_Integer") else power == 1


def _factorised_fully(text: str, read=parse) -> bool:
    """Written as a product (F33): a number times factors, each one irreducible over the
    integers, so ``3x(2x - 5)`` is factorised fully but ``x(6x - 15)`` and ``1*(6x^2 - 15x)``
    are not."""
    written = read(text, evaluate=False)
    if not isinstance(written, (Mul, Pow)):
        return False
    factors = [_evaluated(f) for f in _written_factors(written)]
    letters = [f for f in factors if f.free_symbols]
    return len(letters) > 0 and all(_irreducible(f) for f in letters)


LETTERS_BEFORE = re.compile(r"[A-Za-z]+$")


def _function_before(before: str) -> bool:
    """The text before a bracket ends in a name the reader knows (``is_name``: every supported
    function, including sinh, arsinh, sec and cot), so the bracket holds its argument."""
    run = LETTERS_BEFORE.search(before)
    return bool(run) and any(is_name(run.group()[k:]) for k in range(len(run.group())))


def _sum_brackets(text: str):
    """Each bracketed sum in the text, with what is written just before and after it."""
    stack = []
    for i, ch in enumerate(text):
        if ch == "(":
            stack.append(i)
        elif ch == ")" and stack:
            start = stack.pop()
            inside = text[start + 1 : i]
            depth = 0
            is_sum = False
            for j, c in enumerate(inside):
                depth += c == "("
                depth -= c == ")"
                # Only a + or - after an operand adds or subtracts: after ^, *, / or ( it is a
                # sign (x^-1, x*-1), so the bracket is not a sum (Codex on #595).
                after_operand = j > 0 and (inside[j - 1].isalnum() or inside[j - 1] in ").!")
                if depth == 0 and c in "+-" and after_operand:
                    is_sum = True
            if is_sum:
                yield text[:start], text[i + 1 :]


def _bracket_multiplied_in_text(text: str) -> bool:
    """A bracketed sum with a factor, a minus sign, a power or a division written next to it.
    SymPy multiplies out ``-(x + 1)`` and ``(x + 1)/2`` even when keeping the written shape, so
    the text is read instead of the tree."""
    squashed = normalise(text).replace(" ", "")
    for before, after in _sum_brackets(squashed):
        if _function_before(before):
            continue
        if before and (before[-1].isalnum() or before[-1] in ")*-."):
            return True
        if after and (after[0].isalnum() or after[0] in "(*^/"):
            return True
    return False


def _expanded(line: Line) -> bool:
    """No bracket left to multiply out, judged on the line as written (F33: ``2(x - 1) + 1`` is
    not expanded, though it reads as ``2x - 1``), and nothing that expanding would change."""
    if _bracket_multiplied_in_text(line.text):
        return False
    return expand(line.expression) == line.expression


def _in_form(line: Line, form: str | None, read=parse, expected: dict | None = None) -> bool:
    if form == "partial_fractions":
        # The content check itself (app/partial_fractions.py), so live marking and content
        # checking cannot disagree: equal to the fraction, written as partial fractions, and
        # defined wherever the fraction is.
        from app.partial_fractions import partial_fractions

        return partial_fractions({"expression": expected["expression"], "answer": line.text,
                                  "variable": expected.get("variable", "x")}) is None
    if form in FORMS:
        return in_form(line.text, form)
    if form == "factorised":
        return _factorised_fully(line.text, read)
    if form == "expanded":
        return _expanded(line)
    return True


def _final_answer_correct(line: Line, expected: dict, read=parse) -> bool:
    rhs = without_subject(line.text, expected.get("subject"))
    if rhs is not None and "expression" in expected:
        line = Line(text=rhs, expression=read(rhs))
    if "solutions" in expected:
        if not line.is_equation:
            return False
        wanted = FiniteSet(*(read(s) for s in expected["solutions"]))
        candidates = []
        for eq in dict.fromkeys(line.equations):
            # Keep only the readings that are a wanted value: a choice of readings can only
            # match the wanted set when every chosen value is in it.
            kept = [v for v in _solved_values(eq) if any(_same_values(v, w) for w in wanted)]
            if not kept:
                return False
            candidates.append(kept)
        if prod(len(c) for c in candidates) > MAX_READINGS:
            return False
        return any(_same_sets(FiniteSet(*values), wanted) for values in product(*candidates))
    if line.is_equation:
        return False
    wanted = read(expected["expression"])
    return any(
        _same_values(line.expression, reading)
        for reading in _namings(wanted, expected.get("constants"), read)
    ) and _in_form(line, expected.get("form"), read, expected)


def _namings(wanted: Expr, constants: list[str] | None, read=parse):
    """The answer as it is written, then with its two arbitrary constants swapped: which one is
    called A and which B is the learner's choice."""
    yield wanted
    if constants:
        first, second = (read(name) for name in constants)
        yield wanted.subs({first: second, second: first}, simultaneous=True)


def check_working(lines: list[str], expected: dict | None = None) -> WorkingResult:
    """Find the first line (0-based) that does not follow from the previous one.

    ``expected`` is optional: ``{"equation": "..."}`` for an answer that is an equation in any
    form (final line only), ``{"solutions": [...]}`` for equations, or
    ``{"expression": "...", "form": ...}`` for expressions (``factorised``, ``expanded`` or an
    answer form from ``app/forms.py``), either with an
    optional ``subject`` that the final line may state (``t = ...``). ``euler: true`` reads the
    letter e as Euler's number and ``real: true`` reads every letter as a real number, as the
    item's content check did (``app.equivalence.reader``). ``constants: ["A", "B"]`` names the two
    arbitrary constants of a general solution, which the final line may use either way round. With ``mode: "complex"`` the lines are
    read in complex mode (``app/complex_numbers.py``) and ``form`` may be ``cartesian``,
    ``modulus_argument`` or ``exponential``.
    """
    if isinstance((expected or {}).get("domain"), str):
        # The mode switch is ``mode``. Left in under its old name it must not be ignored: the lines
        # would be read as real working.
        raise ValueError('an engine mode is given as "mode", not "domain"')
    if (expected or {}).get("mode") == "complex":
        # Opt-in (S7): i is the imaginary unit. Everything below is untouched without the opt-in.
        from app.complex_numbers import check_complex_working

        return WorkingResult(*check_complex_working(lines, expected))
    if (expected or {}).get("mode") == "matrix":
        # Opt-in (S7): square brackets are matrices, written by rows.
        from app.matrices import check_matrix_working

        return WorkingResult(*check_matrix_working(lines, expected))
    if (expected or {}).get("mode") == "roots":
        # Opt-in (S7): roots(p, x, expression) and transformed(p, x, m x + c, w).
        from app.polynomial_roots import check_roots_working

        return WorkingResult(*check_roots_working(lines, expected))
    if (expected or {}).get("form") in ("cartesian", "modulus_argument", "exponential"):
        raise ValueError("a complex form needs mode: complex")
    if not lines:
        raise ValueError("Give at least one line of working")
    if len(lines) > MAX_LINES:
        raise ValueError(f"Give at most {MAX_LINES} lines of working")
    subject = (expected or {}).get("subject")
    # The item's way of reading: e as Euler's number, letters as real numbers (A-Level items).
    read = reader(euler=(expected or {}).get("euler", False), real=(expected or {}).get("real", False))
    parsed = _parse_lines(lines, subject, read)
    if expected is not None and "equation" in expected:
        # An answer that is an equation in any form (a line, a circle): only the final line is
        # marked, as the same relation (app/equation.py). The lines before it are not judged.
        return WorkingResult(
            first_wrong_line=None,
            final_answer_correct=same_equation(expected["equation"], lines[-1],
                                               euler=expected.get("euler", False)),
        )
    letter = read(_squash(subject)) if subject and LETTER.fullmatch(_squash(subject)) else None
    first_wrong = next(
        (i for i in range(1, len(parsed)) if not _follows(parsed[i - 1], parsed[i], letter)),
        None,
    )
    final = None if expected is None else _final_answer_correct(parsed[-1], expected, read)
    return WorkingResult(first_wrong_line=first_wrong, final_answer_correct=final)
