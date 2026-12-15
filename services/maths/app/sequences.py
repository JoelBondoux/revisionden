"""Sequences and series checks for content: the engine works the answer out itself.

Each check takes a dict and returns ``None`` when the answer is right, or the reason it is not.
Bad input, and anything the engine cannot decide, raises ``ValueError``: it never passes. No AI
involved. Everything is read by ``calculus.read`` (decimals are exact fractions).

- ``binomial``: ``expression`` of the form (a + bx)^n. For a positive whole n the ``answer`` is the
  full expansion, or with ``terms`` the first terms in ascending powers of x; it must be exactly
  that (an extra or missing term fails) and written expanded, by the rule live marking uses. For any other rational n only the first ``terms`` can be
  asked for. ``find``: ``coefficient`` (of x to the ``power``); ``valid_below`` (the k in
  |x| < k, for a power that is not a positive whole number); ``approximation`` (the first
  ``terms`` at x = ``at``, an error when the expansion is not valid there). The expression must
  have that form as written ((1 + 2x^2/x)^3 is an error), and the answer as written must be
  defined wherever the expansion is used (8x^4/x is not 8x^3).
- ``choose``: ``n`` and ``r`` (whole, 0 <= r <= n): nCr. Without ``r``: n!.
- ``sequence``: ``nth_term`` (a formula in n), or ``first`` and ``next`` (x_(n+1) in terms of x).
  ``find``: ``term`` (the ``n``-th) or ``period`` (the least number of terms after which it
  repeats; a sequence that never repeats, or is constant, is an error). Or ``behaviour``
  (``increasing``, ``decreasing``, ``periodic``, ``neither``) with no answer. Increasing and
  decreasing are proved for every term from ``from_term`` (default 1), for an nth-term formula.
  ``neither`` passes only when the engine finds a pair of terms that does not rise and a pair
  that does not fall; it never passes for want of a proof.
- ``series_sum``: ``term`` in an ``index`` letter (default r), ``lower`` and ``upper`` (whole
  numbers): added up term by term. ``upper`` may be ``"infinity"`` only for a geometric term whose
  ratio is between -1 and 1.
- ``arithmetic``: ``first`` and ``difference``, or ``terms`` (two of them, by position:
  ``{"3": "11", "7": "27"}``). ``find``: ``term`` or ``sum`` (with ``n``), ``first``,
  ``difference``, ``nth_term`` or ``sum_formula`` (an expression in n), ``number_of_terms`` (with
  ``last`` or ``total``; it must come to a positive whole number) or ``least_n`` (with exactly one
  of ``term_above``, ``term_below``, ``sum_above``, ``sum_below``: found by stepping through).
- ``geometric``: ``first`` and ``ratio``, or ``terms`` (two, with ``ratio_sign`` ``positive`` or
  ``negative`` when both are possible). A formula answer in n (``nth_term``; there is no
  ``sum_formula`` for a geometric sequence) must, as written, be defined at every term. ``find``: ``term``, ``sum``, ``first``, ``ratio``,
  ``nth_term``, ``least_n`` as above, and ``sum_to_infinity``, which is an error unless the ratio
  is between -1 and 1.
"""

from sympy import (
    Abs, Complement, Expr, FiniteSet, ImageSet, Integer, Interval, Poly, Pow, S, Symbol, Union,
    binomial as choose_number, cos, count_ops, expand, factorial, oo, real_root, sign, simplify,
    sin, solve, solveset, tan,
)
from sympy.polys.polyerrors import BasePolynomialError

from app.calculus import (
    defined_wherever, letter, parts_domain, read, real_here, same, value_at, worked_out,
    written_here,
)
from app.equivalence import is_zero, restricted_parts
from app.working import check_working

X, N = letter("x"), letter("n")      # the reader's own real variables
MAX_TERMS = 20          # of an expansion
MAX_STEPS = 1000        # of a recurrence
MAX_SUM = 10_000        # terms added, or stepped through for least_n
MAX_PERIOD = 60
MAX_DIGITS = 2000       # of an exact term or running total
MAX_SIZE = 200          # operations in a term or total that is not a fraction (surds, logs)


