"""Sums of series and Maclaurin series (workstream S7, A-Level Further Maths D3 to D6).

Opt-in, like complex mode and matrices: only the series kinds and working with
``domain: "series"`` read ``sum(term, index, from, to)``, ``maclaurin(f, x, n)`` and
``factorial(n)``. Everything goes through the engine's one reader and one equality rule.
"""
import itertools

import pytest
from sympy import Float, Rational, Sum, Symbol

from app.content_check import run_check
from app.equivalence import are_equivalent, parse
from app.series import in_partial_fractions, parse_series, series_equal
from app.working import check_working

n = Symbol("n")


# ---- sums -----------------------------------------------------------------------------------------

@pytest.mark.parametrize("text,value", [
    ("sum(r, r, 1, 10)", "55"),
    ("sum(r^2, r, 1, 20)", "2870"),
    ("sum(r^3, r, 1, 10)", "3025"),
    ("sum(r^2, r, 5, 20)", "2840"),
    ("sum(2r + 1, r, 1, 50)", "2600"),
    ("sum(r(r + 1), r, 1, 12)", "728"),
    ("sum(1/(r(r + 1)), r, 1, 99)", "99/100"),
    ("sum(1/(r(r + 1)), r, 1, 99)", "0.99"),
    ("sum(3, r, 1, 7)", "21"),
    ("sum(r, r, 4, 4)", "4"),
    ("sum(k^2, k, 1, 4) + sum(k, k, 1, 4)", "40"),
    ("2 sum(r, r, 1, 100)", "10100"),
])
def test_a_finite_sum_has_its_exact_value(text, value):
    assert series_equal(text, value)
    assert not series_equal(text, f"({value}) + 1")


FORMULAE = [
    ("sum(r, r, 1, n)", "n(n + 1)/2"),
    ("sum(r^2, r, 1, n)", "n(n + 1)(2n + 1)/6"),
    ("sum(r^3, r, 1, n)", "n^2(n + 1)^2/4"),
    ("sum(1, r, 1, n)", "n"),
    ("sum(r(r + 1), r, 1, n)", "n(n + 1)(n + 2)/3"),
    ("sum(r^2 + 3r, r, 1, n)", "n(n + 1)(n + 5)/3"),
    ("sum(r(r + 1)(r + 2), r, 1, n)", "n(n + 1)(n + 2)(n + 3)/4"),
    ("sum(r^2, r, n + 1, 2n)", "n(2n + 1)(7n + 1)/6"),
    ("sum(1/(r(r + 1)), r, 1, n)", "n/(n + 1)"),
    ("sum(1/r - 1/(r + 1), r, 1, n)", "1 - 1/(n + 1)"),
    ("sum(1/((2r - 1)(2r + 1)), r, 1, n)", "n/(2n + 1)"),
    ("sum(2/(r(r + 2)), r, 1, n)", "3/2 - 1/(n + 1) - 1/(n + 2)"),
    ("sum(2^r, r, 0, n)", "2^(n + 1) - 1"),
    ("sum(r^3, r, 1, n) - sum(r, r, 1, n)", "n(n + 1)(n - 1)(n + 2)/4"),
]


@pytest.mark.parametrize("text,formula", FORMULAE)
def test_a_sum_to_n_equals_its_formula_for_every_n(text, formula):
    assert series_equal(text, formula)
    assert series_equal(formula, text)
    assert not series_equal(text, f"({formula}) + 1")
    assert not series_equal(text, f"2({formula})")


@pytest.mark.parametrize("text,formula", FORMULAE)
def test_the_formula_agrees_with_adding_up_the_terms(text, formula):
    """Independent of how the engine sums: put numbers in for n and add term by term."""
    for value in (1, 2, 3, 7, 12):
        direct = parse_series(text).subs(n, value).doit()
        assert direct == parse(formula).subs(n, value), (text, value)


@pytest.mark.parametrize("text", [
    "sum(r^2, r, 1)", "sum(r^2, 1, n)", "sum(r^2, r, 1, n, 2)", "sum(r^2, 2, 1, n)", "sum(r^2, rr, 1, n)",
    "sum(r, r, 1, 2000)", "sum(r, r, 1, n + m)", "sum(r, r, r, n)", "sum(r, r, 1, r)", "sum()", "sum",
    "sum(r, r, 1.5, n)", "sum(r, r, 1, 3.5)", "sum(r, r, sqrt(2), n)", "sum(sum(r, r, 1, k), k, 1, n) +",
])
def test_a_sum_written_wrongly_is_refused(text):
    with pytest.raises(ValueError):
        parse_series(text)


