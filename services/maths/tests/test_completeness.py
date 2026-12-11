"""Complete, or not claimed (lead ruling, 2026-12-08): sampling may only disprove.

The engine says "these are ALL the roots" only where that is proved. Otherwise each root given is
still verified and a numeric scan may still show the set is wrong, but the result is the distinct
outcome ``completeness_not_proved``, which is never a pass.
"""
import pytest
from sympy import Interval, pi

from app.calculus import CompletenessNotProved, letter, read, roots_in
from app.content_check import run_check


def outcome(kind: str, **check) -> dict:
    return run_check({"id": "c", "kind": kind, **check})


def test_stationary_points_are_certified_where_completeness_is_proved():
    # A polynomial gradient (algebra), e^x times a polynomial (e^x is never zero), one wave.
    assert outcome("derivative_roots", function="x^3 - 3x", solutions=["1", "-1"])["ok"]
    assert outcome("derivative_roots", function="x*e^x", solutions=["-1"])["ok"]
    assert outcome("derivative_roots", function="sin(x)", interval=["0", "2pi"],
                   solutions=["pi/2", "3pi/2"])["ok"]
    assert outcome("derivative_roots", function="x - ln(x)", solutions=["1"])["ok"]


def test_stationary_points_that_are_not_proved_complete_are_never_a_pass():
    # The gradient ln(x) is zero at 1 and nowhere else, but the engine has no proof of
    # "nowhere else": the value given is verified, the scan sees no other, and that is all.
    right = outcome("derivative_roots", function="x*ln(x) - x", interval=["1/2", "3"],
                    solutions=["1"])
    assert not right["ok"] and right["outcome"] == "completeness_not_proved"
    assert right["error"].startswith("completeness not proved")
    # A wrong value is still plainly wrong, with no special outcome.
    wrong = outcome("derivative_roots", function="x*ln(x) - x", interval=["1/2", "3"],
                    solutions=["2"])
    assert not wrong["ok"] and "outcome" not in wrong and "are not where" in wrong["error"]


def test_a_gradient_that_is_a_polynomial_in_e_to_the_x_is_proved_complete():
    # e^x - 2 is a polynomial in e^x: its one root is ln 2, by algebra (it was not proved before).
    assert outcome("derivative_roots", function="e^x - 2x", interval=["0", "2"],
                   solutions=["ln(2)"])["ok"]
    assert outcome("derivative_roots", function="e^x - 2x", solutions=["ln(2)"])["ok"]


def test_an_inverse_needs_its_turning_points_proved_complete():
    result = outcome("inverse", function="x*ln(x) - x", domain=["2", "3"], answer="x")
    assert not result["ok"] and "completeness not proved" in result["error"]
    assert "outcome" not in result       # an error: nothing here for a person to approve
    assert outcome("inverse", function="sin(x)", domain=["-pi/2", "pi/2"], answer="arcsin(x)")["ok"]


@pytest.mark.parametrize("text, low, high, expected", [
    ("sin(x) - 1/2", "0", "2pi", ["pi/6", "5pi/6"]),
    ("2cos(x)^2 - cos(x) - 1", "0", "2pi", ["0", "2pi/3", "4pi/3", "2pi"]),
    ("tan(2x) - 1", "0", "pi", ["pi/8", "5pi/8"]),
    ("sin(2x) - cos(x)", "0", "2pi", ["pi/6", "pi/2", "5pi/6", "3pi/2"]),     # double angle
    ("3sin(x)^2 - 2cos(x) - 2", "0", "pi", ["arccos(1/3)", "pi"]),            # sin^2 = 1 - cos^2
    ("sin(x) + cos(x) - 1", "0", "2pi", ["0", "pi/2", "2pi"]),                # R sin(x + alpha)
    ("2sin(x)cos(x) - 1/2", "0", "pi", ["pi/12", "5pi/12"]),                  # product to sum
    ("tan(x) - 2sin(x)", "0", "pi", ["0", "pi/3", "pi"]),                     # tan as sin/cos
])
def test_one_wave_and_what_reduces_to_it_is_listed_from_the_period_with_no_solver(
        text, low, high, expected, monkeypatch):
    import app.calculus as calculus
    x = letter("x")

    def no_solver(*args, **kwargs):
        raise AssertionError("the solver was asked: this case must be proved from the period")
    monkeypatch.setattr(calculus, "solveset", no_solver)
    found = roots_in(read(text), x, Interval(read(low), read(high)))
    wanted = [read(value) for value in expected]
    assert len(found) == len(wanted)
    assert all(any(abs(float(root - value)) < 1e-12 for value in wanted) for root in found)


def test_waves_that_stay_mixed_carry_their_roots_but_are_not_certified():
    x = letter("x")
    with pytest.raises(CompletenessNotProved) as gap:
        roots_in(read("sin(x) + sin(3x) - cos(x)"), x, Interval(0, 2 * pi))
    assert len(gap.value.roots) == 6      # found, verified, scanned: but not proved to be all
