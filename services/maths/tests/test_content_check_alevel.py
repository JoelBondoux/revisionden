"""A-Level checks reached through the content checker (used by content:validate)."""
from app.content_check import run_checks


def ok(check: dict) -> bool:
    [result] = run_checks([{"id": "q", **check}])
    return result["ok"]


def error(check: dict) -> str:
    [result] = run_checks([{"id": "q", **check}])
    return result["error"]


def test_the_calculus_and_function_checks_are_registered():
    assert ok({"kind": "derivative", "function": "x^3 - 2x", "answer": "3x^2 - 2"})
    assert ok({"kind": "integral", "function": "6x^2", "answer": "2x^3 + c"})
    assert ok({"kind": "compose", "functions": {"f": "2x + 3", "g": "x^2"}, "composite": "fg",
               "answer": "2x^2 + 3"})
    assert ok({"kind": "inverse", "function": "3x - 5", "answer": "(x + 5)/3"})
    assert ok({"kind": "partial_fractions", "expression": "(5x + 1)/((x - 1)(x + 2))",
               "answer": "2/(x - 1) + 3/(x + 2)"})


def test_a_wrong_calculus_answer_fails_with_the_reason():
    assert "is not the derivative" in error(
        {"kind": "derivative", "function": "x^3 - 2x", "answer": "3x^2"})
    assert "could not check" in error({"kind": "derivative", "function": "x^2", "order": 0,
                                       "answer": "2x"})


def test_a_computed_value_can_be_rounded_like_any_numeric_answer():
    # d/dx of ln(x) at x = 3 is 1/3 = 0.333...
    base = {"kind": "derivative", "function": "ln(x)", "at": "3"}
    assert ok({**base, "answer": "0.33", "decimal_places": 2})
    assert not ok({**base, "answer": "0.34", "decimal_places": 2})
    assert not ok({**base, "answer": "0.333", "decimal_places": 2})
    assert ok({**base, "answer": "0.333", "significant_figures": 3})
    assert ok({**base, "answer": "0.33", "tolerance": 0.005})
    assert not ok({**base, "answer": "0.35", "tolerance": 0.005})
    # The area under e^x from 0 to 1 is e - 1 = 1.71828...
    area = {"kind": "integral", "function": "e^x", "lower": "0", "upper": "1"}
    assert ok({**area, "answer": "1.72", "decimal_places": 2})
    assert ok({**area, "answer": "e - 1"})
    assert ok({"kind": "compose", "functions": {"f": "sqrt(x)", "g": "x + 1"}, "composite": "fg",
               "at": "1", "answer": "1.414", "decimal_places": 3})


def test_a_computed_value_can_require_a_written_form():
    base = {"kind": "derivative", "function": "x/(x + 1)", "at": "1"}
    assert ok({**base, "answer": "1/4", "form": "fraction"})
    assert "not written as fraction" in error({**base, "answer": "0.25", "form": "fraction"})


def test_solve_counts_complex_roots_unless_real_roots_are_asked_for():
    cubic = {"kind": "solve", "equation": "x^3 + 2 = 10", "solutions": ["2"]}
    assert not ok(cubic)  # unchanged: 2 is one of three roots
    assert ok({**cubic, "real": True})
    assert not ok({**cubic, "real": True, "solutions": ["3"]})
    assert ok({"kind": "solve", "equation": "x^6 - 9x^3 + 8 = 0", "solutions": ["1", "2"],
               "real": True})


def test_real_roots_only_changes_nothing_for_equations_with_real_roots():
    for real in (False, True):
        assert ok({"kind": "solve", "equation": "3x^2 + 5x - 2 = 0", "solutions": ["1/3", "-2"],
                   "real": real})
        assert not ok({"kind": "solve", "equation": "x^2 = 4", "solutions": ["2"], "real": real})
        assert ok({"kind": "solve", "equation": "x^2 - 2 = 0",
                   "solutions": ["sqrt(2)", "-sqrt(2)"], "real": real})


def test_e_is_an_ordinary_letter_unless_the_check_says_it_is_eulers_number():
    log = {"kind": "value", "expression": "ln(e^3)", "answer": "3"}
    assert not ok(log)  # unchanged
    assert ok({**log, "euler": True})
    assert ok({"kind": "value", "expression": "e^2", "answer": "7.39", "decimal_places": 2,
               "euler": True})
    assert ok({"kind": "value", "expression": "ln(8)/ln(2)", "answer": "3", "euler": True})
    assert ok({"kind": "solve", "equation": "e^(2x) = e^6", "solutions": ["3"], "euler": True,
               "real": True})
    assert ok({"kind": "solve", "equation": "ln(x) = 2", "solutions": ["e^2"], "euler": True})


def test_a_rounded_answer_needs_a_point_or_limits_to_be_a_number():
    assert "needs at" in error({"kind": "derivative", "function": "x^2", "answer": "2",
                                "decimal_places": 0})
    assert "needs at" in error({"kind": "compose", "functions": {"f": "x + 1"}, "composite": "ff",
                                "answer": "2", "decimal_places": 0})
    assert "both lower and upper" in error({"kind": "integral", "function": "x^2", "answer": "2",
                                            "decimal_places": 0})
