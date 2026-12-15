"""Verifies maths answers in the question bank. Called by ``pnpm content:validate``.

Reads ``{"checks": [...]}`` as JSON on stdin and writes ``{"results": [...]}`` to stdout.
Each check has an ``id`` and a ``kind``:

- ``solve``: ``equation``, optional ``variable`` (default x), ``solutions``; optional ``real``
  (true: only real roots count, so x^3 = 8 has the one solution 2).
- ``value``: ``expression`` and ``answer``; optional ``tolerance``, or ``decimal_places`` or
  ``significant_figures`` when the question asks for rounding (the answer must be the value
  rounded half up to that accuracy); optional ``form`` that the answer must be written in
  (``app/forms.py``: fraction, simplest_fraction, standard_form, index_form).
- ``expression``: ``expression`` and ``answer``; optional ``form`` (factorised, expanded or an
  answer form from ``app/forms.py``) and ``subject`` (an answer may read ``<subject> = ...``).
- ``working``: ``lines`` of a model solution and the ``expected`` final answer.
- ``formula``: ``expected`` and ``given`` formulas (``x = ...``, ``±`` allowed), for flashcards.
- ``identity``: an ``equation`` that must hold for every value of its letters (fact checks).
- A-Level (``app/calculus.py``, ``app/functions.py``, ``app/partial_fractions.py``):
  ``derivative``, ``integral``, ``derivative_roots``, ``tangent``, ``implicit_derivative``,
  ``parametric_derivative``, ``compose``, ``inverse`` and ``partial_fractions``. The engine
  works the answer out from the function itself. One compared as a number (``at``, or ``lower``
  and ``upper``) takes the same ``tolerance``, rounding and ``form`` as ``value``.
- A-Level coordinate geometry (``app/coordinate.py``): ``line``, ``circle``, ``circle_tangent``,
  ``intersection`` and ``cartesian``. The engine builds the line, circle or curve from the
  question; a number asked of one (``find``) takes rounding as ``value`` does.
- A-Level sequences and series (``app/sequences.py``): ``binomial``, ``choose``, ``sequence``,
  ``series_sum``, ``arithmetic`` and ``geometric``.
- A-Level trigonometry (``app/trigonometry.py``): ``triangle``, ``sector``, ``trig_graph``,
  ``trig_solve``, ``harmonic_form`` and ``small_angle``.
- ``equation``: ``expected`` and ``given``, each one equation; they must define the same
  relation, exactly, and be restricted as written in the same way (``app/equation.py``).
- ``solve`` and ``value`` take ``euler`` (true: the letter e is Euler's number, so ln(e^3) is 3);
  the A-Level kinds always read it that way.
- Complex mode (``app/complex_numbers.py``, opt-in): ``complex_value``, ``complex_expression`` and
  ``complex_solve``. Only these read ``i`` as the imaginary unit.
- Matrices (``app/matrices.py``, opt-in): ``matrix_value``, and ``matrix_choice`` for multiple
  choice (``app/matrix_choice.py``). Only these read square brackets.
- Roots of polynomials (``app/polynomial_roots.py``, opt-in): ``roots_value`` and
  ``roots_expression``. Only these read ``roots(p, x, expression)`` and ``transformed(...)``.
- Fact proofs (``app/facts.py``): ``transformation``, ``implication``, ``sign_change``,
  ``parallel``, ``trig_value`` and ``graph_measure``.
- CS fact proofs (``app/cs/facts.py``): ``cs_arithmetic``, ``cs_base``, ``cs_signed`` and
  ``cs_logic_equivalence``.

Run it with ``python -m app.content_check`` from ``services/maths``.
"""

import json
import re
import sys
from decimal import Decimal
from typing import Callable, TextIO

from sympy import Float, N, PrecisionExhausted, Rational, count_ops, simplify, sstr

from app import (
    calculus, complex_numbers, coordinate, differential, equation, facts, functions, matrices,
    matrix_choice, numerical, partial_fractions, polynomial_roots, sequences, trigonometry, vectors,
)
from app.budget import Budget, OverBudget, budget_from_environment
from app.cs import facts as cs_facts
from app.equivalence import (
    are_equivalent, is_zero, parse, parse_equation, reader, solutions_match,
)
from app.forms import FORMS, in_form
from app.formula import formulas_match
from app.working import check_working, without_subject


