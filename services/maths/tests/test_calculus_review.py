"""Review findings on the A-Level checks: never pass on a partial root set, never abort a batch."""
import pytest

from app.calculus import derivative_roots, implicit_derivative
from app.content_check import run_checks


def test_a_periodic_derivative_needs_an_interval_and_never_passes_on_a_partial_set():
    # sin(x) is stationary at pi/2 + n pi for every whole number n.
    with pytest.raises(ValueError, match="interval"):
        derivative_roots({"function": "sin(x)", "solutions": ["pi/2", "3pi/2"]})
    with pytest.raises(ValueError, match="interval"):
        derivative_roots({"function": "sin(x)", "solutions": ["pi/2"]})


def test_with_an_interval_the_complete_set_inside_it_is_required():
    inside = {"function": "sin(x)", "interval": ["0", "2pi"]}
    assert derivative_roots({**inside, "solutions": ["pi/2", "3pi/2"]}) is None
    assert "are not where" in derivative_roots({**inside, "solutions": ["pi/2"]})
    assert derivative_roots({**inside, "solutions": ["pi/2", "3pi/2", "5pi/2"]}) is not None
    # The ends of the interval count.
    assert derivative_roots({"function": "cos(x)", "interval": ["0", "pi"],
                             "solutions": ["0", "pi"]}) is None


def test_an_interval_also_narrows_a_polynomial():
    cubic = {"function": "x^3 - 12x"}
    assert derivative_roots({**cubic, "solutions": ["2", "-2"]}) is None
    assert derivative_roots({**cubic, "interval": ["0", "5"], "solutions": ["2"]}) is None
    assert derivative_roots({**cubic, "interval": ["0", "5"], "solutions": ["2", "-2"]}) is not None


def test_an_interval_must_be_two_ends_in_order():
    with pytest.raises(ValueError, match="interval"):
        derivative_roots({"function": "sin(x)", "interval": ["0"], "solutions": ["1"]})
    with pytest.raises(ValueError, match="interval"):
        derivative_roots({"function": "sin(x)", "interval": ["2", "1"], "solutions": ["1"]})


def test_a_derivative_that_is_zero_everywhere_is_an_error_not_a_pass():
    with pytest.raises(ValueError, match="interval|finite"):
        derivative_roots({"function": "5", "solutions": ["0"]})


def test_an_implicit_answer_equal_to_the_engines_own_passes_without_solving_for_y():
    # x + y + sin(y) = 0 cannot be solved for y.
    curve = {"equation": "x + y + sin(y) = 0"}
    assert implicit_derivative({**curve, "answer": "-1/(1 + cos(y))"}) is None
    assert implicit_derivative({**curve, "answer": "-1/(cos(y) + 1)"}) is None


def test_an_implicit_answer_that_cannot_be_compared_is_an_error_not_a_crash_or_a_pass():
    with pytest.raises(ValueError, match="could not compare"):
        implicit_derivative({"equation": "x + y + sin(y) = 0", "answer": "1/(1 + cos(y))"})


def test_the_fallback_still_compares_on_the_curve_where_y_can_be_found():
    # On the circle, -x/y and -x y/(25 - x^2) are equal, though not equal as expressions.
    circle = {"equation": "x^2 + y^2 = 25"}
    assert implicit_derivative({**circle, "answer": "-x y/(25 - x^2)"}) is None
    assert "is not dy/dx" in implicit_derivative({**circle, "answer": "x/y"})


def test_one_check_the_engine_cannot_do_never_aborts_the_batch():
    results = run_checks([
        {"id": "a", "kind": "implicit_derivative", "equation": "x + y + sin(y) = 0",
         "answer": "1/(1 + cos(y))"},
        {"id": "b", "kind": "derivative", "function": "x^2", "answer": "2x"},
    ])
    assert [r["ok"] for r in results] == [False, True]
    assert "could not check" in results[0]["error"]


def test_a_not_implemented_error_inside_a_check_becomes_that_checks_error(monkeypatch):
    from app import content_check

    def broken(check):
        raise NotImplementedError("no algorithm")

    monkeypatch.setitem(content_check.KINDS, "derivative", broken)
    results = run_checks([
        {"id": "a", "kind": "derivative", "function": "x^2", "answer": "2x"},
        {"id": "b", "kind": "value", "expression": "2 + 2", "answer": "4"},
    ])
    assert results[0]["ok"] is False and "could not check" in results[0]["error"]
    assert results[1] == {"id": "b", "ok": True}


def test_a_pole_separates_the_branches_of_an_inverse_as_a_turning_point_does():
    from app.functions import inverse

    # f(x) = 1/x^2 for x > 0: the point 1 is on the positive branch, so f^-1(1/9) is 3, not -3.
    check = {"function": "1/x^2", "at": "1/9", "domain_point": "1"}
    assert inverse({**check, "answer": "3"}) is None
    assert "is not f^-1(1/9)" in inverse({**check, "answer": "-3"})
    assert inverse({**check, "domain_point": "-1", "answer": "-3"}) is None
    # Turning points still separate branches.
    assert inverse({"function": "x^2", "at": "9", "domain_point": "1", "answer": "-3"}) is not None


def test_the_domain_point_cannot_sit_on_a_branch_boundary():
    from app.functions import inverse

    with pytest.raises(ValueError, match="domain_point"):
        inverse({"function": "x^2", "at": "9", "domain_point": "0", "answer": "3"})
    with pytest.raises(ValueError, match="domain_point"):
        inverse({"function": "1/x^2", "at": "1/9", "domain_point": "0", "answer": "3"})


def test_a_numeric_inverse_takes_rounding_tolerance_and_form_like_any_numeric_answer():
    def ok(check):
        return run_checks([{"id": "q", "kind": "inverse", **check}])[0]["ok"]

    third = {"function": "3x", "at": "1"}
    assert ok({**third, "answer": "1/3"})
    assert ok({**third, "answer": "0.33", "decimal_places": 2})
    assert not ok({**third, "answer": "0.34", "decimal_places": 2})
    assert not ok({**third, "answer": "0.333", "decimal_places": 2})
    assert ok({**third, "answer": "0.33", "tolerance": 0.005})
    assert ok({**third, "answer": "1/3", "form": "fraction"})
    assert not ok({**third, "answer": "0.33333", "form": "fraction", "tolerance": 0.001})
    # The rounded value is of the right branch.
    root = {"function": "x^2", "at": "2", "domain_point": "1", "decimal_places": 2}
    assert ok({**root, "answer": "1.41"})
    assert not ok({**root, "answer": "-1.41"})
    # An inverse expression (no point) cannot be rounded.
    [result] = run_checks([{"id": "q", "kind": "inverse", "function": "3x", "answer": "x/3",
                            "decimal_places": 2}])
    assert result["ok"] is False and "needs at" in result["error"]


def test_a_domain_point_on_a_branch_that_never_reaches_the_value_is_an_error():
    from app.functions import inverse

    # x^4 - 2x^2 equals 3 only at x = ±√3, but 1/2 lies on the branch between 0 and 1.
    with pytest.raises(ValueError, match="does not pick out one value"):
        inverse({"function": "x^4 - 2x^2", "at": "3", "domain_point": "1/2", "answer": "sqrt(3)"})