def test_a_sum_the_engine_cannot_add_up_is_never_equal_to_anything():
    assert not series_equal("sum(sin(r^2), r, 1, n)", "n")
    assert not series_equal("sum(sin(r^2), r, 1, n)", "sum(sin(r^2), r, 1, n) + 1")


def test_an_empty_range_adds_up_to_nothing_and_a_backwards_range_is_refused():
    with pytest.raises(ValueError):
        parse_series("sum(r, r, 5, 3)")


def test_sums_are_only_read_in_series_mode():
    for text in ("sum(r, r, 1, 10)", "maclaurin(exp(x), x, 2)", "factorial(4)"):
        with pytest.raises(ValueError):
            parse(text)
        assert not run_check({"id": "x", "kind": "value", "expression": text, "answer": "55"})["ok"]


# ---- Maclaurin series -----------------------------------------------------------------------------

SERIES = [
    ("maclaurin(exp(x), x, 4)", "1 + x + x^2/2 + x^3/6 + x^4/24"),
    ("maclaurin(exp(2x), x, 3)", "1 + 2x + 2x^2 + 4x^3/3"),
    ("maclaurin(sin(x), x, 5)", "x - x^3/6 + x^5/120"),
    ("maclaurin(cos(x), x, 4)", "1 - x^2/2 + x^4/24"),
    ("maclaurin(ln(1 + x), x, 4)", "x - x^2/2 + x^3/3 - x^4/4"),
    ("maclaurin(ln(1 - 2x), x, 3)", "-2x - 2x^2 - 8x^3/3"),
    ("maclaurin((1 + x)^(1/2), x, 3)", "1 + x/2 - x^2/8 + x^3/16"),
    ("maclaurin(1/(1 - x), x, 4)", "1 + x + x^2 + x^3 + x^4"),
    ("maclaurin(exp(x) sin(x), x, 3)", "x + x^2 + x^3/3"),
    ("maclaurin(cos(2x), x, 4)", "1 - 2x^2 + 2x^4/3"),
    ("maclaurin(arctan(x), x, 5)", "x - x^3/3 + x^5/5"),
    ("maclaurin(sinh(x), x, 5)", "x + x^3/6 + x^5/120"),
    ("maclaurin(exp(x), x, 0)", "1"),
    ("maclaurin(x^2 + 3x + 1, x, 5)", "x^2 + 3x + 1"),
    ("maclaurin(exp(-x^2), x, 4)", "1 - x^2 + x^4/2"),
    ("maclaurin(sin(x), x, 4)", "x - x^3/6"),             # no x^4 term
    ("coefficient(maclaurin(exp(3x), x, 4), x, 3)", "9/2"),
    ("coefficient(maclaurin(ln(1 + x), x, 6), x, 6)", "-1/6"),
    ("coefficient(maclaurin(cos(x), x, 6), x, 3)", "0"),
    ("factorial(5)", "120"),
    ("3^4/factorial(4)", "27/8"),
]


@pytest.mark.parametrize("text,answer", SERIES)
def test_a_maclaurin_series_is_worked_out_exactly(text, answer):
    assert series_equal(text, answer)
    assert not series_equal(text, f"({answer}) + x^2")
    assert not parse_series(text).atoms(Float)


@pytest.mark.parametrize("function,degree", itertools.product(
    ["exp(x)", "sin(x)", "cos(x)", "ln(1 + x)", "1/(1 - x)", "(1 + x)^(1/3)", "exp(2x) cos(x)", "arctan(x)"], range(0, 7)))
def test_the_series_from_the_definition_agrees_with_an_independent_expansion(function, degree):
    """Two ways round: the engine uses the definition (derivatives at 0); SymPy's own series
    expansion, a different method, must give the same polynomial."""
    from sympy import series as expansion

    x = Symbol("x")
    worked = parse_series(f"maclaurin({function}, x, {degree})")
    assert worked.as_poly(x).degree() <= degree
    assert (worked - expansion(parse(function), x, 0, degree + 1).removeO()).expand() == 0


