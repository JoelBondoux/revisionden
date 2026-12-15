"""Hyperbolic functions in the calculus checks (workstream S6; three gaps reported by S7).

1. An inverse hyperbolic answer is compared where the function is defined: the derivative of
   arcosh(x) is 1/sqrt(x^2 - 1) for x > 1 only, so "the same everywhere" could never be proved.
2. A number written with cosh or sinh under a square root (the value of an integral whose limit
   is 3 cosh 2) is proved equal by writing it in e and factorising under the root.
3. A stationary-point equation that is a polynomial in e^x (5 sinh x - 3 cosh x = 0) has every
   root listed by algebra, so "these are all of them" is proved.

Failing closed stays the default: each rule is tested with the wrong answers it must still refuse.
"""
import pytest

from app.content_check import run_check
from app.equivalence import are_equivalent


def check(kind: str, **fields) -> dict:
    return run_check({"id": "h", "kind": kind, **fields})


def refused(result: dict) -> bool:
    return not result["ok"] and result["error"].startswith("could not check")


def wrong(result: dict) -> bool:
    return not result["ok"] and not result["error"].startswith("could not check")


# 1. Compared where the function is defined.

DERIVATIVES = [
    ("arcosh(x)", "1/sqrt(x^2 - 1)"),
    ("arcosh(x/4)", "1/sqrt(x^2 - 16)"),
    ("arcosh(2x)", "2/sqrt(4x^2 - 1)"),
    ("arsinh(x)", "1/sqrt(x^2 + 1)"),
    ("artanh(x)", "1/(1 - x^2)"),
]


@pytest.mark.parametrize("function, answer", DERIVATIVES)
def test_the_derivative_of_an_inverse_hyperbolic_function_is_accepted(function, answer):
    assert check("derivative", function=function, answer=answer)["ok"]


@pytest.mark.parametrize("function, answer", [
    ("arcosh(x)", "-1/sqrt(x^2 - 1)"),
    ("arcosh(x)", "1/sqrt(1 - x^2)"),
    ("arcosh(x)", "1/sqrt(x^2 + 1)"),
    ("arcosh(x/4)", "1/sqrt(x^2 - 4)"),
    ("arcosh(x/4)", "4/sqrt(x^2 - 16)"),
])
def test_a_wrong_derivative_of_an_inverse_hyperbolic_function_is_still_wrong(function, answer):
    assert wrong(check("derivative", function=function, answer=answer))


def test_an_inverse_hyperbolic_integral_is_accepted_on_the_domain_the_item_states():
    assert check("integral", function="1/sqrt(x^2 - 16)", answer="arcosh(x/4) + c",
                 domain=["4", None])["ok"]
    assert check("integral", function="1/sqrt(x^2 - 16)", answer="ln(x + sqrt(x^2 - 16)) + c",
                 domain=["4", None])["ok"]


def test_an_inverse_hyperbolic_integral_is_not_accepted_where_it_is_not_defined():
    # arcosh(x/4) does not exist for x < -4, where 1/sqrt(x^2 - 16) does.
    for domain in (None, ["-10", "-4"], [None, "-4"]):
        fields = {} if domain is None else {"domain": domain}
        assert not check("integral", function="1/sqrt(x^2 - 16)", answer="arcosh(x/4) + c",
                         **fields)["ok"]


@pytest.mark.parametrize("answer", [
    "arcosh(x/2) + c", "arcosh(x) + c", "-arcosh(x/4) + c", "arsinh(x/4) + c", "arcosh(x/4)"])
def test_a_wrong_inverse_hyperbolic_integral_is_still_wrong(answer):
    assert wrong(check("integral", function="1/sqrt(x^2 - 16)", answer=answer,
                       domain=["4", None]))


