"""Inverse checks on functions the first property test missed (Codex review on #493).

1. A stationary point of inflection is not a turning point: x^3 is one to one on all the reals.
   A branch ends only where the function actually changes direction.
2. An inverse expression is compared on the right sets: g(f(a)) = a for a on the branch, and
   f(g(b)) = b for b in the branch's image (sqrt(x^2) is x there, though not for every real x).
"""
import pytest

from app.content_check import run_check


def ok(**check) -> bool:
    return run_check({"id": "i", "kind": "inverse", **check})["ok"]


def error(**check) -> str:
    result = run_check({"id": "i", "kind": "inverse", **check})
    assert not result["ok"] and result["error"].startswith("could not check"), result
    return result["error"]


def test_a_stationary_inflection_does_not_end_a_branch():
    assert ok(function="x^3", at="8", answer="2")
    assert ok(function="x^3", at="-8", answer="-2")
    assert ok(function="x^3", at="-8", domain_point="1", answer="-2")
    assert ok(function="x^3", at="0", answer="0")
    assert ok(function="(x - 1)^3", at="8", answer="3")
    assert ok(function="x^5 + 2", at="-30", answer="-2")
    assert not ok(function="x^3", at="8", answer="-2")


def test_a_function_with_an_inflection_and_a_turning_point_splits_only_at_the_turn():
    quartic = {"function": "x^4 - 4x^3"}      # flat at 0 (an inflection), turns at 3
    assert ok(**quartic, domain_point="1", at="0", answer="0")
    assert ok(**quartic, domain_point="-1", at="-3", answer="1")
    assert ok(**quartic, domain_point="1", at="5", answer="-1")
    assert ok(**quartic, domain_point="4", at="0", answer="4")
    assert not ok(**quartic, domain_point="4", at="0", answer="0")
    assert not ok(**quartic, domain_point="1", at="0", answer="4")
    assert not ok(**quartic, domain_point="4", at="5", answer="-1")
    assert "not a value" in error(**quartic, domain_point="4", at="-30", answer="1")
    assert "one to one" in error(**quartic, at="0", answer="0")
    assert "domain_point" in error(**quartic, domain_point="3", at="0", answer="4")


# function, domain point (or None), the true inverse, a wrong inverse, (value, true, wrong value)
FAMILY = [
    ("x^3", None, "x^(1/3)", "x^3", ("27", "3", "-3")),
    ("x^5", None, "x^(1/5)", "x^(1/3)", ("-32", "-2", "2")),
    ("x^3 + 4", None, "(x - 4)^(1/3)", "x^(1/3) - 4", ("12", "2", "-2")),
    ("(x - 1)^3", None, "1 + x^(1/3)", "1 - x^(1/3)", ("-8", "-1", "3")),
    ("sqrt(x)", None, "x^2", "-x^2", ("3", "9", "-9")),
    ("sqrt(x) + 2", None, "(x - 2)^2", "x^2 - 2", ("5", "9", "3")),
    ("1/sqrt(x)", None, "1/x^2", "1/x", ("2", "1/4", "-1/4")),
    ("e^x", None, "ln(x)", "ln(x) + 1", ("e^2", "2", "-2")),
    ("ln(x)", None, "e^x", "e^(-x)", ("2", "e^2", "-e^2")),
    ("2e^(3x) - 1", None, "ln((x + 1)/2)/3", "ln(x + 1)/3", ("1", "0", "1")),
    ("x^2", "3", "sqrt(x)", "-sqrt(x)", ("16", "4", "-4")),
    ("x^2", "-3", "-sqrt(x)", "sqrt(x)", ("16", "-4", "4")),
    ("(x - 2)^2 + 1", "5", "2 + sqrt(x - 1)", "2 - sqrt(x - 1)", ("10", "5", "-1")),
    ("1/x", None, "1/x", "-1/x", ("4", "1/4", "-1/4")),
]


@pytest.mark.parametrize("function, point, true, wrong, values", FAMILY)
def test_property_the_true_inverse_passes_and_a_wrong_one_fails(function, point, true, wrong,
                                                                values):
    given = {"function": function, **({"domain_point": point} if point else {})}
    assert ok(**given, answer=true), (function, true)
    assert not ok(**given, answer=wrong), (function, wrong)
    at, value, other = values
    assert ok(**given, at=at, answer=value), (function, at)
    assert not ok(**given, at=at, answer=other), (function, at, other)


def test_an_inverse_must_work_in_both_directions():
    # f(g(x)) = x holds for g = sqrt(x) on either branch of x^2; g(f(a)) = a tells them apart.
    assert not ok(function="x^2", domain_point="-3", answer="sqrt(x)")
    # g(f(a)) = a holds for g = x^2 after sqrt, and f(g(b)) = b only on the image b >= 0.
    assert ok(function="sqrt(x)", answer="x^2")
    assert not ok(function="sqrt(x)", answer="x^4")
