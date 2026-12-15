"""Two rules for every A-Level method (Codex review on #493).

1. Exact decimals: a decimal in the question is the exact fraction it writes (2.675 is 2675/1000,
   never a binary float), so rounding half up is right.
2. Natural domain: a function is only solved or evaluated where it is defined. Differentiating
   ln(x) gives 1/x, which has a value at -1 although ln(x) does not.
"""
import re
from pathlib import Path

import pytest
from sympy import Float

from app.calculus import read
from app.content_check import run_check

APP = Path(__file__).resolve().parents[1] / "app"


def ok(kind: str, **check) -> bool:
    return run_check({"id": "r", "kind": kind, **check})["ok"]


def error(kind: str, **check) -> str:
    result = run_check({"id": "r", "kind": kind, **check})
    assert not result["ok"]
    assert result["error"].startswith("could not check"), result["error"]
    return result["error"]


# --- exact decimals ---------------------------------------------------------------------------

def test_a_decimal_is_read_as_the_exact_fraction_it_writes():
    assert not read("2.675x + 0.1").has(Float)
    assert read("0.1") + read("0.2") == read("0.3")


HALF_UP = [
    ("derivative", {"function": "2.675x", "at": "1"}),
    ("integral", {"function": "2.675", "lower": "0", "upper": "1"}),
    ("compose", {"functions": {"f": "2.675x"}, "composite": "f", "at": "1"}),
    ("inverse", {"function": "x - 2.675", "at": "0"}),
    ("implicit_derivative", {"equation": "y = 2.675x", "point": ["1", "2.675"]}),
    ("parametric_derivative", {"x": "t", "y": "2.675t", "at": "1"}),
]


@pytest.mark.parametrize("kind, check", HALF_UP)
def test_a_value_ending_in_5_rounds_half_up_through_every_method(kind, check):
    assert ok(kind, **check, answer="2.68", decimal_places=2), kind
    assert not ok(kind, **check, answer="2.67", decimal_places=2), kind
    assert ok(kind, **check, answer="2.675"), kind


def test_expression_answers_with_decimals_compare_exactly():
    assert ok("tangent", function="0.1x^2", at="1", answer="0.2x - 0.1")
    assert ok("derivative", function="0.1x^3", answer="0.3x^2")
    assert ok("integral", function="0.3x^2", answer="0.1x^3 + c")
    assert ok("derivative_roots", function="x^2 - 0.3x", solutions=["0.15"])
    assert ok("partial_fractions", expression="0.5/(x(x + 1))", answer="0.5/x - 0.5/(x + 1)")


def test_every_a_level_module_reads_expressions_through_the_one_exact_reader():
    """calculus.read is the one reader; no A-Level module may call the parser any other way."""
    for name in ("calculus.py", "functions.py", "partial_fractions.py", "coordinate.py",
                 "sequences.py", "trigonometry.py"):
        path = APP / name
        if not path.exists():
            continue
        source = path.read_text()
        calls = re.findall(r"(?<![\w.])parse\((.*)", source)
        # calculus.read is equivalence.reader(euler=True, real=True): the reader live marking
        # is given too, so no A-Level module calls the parser itself.
        assert calls == [], f"{name} calls parse directly: {calls}"
        if name == "calculus.py":
            assert "_READ = reader(euler=True, real=True)" in source
        assert not re.search(r"parse_expr\(|sympify\(|Float\(", source), name


def test_the_reader_is_what_the_computed_answer_comparison_uses():
    source = (APP / "content_check.py").read_text()
    computed = source[source.index("def _computed"):source.index("KINDS: dict")]
    for call in re.findall(r"(?<![\w.])parse\((.*)", computed):
        assert "exact=True" in call, call


# --- natural domain ---------------------------------------------------------------------------

def test_stationary_points_are_only_where_the_function_itself_is_defined():
    curve = {"function": "ln(x) - x^2/2"}
    assert ok("derivative_roots", **curve, solutions=["1"])
    assert not ok("derivative_roots", **curve, solutions=["-1", "1"])
    assert not ok("derivative_roots", **curve, solutions=["-1", "1"], interval=["-2", "2"])
    assert ok("derivative_roots", **curve, solutions=["1"], interval=["-2", "2"])
    assert ok("derivative_roots", function="sqrt(x) - x", solutions=["1/4"])
    assert ok("derivative_roots", function="x + 1/x", solutions=["1", "-1"])