def _bounded(value: Expr) -> Expr:
    """What bounds the work: exact values are followed only while they stay a sensible size.

    Squaring a fraction doubles its length every step, and a sum of surds never collapses; both
    would run for minutes. Refused as soon as the size is passed, before any more work.
    """
    if value.is_Rational:
        bits = abs(int(value.p)).bit_length() + int(value.q).bit_length()
        if bits * 0.30103 > MAX_DIGITS:
            raise ValueError(f"the numbers are too large to follow exactly: more than "
                             f"{MAX_DIGITS} digits")
    elif count_ops(value) > MAX_SIZE:
        raise ValueError("the terms are too large to follow exactly: they do not simplify to "
                         "fractions")
    return value


def _whole(value, name: str, low: int, high: int) -> int:
    if isinstance(value, bool) or not isinstance(value, int) or not low <= value <= high:
        raise ValueError(f"{name} must be a whole number from {low} to {high}")
    return value


def _letters(text: str) -> set:
    """The letters in an expression AS WRITTEN: x/x and 0/x each hold one, whatever they read as."""
    return read(text, evaluate=False).free_symbols


def _real(text, name: str) -> Expr:
    if isinstance(text, bool) or not isinstance(text, (int, float, str)):
        raise ValueError(f"{name} must be a number")
    number = read(str(text))
    if _letters(str(text)):               # as written: x/x is not the number 1
        raise ValueError(f"{name} must be a real number, with no letter in it")
    # Real in every part, as written: sqrt(-4)*sqrt(-4) is not accepted as -4.
    try:
        written_here(str(text), {}, name)
        return real_here(number, what=name)
    except ValueError as err:
        raise ValueError(f"{name} must be a real number") from err


def _at_whole(expr: Expr, letter: Symbol, k: int, what: str, written: str | None = None) -> Expr:
    """The expression at a whole-number position: it only has to be defined there, not between.

    Every part must be real there, in the expression as the item writes it.
    """
    at = {letter: Integer(k)}
    if written is not None:
        written_here(written, at, what)
    return real_here(expr, at, what)


def _find(check: dict, allowed: tuple[str, ...]) -> str:
    find = check.get("find")
    if find not in allowed:
        raise ValueError(f"find must be one of {', '.join(allowed)}")
    return find


def _compare(check: dict, value: Expr, what: str) -> str | None:
    # A number as written, like the givens: no letter in it (35x/x is not 35), and real in
    # every part (120 + sqrt(-1) - sqrt(-1) is not 120).
    if _letters(check["answer"]):
        raise ValueError(f"{check['answer']} must be a number, with no letter in it")
    written_here(check["answer"], {}, check["answer"])
    if same(value, read(check["answer"])):
        return None
    return f"{check['answer']} is not {what}"


def _holds_a_whole_number(points, lower: int) -> bool | None:
    """Whether a set of real numbers holds a whole number from ``lower`` up. None: undecided."""
    if points is S.EmptySet:
        return False
    if isinstance(points, Union):
        found = [_holds_a_whole_number(piece, lower) for piece in points.args]
        return True if True in found else None if None in found else False
    if isinstance(points, (Interval, FiniteSet)):
        empty = points.intersect(Interval(lower, oo)).intersect(S.Integers).is_empty
        return None if empty is None else not empty
    if isinstance(points, ImageSet) and points.base_sets == (S.Integers,):
        # Evenly spaced points going on for ever both ways (the poles of tan): if one of them
        # is a whole number, so is one beyond any starting point.
        step = points.lamda.expr.diff(*points.lamda.variables)
        whole = points.intersect(S.Integers)
        if whole is S.EmptySet:
            return False
        if step.is_Rational and step != 0 and isinstance(whole, ImageSet):
            return True
    return None


def _defined_at_whole(typed: str, index: Symbol, lower: int) -> bool:
    """The formula AS TYPED has a value at every whole number from ``lower`` up: the positions
    of a sequence or the terms of a sum. Not at every real number: (4n - 1)(2n - 3)/(2n - 3)
    fails only at n = 1.5, which is not a term. Undecided is an error, never a pass."""
    position = Symbol("k", integer=True)
    parts = [
        part for part in restricted_parts(read(typed, evaluate=False))
        # A number other than 0 to a whole power is defined, whatever its sign: (-3)^(n - 1).
        if not (part.is_Pow and part.base.is_number and part.base.is_zero is False
                and part.exp.subs(index, position).is_integer)
    ]
    domain = parts_domain(parts, index, S.Reals, typed)
    if isinstance(domain, Complement) and domain.args[0] is S.Reals:
        missing = domain.args[1]
    else:
        missing = Complement(S.Reals, domain)
    # Two things the term-by-term rule (``real_here``) refuses and a domain does not show:
    # 0 to a power that is not positive, and a fractional power of a negative number
    # ((3 - n)^(1/3) has no value here at n = 4).
    for part in parts:
        if not (part.is_Pow and index in part.free_symbols):
            continue
        if part.base.is_zero:
            missing = Union(missing, solveset(part.exp <= 0, index, S.Reals))
        elif part.exp.is_number and not part.exp.is_integer:
            missing = Union(missing, solveset(part.base < 0, index, S.Reals))
    found = _holds_a_whole_number(missing, lower)
    if found is None:
        raise ValueError(f"could not decide whether {typed} is defined at every term")
    return not found