def _solve(check: dict) -> str | None:
    if solutions_match(check["equation"], check["solutions"], check.get("variable", "x"),
                       real=check.get("real", False), euler=check.get("euler", False)):
        return None
    return f"solutions {check['solutions']} do not solve {check['equation']}"


START_GUARD = 30                # figures worked out past the rounded digit, to begin with
MAX_FIGURES = 2000              # ... and the most ever worked out to decide one rounding
MAX_SIMPLIFIED = 60             # operations in a value that figures did not decide and simplify may try


def _first_figure(value: Rational) -> int:
    """The power of ten of a fraction's first figure (2 for 123.4, -2 for 0.05), exactly: a
    logarithm in floating point puts 0.0999...9 in the wrong decade."""
    value = abs(value)
    power = len(str(int(value.p))) - len(str(int(value.q)))
    return power if value >= Rational(10) ** power else power - 1


def _places(value: Rational, check: dict) -> int:
    """How many decimal places the check rounds this fraction to."""
    places = check.get("decimal_places")
    if places is None:
        figures = check["significant_figures"]
        places = figures - 1 - _first_figure(value) if value else figures - 1
    return places


def _round_fraction(value: Rational, places: int) -> Decimal:
    """A fraction rounded half up (a half goes away from zero) to these places, exactly: whole
    number arithmetic, so no figure of the value is ever dropped before the rounding."""
    scaled = abs(value) * Rational(10) ** places
    whole = int((scaled + Rational(1, 2)) // 1)
    digits = tuple(int(d) for d in str(whole))
    return Decimal((1 if value < 0 and whole else 0, digits, -places))


def _to_a_boundary(value: Rational, places: int) -> Rational:
    """How far the fraction is from the nearest value that rounds either way, in units of the
    rounded digit."""
    scaled = abs(value) * Rational(10) ** places
    return abs(scaled - (int(scaled // 1) + Rational(1, 2)))


def _rounded(value, check: dict) -> Decimal:
    """The value rounded half up to the check's decimal places or significant figures.

    The one rounding rule, and it is exact. A fraction is rounded in whole number arithmetic. Any
    other value (a surd, a logarithm, pi) is worked out to figures that are right (SymPy's strict
    evaluation: it raises its precision until they are, and says so when it cannot), and to more
    of them until what is left unknown is smaller than the value's distance from a rounding
    boundary. A value that cannot be told from a boundary is an error, never a guess."""
    if value.is_Rational:
        return _round_fraction(value, _places(value, check))
    if value.has(Float):
        # Already an approximation: every figure it holds is taken as written.
        value = Rational(str(N(value, 50)))
        return _round_fraction(value, _places(value, check))
    if value.is_real is not True:
        raise ValueError("only a real number can be rounded")
    figures = START_GUARD
    while figures <= MAX_FIGURES:
        try:
            approx = Rational(str(value.evalf(figures, maxn=2 * MAX_FIGURES, strict=True)))
        except PrecisionExhausted as err:
            raise ValueError("the value cannot be worked out accurately enough to round") from err
        places = _places(approx, check)
        # Figures past the first that the rounded digit and its neighbour need.
        needed = _first_figure(approx) + places + 2 if approx else 2
        unknown = abs(approx) * Rational(10) ** (places - figures + 2)
        if figures >= needed and unknown < _to_a_boundary(approx, places) and (
                "decimal_places" in check or not _near_a_power_of_ten(approx, figures)):
            return _round_fraction(approx, places)
        figures = max(2 * figures, needed + START_GUARD)
    # Not decided by figures. It may be exactly on a boundary without looking it (log 8 / log 4).
    # What bounds the work: simplifying a large expression can take minutes, so only a small one
    # is tried. How a rounding is decided is the same either way.
    if count_ops(value) <= MAX_SIMPLIFIED:
        settled = simplify(value)
        if settled.is_Rational:
            return _round_fraction(settled, _places(settled, check))
    raise ValueError("the value is too close to a rounding boundary to decide")


def _near_a_power_of_ten(approx: Rational, figures: int) -> bool:
    """Whether the figures held leave it open which decade the value starts in (9.99...9 or
    10.00...0), which is what decides where significant figures round."""
    if not approx:
        return False
    power = Rational(10) ** _first_figure(approx)
    unknown = abs(approx) * Rational(10) ** (2 - figures)
    return abs(approx) - power < unknown or 10 * power - abs(approx) < unknown


def _exact_decimal(value) -> Decimal:
    """A rational answer as a Decimal, to every digit it has: built from whole numbers, with no
    precision to run out of. An answer that is not a terminating decimal (1/3) has no last digit,
    so it is not what any rounding gives: it comes back as NaN, which equals nothing."""
    num, den = (int(v) for v in Rational(value).as_numer_denom())
    twos = fives = 0
    while den % 2 == 0:
        den, twos = den // 2, twos + 1
    while den % 5 == 0:
        den, fives = den // 5, fives + 1
    if den != 1:
        return Decimal("NaN")
    places = max(twos, fives)
    whole = abs(num) * 2 ** (places - twos) * 5 ** (places - fives)
    return Decimal((1 if num < 0 else 0, tuple(int(d) for d in str(whole)), -places))


def _value(check: dict) -> str | None:
    tolerance = check.get("tolerance")
    euler = check.get("euler", False)
    if "decimal_places" in check or "significant_figures" in check:
        # The answer may be an expression (6.4*10^8): read it exactly, then compare as a decimal.
        ok = _rounded(parse(check["expression"], exact=True, euler=euler), check) == _exact_decimal(
            parse(check["answer"], exact=True))
    elif tolerance is None:
        ok = are_equivalent(check["expression"], check["answer"], euler=euler)
    else:
        ok = abs(N(parse(check["expression"], euler=euler)
                   - parse(check["answer"], euler=euler))) <= tolerance
    if not ok:
        return f"{check['answer']} is not the value of {check['expression']}"
    form = check.get("form")
    if form and not in_form(check["answer"], form):
        return f"{check['answer']} is not written as {form}"
    return None


def _expression(check: dict) -> str | None:
    expected = {"expression": check["expression"], "form": check.get("form"),
                "subject": check.get("subject")}
    if check_working([check["answer"]], expected).final_answer_correct:
        return None
    return f"{check['answer']} is not {check['expression']} in the required form"


def _working(check: dict) -> str | None:
    result = check_working(check["lines"], check["expected"])
    if result.first_wrong_line is not None:
        return f"model solution goes wrong at line {result.first_wrong_line + 1}"
    if not result.final_answer_correct:
        return "model solution does not reach the expected final answer"
    if "live" in check:
        return _marked_like_a_learner(check["expected"], check["live"])
    return None


def _printed(expression: str, read) -> str | None:
    """The answer as the engine itself would write it (exp(3x) for e^(3x), terms reordered), in
    the notation a learner types; None when that cannot be read back."""
    text = re.sub(r"\bE\b", "e", sstr(read(expression)).replace("**", "^").replace(
        "Abs(", "abs(").replace("log(", "ln("))
    try:
        read(text)
    except ValueError:
        return None
    return text


def _marked_like_a_learner(expected: dict, reading: dict) -> str | None:
    """Live marking must accept the model answer written another way, and refuse a near miss.

    A model answer compared only with itself always passes, whatever the reading. So the same
    check a learner's answer gets is also run on the answer as the engine prints it, on the
    answer as an unsimplified fraction, and on the answer plus 1, which must be marked wrong.
    An answer held to a written form is only checked against the near miss: another way of
    writing it would not be in that form.
    """
    if "equation" in expected:
        # The same relation written another way (doubled) passes; one side moved by 1 fails.
        left, _, right = expected["equation"].partition("=")
        if not check_working([f"2({left}) = 2({right})"], expected).final_answer_correct:
            return "live marking refuses the equation written another way (both sides doubled)"
        if check_working([f"{left} = ({right}) + 1"], expected).final_answer_correct:
            return f"live marking accepts a wrong equation: {left} = ({right}) + 1"
        return None
    if "expression" not in expected:
        return None
    def accepted(text: str) -> bool:
        # A line live marking cannot read is not accepted: in matrix mode a matrix plus 1 is an error.
        try:
            return bool(check_working([text], expected).final_answer_correct)
        except ValueError:
            return False

    model = expected["expression"]
    if expected.get("mode") is None:
        # Printed with the reading content checking used; marked with what live marking is sent.
        printed = _printed(model, reader(euler=reading.get("euler", False), real=reading.get("real", False)))
    else:
        printed = None  # an opt-in mode (S7) has its own names: the ordinary reader cannot print it
    if expected.get("form") is None:
        for other in (printed, f"2({model})/2"):
            if other is not None and not accepted(other):
                return f"live marking refuses the answer written another way: {other}"
    if accepted(f"({model}) + 1"):
        return f"live marking accepts a wrong answer: ({model}) + 1"
    return None


def _formula(check: dict) -> str | None:
    if formulas_match(check["expected"], check["given"]):
        return None
    return f"{check['given']} is not the same formula as {check['expected']}"


def _identity(check: dict) -> str | None:
    if "=" not in check["equation"]:
        raise ValueError("an identity needs one = sign")
    if is_zero(parse_equation(check["equation"])):
        return None
    return f"{check['equation']} is not true for every value"


ROUNDING = ("tolerance", "decimal_places", "significant_figures")
WRITTEN_FORMS = ("factorised", "expanded", *FORMS)


def _written_as(text: str, form: str, subject: str | None) -> bool:
    """The answer is written in the form asked for, by the rule live marking uses."""
    right = without_subject(text, subject)
    if right is None and "=" in text:
        raise ValueError("a form cannot be enforced on an answer that is an equation")
    return bool(check_working([text], {"expression": right or text, "form": form,
                                       **({"subject": subject} if subject else {})}
                              ).final_answer_correct)


def _numbers_as_written(check: dict) -> None:
    """An accepted answer that reads as a number is held to being one as written, whatever the
    method: each method judges its expressions, and this is the one rule for its numbers."""
    # A check may have no answer at all: "this sequence is increasing" is proved or it is not.
    answers = [check["answer"]] if "answer" in check else check.get("solutions", [])
    for answer in answers:
        text = without_subject(answer, check.get("subject")) or answer
        if not isinstance(text, str) or "=" in text:
            continue                    # an equation (a line, a curve) is not a number
        try:
            reads_as_a_number = not calculus.read(text).free_symbols
        except ValueError:
            continue                    # not something this reader reads: the method judged it
        if reads_as_a_number:
            calculus.number_as_written(text)


def _formed(kind: str, work: Callable[[dict], str | None]) -> Callable[[dict], str | None]:
    """An A-Level check that also holds the answer to the form the item asks for.

    Content checking and live marking must agree: a model answer that passes here in the wrong
    form would be marked wrong for the learner who types it.
    """
    def run(check: dict) -> str | None:
        form = check.get("form")
        if form is not None and (form not in WRITTEN_FORMS or kind == "partial_fractions"):
            raise ValueError(f"the form {form!r} cannot be enforced for {kind}")
        error = work(check)
        if error is None:
            _numbers_as_written(check)
        if error is not None or form is None:
            return error
        answers = check["solutions"] if "answer" not in check else [check["answer"]]
        for answer in answers:
            if not _written_as(answer, form, check.get("subject")):
                return f"{answer} is not written as {form}"
        return None
    return run
COMPUTED_VALUES = {
    "derivative": calculus.derivative_value,
    "integral": calculus.integral_value,
    "compose": functions.compose_value,
    "inverse": functions.inverse_value,
    "implicit_derivative": calculus.implicit_value,
    "parametric_derivative": calculus.parametric_value,
    **coordinate.VALUES,
    **sequences.VALUES,
    **trigonometry.VALUES,
    **numerical.VALUES,
}


def _computed(kind: str, exact: Callable[[dict], str | None]) -> Callable[[dict], str | None]:
    """An A-Level check whose answer may be a rounded number, compared as ``value`` compares."""
    def run(check: dict) -> str | None:
        # Only rounding or a tolerance makes it a number to compare as one; a form alone (an
        # answer "as a fraction", "factorised") is checked on the answer as it is written.
        if not any(key in check for key in ROUNDING):
            return exact(check)
        value = COMPUTED_VALUES[kind](check)
        calculus.number_as_written(check["answer"])
        tolerance = check.get("tolerance")
        if "decimal_places" in check or "significant_figures" in check:
            ok = _rounded(value, check) == _exact_decimal(parse(check["answer"], exact=True))
        elif tolerance is None:
            ok = is_zero(value - parse(check["answer"], exact=True, euler=True))
        else:
            ok = abs(N(value - parse(check["answer"], exact=True, euler=True))) <= tolerance
        if not ok:
            return f"{check['answer']} is not the value of this {kind}"
        form = check.get("form")
        if form and not in_form(check["answer"], form):
            return f"{check['answer']} is not written as {form}"
        return None
    return run


# Every A-Level method: a rounded or toleranced answer is compared as a number, and every answer
# is held to the form the item asks for.
_METHODS = {
    **calculus.KINDS, **functions.KINDS, **partial_fractions.KINDS, **coordinate.KINDS,
    **sequences.KINDS, **trigonometry.KINDS, **differential.KINDS, **numerical.KINDS,
}
A_LEVEL = {kind: _formed(kind, _computed(kind, work) if kind in COMPUTED_VALUES else work)
           for kind, work in _METHODS.items()}

KINDS: dict[str, Callable[[dict], str | None]] = {
    "solve": _solve,
    "value": _value,
    "expression": _expression,
    "working": _working,
    "formula": _formula,
    "identity": _identity,
    **facts.KINDS,
    **cs_facts.KINDS,
    **A_LEVEL,
    **equation.KINDS,
    **complex_numbers.KINDS,
    **matrices.KINDS,
    **matrix_choice.KINDS,
    **polynomial_roots.KINDS,
    **vectors.KINDS,
}


def run_check(check: dict) -> dict:
    kind = KINDS.get(check.get("kind", ""))
    if kind is None:
        return {"id": check.get("id"), "ok": False, "error": f"unknown check kind {check.get('kind')!r}"}
    try:
        error = kind(check)
    except calculus.CompletenessNotProved as err:
        # A distinct outcome, never a pass: each root given was verified and no other was seen,
        # but the engine has no proof that these are all of them. It needs a person's approval.
        return {"id": check.get("id"), "ok": False, "error": str(err),
                "outcome": "completeness_not_proved"}
    except (ValueError, KeyError, TypeError, ArithmeticError, NotImplementedError) as err:
        error = f"could not check: {err}"
    return {"id": check.get("id"), "ok": True} if error is None else {
        "id": check.get("id"), "ok": False, "error": error}


def run_checks(checks: list[dict]) -> list[dict]:
    return [run_check(check) for check in checks]


# The budget for one content check (app/budget.py). The slowest check in the content today takes
# 0.09 s and the slowest A-Level check in the engine's own tests about 2 s, so 20 s is ten times
# the slowest honest check; 256 MB is five times what the engine holds once loaded.
CHECK_SECONDS = 20
CHECK_MEGABYTES = 256


def run_checks_within(budget: Budget, checks: list[dict]) -> list[dict]:
    """Every check, each in the budget's worker. A check stopped for going over is a distinct
    outcome and never a pass: the item fails loudly and the checks after it still run."""
    results = []
    for check in checks:
        try:
            results.append(budget.run("check", check))
        except OverBudget as err:
            results.append({"id": check.get("id") if isinstance(check, dict) else None,
                            "ok": False, "error": str(err), "outcome": "over_budget"})
    return results


def main(stdin: TextIO = sys.stdin, stdout: TextIO = sys.stdout,
         budget: Budget | None = None) -> int:
    try:
        checks = json.load(stdin)["checks"]
    except (json.JSONDecodeError, KeyError, TypeError) as err:
        json.dump({"error": f"expected {{\"checks\": [...]}} on stdin: {err}"}, stdout)
        return 2
    budget = budget or budget_from_environment(CHECK_SECONDS, CHECK_MEGABYTES, start="fork")
    try:
        json.dump({"results": run_checks_within(budget, checks)}, stdout)
    finally:
        budget.close()
    return 0


if __name__ == "__main__":  # pragma: no cover
    sys.exit(main())
