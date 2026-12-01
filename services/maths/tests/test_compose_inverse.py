"""Composite and inverse function checks, worked out from the definitions of the functions."""
import pytest

from app.functions import compose, inverse

FG = {"f": "2x + 3", "g": "x^2"}


def test_a_composite_is_applied_right_to_left():
    assert compose({"functions": FG, "composite": "fg", "answer": "2x^2 + 3"}) is None
    assert compose({"functions": FG, "composite": "gf", "answer": "4x^2 + 12x + 9"}) is None
    assert "is not fg(x)" in compose({"functions": FG, "composite": "fg", "answer": "4x^2 + 12x + 9"})


def test_a_composite_can_repeat_a_function_or_use_three():
    assert compose({"functions": FG, "composite": "ff", "answer": "4x + 9"}) is None
    three = {**FG, "h": "x - 1"}
    assert compose({"functions": three, "composite": "fgh", "answer": "2(x - 1)^2 + 3"}) is None


def test_a_composite_at_a_point_is_compared_as_a_value():
    assert compose({"functions": FG, "composite": "fg", "at": "4", "answer": "35"}) is None
    assert compose({"functions": FG, "composite": "gf", "at": "4", "answer": "121"}) is None
    assert "fg(4)" in compose({"functions": FG, "composite": "fg", "at": "4", "answer": "121"})


def test_a_composite_answer_may_state_its_subject():
    check = {"functions": FG, "composite": "gf", "answer": "gf(x) = (2x + 3)^2", "subject": "gf(x)"}
    assert compose(check) is None


def test_a_composite_must_name_functions_that_are_defined():
    with pytest.raises(ValueError, match="h is not defined"):
        compose({"functions": FG, "composite": "fh", "answer": "x"})
    with pytest.raises(ValueError, match="composite"):
        compose({"functions": FG, "composite": "", "answer": "x"})


def test_a_function_name_cannot_be_its_own_variable():
    with pytest.raises(ValueError, match="variable"):
        compose({"functions": {"x": "2x"}, "composite": "xx", "answer": "4x"})


def test_a_correct_inverse_passes_in_any_equivalent_form():
    assert inverse({"function": "3x - 5", "answer": "(x + 5)/3"}) is None
    assert inverse({"function": "(2x + 1)/(x - 3)", "answer": "(3x + 1)/(x - 2)"}) is None
    assert inverse({"function": "e^(2x)", "answer": "ln(x)/2"}) is None


def test_a_wrong_inverse_fails():
    assert "is not the inverse of 3x - 5" in inverse({"function": "3x - 5", "answer": "(x - 5)/3"})
    # The reciprocal is a common wrong answer.
    assert inverse({"function": "3x - 5", "answer": "1/(3x - 5)"}) is not None


def test_an_inverse_on_a_restricted_domain_is_checked_at_a_point_of_that_domain():
    # f(x) = x^2 for x >= 0 has inverse sqrt(x), not -sqrt(x): 2 is in the domain, and f(2) = 4.
    check = {"function": "x^2", "domain_point": "2"}
    assert inverse({**check, "answer": "sqrt(x)"}) is None
    assert "f^-1(f(2))" in inverse({**check, "answer": "-sqrt(x)"})
    # For x <= 0 it is the other way round.
    assert inverse({"function": "x^2", "domain_point": "-2", "answer": "-sqrt(x)"}) is None


def test_an_inverse_at_a_point_is_compared_as_a_value():
    assert inverse({"function": "3x - 5", "at": "7", "answer": "4"}) is None
    assert inverse({"function": "(2x + 1)/(x - 3)", "at": "5", "answer": "16/3"}) is None
    assert "f^-1(7)" in inverse({"function": "3x - 5", "at": "7", "answer": "5"})


def test_an_inverse_at_a_point_with_two_candidates_needs_the_domain():
    with pytest.raises(ValueError, match="domain_point"):
        inverse({"function": "x^2", "at": "9", "answer": "3"})
    assert inverse({"function": "x^2", "at": "9", "domain_point": "1", "answer": "3"}) is None
    assert inverse({"function": "x^2", "at": "9", "domain_point": "1", "answer": "-3"}) is not None


def test_an_inverse_answer_may_state_its_subject():
    check = {"function": "3x - 5", "answer": "f^-1(x) = (x + 5)/3", "subject": "f^-1(x)"}
    assert inverse(check) is None


def test_an_inverse_value_the_engine_cannot_pin_down_is_an_error_not_a_pass():
    # sin(x) = 0 has endlessly many solutions, so the engine cannot list the candidates.
    with pytest.raises(ValueError, match="declare a domain"):
        inverse({"function": "sin(x)", "at": "0", "domain_point": "0", "answer": "0"})