def _defined_at_every_term(check: dict) -> str | None:
    """A formula in n, as written, must be defined at every term: n = 1, 2, 3, ... So
    (4n - 1)(n - 2)/(n - 2) fails; 4n^2/n - 1 and (4n - 1)(2n - 3)/(2n - 3) pass."""
    if _defined_at_whole(check["answer"], N, 1):
        return None
    return f"{check['answer']} is not defined at every term"


# --- binomial expansion -----------------------------------------------------------------------

def _binomial_parts(check: dict) -> tuple[Expr, Expr, Expr, bool]:
    """(a, b, n, whole) for (a + bx)^n; whole means n is a positive whole number."""
    expression = read(check["expression"])
    if not _letters(check["expression"]) <= {X}:
        raise ValueError("expression must have the form (a + bx)^n, in x only")
    # The bracket and the power are taken from the form as written. Read in the ordinary way,
    # (1 + x)^1 is already 1 + x and no longer a power; (1 + 2x^2/x)^3 reads as (1 + 2x)^3 but
    # is not defined at 0; and (1 + 2x)^4/(1 + 2x) is not a power of a bracket at all.
    written = read(check["expression"], evaluate=False)
    if written.is_Mul:      # 1/(1 + x) is written as 1 times a power
        rest = [factor for factor in written.args if factor != 1]
        written = rest[0] if len(rest) == 1 else written
    form = ValueError("expression must have the form (a + bx)^n as written")
    if not written.is_Pow:
        raise form
    # A power of a power is still a power of the bracket: 1/(1 - 3x)^2, 1/sqrt(1 + x).
    nested = written.base.is_Pow
    bracket, inner = written.base.args if nested else (written.base, S.One)
    powers = (inner, written.exp)
    if any(power.free_symbols for power in powers) or any(
            part.free_symbols for part in restricted_parts(bracket)):
        raise form
    # Real in every part as written: a constant that is not real (sqrt(-1) - sqrt(-1)) does not
    # cancel away. The one rule for constant parts, in ``parts_domain``.
    try:
        for part in (bracket, *powers):
            parts_domain(restricted_parts(part), X, S.Reals, check["expression"])
    except ValueError as err:
        raise ValueError("every number in the expression must be real as written") from err
    base = worked_out(bracket)
    inner, outer = (worked_out(power) for power in powers)
    n = inner * outer
    if n.is_rational is not True or n == 0:
        raise ValueError("the power must be a rational number that is not zero")
    try:
        poly = Poly(base, X)
    except BasePolynomialError as err:
        raise ValueError("expression must have the form (a + bx)^n") from err
    if poly.degree() != 1:
        raise ValueError("expression must have the form (a + bx)^n")
    a, b = poly.coeff_monomial(1), poly.coeff_monomial(X)
    if a == 0 or a.is_real is not True or b.is_real is not True:
        raise ValueError("expression must have the form (a + bx)^n with a not zero")
    # Exponents multiply exactly when both are whole and the inner one positive. Otherwise only
    # where the bracket is positive: a > 0 and a power that is not whole, whose expansion is
    # only used near 0. sqrt((x - 1)^2) is |x - 1|, and sqrt(1 + x)^2 is not 1 + x below -1.
    exact = bool(inner.is_Integer and inner > 0 and outer.is_Integer)
    if nested and not exact and not (a > 0 and not n.is_integer):
        raise form
    whole = bool(n.is_integer and n > 0)
    if whole and n > 100:
        raise ValueError("the power must be 100 or less")
    if not n.is_integer and not a > 0:
        raise ValueError("a must be more than zero for a power that is not a whole number")
    return a, b, n, whole