def test_an_answer_that_only_matches_on_part_of_the_domain_is_wrong():
    # sqrt(x^2) is x for x > 0 only: on the whole line, or on a stretch that crosses 0, it is
    # not the derivative of x^2/2.
    assert wrong(check("derivative", function="x^2/2", answer="sqrt(x^2)"))
    assert wrong(check("integral", function="sqrt(x^2)", answer="x^2/2 + c",
                       domain=["-1", "1"]))
    assert check("integral", function="sqrt(x^2)", answer="x^2/2 + c", domain=["0", None])["ok"]


@pytest.mark.parametrize("function, answer, domain", [
    ("1/sqrt(x^2)", "ln(-x) + c", ["0", None]),
    ("1/sqrt(x^2 - 1)", "arcosh(-x) + c", ["1", None]),
    ("1/sqrt(x^2 - 16)", "-arcosh(x/4) + c", [None, "-4"]),
])
def test_an_answer_that_does_not_exist_on_the_stated_domain_is_wrong_not_unchecked(
        function, answer, domain):
    # Its derivative matches there only as a formula: the answer itself has no value there.
    assert wrong(check("integral", function=function, answer=answer, domain=domain))


def test_an_answer_right_everywhere_it_exists_still_asks_for_the_domain():
    assert refused(check("integral", function="1/x", answer="ln(x) + c"))


# 2. A number with cosh or sinh under a root.

def test_a_definite_integral_up_to_a_hyperbolic_limit_is_accepted():
    assert check("integral", function="1/sqrt(x^2 - 9)", lower="5", upper="3*cosh(2)",
                 answer="2 - ln(3)")["ok"]


@pytest.mark.parametrize("answer", ["2 + ln(3)", "2", "ln(3) - 2", "2 - ln(3) + 1/10^30"])
def test_a_wrong_value_up_to_a_hyperbolic_limit_is_still_wrong(answer):
    assert wrong(check("integral", function="1/sqrt(x^2 - 9)", lower="5", upper="3*cosh(2)",
                       answer=answer))


@pytest.mark.parametrize("a, b", [
    ("sqrt(cosh(2)^2 - 1)", "sinh(2)"),
    ("sqrt(sinh(3)^2 + 1)", "cosh(3)"),
    ("sqrt(cosh(4) - 1)", "sqrt(2)*sinh(2)"),
    ("ln(cosh(2) + sqrt(cosh(2)^2 - 1))", "2"),
])
def test_a_root_of_a_hyperbolic_number_equals_its_plain_form(a, b):
    assert are_equivalent(a, b)


@pytest.mark.parametrize("a, b", [
    ("sqrt(cosh(2)^2 - 1)", "-sinh(2)"),
    ("sqrt(cosh(2)^2 - 1)", "cosh(2)"),
    ("sqrt(sinh(-2)^2)", "sinh(-2)"),          # the root is the positive one
    ("ln(cosh(2) + sqrt(cosh(2)^2 - 1))", "-2"),
])
def test_a_root_of_a_hyperbolic_number_does_not_equal_a_different_number(a, b):
    assert not are_equivalent(a, b)


# 3. Every root of a polynomial in e^x.

STATIONARY = [
    ("5*cosh(x) - 3*sinh(x)", ["ln(2)"]),
    ("cosh(x)", ["0"]),
    ("cosh(2x) - 4*cosh(x)", ["0"]),
    ("e^(2x)/2 - 3*e^x + 2x", ["0", "ln(2)"]),
    ("sinh(x) + x", []),                         # cosh(x) + 1 is never zero
    ("3*cosh(x) + 5*sinh(x)", []),               # 3 sinh x + 5 cosh x is never zero
    ("cosh(3x - 1)", ["1/3"]),
]


@pytest.mark.parametrize("function, solutions", STATIONARY)
@pytest.mark.parametrize("interval", [None, ["-5", "5"]])
def test_every_stationary_point_of_a_hyperbolic_function_is_proved(function, solutions, interval):
    fields = {} if interval is None else {"interval": interval}
    assert check("derivative_roots", function=function, solutions=solutions, **fields)["ok"]