@pytest.mark.parametrize("kind, check", [
    ("derivative", {"function": "ln(x)", "at": "-1", "answer": "-1"}),
    ("derivative", {"function": "sqrt(x)", "at": "-4", "answer": "1"}),
    ("derivative", {"function": "1/x", "at": "0", "answer": "0"}),
    ("derivative", {"function": "sqrt(x)", "at": "0", "answer": "0"}),
    ("tangent", {"function": "ln(x)", "at": "-1", "answer": "-x - 1"}),
    ("tangent", {"function": "ln(x^2)/2", "at": "0", "answer": "x"}),
    ("integral", {"function": "1/x", "lower": "-1", "upper": "1", "answer": "0"}),
    ("integral", {"function": "1/x^2", "lower": "-1", "upper": "1", "answer": "-2"}),
    ("integral", {"function": "ln(x)", "lower": "-2", "upper": "-1", "answer": "0"}),
    # 1/sqrt(x) from 0 to 1 was here: it is an improper integral that converges (to 2), and is
    # accepted since improper integrals are checked (tests/test_calculus_improper.py, which also
    # holds the ones that do not converge).
    ("compose", {"functions": {"f": "ln(x)", "g": "x - 5"}, "composite": "fg", "at": "1",
                 "answer": "0"}),
    ("parametric_derivative", {"x": "ln(t)", "y": "t^2", "at": "-1", "answer": "2"}),
    ("parametric_derivative", {"x": "t", "y": "sqrt(t)", "at": "-4", "answer": "1"}),
    ("implicit_derivative", {"equation": "x^2 + y^2 = 25", "point": ["5", "0"], "answer": "0"}),
])
def test_a_value_asked_for_where_the_function_is_not_defined_is_an_error(kind, check):
    assert "not defined" in error(kind, **check)


def test_values_inside_the_domain_still_work():
    assert ok("derivative", function="ln(x)", at="2", answer="1/2")
    assert ok("tangent", function="ln(x)", at="1", answer="x - 1")
    assert ok("integral", function="1/x", lower="1", upper="e", answer="1")
    assert ok("integral", function="1/x^2", lower="-2", upper="-1", answer="1/2")
    assert ok("integral", function="x^2", lower="2", upper="0", answer="-8/3")
    assert ok("compose", functions={"f": "ln(x)", "g": "x + 5"}, composite="fg", at="-4",
              answer="0")
    assert ok("parametric_derivative", x="ln(t)", y="t^2", at="1", answer="2")
    assert ok("implicit_derivative", equation="x^2 + y^2 = 25", point=["3", "4"], answer="-3/4")


def test_a_point_that_is_not_a_plain_number_is_an_error():
    assert "must be a number" in error("derivative", function="x^2", at="a", answer="2a")
    assert "must be a number" in error("derivative", function="x^2", at="1 + 0/a", answer="2")


# --- the same two rules for differential equations ---------------------------------------------

def test_a_differential_equation_reads_decimals_exactly():
    assert ok("differential_equation", rhs="0.1", through=["0", "0.2"], answer="0.1x + 0.2")
    assert ok("differential_equation", rhs="0.3x^2", through=["1", "0.1"], answer="0.1x^3")


def test_a_solution_must_be_defined_at_the_point_it_passes_through():
    # y = sqrt(x) reaches (0, 0), but neither 1/(2y) nor the curve's gradient is defined there.
    assert "not defined" in error("differential_equation", rhs="1/(2y)", through=["0", "0"],
                                  answer="sqrt(x)")
    assert "not defined" in error("differential_equation", rhs="1/x", through=["0", "0"],
                                  answer="ln(x)")
    assert "real" in error("differential_equation", rhs="1/(2y)", through=["-4", "sqrt(-4)"],
                           answer="sqrt(x)")
    assert ok("differential_equation", rhs="1/(2y)", through=["4", "2"], answer="sqrt(x)")
    assert ok("differential_equation", rhs="1/x", through=["1", "0"], answer="ln(x)")


# --- defined in the reals, part by part (Codex review on #493) ---------------------------------
# ln(-1) - ln(-1) is zero, and so "on the curve", only because two values that are not real
# cancel. A point or value is accepted only when every part of the expression is real there.