def _coefficient(a: Expr, b: Expr, n: Expr, k: int) -> Expr:
    return choose_number(n, k) * a ** (n - k) * b**k


def _first_terms(check: dict, a: Expr, b: Expr, n: Expr) -> Expr:
    terms = _whole(check.get("terms"), "terms", 1, MAX_TERMS)
    return sum((_coefficient(a, b, n, k) * X**k for k in range(terms)), S.Zero)


def binomial_value(check: dict) -> Expr:
    a, b, n, whole = _binomial_parts(check)
    find = _find(check, ("coefficient", "valid_below", "approximation"))
    if find == "coefficient":
        return _coefficient(a, b, n, _whole(check.get("power"), "power", 0, 60))
    if find == "valid_below":
        if whole:
            raise ValueError("a positive whole power gives an expansion valid for every x")
        return Abs(a / b)
    at = _real(check.get("at"), "at")
    if not whole and (Abs(b * at / a) < 1) != True:  # noqa: E712
        raise ValueError(f"the expansion is not valid at x = {check['at']}: it needs "
                         f"|x| < {Abs(a / b)}")
    return _first_terms(check, a, b, n).subs(X, at)


def binomial(check: dict) -> str | None:
    if "find" in check:
        return _compare(check, binomial_value(check), f"the {check['find'].replace('_', ' ')}")
    a, b, n, whole = _binomial_parts(check)
    if "terms" in check:
        wanted = _first_terms(check, a, b, n)
    elif whole:
        wanted = expand((a + b * X) ** n)
    else:
        raise ValueError("this expansion never ends: say how many terms are wanted")
    answer = read(check["answer"])
    if not (_letters(check["answer"]) <= {X} and expand(answer - wanted) == 0):
        return f"{check['answer']} is not the expansion of {check['expression']}"
    # The answer as written is defined wherever the expansion is used: everywhere for a positive
    # whole power, otherwise where it is valid, |x| < |a/b|. 8x^4/x is not 8x^3.
    valid = S.Reals if whole else Interval.open(-Abs(a / b), Abs(a / b))
    if not defined_wherever(check["answer"], X, lambda window: valid.intersect(window)):
        return f"{check['answer']} is not defined everywhere the expansion is"
    # The question is "expand": by the rule live marking uses for the form "expanded".
    expanded = check_working([check["answer"]], {"expression": check["answer"], "form": "expanded"})
    if not expanded.final_answer_correct:
        return f"{check['answer']} is not expanded"
    return None


# --- nCr and n! -------------------------------------------------------------------------------

def choose_value(check: dict) -> Expr:
    n = _whole(check.get("n"), "n", 0, 1000)
    if "r" not in check:
        return factorial(n)
    return choose_number(n, _whole(check["r"], "r", 0, n))


def choose(check: dict) -> str | None:
    return _compare(check, choose_value(check), "the number of ways" if "r" in check
                    else "the factorial")


# --- sequences --------------------------------------------------------------------------------

def _rule(check: dict):
    """The sequence as a function from a position to its term."""
    by_formula = "nth_term" in check
    if by_formula == ("first" in check or "next" in check):
        raise ValueError("a sequence needs nth_term, or first and next, not both")
    if by_formula:
        formula = read(check["nth_term"])
        if not _letters(check["nth_term"]) <= {N}:
            raise ValueError("nth_term must be a formula in n only")
        return formula, lambda n: _at_whole(formula, N, n, "the nth term", check["nth_term"])
    if "first" not in check or "next" not in check:
        raise ValueError("a recurrence needs both first and next")
    first, step = _real(check["first"], "first"), read(check["next"])
    if not _letters(check["next"]) <= {X}:
        raise ValueError("next must be written in x only, for the term before")

    reached = [first]           # each term is worked out once, however often it is asked for

    def term(n: int) -> Expr:
        if n > MAX_STEPS:
            raise ValueError(f"a recurrence is followed for at most {MAX_STEPS} terms")
        while len(reached) < n:
            value = value_at(step, X, reached[-1], "the next term", written=check["next"])
            if value.is_real is not True:
                raise ValueError("the next term is not defined as a real number")
            reached.append(_bounded(value))
        return reached[n - 1]
    return None, term


