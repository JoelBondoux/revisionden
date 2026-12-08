"""Tangents, normals, implicit and parametric differentiation, worked out by the engine."""
import pytest

from app.calculus import implicit_derivative, parametric_derivative, tangent
from app.content_check import run_checks


def test_the_tangent_line_is_found_from_the_curve():
    assert tangent({"function": "x^2 + 3x", "at": "1", "answer": "5x - 1"}) is None
    assert tangent({"function": "6/x", "at": "2", "answer": "y = -3x/2 + 6", "subject": "y"}) is None
    assert tangent({"function": "x^3", "at": "2", "answer": "12(x - 2) + 8"}) is None
    assert "is not the tangent" in tangent({"function": "x^3", "at": "2", "answer": "12x - 8"})


def test_the_normal_is_perpendicular_to_the_tangent_at_the_same_point():
    normal = {"function": "x^2", "at": "2", "normal": True}
    assert tangent({**normal, "answer": "-x/4 + 9/2"}) is None
    assert "is not the normal" in tangent({**normal, "answer": "4x - 4"})  # that is the tangent
    assert tangent({"function": "x^2 - 5x", "at": "4", "normal": True, "answer": "-x/3 - 8/3"}) is None


def test_a_vertical_normal_cannot_be_written_as_y_equals():
    with pytest.raises(ValueError, match="vertical"):
        tangent({"function": "x^2", "at": "0", "normal": True, "answer": "0"})


def test_implicit_differentiation_at_a_point():
    circle = {"equation": "x^2 + y^2 = 25", "point": ["3", "4"]}
    assert implicit_derivative({**circle, "answer": "-3/4"}) is None
    assert "is not dy/dx" in implicit_derivative({**circle, "answer": "3/4"})
    assert implicit_derivative(
        {"equation": "x^2 + x y + y^2 = 7", "point": ["1", "2"], "answer": "-4/5"}) is None
    assert implicit_derivative(
        {"equation": "y^3 + x^2 = 12", "point": ["2", "2"], "answer": "-1/3"}) is None


def test_the_point_must_lie_on_the_implicit_curve():
    with pytest.raises(ValueError, match="not on the curve"):
        implicit_derivative({"equation": "x^2 + y^2 = 25", "point": ["3", "5"], "answer": "-3/5"})


def test_implicit_differentiation_as_an_expression_in_x_and_y():
    assert implicit_derivative({"equation": "x^2 + y^2 = 25", "answer": "-x/y"}) is None
    assert implicit_derivative({"equation": "x^2 + y^2 = 25", "answer": "x/y"}) is not None
    # Other letters: s in terms of t.
    assert implicit_derivative({"equation": "s^2 = t^3", "variable": "t", "dependent": "s",
                                "answer": "3t^2/(2s)"}) is None


def test_implicit_letters_must_be_two_different_single_letters():
    with pytest.raises(ValueError, match="dependent"):
        implicit_derivative({"equation": "x^2 = 1", "dependent": "x", "answer": "0"})
    with pytest.raises(ValueError, match="dependent"):
        implicit_derivative({"equation": "x^2 = 1", "dependent": "yy", "answer": "0"})


def test_parametric_differentiation():
    curve = {"x": "t^2", "y": "2t"}
    assert parametric_derivative({**curve, "at": "4", "answer": "1/4"}) is None
    assert parametric_derivative({**curve, "answer": "1/t"}) is None
    assert "is not dy/dx" in parametric_derivative({**curve, "at": "4", "answer": "4"})
    assert parametric_derivative({"x": "3cos(p)", "y": "3sin(p)", "parameter": "p",
                                  "answer": "-cos(p)/sin(p)"}) is None


def test_a_parametric_curve_with_no_x_movement_has_no_gradient():
    with pytest.raises(ValueError, match="dx/dt is zero"):
        parametric_derivative({"x": "t^2", "y": "t", "at": "0", "answer": "0"})


def test_the_curve_checks_are_registered_and_take_rounding_and_form():
    def ok(check):
        return run_checks([{"id": "q", **check}])[0]["ok"]

    assert ok({"kind": "tangent", "function": "x^2 + 3x", "at": "1", "answer": "5x - 1"})
    circle = {"kind": "implicit_derivative", "equation": "x^2 + y^2 = 25", "point": ["3", "4"]}
    assert ok({**circle, "answer": "-3/4", "form": "fraction"})
    assert ok({**circle, "answer": "-0.75", "decimal_places": 2})
    assert not ok({**circle, "answer": "-0.8", "decimal_places": 2})
    assert ok({"kind": "parametric_derivative", "x": "t^3", "y": "t^2", "at": "3",
               "answer": "0.22", "decimal_places": 2})