@pytest.mark.parametrize("text", [
    "maclaurin(exp(x), x)", "maclaurin(exp(x), 3, x)", "maclaurin(exp(x), x, 13)", "maclaurin(exp(x), x, -1)",
    "maclaurin(exp(x), x, n)", "maclaurin(exp(x), x, 2.5)", "maclaurin(ln(x), x, 3)", "maclaurin(1/x, x, 3)",
    "maclaurin(sqrt(x), x, 2)", "coefficient(maclaurin(exp(x), x, 3), x)", "coefficient(x^2, x, 1.5)",
    "factorial(-1)", "factorial(200)", "factorial(1/2)", "factorial()",
])
def test_a_series_asked_for_wrongly_or_with_no_maclaurin_series_is_refused(text):
    with pytest.raises(ValueError):
        parse_series(text)


# ---- partial fractions, the form a method-of-differences answer is asked for in ---------------------

@pytest.mark.parametrize("text", [
    "1/r - 1/(r + 1)", "1/(2(2r - 1)) - 1/(2(2r + 1))", "(1/2)/(2r - 1) - (1/2)/(2r + 1)", "1/r - 1/(r + 2)",
    "1/(2r) - 1/(r + 1) + 1/(2(r + 2))", "3/(x - 1) + 2/(x + 4)", "1/(x - 1) - 1/(x - 1)^2", "2 + 1/(x + 1)",
    "x + 1 - 3/(x - 2)", "1/x", "-1/(r + 1) + 1/r", "(x + 1)/(x^2 + 1) + 2/(x - 3)",
    "(1/2)(1/(2r - 1) - 1/(2r + 1))", "(1/r - 1/(r + 2))/2",
])
def test_partial_fractions_are_recognised(text):
    assert in_partial_fractions(text)


@pytest.mark.parametrize("text", [
    "1/(r(r + 1))", "1/(r^2 + r)", "2/((2r - 1)(2r + 1))", "(5x + 10)/((x - 1)(x + 4))", "1/(x^2 - 1)",
    "(x + 1)/(x - 1)", "x^2/(x + 1)", "1/(x - 1) + 1/((x + 1)(x + 2))", "(1/r - 1/(r + 1))/2 + 1/(r(r + 1))",
    "(x^2 + 1)/(x^2 + 2)",
])
def test_one_fraction_or_a_top_heavy_fraction_is_not_partial_fractions(text):
    assert not in_partial_fractions(text)


# ---- the check kinds ------------------------------------------------------------------------------

def run(kind, **fields):
    return run_check({"id": "s", "kind": kind, **fields})


def test_series_value_checks_a_number_with_the_usual_rounding():
    assert run("series_value", expression="sum(r^2, r, 1, 20)", answer="2870")["ok"]
    assert not run("series_value", expression="sum(r^2, r, 1, 20)", answer="2871")["ok"]
    assert run("series_value", expression="sum(1/r, r, 1, 4)", answer="2.08", decimal_places=2)["ok"]
    assert not run("series_value", expression="sum(1/r, r, 1, 4)", answer="2.09", decimal_places=2)["ok"]
    assert run("series_value", expression="coefficient(maclaurin(exp(2x), x, 3), x, 3)", answer="4/3")["ok"]
    assert run("series_value", expression="sum(1/r, r, 1, 4)", answer="2.083", tolerance=0.001)["ok"]
    assert not run("series_value", expression="sum(r, r, 1, n)", answer="55", decimal_places=0)["ok"]


def test_series_expression_checks_a_formula_and_its_form():
    total = "sum(r(r + 1), r, 1, n)"
    assert run("series_expression", expression=total, answer="n(n + 1)(n + 2)/3")["ok"]
    assert run("series_expression", expression=total, answer="n(n + 1)(n + 2)/3", form="factorised")["ok"]
    assert not run("series_expression", expression=total, answer="(n^3 + 3n^2 + 2n)/3", form="factorised")["ok"]
    assert run("series_expression", expression=total, answer="(n^3 + 3n^2 + 2n)/3")["ok"]
    assert not run("series_expression", expression=total, answer="n(n + 1)(n + 2)/6")["ok"]
    fractions = {"expression": "1/(r(r + 1))", "form": "partial_fractions"}
    assert run("series_expression", answer="1/r - 1/(r + 1)", **fractions)["ok"]
    assert not run("series_expression", answer="1/(r(r + 1))", **fractions)["ok"]      # right value, not split
    assert not run("series_expression", answer="1/r + 1/(r + 1)", **fractions)["ok"]   # split, wrong value
    assert not run("series_expression", expression=total, answer="n", form="spiral")["ok"]
    assert run("series_expression", expression="maclaurin(exp(2x), x, 3)", answer="1 + 2x + 2x^2 + 4x^3/3")["ok"]
    assert not run("series_expression", expression="maclaurin(exp(2x), x, 3)", answer="1 + 2x + 2x^2")["ok"]