def _period(check: dict) -> int:
    formula, term = _rule(check)
    values = [term(k) for k in range(1, MAX_PERIOD + 2)] if formula is None else [
        term(k) for k in range(1, 2 * MAX_PERIOD + 1)]
    for p in range(1, MAX_PERIOD + 1):
        if formula is None:
            repeats = same(values[p], values[0])        # x_(p+1) = x_1, then the rule repeats
        else:
            repeats = all(same(values[k + p], values[k]) for k in range(len(values) - p))
        if not repeats:
            continue
        if p == 1:
            raise ValueError("the sequence is constant, not periodic")
        if formula is not None:
            if not _defined_at_whole(check["nth_term"], N, 1):
                raise ValueError("the nth term is not defined at every term")
            position = Symbol("n", integer=True, positive=True)
            shifted = formula.subs(N, position + p) - formula.subs(N, position)
            if not is_zero(shifted):
                raise ValueError("could not prove that the sequence repeats for every n")
        return p
    raise ValueError(f"the sequence is not periodic within {MAX_PERIOD} terms")


def _neither(term, start: int = 1) -> str | None:
    """Neither increasing nor decreasing, shown by two pairs of terms the engine finds itself.

    One pair that does not rise rules out increasing; one that does not fall rules out
    decreasing. It is never passed for want of a proof: no such pairs is an error or a fail.
    """
    no_rise = no_fall = None
    before = term(start)
    for k in range(start, start + 200):
        after = term(k + 1)
        step = after - before
        if no_rise is None and (step <= 0) == True:  # noqa: E712
            no_rise = k
        if no_fall is None and (step >= 0) == True:  # noqa: E712
            no_fall = k
        if no_rise and no_fall:
            return None
        before = after
    if no_rise is None and no_fall is None:
        raise ValueError("could not compare the terms of the sequence")
    seen = "rise" if no_rise is None else "fall"
    raise ValueError(f"could not find a pair of terms that does not {seen} in the first 200: "
                     "the sequence is not shown to be neither")


def _behaves(check: dict) -> str | None:
    behaviour = check["behaviour"]
    if behaviour == "periodic":
        _rule(check)                 # a badly written rule is an error, not "not periodic"
        try:
            _period(check)
        except ValueError as err:
            return str(err)
        return None
    if behaviour not in ("increasing", "decreasing", "neither"):
        raise ValueError("behaviour must be increasing, decreasing, periodic or neither")
    formula, term = _rule(check)
    start = _whole(check.get("from_term", 1), "from_term", 1, MAX_STEPS)
    if behaviour == "neither":
        return _neither(term, start)
    if formula is None:
        raise ValueError("increasing and decreasing are only proved for an nth-term formula")
    onwards = Interval(start, oo)
    if not _defined_at_whole(check["nth_term"], N, start):
        raise ValueError("the nth term is not defined for every n")
    # A pair of terms the wrong way round settles it at once; these can only refuse.
    for k in range(start, start + 200):
        step = term(k + 1) - term(k)
        if (step <= 0) == True if behaviour == "increasing" else (step >= 0) == True:  # noqa: E712
            return f"the sequence is not {behaviour}: look at terms {k} and {k + 1}"
    # The proof is for every n at once: the change from one term to the next never has the wrong
    # sign. It is not attempted with sin, cos or tan, whose inequalities the solver cannot be
    # relied on to solve completely (and can take minutes to try).
    change = formula.subs(N, N + 1) - formula
    if not change.has(sin, cos, tan):
        against = solveset(change <= 0 if behaviour == "increasing" else change >= 0, N, onwards)
        if against is S.EmptySet:
            return None
    raise ValueError(f"could not prove that the sequence is {behaviour} for every n")


def sequence_value(check: dict) -> Expr:
    find = _find(check, ("term", "period"))
    if find == "period":
        return Integer(_period(check))
    _, term = _rule(check)
    return term(_whole(check.get("n"), "n", 1, 10**6))


def sequence(check: dict) -> str | None:
    if "behaviour" in check:
        return _behaves(check)
    return _compare(check, sequence_value(check), f"the {check['find']} of the sequence")


# --- sigma notation ---------------------------------------------------------------------------

