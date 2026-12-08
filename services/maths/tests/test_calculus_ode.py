"""Solutions of first order differential equations dy/dx = f(x, y), checked by the engine."""
import pytest

from app.calculus import differential_equation
from app.content_check import run_check, run_checks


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


# --- assumptions audit (2026-12-01): a sample can show a failure, never prove a pass ------------

def ok(kind: str, **check) -> bool:
    return run_check({"id": "a", "kind": kind, **check})["ok"]


def error(kind: str, **check) -> str:
    result = run_check({"id": "a", "kind": kind, **check})
    assert not result["ok"] and result["error"].startswith("could not check"), result
    return result["error"]


# --- differential_equation: is the "general solution" a real, general one? ---------------------

def test_a_general_solution_must_be_real_somewhere():
    # d/dx ln(-x^2 - 1) is 2x/(x^2 + 1) by algebra, but ln(-x^2 - 1) is real nowhere.
    assert "could not check" in error("differential_equation", rhs="2x/(x^2 + 1)",
                                      answer="ln(-x^2 - 1) + c")
    assert ok("differential_equation", rhs="2x/(x^2 + 1)", answer="ln(x^2 + 1) + c")


def test_a_constant_that_cannot_reach_every_solution_is_not_a_general_solution():
    # c^2 is never negative and e^(x + c) is never negative or zero: half the solutions are lost.
    wrong = run_check({"id": "a", "kind": "differential_equation", "rhs": "2x",
                       "answer": "x^2 + c^2"})
    assert not wrong["ok"] and "general solution" in wrong["error"]
    wrong = run_check({"id": "a", "kind": "differential_equation", "rhs": "y",
                       "answer": "e^(x + c)"})
    assert not wrong["ok"] and "general solution" in wrong["error"]
    assert ok("differential_equation", rhs="y", answer="c*e^x")
    assert ok("differential_equation", rhs="2x", answer="x^2 + c")
    # One missing value (y = 0, a solution the family does not hold) is the usual convention.
    assert ok("differential_equation", rhs="y^2", answer="-1/(x + c)")


def test_one_branch_of_a_square_root_is_not_the_general_solution_but_passes_through_a_point():
    wrong = run_check({"id": "a", "kind": "differential_equation", "rhs": "x/y",
                       "answer": "sqrt(x^2 + c)"})
    assert not wrong["ok"] and "general solution" in wrong["error"]
    assert ok("differential_equation", rhs="x/y", answer="sqrt(x^2 + 9)", through=["4", "5"])


# --- standing rows: what bounds the work, and non-numbers (2026-12-01) --------------------------

def test_a_solution_too_large_to_substitute_is_refused_before_any_work():
    import time
    start = time.monotonic()
    for rhs, answer in [("y^9 + x", "(x^9 + x^3 + 1)^5 + c"), ("(y + x)^50", "(x^7 + x + 1)^7 + c"),
                        ("y^50", "(x + 1)^50 + c")]:
        assert "too large" in error("differential_equation", rhs=rhs, answer=answer)
    assert time.monotonic() - start < 2
    assert ok("differential_equation", rhs="y^2", answer="-1/(x + c)")
    assert ok("differential_equation", rhs="2y", answer="c*e^(2x)")


@pytest.mark.parametrize("check", [
    {"rhs": "2x + 1/0", "answer": "x^2 + c"},
    {"rhs": "2x", "answer": "x^2 + c + 1/0"},
    {"rhs": "2x", "answer": "x^2", "through": ["1/0", "0"]},
    {"rhs": "2x", "answer": "x^2", "through": ["0", "1/0"]},
    {"rhs": "2x", "answer": "x^2", "through": ["0", "0/0"]},
])
def test_a_value_that_is_not_a_number_is_refused_in_every_input_of_a_differential_equation(check):
    assert "not a number" in error("differential_equation", **check)
