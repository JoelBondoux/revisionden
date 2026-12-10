"""Red/green tests for hyperbolic and inverse functions as names the engine reads (workstream S7)."""
import pytest

from app.content_check import run_check
from app.equivalence import are_equivalent, parse


@pytest.mark.parametrize(
    "a,b",
    [
        ("sinh(0)", "0"),
        ("cosh(0)", "1"),
        ("tanh(0)", "0"),
        ("arcsin(1/2)", "pi/6"),
        ("arccos(0)", "pi/2"),
        ("arccos(-1)", "pi"),
        ("arctan(1)", "pi/4"),
        ("arctan(-sqrt(3))", "-pi/3"),
        ("arsinh(0)", "0"),
        ("arcosh(1)", "0"),
        ("artanh(0)", "0"),
        ("arsinh(1)", "ln(1 + sqrt(2))"),
        ("artanh(1/2)", "ln(3)/2"),
        ("arcosh(2)", "ln(2 + sqrt(3))"),
    ],
)
def test_exact_values(a, b):
    assert are_equivalent(a, b)


@pytest.mark.parametrize(
    "a,b",
    [
        ("sinh(x)", "(exp(x) - exp(-x))/2"),
        ("cosh(x)", "(exp(x) + exp(-x))/2"),
        ("tanh(x)", "sinh(x)/cosh(x)"),
        ("cosh(x)^2 - sinh(x)^2", "1"),
        ("sinh(2x)", "2sinh(x)cosh(x)"),
        ("cosh(2x)", "2cosh(x)^2 - 1"),
        ("tan(arctan(x))", "x"),
        ("sin(arcsin(x))", "x"),
        ("cos(arcsin(x))", "sqrt(1 - x^2)"),
        ("sinh(arsinh(x))", "x"),
    ],
)
def test_standard_identities_are_recognised(a, b):
    assert are_equivalent(a, b)


@pytest.mark.parametrize(
    "a,b",
    [
        ("sinh(x)", "cosh(x)"),
        ("cosh(x)^2 + sinh(x)^2", "1"),
        ("arcsin(1/2)", "pi/3"),
        ("arctan(1)", "pi/2"),
        ("sinh(x)", "sin(x)"),
        ("arcsin(x)", "1/sin(x)"),
    ],
)
def test_different_things_are_not_equal(a, b):
    assert not are_equivalent(a, b)


def test_the_logarithmic_form_of_an_inverse_hyperbolic_function_is_not_recognised_in_letters():
    # arsinh(x) = ln(x + sqrt(x^2 + 1)) is true, but SymPy does not show it for a letter, and the
    # engine never guesses: such an identity must be checked at numbers (as above) instead.
    assert not are_equivalent("arsinh(x)", "ln(x + sqrt(x^2 + 1))")


@pytest.mark.parametrize("text", ["asinh(x)", "sinh", "arcsinh(x)", "csch(x)", "arcsine(x)", "atan(x)"])
def test_only_the_listed_names_are_read(text):
    with pytest.raises(ValueError):
        parse(text)


def test_a_numeric_item_can_use_the_new_names_and_round():
    check = {"id": "h1", "kind": "value", "expression": "arsinh(1)", "answer": "0.881", "significant_figures": 3}
    assert run_check(check) == {"id": "h1", "ok": True}
    check = {"id": "h2", "kind": "value", "expression": "arctan(4/3)", "answer": "0.927", "decimal_places": 3}
    assert run_check(check) == {"id": "h2", "ok": True}
    assert run_check({**check, "id": "h3", "answer": "0.928"})["ok"] is False


def test_expressions_without_the_new_names_are_read_as_before():
    assert are_equivalent("sin(x)^2 + cos(x)^2", "1")
    assert parse("s*i*n") == parse("s") * parse("i") * parse("n")