@pytest.mark.parametrize("kind, check", [
    ("implicit_derivative", {"equation": "ln(x) = ln(y)", "point": ["-1", "-1"], "answer": "1"}),
    ("implicit_derivative", {"equation": "sqrt(x) - sqrt(y) = 0", "point": ["-4", "-4"],
                             "answer": "1"}),
    ("implicit_derivative", {"equation": "y + ln(x) = ln(x) + x", "point": ["-2", "-2"],
                             "answer": "1"}),
    ("tangent", {"function": "ln(x) - ln(2x)", "at": "-1", "answer": "0"}),
    ("derivative", {"function": "x + sqrt(x) - sqrt(x)", "at": "-4", "answer": "1"}),
    ("compose", {"functions": {"f": "ln(x) - ln(3x)", "g": "x - 5"}, "composite": "fg",
                 "at": "1", "answer": "-ln(3)"}),
    ("parametric_derivative", {"x": "t + ln(t) - ln(2t)", "y": "t^2", "at": "-1",
                               "answer": "-2"}),
])
def test_two_values_that_are_not_real_cannot_cancel_their_way_to_a_pass(kind, check):
    assert "not defined" in error(kind, **check)


def test_the_same_checks_pass_where_every_part_is_real():
    assert ok("implicit_derivative", equation="ln(x) = ln(y)", point=["2", "2"], answer="1")
    assert ok("implicit_derivative", equation="sqrt(x) - sqrt(y) = 0", point=["4", "4"],
              answer="1")
    assert ok("tangent", function="ln(x) - ln(2x)", at="1", answer="-ln(2)")
    assert ok("parametric_derivative", x="t + ln(t) - ln(2t)", y="t^2", at="1", answer="2")


def test_real_here_checks_every_part_not_only_the_total():
    from sympy import Symbol, log, sqrt

    from app.calculus import real_here

    x, y = Symbol("x"), Symbol("y")
    assert real_here(log(x) - log(y), {x: 2, y: 2}) == 0
    for expr, values in [(log(x) - log(y), {x: -1, y: -1}), (sqrt(x) * sqrt(y), {x: -1, y: -1}),
                         (1 / x + y, {x: 0, y: 1}), (x / y, {x: 1, y: 0})]:
        with pytest.raises(ValueError, match="not defined"):
            real_here(expr, values)
    # A letter that stays a letter (a constant k) is left alone.
    k = Symbol("k")
    assert real_here(k * x, {x: 2}) == 2 * k


def test_a_differential_equation_point_needs_every_part_of_the_equation_real():
    cancelling = {"rhs": "ln(x) - ln(y) + 1", "answer": "x"}
    assert "not defined" in error("differential_equation", **cancelling, through=["-1", "-1"])
    assert ok("differential_equation", **cancelling, through=["2", "2"])
    assert "not defined" in error("differential_equation", rhs="1", through=["-4", "-4"],
                                  answer="x + sqrt(x) - sqrt(x)")


# --- the domain is taken from the expression as written (Codex review on #493) -----------------
# Reading x^3/x gives x^2, which is defined at 0; the written function is not. Every rule that
# uses a domain (stationary points, values, tangents, definite integrals, inverses) takes it
# from the written expression, through one routine: calculus.written_domain.

def test_the_written_domain_keeps_what_reading_would_cancel():
    from sympy import Interval, S, oo

    from app.calculus import letter, written_domain

    x = letter("x")
    assert 0 not in written_domain("x^3/x", x) and 1 in written_domain("x^3/x", x)
    assert 1 not in written_domain("(x^2 - 1)/(x - 1)", x)
    assert written_domain("sqrt(x) - sqrt(x)", x) == Interval(0, oo)
    assert written_domain("ln(x) - ln(x) + x", x) == Interval.open(0, oo)
    assert written_domain("x^2 + 3x", x) == S.Reals
    assert written_domain("x^3/x", x, Interval(1, 2)) == Interval(1, 2)
    assert -1 not in written_domain("1/(x + 1) + sqrt(x + 5)", x)
    assert -6 not in written_domain("1/(x + 1) + sqrt(x + 5)", x)


