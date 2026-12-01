"""Unstated assumptions, made explicit (Codex review of #493, sixth round, and S6's own audit).

Each test names an assumption a check used to make silently, and shows that the check now proves
it or refuses. The standing rule: a sample can show a failure; it never proves a pass.
"""
import pytest

from app.content_check import run_check


def ok(kind: str, **check) -> bool:
    return run_check({"id": "a", "kind": kind, **check})["ok"]


def error(kind: str, **check) -> str:
    result = run_check({"id": "a", "kind": kind, **check})
    assert not result["ok"] and result["error"].startswith("could not check"), result
    return result["error"]


# --- differentiable everywhere? ----------------------------------------------------------------

def test_a_corner_is_a_change_of_direction_for_the_inverse():
    corner = {"function": "abs(x - 1)", "domain": ["-10", "2"]}
    assert "one to one" in error("inverse", **corner, answer="1 - x")
    assert "one to one" in error("inverse", **corner, at="1", answer="0")
    assert ok("inverse", **corner, domain_point="0", answer="1 - x")
    assert ok("inverse", **corner, domain_point="0", at="3", answer="-2")
    assert not ok("inverse", **corner, domain_point="0", answer="x + 1")
    assert ok("inverse", function="abs(x - 1)", domain_point="5", answer="x + 1")
    assert "domain_point" in error("inverse", **corner, domain_point="1", answer="1 - x")


def test_a_cusp_is_a_change_of_direction_too():
    assert "one to one" in error("inverse", function="sqrt(abs(x))", at="2", answer="4")
    assert ok("inverse", function="sqrt(abs(x))", domain_point="1", at="2", answer="4")
    assert ok("inverse", function="sqrt(abs(x))", domain_point="-1", at="2", answer="-4")


def test_a_gradient_asked_for_at_a_corner_is_an_error():
    assert "not defined" in error("derivative", function="abs(x - 1)", at="1", answer="0")
    assert "not defined" in error("tangent", function="abs(x)", at="0", answer="0")
    assert ok("derivative", function="abs(x - 1)", at="3", answer="1")


def test_stationary_points_do_not_include_corners():
    assert ok("derivative_roots", function="abs(x^2 - 1)", solutions=["0"])
    assert not ok("derivative_roots", function="abs(x^2 - 1)", solutions=["-1", "0", "1"])


# --- a solver whose solution set might be incomplete? ------------------------------------------

def test_stationary_points_of_a_periodic_function_are_proved_complete_on_the_interval():
    wave = {"function": "sin(x)^3 - sin(x)", "interval": ["0", "2pi"]}
    full = run_check({"id": "a", "kind": "derivative_roots", **wave, "solutions": ["pi/2"]})
    # Whatever the solver returns, a partial set is never accepted as the whole set.
    assert not full["ok"]
    assert "interval" in error("derivative_roots", function="x + 2cos(x)", solutions=["pi/6"])
    assert ok("derivative_roots", function="x + 2cos(x)", interval=["0", "pi"],
              solutions=["pi/6", "5pi/6"])
    assert not ok("derivative_roots", function="x + 2cos(x)", interval=["0", "pi"],
                  solutions=["pi/6"])
    # Polynomials, fractions of them and exponential factors are settled by algebra alone.
    assert ok("derivative_roots", function="x e^x", solutions=["-1"])
    assert ok("derivative_roots", function="x^3 - 3x", solutions=["1", "-1"])
    assert ok("derivative_roots", function="x + 1/x", solutions=["1", "-1"])


def test_an_inverse_of_a_periodic_function_is_proved_one_to_one_on_its_domain():
    assert "one to one" in error("inverse", function="sin(x)^3 - sin(x)", domain=["0", "2pi"],
                                 at="0", answer="0")
    assert ok("inverse", function="sin(x)", domain=["-pi/2", "pi/2"], at="1/2", answer="pi/6")


def test_only_real_roots_means_roots_known_to_be_real():
    assert ok("solve", equation="x^3 = 8", solutions=["2"], real=True)
    assert not ok("solve", equation="x^3 = 8", solutions=["2", "-2"], real=True)


# --- a finite sample standing in for a proof? --------------------------------------------------

def test_an_inverse_expression_is_proved_to_land_on_the_branch():
    # g(f(a)) = a at a few sampled points is not a proof: the inverse's values must all lie on
    # the branch, which the engine shows from the range of g over the branch's image.
    assert ok("inverse", function="x^2", domain_point="3", answer="sqrt(x)")
    assert not ok("inverse", function="x^2", domain_point="3", answer="-sqrt(x)")
    assert ok("inverse", function="(x - 2)^2 + 1", domain_point="5", answer="2 + sqrt(x - 1)")
    assert not ok("inverse", function="(x - 2)^2 + 1", domain_point="5",
                  answer="2 - sqrt(x - 1)")
    assert ok("inverse", function="e^x", answer="ln(x)")
    assert ok("inverse", function="1/x", answer="1/x")


def test_dy_dx_on_a_curve_is_compared_by_algebra_not_on_solved_branches():
    circle = {"equation": "x^2 + y^2 = 25"}
    assert ok("implicit_derivative", **circle, answer="-x/y")
    assert ok("implicit_derivative", **circle, answer="-x y/(25 - x^2)")       # equal on the curve
    assert not ok("implicit_derivative", **circle, answer="x/y")
    assert not ok("implicit_derivative", **circle, answer="-x/y + (x^2 + y^2 - 24)")
    assert "could not compare" in error("implicit_derivative", equation="sin(y) + e^y = x",
                             answer="1/(cos(y) + e^y) + (sin(y) + e^y - x)^2")
    assert ok("implicit_derivative", equation="sin(y) + e^y = x", answer="1/(cos(y) + e^y)")


# --- defined at every point used? continuous on the interval? ----------------------------------

def test_an_integral_must_be_defined_wherever_the_function_is_unless_the_item_says_where():
    assert ok("integral", function="1/x", answer="ln(abs(x)) + c")
    assert "domain" in error("integral", function="1/x", answer="ln(x) + c")
    assert ok("integral", function="1/x", answer="ln(x) + c", domain=["0", None])
    assert "domain" in error("integral", function="1/x", answer="ln(x) + c", domain=["-5", None])
    assert ok("integral", function="1/(x - 1)", answer="ln(x - 1) + c", domain=["1", None])
    assert ok("integral", function="1/(x - 1)", answer="ln(1 - x) + c", domain=[None, "1"])
    assert "domain" in error("integral", function="1/(x - 1)", answer="ln(1 - x) + c",
                             domain=["1", None])
    assert ok("integral", function="2x", answer="x^2 + c")
    assert ok("integral", function="1/sqrt(x)", answer="2sqrt(x) + c")


def test_a_definite_integral_needs_the_function_defined_and_unbroken_all_the_way():
    assert "not defined" in error("integral", function="1/(x - 1)^2", lower="0", upper="2",
                                  answer="-2")
    assert "not defined" in error("integral", function="tan(x)", lower="0", upper="2",
                                  answer="0")
    assert ok("integral", function="abs(x)", lower="-1", upper="1", answer="1")


def test_two_stretches_that_share_even_one_value_are_not_one_to_one():
    # x*sqrt(x^2 - 1) sends both -1 and 1 to 0: its two stretches' images meet at one value.
    assert "one to one" in error("inverse", function="x*sqrt(x^2 - 1)", at="2*sqrt(3)", answer="2")
    assert ok("inverse", function="x*sqrt(x^2 - 1)", at="2*sqrt(3)", answer="2", domain_point="3")
    assert ok("inverse", function="1/x", answer="1/x")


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