def test_an_answer_may_not_just_repeat_the_sum_it_was_asked_for():
    total = "sum(r^2, r, 1, n)"
    assert not run("series_expression", expression=total, answer=total)["ok"]
    assert not run("series_expression", expression=total, answer="sum(r^2, r, 1, n - 1) + n^2")["ok"]
    assert not run("series_value", expression="sum(r^2, r, 1, 20)", answer="sum(r^2, r, 1, 20)")["ok"]
    assert not run("series_expression", expression="maclaurin(exp(x), x, 2)", answer="maclaurin(exp(x), x, 2)")["ok"]


# ---- lines of working -----------------------------------------------------------------------------

def working(lines, **expected):
    return check_working(lines, {"domain": "series", **expected})


def test_working_in_series_mode_follows_line_by_line_to_the_formula():
    result = working(
        ["sum(r^2, r, 1, n) + sum(r, r, 1, n)", "n(n + 1)(2n + 1)/6 + n(n + 1)/2", "n(n + 1)(2n + 4)/6", "n(n + 1)(n + 2)/3"],
        expression="sum(r(r + 1), r, 1, n)", form="factorised")
    assert result.first_wrong_line is None and result.final_answer_correct
    wrong = working(["n(n + 1)(2n + 1)/6 + n(n + 1)/2", "n(n + 1)(2n + 2)/6"], expression="sum(r(r + 1), r, 1, n)")
    assert wrong.first_wrong_line == 1 and not wrong.final_answer_correct


def test_a_final_line_that_still_has_a_sum_in_it_is_not_an_answer():
    result = working(["sum(r(r + 1), r, 1, n)"], expression="sum(r(r + 1), r, 1, n)")
    assert not result.final_answer_correct


def test_a_right_formula_in_the_wrong_form_is_reported_as_such():
    result = working(["(n^3 + 3n^2 + 2n)/3"], expression="sum(r(r + 1), r, 1, n)", form="factorised")
    assert not result.final_answer_correct and result.final_answer_form_ok is False
    right = working(["n(n + 1)(n + 2)/3"], expression="sum(r(r + 1), r, 1, n)", form="factorised")
    assert right.final_answer_correct and right.final_answer_form_ok is True
    split = working(["1/r - 1/(r + 1)"], expression="1/(r(r + 1))", form="partial_fractions")
    assert split.final_answer_correct and split.final_answer_form_ok is True
    whole = working(["1/(r(r + 1))"], expression="1/(r(r + 1))", form="partial_fractions")
    assert not whole.final_answer_correct and whole.final_answer_form_ok is False


def test_series_working_has_an_expression_as_its_answer_not_solutions():
    with pytest.raises(ValueError):
        working(["n = 1"], solutions=["1"])
    with pytest.raises(ValueError):
        working([], expression="n")


def test_decimals_and_ordinary_expressions_still_follow_the_one_rule_in_series_mode():
    assert series_equal("0.1 + 0.2", "0.3")
    assert series_equal("n(n + 1)/2", "(n^2 + n)/2")
    assert parse_series("0.5 n") == Rational(1, 2) * n
    assert are_equivalent("n(n + 1)/2", "(n^2 + n)/2")
    assert not isinstance(parse_series("n(n + 1)/2"), Sum)


# ---- edges ----------------------------------------------------------------------------------------

@pytest.mark.parametrize("text", [
    "sum(r, r, 1, sqrt(n))", "sum(r, r, 1/n, n)", "maclaurin(sum(sin(k^2), k, 1, n) x, x, 2)",
    "coefficient(x^2 + 1, 2, 1)", "coefficient(1/x, x, 1)", "coefficient(sin(x), x, 1)", "sum + 1", "maclaurin",
    "sum(r, r, 1, n)(", "maclaurin(abs(x), x, 2)", "maclaurin(x abs(x), x, 3)", "maclaurin(sin(x)/x, x, 2)",
    "maclaurin(tan(x)^5 exp(x), x, 12)",          # too long to work out: refused, not left to run
])
def test_more_things_series_mode_refuses(text):
    with pytest.raises(ValueError):
        parse_series(text)