@pytest.mark.parametrize("kind, check", [
    ("derivative", {"function": "x^3/x", "at": "0", "answer": "0"}),
    ("derivative", {"function": "(x^2 - 1)/(x - 1)", "at": "1", "answer": "1"}),
    ("derivative", {"function": "x + sqrt(x) - sqrt(x)", "at": "-1", "answer": "1"}),
    ("derivative", {"function": "x + ln(x) - ln(x)", "at": "-1", "answer": "1"}),
    ("tangent", {"function": "x^3/x", "at": "0", "answer": "0"}),
    ("tangent", {"function": "(x^2 - 1)/(x - 1)", "at": "1", "answer": "x + 1"}),
    ("integral", {"function": "x^3/x", "lower": "-1", "upper": "1", "answer": "2/3"}),
    ("integral", {"function": "(x^2 - 1)/(x - 1)", "lower": "0", "upper": "2", "answer": "4"}),
    ("integral", {"function": "x + sqrt(x) - sqrt(x)", "lower": "-1", "upper": "1",
                  "answer": "0"}),
    ("compose", {"functions": {"f": "x^3/x", "g": "x - 2"}, "composite": "fg", "at": "2",
                 "answer": "0"}),
    ("inverse", {"function": "x^2/x", "at": "0", "answer": "0"}),
    ("parametric_derivative", {"x": "t^2/t", "y": "t^2", "at": "0", "answer": "0"}),
])
def test_a_point_removed_by_the_written_form_is_not_in_the_domain(kind, check):
    assert "not defined" in error(kind, **check) or "not a value" in error(kind, **check)


def test_stationary_points_respect_the_written_domain():
    assert not ok("derivative_roots", function="x^3/x", solutions=["0"])
    assert not ok("derivative_roots", function="(x^3 - 3x)(x - 1)/(x - 1)", solutions=["1", "-1"])
    assert ok("derivative_roots", function="(x^3 - 3x)(x - 1)/(x - 1)", solutions=["-1"])
    assert not ok("derivative_roots", function="x^2 + ln(x) - ln(x)", solutions=["0"])
    assert ok("derivative_roots", function="x^3 - 3x", solutions=["1", "-1"])


def test_the_same_cases_still_work_away_from_the_removed_point():
    assert ok("derivative", function="x^3/x", at="2", answer="4")
    assert ok("tangent", function="(x^2 - 1)/(x - 1)", at="2", answer="x + 1")
    assert ok("integral", function="x^3/x", lower="1", upper="2", answer="7/3")
    assert ok("derivative", function="x^3/x", answer="2x")


def test_there_is_one_domain_routine():
    """Only calculus.piece_domain asks SymPy for a domain. written_domain uses it on each written
    part; value_at and breaks_in use it for an expression the engine derived itself."""
    for name in ("calculus.py", "functions.py", "partial_fractions.py", "coordinate.py",
                 "sequences.py", "trigonometry.py"):
        path = APP / name
        if not path.exists():
            continue
        calls = len(re.findall(r"continuous_domain\(", path.read_text()))
        assert calls == (1 if name == "calculus.py" else 0), (name, calls)


def test_a_differential_equation_respects_the_written_domain():
    assert "not defined" in error("differential_equation", rhs="2x", through=["0", "0"],
                                  answer="x^3/x")
    assert "not defined" in error("differential_equation", rhs="2x*y/y", through=["1", "0"],
                                  answer="x^2 - 1")
    assert ok("differential_equation", rhs="2x", through=["1", "1"], answer="x^3/x")


# --- letters are real numbers (Codex review of the train with #493) ----------------------------
# A-Level calculus works with real variables. The reader says so once, so ln|x| differentiates
# to 1/x and is accepted as an integral of 1/x.

def test_the_reader_and_the_variable_agree_that_letters_are_real():
    from app.calculus import letter, variable_of

    x = letter("x")
    assert x.is_real and variable_of({}) == x
    assert read("x^2 + 1").free_symbols == {x}
    assert read("x^2 + 1", evaluate=False).free_symbols == {x}


@pytest.mark.parametrize("function, answer", [
    ("1/x", "ln(abs(x)) + c"),
    ("1/(2x + 1)", "ln(abs(2x + 1))/2 + c"),
    ("tan(x)", "ln(abs(1/cos(x))) + c"),
    ("tan(x)", "-ln(abs(cos(x))) + c"),
    ("cos(x)/sin(x)", "ln(abs(sin(x))) + c"),
    ("2/(x - 3)", "2ln(abs(x - 3)) + c"),
    ("1/x", "ln(abs(3x)) + c"),
])
def test_a_logarithm_of_a_modulus_is_an_integral_of_a_reciprocal(function, answer):
    assert ok("integral", function=function, answer=answer), (function, answer)


