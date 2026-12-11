"""Partial fractions: the answer must equal the fraction and be written as partial fractions."""
import pytest

from app.partial_fractions import partial_fractions

TWO = "(5x + 1)/((x - 1)(x + 2))"


def test_a_correct_decomposition_passes_in_any_order():
    assert partial_fractions({"expression": TWO, "answer": "2/(x - 1) + 3/(x + 2)"}) is None
    assert partial_fractions({"expression": TWO, "answer": "3/(x + 2) + 2/(x - 1)"}) is None


def test_a_wrong_decomposition_fails():
    error = partial_fractions({"expression": TWO, "answer": "3/(x - 1) + 2/(x + 2)"})
    assert "is not equal to" in error


def test_the_original_fraction_is_not_in_partial_fractions():
    assert "not written as partial fractions" in partial_fractions({"expression": TWO, "answer": TWO})
    half_done = "(5x + 1)/(3(x - 1)) - (5x + 1)/(3(x + 2))"
    assert "not written as partial fractions" in partial_fractions(
        {"expression": TWO, "answer": half_done})


def test_a_repeated_factor_gives_a_squared_denominator():
    expression = "(3x + 5)/((x - 1)(x + 1)^2)"
    answer = "2/(x - 1) - 2/(x + 1) - 1/(x + 1)^2"
    assert partial_fractions({"expression": expression, "answer": answer}) is None
    lumped = "2/(x - 1) - (2x + 3)/(x + 1)^2"
    assert "not written as partial fractions" in partial_fractions(
        {"expression": expression, "answer": lumped})


def test_three_factors_and_negative_or_fractional_constants():
    expression = "(6x + 4)/(x(x + 1)(x + 2))"
    assert partial_fractions({"expression": expression, "answer": "2/x + 2/(x + 1) - 4/(x + 2)"}) is None
    assert partial_fractions(
        {"expression": "1/((x - 1)(x + 1))", "answer": "1/(2(x - 1)) - 1/(2(x + 1))"}) is None
    assert partial_fractions(
        {"expression": "1/((x - 1)(x + 1))", "answer": "(1/2)/(x - 1) - (1/2)/(x + 1)"}) is None


def test_an_improper_fraction_keeps_its_polynomial_part():
    expression = "(x^2 + 1)/(x - 1)"
    assert partial_fractions({"expression": expression, "answer": "x + 1 + 2/(x - 1)"}) is None


def test_two_terms_over_the_same_denominator_are_not_fully_simplified():
    answer = "1/(x - 1) + 1/(x - 1) + 3/(x + 2)"
    assert "not written as partial fractions" in partial_fractions({"expression": TWO, "answer": answer})


def test_the_variable_can_be_another_letter():
    check = {"expression": "1/(t(t + 1))", "answer": "1/t - 1/(t + 1)", "variable": "t"}
    assert partial_fractions(check) is None


def test_a_partial_fractions_variable_must_be_one_letter():
    with pytest.raises(ValueError, match="variable"):
        partial_fractions({"expression": TWO, "answer": TWO, "variable": "tt"})


def test_a_term_that_is_not_a_polynomial_or_a_fraction_is_refused():
    expression = "1/(x - 1) + sqrt(x)"
    assert "not written as partial fractions" in partial_fractions(
        {"expression": expression, "answer": expression})


# --- a quadratic factor that does not factorise (backlog item from the Further Maths items) ---

QUADRATIC = "(3x^2 + 2x + 1)/((x - 1)(x^2 + 1))"      # = 3/(x - 1) + 2/(x^2 + 1)


@pytest.mark.parametrize("expression, answer", [
    (QUADRATIC, "3/(x - 1) + 2/(x^2 + 1)"),
    ("1/(x(x^2 + 1))", "1/x - x/(x^2 + 1)"),
    ("(x^2 + 3x + 4)/((x + 1)(x^2 + 4))", "2/(5(x + 1)) + (3x + 12)/(5(x^2 + 4))"),
    ("(2x + 3)/(x^2 + 2x + 5)", "(2x + 3)/(x^2 + 2x + 5)"),          # already one partial fraction
    ("x^3/(x^2 + 1)", "x - x/(x^2 + 1)"),                           # with a polynomial part
    ("1/((x^2 + 1)(x^2 + 4))", "1/(3(x^2 + 1)) - 1/(3(x^2 + 4))"),
    ("(x^3 + x + 1)/(x^2 + 1)^2", "x/(x^2 + 1) + 1/(x^2 + 1)^2"),     # a repeated quadratic
])
def test_a_decomposition_with_a_quadratic_that_does_not_factorise_passes(expression, answer):
    assert partial_fractions({"expression": expression, "answer": answer}) is None


@pytest.mark.parametrize("expression, answer", [
    (QUADRATIC, QUADRATIC),                                            # not split at all
    (QUADRATIC, "(3x^2 + 2x + 1)/(2(x - 1)) - (3x^2 + 2x + 1)(x + 1)/(2(x^2 + 1))"),
    ("x^3/(x^2 + 1)", "x^3/(x^2 + 1)"),                               # top-heavy
    ("(x^2 + 2)/(x^2 + 1)", "(x^2 + 2)/(x^2 + 1)"),                   # top as large as the bottom
    ("(x^3 + x + 1)/(x^2 + 1)^2", "(x^3 + x + 1)/(x^2 + 1)^2"),       # top too large for the factor
    ("1/(x^2 - 1)", "1/(x^2 - 1)"),                                   # this quadratic factorises
    ("1/(x^2 - 2)", "1/(x^2 - 2)"),                                   # so does this, with surds
    ("x/(x^2 - 3x + 2)", "x/(x^2 - 3x + 2)"),
    ("1/(x^3 - 2)", "1/(x^3 - 2)"),                                   # a cubic always factorises
    ("1/(x^4 + 1)", "1/(x^4 + 1)"),
    ("(2x + 1)/(x^2 + 1)", "2x/(x^2 + 1) + 1/(x^2 + 1)"),             # two terms over one factor
])
def test_what_is_not_a_partial_fraction_is_still_not_one(expression, answer):
    assert "not written as partial fractions" in partial_fractions(
        {"expression": expression, "answer": answer})


def test_a_wrong_decomposition_with_a_quadratic_factor_is_wrong():
    for answer in ("3/(x - 1) + 2x/(x^2 + 1)", "2/(x - 1) + 3/(x^2 + 1)", "3/(x - 1) - 2/(x^2 + 1)"):
        assert "is not equal to" in partial_fractions({"expression": QUADRATIC, "answer": answer})


def test_a_letter_in_a_quadratic_factor_is_not_settled():
    # x^2 + k does not factorise only for some k: not a partial fraction the engine can certify.
    assert "not written as partial fractions" in partial_fractions(
        {"expression": "1/(x^2 + k)", "answer": "1/(x^2 + k)"})