def series_sum_value(check: dict) -> Expr:
    name = check.get("index", "r")
    if not isinstance(name, str) or len(name) != 1 or not name.isalpha() or name == "e":
        raise ValueError("index must be one letter, not e")
    index = letter(name)
    term = read(check["term"])
    if not _letters(check["term"]) <= {index}:
        raise ValueError(f"term must be written in {name} only")
    lower = _whole(check.get("lower"), "lower", -MAX_SUM, MAX_SUM)
    if check.get("upper") == "infinity":
        position = Symbol(name, integer=True)
        ratio = simplify((term.subs(index, index + 1) / term).subs(index, position))
        if ratio.free_symbols or ratio.is_real is not True:
            raise ValueError("a sum to infinity is only worked out for a geometric term")
        if (Abs(ratio) < 1) != True:  # noqa: E712
            raise ValueError(f"the sum does not converge: its ratio {ratio} is not between -1 and 1")
        if not _defined_at_whole(check["term"], index, lower):
            raise ValueError("the term is not defined at every term of the sum")
        return _at_whole(term, index, lower, "the first term", check["term"]) / (1 - ratio)
    upper = _whole(check.get("upper"), "upper", lower, lower + MAX_SUM - 1)
    total = S.Zero
    for k in range(lower, upper + 1):
        total = _bounded(total + _bounded(_at_whole(term, index, k, "a term", check["term"])))
    return total


def series_sum(check: dict) -> str | None:
    return _compare(check, series_sum_value(check), "the sum")


# --- arithmetic and geometric -----------------------------------------------------------------

def _two_terms(check: dict) -> tuple[int, Expr, int, Expr]:
    terms = check["terms"]
    if not isinstance(terms, dict) or len(terms) != 2:
        raise ValueError("terms must be two terms by position, for example {\"3\": \"11\", \"7\": \"27\"}")
    places = []
    for place, value in terms.items():
        place = str(place)
        if not place.isdigit() or int(place) < 1:
            raise ValueError("each position in terms must be a whole number from 1")
        places.append((int(place), _real(value, "a term")))
    (i, vi), (j, vj) = sorted(places)
    if i == j:
        raise ValueError("terms must be at two different positions")
    return i, vi, j, vj


def _given(check: dict, second: str) -> bool:
    """True when given by first and ``second``; False when by two terms; else an error."""
    direct = "first" in check or second in check
    if direct == ("terms" in check):
        raise ValueError(f"give first and {second}, or terms, not both")
    if direct and not ("first" in check and second in check):
        raise ValueError(f"give both first and {second}")
    return direct


def _least_n(check: dict, term, total_of) -> Expr:
    tests = [name for name in ("term_above", "term_below", "sum_above", "sum_below")
             if name in check]
    if len(tests) != 1:
        raise ValueError("least_n needs exactly one of term_above, term_below, sum_above, "
                         "sum_below")
    bound = _real(check[tests[0]], tests[0])
    running = S.Zero
    for n in range(1, MAX_SUM + 1):
        value = _bounded(term(n))
        running = _bounded(running + value)
        measured = value if tests[0].startswith("term") else running
        if (measured > bound if tests[0].endswith("above") else measured < bound) == True:  # noqa: E712
            return Integer(n)
    raise ValueError(f"that never happens within {MAX_SUM} terms")


def _position(check: dict) -> int:
    return _whole(check.get("n"), "n", 1, 10**6)


ARITHMETIC = ("term", "sum", "first", "difference", "number_of_terms", "least_n")


def _arithmetic(check: dict) -> tuple[Expr, Expr]:
    if _given(check, "difference"):
        return _real(check["first"], "first"), _real(check["difference"], "difference")
    i, vi, j, vj = _two_terms(check)
    difference = (vj - vi) / (j - i)
    return vi - (i - 1) * difference, difference


def arithmetic_value(check: dict) -> Expr:
    a, d = _arithmetic(check)
    find = _find(check, ARITHMETIC)
    if find == "first":
        return a
    if find == "difference":
        return d
    if find == "term":
        return a + (_position(check) - 1) * d
    if find == "sum":
        n = _position(check)
        return n * (2 * a + (n - 1) * d) / 2
    if find == "least_n":
        return _least_n(check, lambda n: a + (n - 1) * d, None)
    if ("last" in check) == ("total" in check):
        raise ValueError("number_of_terms needs last or total, not both")
    if "last" in check:
        if d == 0:
            raise ValueError("every term is the same, so the number of terms cannot be found")
        counts = [(_real(check["last"], "last") - a) / d + 1]
    else:
        counts = solve(N * (2 * a + (N - 1) * d) / 2 - _real(check["total"], "total"), N)
    whole = [n for n in counts if n.is_integer and n > 0]
    if len(whole) != 1:
        raise ValueError("the number of terms does not come to one positive whole number")
    return whole[0]