def test_wrong_modulus_answers_still_fail():
    assert not ok("integral", function="1/x", answer="ln(abs(x))")           # no constant
    assert not ok("integral", function="1/x", answer="abs(ln(x)) + c")
    assert not ok("integral", function="1/(2x + 1)", answer="ln(abs(2x + 1)) + c")
    assert not ok("integral", function="tan(x)", answer="ln(abs(cos(x))) + c")
    assert ok("derivative", function="ln(abs(x))", answer="1/x")
    assert ok("derivative", function="ln(abs(2x + 1))", answer="2/(2x + 1)")
    assert ok("derivative", function="abs(x)^2", answer="2x")


# --- the answer form is enforced for every method ----------------------------------------------
# Content checking must not pass a model answer that live marking would mark wrong: an answer
# asked for "as a fraction" or "factorised" has to be written that way, whatever the method.

FORMS = [
    ("derivative", {"function": "x^3/3 - x"}, "factorised", "(x - 1)(x + 1)", "x^2 - 1"),
    ("derivative", {"function": "0.1x"}, "fraction", "1/10", "0.1"),
    ("derivative", {"function": "0.1x^2", "at": "1"}, "fraction", "1/5", "0.2"),
    ("integral", {"function": "2x + 1"}, "expanded", "x^2 + x + c", "x(x + 1) + c"),
    ("integral", {"function": "x", "lower": "0", "upper": "1"}, "fraction", "1/2", "0.5"),
    ("compose", {"functions": {"f": "x - 1", "g": "x^2"}, "composite": "fg"}, "factorised",
     "(x - 1)(x + 1)", "x^2 - 1"),
    ("inverse", {"function": "2x + 0.2", "at": "1"}, "fraction", "2/5", "0.4"),
    # F33: "factorised" means fully over the integers, so 2(x - 1/2) no longer counts; the
    # tangent to 2x^2 at x = 1, y = 4x - 2, factorises as 2(2x - 1).
    ("tangent", {"function": "2x^2", "at": "1"}, "factorised", "2(2x - 1)", "4x - 2"),
    ("implicit_derivative", {"equation": "x^2 + y^2 = 25", "point": ["3", "4"]}, "fraction",
     "-3/4", "-0.75"),
    ("parametric_derivative", {"x": "t^2", "y": "2t", "at": "4"}, "fraction", "1/4", "0.25"),
]


@pytest.mark.parametrize("kind, check, form, written, not_written", FORMS)
def test_an_answer_must_be_in_the_form_the_item_asks_for(kind, check, form, written,
                                                         not_written):
    assert ok(kind, **check, answer=written, form=form), (kind, written)
    assert ok(kind, **check, answer=not_written), (kind, not_written)      # right, no form asked
    assert not ok(kind, **check, answer=not_written, form=form), (kind, not_written)


def test_solutions_are_held_to_the_form_too():
    roots = {"function": "x^2 - 0.3x"}
    assert ok("derivative_roots", **roots, solutions=["3/20"], form="fraction")
    assert ok("derivative_roots", **roots, solutions=["0.15"])
    assert not ok("derivative_roots", **roots, solutions=["0.15"], form="fraction")


def test_a_form_the_engine_cannot_enforce_is_refused_not_ignored():
    assert "form" in error("partial_fractions", expression="1/(x(x + 1))",
                           answer="1/x - 1/(x + 1)", form="expanded")
    assert "form" in error("derivative", function="x^2", answer="2x", form="pretty")


@pytest.mark.parametrize("kind, check, form, written, not_written", FORMS)
def test_a_verified_answer_passes_the_live_marking_path(kind, check, form, written, not_written):
    """Whatever content checking accepts with a form, live marking accepts too."""
    from app.working import check_working

    for answer in (written, not_written):
        verified = ok(kind, **check, answer=answer, form=form)
        live = check_working([answer], {"expression": answer, "form": form}).final_answer_correct
        assert not verified or live, (kind, answer)


def test_a_differential_equation_takes_a_modulus_solution_and_holds_the_form():
    assert ok("differential_equation", rhs="1/x", through=["-1", "0"], answer="ln(abs(x))")
    assert ok("differential_equation", rhs="1/x", answer="ln(abs(x)) + c")
    assert ok("differential_equation", rhs="2x + 1", through=["0", "0"], answer="x(x + 1)",
              form="factorised")
    assert not ok("differential_equation", rhs="2x + 1", through=["0", "0"], answer="x^2 + x",
                  form="factorised")