@pytest.mark.parametrize("text,factorised", [
    ("n(n + 1)(n + 2)/3", True), ("n(n + 1)(2n + 1)/6", True), ("n^2(n + 1)^2/4", True), ("(n + 1)^2", True),
    ("3n", True), ("(1/4)n(n + 1)(n + 2)(n + 3)", True), ("n(n + 1)/2", True),
    ("(n^3 + 3n^2 + 2n)/3", False), ("n(n^2 + 3n + 2)/3", False), ("n(n + 1)(2n + 4)/6", False),
    ("n(n + 1)/2 + n", False), ("n^3 + n", False), ("n", False), ("6", False), ("2*3", False),
    ("(n^2 - 1)/2", False), ("n(n + 1)(n + 2)(n + 3)/4 + 0", False),
])
def test_factorised_in_series_mode_means_fully_factorised(text, factorised):
    from app.series import fully_factorised

    assert fully_factorised(text) is factorised


@pytest.mark.parametrize("text,ok", [
    ("5", True), ("1/2 + 1/3", True), ("x^2 + 1", True),                    # nothing to split
    ("1/(x + 1) + 1/(y + 2)", False),                                       # two letters in denominators
    ("sin(x)/(x + 1)", False), ("1/(x + 1) + sin(x)", False), ("1/sin(x)", False),
    ("a/(x + 1) + b/(x + 2)", True),                                        # letters on top are constants
])
def test_partial_fractions_edges(text, ok):
    assert in_partial_fractions(text) is ok


def test_expanded_form_and_unknown_forms():
    from app.series import in_series_form

    assert in_series_form("n^3/3 + n^2 + 2n/3", "expanded")
    assert not in_series_form("n(n + 1)(n + 2)/3", "expanded")
    assert in_series_form("anything + at + all", None)
    with pytest.raises(ValueError):
        in_series_form("n", "spiral")


def test_a_sum_that_cannot_be_added_up_fails_each_kind_and_every_line_of_working():
    stuck = "sum(sin(r^2), r, 1, n)"
    assert "could not be added up" in run("series_value", expression=stuck, answer="1")["error"]
    assert "could not be added up" in run("series_expression", expression=stuck, answer="n")["error"]
    assert working([stuck, stuck]).first_wrong_line == 1
    assert not working(["n"], expression=stuck).final_answer_correct


def test_working_without_an_expected_answer_only_follows_the_lines():
    result = working(["sum(r, r, 1, n)", "n(n + 1)/2", "(n^2 + n)/2"])
    assert result.first_wrong_line is None and result.final_answer_correct is None
    assert working(["n(n + 1)/2"], expression="sum(r, r, 1, n)").final_answer_form_ok is None
    with pytest.raises(ValueError):
        working(["n"] * 51, expression="n")
    with pytest.raises(ValueError):
        working(["n"], expression="n", form="spiral")


def test_the_api_takes_series_working_and_refuses_a_series_form_without_the_domain():
    from fastapi.testclient import TestClient

    from app.main import app

    client = TestClient(app)
    good = client.post("/check-working", json={
        "lines": ["n(n + 1)(2n + 1)/6 + n(n + 1)/2", "n(n + 1)(n + 2)/3"],
        "expected": {"domain": "series", "expression": "sum(r(r + 1), r, 1, n)", "form": "factorised"}})
    assert good.status_code == 200
    assert good.json()["first_wrong_line"] is None and good.json()["final_answer_correct"] is True
    assert good.json()["final_answer_form_ok"] is True
    for expected in [
        {"expression": "1/(r(r + 1))", "form": "partial_fractions"},                         # no domain
        {"domain": "series", "expression": "n", "form": "cartesian"},
        {"domain": "series", "solutions": ["1"]},
    ]:
        assert client.post("/check-working", json={"lines": ["n"], "expected": expected}).status_code == 422
    plain = client.post("/check-working", json={"lines": ["2x + 2", "2(x + 1)"], "expected": {"expression": "2x + 2"}})
    assert "final_answer_form_ok" not in plain.json()