def arithmetic(check: dict) -> str | None:
    if check.get("find") in ("nth_term", "sum_formula"):
        a, d = _arithmetic(check)
        formula = a + (N - 1) * d if check["find"] == "nth_term" else N * (2 * a + (N - 1) * d) / 2
        answer = read(check["answer"])
        position = Symbol("n", integer=True, positive=True)
        # Compared at the terms, n = 1, 2, 3, ..., as a geometric formula is.
        if _letters(check["answer"]) <= {N} and is_zero((formula - answer).subs(N, position)):
            return _defined_at_every_term(check)
        return f"{check['answer']} is not the {check['find'].replace('_', ' ')}"
    return _compare(check, arithmetic_value(check), f"the {check['find'].replace('_', ' ')}")


GEOMETRIC = ("term", "sum", "sum_to_infinity", "first", "ratio", "least_n")


def _geometric(check: dict) -> tuple[Expr, Expr]:
    wanted_sign = check.get("ratio_sign")
    if wanted_sign not in (None, "positive", "negative"):
        raise ValueError("ratio_sign must be positive or negative")
    if _given(check, "ratio"):
        if wanted_sign:
            raise ValueError("ratio_sign is only for a sequence given by two terms")
        a, r = _real(check["first"], "first"), _real(check["ratio"], "ratio")
    else:
        i, vi, j, vj = _two_terms(check)
        if vi == 0:
            raise ValueError("a term of a geometric sequence cannot be zero")
        quotient, gap = vj / vi, j - i
        if gap % 2:
            r = sign(quotient) * real_root(Abs(quotient), gap)
            if wanted_sign and (r > 0) != (wanted_sign == "positive"):
                raise ValueError("ratio_sign does not match the only possible ratio")
        else:
            if quotient < 0:
                raise ValueError("no real ratio gives these two terms")
            if not wanted_sign:
                raise ValueError("two possible ratios, one positive and one negative: "
                                 "say which with ratio_sign")
            r = real_root(quotient, gap) * (1 if wanted_sign == "positive" else -1)
        a = vi / r ** (i - 1)
    if a == 0 or r == 0:
        raise ValueError("the first term and the ratio of a geometric sequence cannot be zero")
    return simplify(a), simplify(r)


def geometric_value(check: dict) -> Expr:
    a, r = _geometric(check)
    find = _find(check, GEOMETRIC)
    if find == "first":
        return a
    if find == "ratio":
        return r
    if find == "term":
        return a * r ** (_position(check) - 1)
    if find == "sum":
        n = _position(check)
        return n * a if r == 1 else a * (1 - r**n) / (1 - r)
    if find == "least_n":
        return _least_n(check, lambda n: a * r ** (n - 1), None)
    if (Abs(r) < 1) != True:  # noqa: E712
        raise ValueError(f"the series does not converge: its ratio {r} is not between -1 and 1")
    return a / (1 - r)


def geometric(check: dict) -> str | None:
    if check.get("find") == "nth_term":
        a, r = _geometric(check)
        position = Symbol("n", integer=True, positive=True)
        answer = read(check["answer"])
        if _letters(check["answer"]) <= {N} and is_zero(
                (a * r ** (N - 1) - answer).subs(N, position)):
            return _defined_at_every_term(check)
        return f"{check['answer']} is not the nth term"
    return _compare(check, geometric_value(check), f"the {check['find'].replace('_', ' ')}")


def _clean_errors(work):
    """SymPy's own polynomial errors become ValueError, so one odd check never stops a run."""
    def run(check: dict):
        try:
            return work(check)
        except BasePolynomialError as err:
            raise ValueError(f"the engine could not work this out: {err}") from err
    return run


KINDS = {
    "binomial": _clean_errors(binomial),
    "choose": _clean_errors(choose),
    "sequence": _clean_errors(sequence),
    "series_sum": _clean_errors(series_sum),
    "arithmetic": _clean_errors(arithmetic),
    "geometric": _clean_errors(geometric),
}
VALUES = {
    "binomial": _clean_errors(binomial_value),
    "choose": _clean_errors(choose_value),
    "sequence": _clean_errors(sequence_value),
    "series_sum": _clean_errors(series_sum_value),
    "arithmetic": _clean_errors(arithmetic_value),
    "geometric": _clean_errors(geometric_value),
}
