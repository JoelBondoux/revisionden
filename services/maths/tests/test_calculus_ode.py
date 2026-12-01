"""Solutions of first order differential equations dy/dx = f(x, y), checked by the engine."""
import pytest

from app.calculus import differential_equation
from app.content_check import run_checks


def test_a_particular_solution_satisfies_the_equation_and_passes_through_the_point():
    curve = {"rhs": "6x^2 - 4x", "through": ["1", "5"]}
    assert differential_equation({**curve, "answer": "2x^3 - 2x^2 + 5"}) is None
    assert "does not pass through" in differential_equation({**curve, "answer": "2x^3 - 2x^2"})
    assert "does not satisfy" in differential_equation({**curve, "answer": "3x^3 - 2x^2 + 4"})


def test_a_separable_equation_in_x_and_y():
    growth = {"rhs": "2y", "through": ["0", "3"]}
    assert differential_equation({**growth, "answer": "3e^(2x)"}) is None
    assert differential_equation({**growth, "answer": "y = 3e^(2x)", "subject": "y"}) is None
    assert differential_equation({**growth, "answer": "3e^(x)"}) is not None
    assert differential_equation({"rhs": "x/y", "through": ["0", "2"], "answer": "sqrt(x^2 + 4)"}) is None
    # The other branch satisfies the equation but misses the point.
    assert "does not pass through" in differential_equation(
        {"rhs": "x/y", "through": ["0", "2"], "answer": "-sqrt(x^2 + 4)"})


def test_a_particular_solution_cannot_keep_an_arbitrary_constant():
    # x^2 + c satisfies dy/dx = 2x, but it only passes through (0, 0) when c is 0.
    assert "does not pass through" in differential_equation(
        {"rhs": "2x", "through": ["0", "0"], "answer": "x^2 + c"})
    assert differential_equation({"rhs": "2x", "through": ["0", "0"], "answer": "x^2"}) is None


def test_a_general_solution_needs_one_arbitrary_constant():
    assert differential_equation({"rhs": "2y", "answer": "A e^(2x)"}) is None
    assert differential_equation({"rhs": "6x^2", "answer": "2x^3 + c"}) is None
    assert "arbitrary constant" in differential_equation({"rhs": "2y", "answer": "3e^(2x)"})
    assert "does not satisfy" in differential_equation({"rhs": "2y", "answer": "A e^(3x)"})


def test_a_constant_already_in_the_equation_is_not_arbitrary():
    assert "arbitrary constant" in differential_equation({"rhs": "k y", "answer": "e^(k x)"})
    assert differential_equation({"rhs": "k y", "answer": "A e^(k x)"}) is None
    assert differential_equation({"rhs": "k y", "through": ["0", "5"], "answer": "5e^(k x)"}) is None


def test_other_letters_for_the_variables():
    cooling = {"rhs": "-2(T - 20)", "variable": "t", "dependent": "T", "through": ["0", "80"]}
    assert differential_equation({**cooling, "answer": "20 + 60e^(-2t)"}) is None
    assert differential_equation({**cooling, "answer": "20 + 80e^(-2t)"}) is not None


def test_the_letters_must_be_two_different_single_letters():
    with pytest.raises(ValueError, match="dependent"):
        differential_equation({"rhs": "x", "dependent": "x", "answer": "x"})


def test_the_answer_gives_y_in_terms_of_x_only():
    with pytest.raises(ValueError, match="in terms of x"):
        differential_equation({"rhs": "2y", "through": ["0", "3"], "answer": "3e^(2x) + y - y + y"})


def test_it_is_registered_with_the_content_checker():
    [result] = run_checks([{"id": "q", "kind": "differential_equation", "rhs": "2y",
                            "through": ["0", "3"], "answer": "3e^(2x)"}])
    assert result == {"id": "q", "ok": True}
