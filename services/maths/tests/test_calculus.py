"""Calculus checks for A-Level items: derivatives and integrals, worked out by the engine itself."""
import pytest

from app.calculus import derivative, integral


def test_a_correct_derivative_passes_in_any_equivalent_form():
    assert derivative({"function": "3x^4 - 5x^2 + 7", "answer": "12x^3 - 10x"}) is None
    assert derivative({"function": "x^3 ln(x)", "answer": "x^2(3ln(x) + 1)"}) is None
    assert derivative({"function": "sqrt(4x + 1)", "answer": "2(4x + 1)^(-1/2)"}) is None


def test_a_wrong_derivative_fails_with_a_reason():
    error = derivative({"function": "sin(3x)", "answer": "cos(3x)"})
    assert "is not the derivative of sin(3x)" in error


def test_the_engine_differentiates_it_never_trusts_a_derivative_it_is_given():
    # x e^(2x): a student who forgets the product rule writes 2e^(2x).
    assert derivative({"function": "x e^(2x)", "answer": "(1 + 2x)e^(2x)"}) is None
    assert derivative({"function": "x e^(2x)", "answer": "2e^(2x)"}) is not None


def test_a_higher_order_derivative_uses_order():
    assert derivative({"function": "x^3 - 4x^2 + x", "order": 2, "answer": "6x - 8"}) is None
    assert derivative({"function": "x^3 - 4x^2 + x", "order": 2, "answer": "3x^2 - 8x + 1"}) is not None


def test_a_derivative_at_a_point_is_compared_as_a_value():
    assert derivative({"function": "x^3 - 2x", "at": "2", "answer": "10"}) is None
    assert derivative({"function": "x/(x + 1)", "at": "1", "answer": "1/4"}) is None
    assert derivative({"function": "5x^3 - x^5", "order": 2, "at": "-1", "answer": "-10"}) is None
    assert "at x = 2" in derivative({"function": "x^3 - 2x", "at": "2", "answer": "12"})


def test_the_variable_can_be_another_letter():
    assert derivative({"function": "3t^2 + 2t", "variable": "t", "at": "4", "answer": "26"}) is None
    # With respect to t, x is a constant.
    assert derivative({"function": "x t^2", "variable": "t", "answer": "2x t"}) is None


def test_an_answer_may_state_its_subject():
    check = {"function": "x^2(2x - 3)", "answer": "dy/dx = 6x^2 - 6x", "subject": "dy/dx"}
    assert derivative(check) is None
    with pytest.raises(ValueError):  # no subject declared, so "=" is not allowed
        derivative({**check, "subject": None})
    with pytest.raises(ValueError, match="should start with dy/dx"):
        derivative({**check, "answer": "y = 6x^2 - 6x"})


@pytest.mark.parametrize("order", [0, -1, 11, 1.5, "2"])
def test_a_derivative_order_must_be_a_whole_number_from_1_to_10(order):
    with pytest.raises(ValueError, match="order"):
        derivative({"function": "x^2", "order": order, "answer": "2x"})


def test_a_derivative_variable_must_be_one_letter():
    with pytest.raises(ValueError, match="variable"):
        derivative({"function": "x^2", "variable": "xy", "answer": "2x"})


def test_a_correct_indefinite_integral_passes_with_its_constant():
    assert integral({"function": "6x^2 - 4x", "answer": "2x^3 - 2x^2 + c"}) is None
    assert integral({"function": "e^(2x)", "answer": "e^(2x)/2 + C"}) is None
    assert integral({"function": "1/x", "answer": "ln(x) + c", "domain": ["0", None]}) is None


def test_an_indefinite_integral_is_right_up_to_a_constant():
    # sin(x)cos(x) integrates to sin^2(x)/2 or -cos^2(x)/2: they differ by a constant.
    assert integral({"function": "sin(x)cos(x)", "answer": "sin(x)^2/2 + c"}) is None
    assert integral({"function": "sin(x)cos(x)", "answer": "-cos(x)^2/2 + c"}) is None


def test_a_wrong_indefinite_integral_fails():
    assert "is not an integral of 6x^2" in integral({"function": "6x^2", "answer": "3x^3 + c"})


def test_an_indefinite_integral_needs_its_constant_unless_told_otherwise():
    assert "constant of integration" in integral({"function": "6x^2", "answer": "2x^3"})
    assert integral({"function": "6x^2", "answer": "2x^3", "constant": False}) is None
    # A letter that multiplies something is not a constant of integration.
    assert "constant of integration" in integral({"function": "6x^2", "answer": "2x^3 + c x - c x"})
    assert integral({"function": "6x^2", "answer": "2c x^3"}) is not None


def test_a_letter_already_in_the_function_is_not_the_constant():
    assert integral({"function": "2k x", "answer": "k x^2 + c"}) is None
    assert "constant of integration" in integral({"function": "2k x", "answer": "k x^2 + k"})


def test_a_definite_integral_is_compared_as_a_value():
    check = {"function": "3x^2", "lower": "1", "upper": "2", "answer": "7"}
    assert integral(check) is None
    assert "from 1 to 2" in integral({**check, "answer": "8"})
    assert integral({"function": "1/x", "lower": "1", "upper": "e", "answer": "1"}) is None
    assert integral({"function": "sin(x)", "lower": "0", "upper": "pi", "answer": "2"}) is None


def test_a_definite_integral_needs_both_limits():
    with pytest.raises(ValueError, match="both"):
        integral({"function": "3x^2", "lower": "1", "answer": "7"})


def test_an_integral_the_engine_cannot_do_is_an_error_not_a_pass():
    with pytest.raises(ValueError, match="could not integrate"):
        integral({"function": "x^x", "lower": "1", "upper": "2", "answer": "1"})


def test_the_letter_e_is_eulers_number_in_calculus():
    assert derivative({"function": "4e^(3x)", "answer": "12e^(3x)"}) is None
    assert derivative({"function": "e^x", "at": "0", "answer": "1"}) is None
    assert derivative({"function": "ln(x)", "at": "e", "answer": "1/e"}) is None


def test_derivative_roots_finds_where_the_derivative_is_zero_from_the_function_itself():
    from app.calculus import derivative_roots

    cubic = {"function": "x^3 - 12x", "solutions": ["2", "-2"]}
    assert derivative_roots(cubic) is None
    assert "are not where" in derivative_roots({**cubic, "solutions": ["2"]})
    assert derivative_roots({**cubic, "solutions": ["2", "-2", "0"]}) is not None
    # Order 2: where the second derivative is zero (candidates for points of inflection).
    assert derivative_roots({"function": "x^3 - 6x^2 + 4", "order": 2, "solutions": ["2"]}) is None
    # Only real roots count: x^4/4 + x has derivative x^3 + 1, zero only at x = -1.
    assert derivative_roots({"function": "x^4/4 + x", "solutions": ["-1"]}) is None
    assert derivative_roots({"function": "t e^(-t)", "variable": "t", "solutions": ["1"]}) is None


def test_derivative_roots_is_registered_with_the_content_checker():
    from app.content_check import run_checks

    [result] = run_checks([{"id": "q", "kind": "derivative_roots", "function": "x^2 - 6x",
                            "solutions": ["3"]}])
    assert result == {"id": "q", "ok": True}
