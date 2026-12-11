"""Improper integrals (workstream S6; a gap reported by S7 from its further calculus items).

A limit may be ``infinity`` or ``-infinity``, and the function may have no value at a limit
(1/sqrt(x) at 0), as long as it is defined everywhere strictly between the limits. The value is
the limit of an antiderivative at each end, and it is accepted only when both limits are finite,
the antiderivative is proved to be one on the whole stretch, and a numeric integral does not
disagree.
An integral that does not converge, or one the engine cannot settle, is refused: never a pass.
"""
import pytest

from app.content_check import run_check


def check(**fields) -> dict:
    return run_check({"id": "i", "kind": "integral", **fields})


def refused(result: dict) -> bool:
    return not result["ok"] and result["error"].startswith("could not check")


def wrong(result: dict) -> bool:
    return not result["ok"] and not result["error"].startswith("could not check")


CONVERGENT = [
    ("1/x^2", "1", "infinity", "1"),
    ("e^(-x)", "0", "infinity", "1"),
    ("x*e^(-x)", "0", "infinity", "1"),
    ("1/x^(3/2)", "1", "infinity", "2"),
    ("e^x", "-infinity", "0", "1"),
    ("1/(1 + x^2)", "-infinity", "infinity", "pi"),
    ("1/(1 + x^2)", "0", "infinity", "pi/2"),
    ("1/sqrt(x)", "0", "1", "2"),                      # no value at the lower limit
    ("ln(x)", "0", "1", "-1"),
    ("1/sqrt(1 - x^2)", "0", "1", "pi/2"),             # no value at the upper limit
    ("1/sqrt(4 - x^2)", "-2", "2", "pi"),              # no value at either limit
    ("1/x^(1/3)", "0", "8", "6"),
]


@pytest.mark.parametrize("function, lower, upper, answer", CONVERGENT)
def test_a_convergent_improper_integral_is_evaluated(function, lower, upper, answer):
    assert check(function=function, lower=lower, upper=upper, answer=answer)["ok"]


@pytest.mark.parametrize("function, lower, upper, answer", CONVERGENT)
def test_a_wrong_value_of_an_improper_integral_is_wrong(function, lower, upper, answer):
    for other in (f"{answer} + 1", f"-({answer})", f"2*({answer})"):
        assert wrong(check(function=function, lower=lower, upper=upper, answer=other)), other


def test_an_improper_integral_can_be_compared_as_a_rounded_number():
    assert check(function="1/(1 + x^2)", lower="0", upper="infinity", answer="1.571",
                 decimal_places=3)["ok"]
    assert wrong(check(function="1/(1 + x^2)", lower="0", upper="infinity", answer="1.570",
                       decimal_places=3))


@pytest.mark.parametrize("function, lower, upper", [
    ("1/x", "1", "infinity"),                 # grows without limit
    ("1/sqrt(x)", "1", "infinity"),
    ("1/x", "0", "1"),
    ("1/x^2", "0", "1"),
    ("ln(x)", "1", "infinity"),
    ("x", "0", "infinity"),
    ("1", "-infinity", "infinity"),
    ("sin(x)", "0", "infinity"),              # never settles
    ("e^x", "0", "infinity"),
    ("tan(x)", "0", "pi/2"),
])
@pytest.mark.parametrize("answer", ["0", "1", "2"])
def test_an_integral_that_does_not_converge_is_refused(function, lower, upper, answer):
    assert refused(check(function=function, lower=lower, upper=upper, answer=answer))


@pytest.mark.parametrize("function, lower, upper, answer", [
    ("1/x^2", "-1", "1", "-2"),               # the antiderivative's difference, which is wrong
    ("1/x", "-1", "1", "0"),
    ("1/(x - 1)", "0", "infinity", "0"),
    ("1/x^2", "-infinity", "infinity", "0"),
    ("1/sqrt(x)", "-1", "1", "2"),
    ("ln(x)", "-1", "1", "-1"),
])
def test_a_function_with_no_value_strictly_between_the_limits_is_refused(
        function, lower, upper, answer):
    assert refused(check(function=function, lower=lower, upper=upper, answer=answer))


@pytest.mark.parametrize("limit", ["oo", "inf", "Infinity", "+infinity", "infinity + 1",
                                   "2*infinity", "infinity - infinity", "1/0"])
def test_only_the_words_infinity_and_minus_infinity_are_limits(limit):
    assert refused(check(function="1/x^2", lower="1", upper=limit, answer="1"))


def test_infinity_is_a_limit_of_integration_and_nothing_else():
    assert refused(check(function="1/x^2", lower="1", upper="infinity", answer="infinity"))
    assert refused(check(function="1/x", lower="1", upper="infinity", answer="infinity"))
    assert refused(check(function="infinity", lower="0", upper="1", answer="1"))
    assert refused(check(function="1/x^2", lower="infinity", upper="infinity", answer="0"))
    assert refused(run_check({"id": "d", "kind": "derivative", "function": "1/x",
                              "at": "infinity", "answer": "0"}))


def test_limits_the_other_way_round_change_the_sign():
    assert check(function="1/x^2", lower="infinity", upper="1", answer="-1")["ok"]
    assert check(function="1/sqrt(x)", lower="1", upper="0", answer="-2")["ok"]
    assert wrong(check(function="1/x^2", lower="infinity", upper="1", answer="1"))


def test_an_ordinary_definite_integral_is_unchanged():
    assert check(function="x^2", lower="0", upper="3", answer="9")["ok"]
    assert wrong(check(function="x^2", lower="0", upper="3", answer="8"))
    assert check(function="1/x", lower="1", upper="e", answer="1")["ok"]


def test_high_powers_are_refused_before_any_integrating_as_for_ordinary_integrals():
    # What bounds the work.
    result = check(function="x^13*e^(-x)", lower="0", upper="infinity", answer="6227020800")
    assert refused(result) and "too large" in result["error"]


@pytest.mark.parametrize("function, lower, upper, answer", [
    ("sin(x)/x", "0", "infinity", "pi/2"),           # true, but its antiderivative is not elementary
    ("e^(-abs(x))", "-infinity", "infinity", "2"),   # true, but the antiderivative is piecewise
    ("1/(2 + cos(x))", "0", "infinity", "1"),
])
def test_an_integral_the_engine_cannot_settle_is_refused_in_plain_words(
        function, lower, upper, answer):
    result = check(function=function, lower=lower, upper=upper, answer=answer)
    assert refused(result) and "could not integrate" in result["error"], result


def test_a_decaying_wave_is_evaluated_without_the_slow_definite_integral():
    # The engine's own definite integral of this one did not finish in ten minutes.
    assert check(function="sin(x)*e^(-x)", lower="0", upper="infinity", answer="1/2")["ok"]
