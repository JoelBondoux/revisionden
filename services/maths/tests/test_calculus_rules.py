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
                 "sequences.py"):
        path = APP / name
        if not path.exists():
            continue
        source = path.read_text()
        calls = re.findall(r"(?<![\w.])parse\((.*)", source)
        if name == "calculus.py":
            assert len(calls) == 1 and "exact=True" in calls[0], calls
        else:
            assert calls == [], f"{name} calls parse directly: {calls}"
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
    ("integral", {"function": "1/sqrt(x)", "lower": "0", "upper": "1", "answer": "2"}),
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
    assert "not defined" in error("derivative", function="x^2", at="a", answer="2a")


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