@pytest.mark.parametrize("function, solutions", [
    ("5*cosh(x) - 3*sinh(x)", ["ln(3)"]),
    ("5*cosh(x) - 3*sinh(x)", []),
    ("5*cosh(x) - 3*sinh(x)", ["ln(2)", "0"]),
    ("e^(2x)/2 - 3*e^x + 2x", ["ln(2)"]),
    ("cosh(x)", []),
])
def test_a_wrong_set_of_stationary_points_is_still_wrong(function, solutions):
    assert wrong(check("derivative_roots", function=function, solutions=solutions))


def test_a_root_outside_the_interval_is_not_a_stationary_point_there():
    assert check("derivative_roots", function="5*cosh(x) - 3*sinh(x)", solutions=[],
                 interval=["1", "5"])["ok"]
    assert wrong(check("derivative_roots", function="5*cosh(x) - 3*sinh(x)",
                       solutions=["ln(2)"], interval=["1", "5"]))


def test_e_to_the_x_with_x_beside_it_is_still_not_proved():
    result = check("derivative_roots", function="e^x - x^2", solutions=[], interval=["-5", "5"])
    assert not result["ok"]


def test_a_polynomial_in_e_to_the_x_of_too_high_a_degree_is_not_proved_by_this_rule():
    # What bounds the work: the degree of the polynomial in e^x.
    # e^(20x) - 2e^x - 1 is a polynomial of degree 20 in e^x that does not factorise.
    result = check("derivative_roots", function="e^(20x)/20 - 2*e^x - x", solutions=[],
                   interval=["-5", "5"])
    assert refused(result)
    # One power alone is a polynomial of degree 1 in it, whatever the power.
    assert check("derivative_roots", function="e^(20x)/20 - 2*e^x", solutions=["ln(2)/19"])["ok"]


def test_rates_that_are_nearly_but_not_exactly_in_proportion_are_not_treated_as_equal():
    # sqrt(10^30 + 1)/10^15 is not 1, though it rounds to 1 at any ordinary precision. e^x - 2e^(rx)
    # has the root -ln(2)/(r - 1); read as e^x - 2e^x it would have none. (Found in review.)
    from sympy import S, cos, exp, sin, sqrt

    from app.calculus import _exponential_roots, _whole_multiples, letter
    x, rate = letter("x"), sqrt(10**30 + 1) / 10**15
    assert _exponential_roots(exp(x) - 2 * exp(rate * x), x, S.Reals) is None
    assert _whole_multiples(sin(x) + cos(rate * x), x) is None
    assert _exponential_roots(exp(x) - 2 * exp(3 * x / 2), x, S.Reals) is not None
    assert _whole_multiples(sin(x) + cos(3 * x / 2), x) is not None


@pytest.mark.parametrize("function, answer", [
    ("1/sqrt(x^2 - 16)", "arcosh(x/4) + c"),          # right for x > 4, no value for x < -4
    ("1/sqrt(x^2 - 16)", "-arcosh(-x/4) + c"),        # right for x < -4
    ("1/sqrt(x^2 - 1)", "arcosh(x) + c"),
    ("1/x", "ln(x) + c"),
])
def test_an_answer_right_on_part_of_the_domain_asks_for_the_domain_in_the_same_words(
        function, answer):
    # One message for one situation: the logarithm said "state the domain", arcosh said "wrong".
    result = check("integral", function=function, answer=answer)
    assert refused(result) and "state the domain" in result["error"], result


@pytest.mark.parametrize("function, answer", [
    ("1/sqrt(x^2 - 16)", "arcosh(x/2) + c"),
    ("1/sqrt(x^2 - 16)", "-arcosh(x/4) + c"),
    ("1/sqrt(x^2 - 16)", "arsinh(x/4) + c"),
    ("1/x", "ln(x^2) + c"),
])
def test_an_answer_wrong_wherever_it_exists_is_wrong_with_or_without_a_domain(function, answer):
    assert wrong(check("integral", function=function, answer=answer))
