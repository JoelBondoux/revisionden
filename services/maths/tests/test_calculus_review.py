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
