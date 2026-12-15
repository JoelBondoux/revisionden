"""Numerical methods (workstream S6, A-Level I3 and I2): the trapezium rule and the
Newton-Raphson method.

``trapezium``: the estimate of an integral from equal strips, from the function and its limits or
from a list of ordinates. ``newton_raphson``: the value after a number of steps from a start.
"""
import pytest

from app.content_check import run_check


def refused(result: dict) -> bool:
    return not result["ok"] and result["error"].startswith("could not check")


def wrong(result: dict) -> bool:
    return not result["ok"] and not result["error"].startswith("could not check")


def trapezium(answer: str, **fields) -> dict:
    return run_check({"id": "t", "kind": "trapezium", "answer": answer, **fields})


def newton(answer: str, **fields) -> dict:
    return run_check({"id": "n", "kind": "newton_raphson", "answer": answer, **fields})


SQUARE = {"function": "x^2", "lower": "0", "upper": "2", "strips": 4}      # 0.25(0 + 4 + 2(3.5)) = 2.75
ROOT = {"function": "sqrt(x)", "lower": "1", "upper": "3", "strips": 4}    # 2.7931 to 4 d.p.
CUBIC = {"function": "x^3 - 2x - 5", "start": "2"}                         # 2.1, 2.0945681...


# --- the trapezium rule -------------------------------------------------------------------------

def test_an_exact_estimate_is_accepted_and_any_other_number_is_wrong():
    assert trapezium("2.75", **SQUARE)["ok"]
    assert trapezium("11/4", **SQUARE)["ok"]
    assert wrong(trapezium("8/3", **SQUARE))            # the integral itself is not the estimate
    assert wrong(trapezium("2.76", **SQUARE))


def test_the_number_of_strips_changes_the_estimate():
    assert trapezium("3", **{**SQUARE, "strips": 2})["ok"]         # 0.5(0 + 4 + 2(1)) = 3
    assert wrong(trapezium("3", **SQUARE))


def test_a_rounded_estimate_is_held_to_the_rounding_asked_for():
    assert trapezium("2.7931", decimal_places=4, **ROOT)["ok"]
    assert trapezium("2.79", significant_figures=3, **ROOT)["ok"]
    assert wrong(trapezium("2.7930", decimal_places=4, **ROOT))
    assert wrong(trapezium("2.793", decimal_places=4, **ROOT))     # not written to 4 places


def test_a_function_of_another_letter_names_its_variable():
    fields = {"function": "e^t", "lower": "0", "upper": "1", "strips": 2, "variable": "t"}
    assert trapezium("1.7539", decimal_places=4, **fields)["ok"]
    assert refused(trapezium("1.7539", decimal_places=4, **{**fields, "variable": "x"}))


def test_ordinates_from_a_table_are_added_with_the_strip_width():
    table = {"ordinates": ["2", "3.5", "4.1", "3.2"], "width": "0.5"}   # 0.25(2 + 3.2 + 2(7.6))
    assert trapezium("5.1", **table)["ok"]
    assert wrong(trapezium("5.2", **table))
    assert trapezium("4", ordinates=["1", "3"], width="2")["ok"]        # one strip


@pytest.mark.parametrize("fields", [
    {"function": "x^2", "lower": "0", "upper": "2"},                               # no strips
    {"function": "x^2", "lower": "0", "upper": "2", "strips": 0},
    {"function": "x^2", "lower": "0", "upper": "2", "strips": 2.5},
    {"function": "x^2", "lower": "0", "upper": "2", "strips": True},
    {"function": "x^2", "lower": "0", "upper": "2", "strips": 101},                # what bounds the work
    {"function": "x^2", "lower": "2", "upper": "0", "strips": 4},                  # limits the wrong way
    {"function": "x^2", "lower": "2", "upper": "2", "strips": 4},
    {"function": "x^2 + k", "lower": "0", "upper": "2", "strips": 4},              # another letter
    {"function": "1/x", "lower": "-1", "upper": "1", "strips": 4},                 # not defined at 0
    {"function": "1/x", "lower": "-1", "upper": "2", "strips": 4},                 # ... between ordinates
    {"function": "sqrt(x)", "lower": "-1", "upper": "1", "strips": 4},             # not real
    {"function": "x^3/x", "lower": "-1", "upper": "1", "strips": 4},               # as written, not at 0
    {"ordinates": ["2"], "width": "0.5"},                                          # one ordinate
    {"ordinates": ["2", "3"], "width": "0"},
    {"ordinates": ["2", "3"], "width": "-1"},
    {"ordinates": ["2", "3"]},
    {"ordinates": ["2", "3"], "width": "1", "function": "x^2"},                    # both ways at once
    {"ordinates": ["2"] * 102, "width": "1"},                                      # what bounds the work
    {},
])
def test_a_trapezium_check_that_cannot_be_worked_out_is_refused(fields):
    assert refused(trapezium("1", **fields))


@pytest.mark.parametrize("field, value", [
    ("lower", "k"), ("lower", "x/x"), ("lower", "sqrt(-1) - sqrt(-1)"), ("lower", "1/0"),
    ("upper", "2k/k"), ("upper", None), ("upper", ["2"]),
])
def test_a_limit_that_is_not_a_number_as_written_is_refused(field, value):
    assert refused(trapezium("2.75", **{**SQUARE, field: value}))


@pytest.mark.parametrize("ordinate", ["k", "x/x", "3 + sqrt(-1) - sqrt(-1)", "1/0", None, 2.5j])
def test_an_ordinate_or_width_that_is_not_a_number_as_written_is_refused(ordinate):
    assert refused(trapezium("4", ordinates=["1", ordinate], width="2"))
    assert refused(trapezium("4", ordinates=["1", "3"], width=ordinate))


@pytest.mark.parametrize("answer", ["11x/(4x)", "2.75 + sqrt(-1) - sqrt(-1)", "x"])
def test_an_answer_that_is_not_a_number_as_written_is_never_accepted(answer):
    assert not trapezium(answer, **SQUARE)["ok"]


# --- Newton-Raphson -----------------------------------------------------------------------------

def test_one_step_from_the_start_is_exact_for_a_polynomial():
    assert newton("2.1", steps=1, **CUBIC)["ok"]                   # 2 - (-1)/10
    assert newton("21/10", steps=1, **CUBIC)["ok"]
    assert wrong(newton("2.2", steps=1, **CUBIC))


def test_steps_defaults_to_one():
    assert newton("2.1", **CUBIC)["ok"]


def test_later_steps_are_compared_to_the_rounding_asked_for():
    assert newton("2.0946", steps=2, decimal_places=4, **CUBIC)["ok"]
    assert newton("2.09", steps=2, significant_figures=3, **CUBIC)["ok"]
    assert wrong(newton("2.0945", steps=2, decimal_places=4, **CUBIC))
    assert wrong(newton("2.1", steps=2, decimal_places=4, **CUBIC))
    assert newton("2.0946", steps=3, decimal_places=4, **CUBIC)["ok"]      # settled by then


def test_another_variable_is_named():
    fields = {"function": "t^2 - 2", "start": "1", "variable": "t"}
    assert newton("1.5", **fields)["ok"]
    assert newton("17/12", steps=2, **fields)["ok"]
    assert refused(newton("1.5", **{**fields, "variable": "x"}))


def test_a_zero_gradient_stops_the_method_and_is_an_error():
    result = newton("1", function="x^2 - 2", start="0")
    assert refused(result) and "gradient" in result["error"]
    # ... also when it is reached on a later step: x^3 - 3x + 3 from 0 goes to 1, where f' = 0
    assert refused(newton("1", function="x^3 - 3x + 3", start="0", steps=2, decimal_places=3))


@pytest.mark.parametrize("fields", [
    {"function": "x^2 - 2"},                                        # no start
    {"function": "x^2 - 2", "start": "1", "steps": 0},
    {"function": "x^2 - 2", "start": "1", "steps": 11},             # what bounds the work
    {"function": "x^2 - 2", "start": "1", "steps": 1.5},
    {"function": "x^2 - 2", "start": "1", "steps": True},
    {"function": "x^2 - k", "start": "1"},                          # another letter
    {"function": "ln(x) - 1", "start": "-1"},                       # not defined at the start
    {"function": "sqrt(x) - 2", "start": "-4"},
    {"function": "x^3/x - 2", "start": "0"},                        # as written, not defined at 0
    {"start": "1"},
    {},
])
def test_a_newton_raphson_check_that_cannot_be_worked_out_is_refused(fields):
    assert refused(newton("1", **fields))


def test_a_step_that_leaves_the_domain_is_refused():
    # ln(x) + 3 from 1: x1 = 1 - 3/1 = -2, where ln is not defined
    assert refused(newton("1", function="ln(x) + 3", start="1", steps=2, decimal_places=3))


def test_the_last_step_must_stay_in_the_domain_too():
    # Codex on #957: the value after the last step was returned without being looked at.
    assert refused(newton("-2", function="ln(x) + 3", start="1", steps=1))
    assert refused(newton("-2.0", function="ln(x) + 3", start="1", decimal_places=1))
    # sqrt(x) - 2 from 1: x2 = 1 - (-1)/(1/2) = 3, still in the domain, and accepted
    assert newton("3", function="sqrt(x) - 2", start="1")["ok"]
    # ... and as written: x^2/x + x reads as 2x, so from 1 the step lands on 0, where the
    # function as written is not defined
    assert refused(newton("0", function="x^2/x + x", start="1", steps=1))


@pytest.mark.parametrize("start", ["k", "x/x", "2 + sqrt(-1) - sqrt(-1)", "1/0", None, ["2"]])
def test_a_start_that_is_not_a_number_as_written_is_refused(start):
    assert refused(newton("2.1", function="x^3 - 2x - 5", start=start))


@pytest.mark.parametrize("answer", ["21x/(10x)", "2.1 + sqrt(-1) - sqrt(-1)", "x"])
def test_a_newton_answer_that_is_not_a_number_as_written_is_never_accepted(answer):
    assert not newton(answer, **CUBIC)["ok"]


def test_a_function_too_large_to_follow_is_refused():
    huge = " + ".join(f"x^{k}" for k in range(1, 60))
    assert refused(newton("1", function="x^(x^(x^(x^9)))", start="2"))
    assert refused(newton("1", function="3^(x^50)", start="2", decimal_places=2))
    assert refused(trapezium("1", function="x^999", lower="0", upper="2", strips=4))
    assert refused(trapezium("1", function=huge + " + " + huge + " + " + huge + " + " + huge,
                             lower="0", upper="1", strips=2))


def test_the_start_or_an_earlier_step_is_not_the_answer():
    assert wrong(newton("2", steps=1, **CUBIC))
    assert wrong(newton("2.1000", steps=2, decimal_places=4, **CUBIC))
    assert wrong(newton("2.0946", steps=1, decimal_places=4, **CUBIC))


def test_an_approximation_is_never_rounded_or_compared(monkeypatch):
    # Both methods work in exact values. If an approximation ever reached the comparison it
    # would be refused, not rounded as though its figures were the value's.
    from sympy import Float
    from app import numerical
    monkeypatch.setattr(numerical, "_iterate", lambda check: Float("0.12345", 60))
    for rounding in ({}, {"decimal_places": 4}, {"significant_figures": 3}, {"tolerance": 0.001}):
        result = newton("0.1235", **CUBIC, **rounding)
        assert refused(result) and "not exact" in result["error"], result


def test_both_are_a_level_methods_with_a_value_for_rounding():
    from app import content_check
    for kind in ("trapezium", "newton_raphson"):
        assert kind in content_check.KINDS and kind in content_check.COMPUTED_VALUES


def test_the_variable_cannot_be_e():
    assert refused(newton("1", function="e^x - 2", start="0", variable="e"))
    assert refused(trapezium("1", function="e^2", lower="0", upper="1", strips=1, variable="e"))


# --- accuracy (Codex on #957, second pass) -------------------------------------------------------

def test_a_step_between_fractions_is_exact_however_long_they_are():
    # x - 1 from 32^50: the height 2^250 - 1 was rounded to 60 figures before the subtraction,
    # so the step gave 0 and the wrong answer passed.
    fields = {"function": "x - 1", "start": "32^50", "steps": 1}
    assert newton("1", decimal_places=0, **fields)["ok"]
    assert newton("1", **fields)["ok"]
    assert wrong(newton("0", decimal_places=0, **fields))


def test_a_value_whose_accuracy_cannot_be_established_is_refused():
    # A difference that is zero, but that no number of figures can tell from zero, is not a
    # value: the engine says so instead of rounding whatever is left.
    table = {"ordinates": ["sin(1)^2 + cos(1)^2", "-1"], "width": "2"}
    for answer in ("0.000", "0.001"):
        result = trapezium(answer, decimal_places=3, **table)
        assert refused(result) and "accurately" in result["error"], result


def test_a_large_exact_value_is_rounded_at_any_digit():
    # The rounding is whole number arithmetic, so a fraction is rounded wherever its digits are:
    # 2 x 10^45 to 0 places is itself. (Before the rounding was exact, this was refused.)
    big = {"ordinates": ["10^45", "10^45"], "width": "2"}
    assert trapezium("2" + "0" * 45, decimal_places=0, **big)["ok"]
    assert wrong(trapezium("2" + "0" * 44 + "1", decimal_places=0, **big))
    assert trapezium("2" + "0" * 45, significant_figures=3, **big)["ok"]
    assert trapezium("2000000", ordinates=["10^6", "10^6"], width="2", decimal_places=0)["ok"]


# --- accuracy, third pass (Codex on #957): cancellation beyond both precisions --------------------

def test_a_start_out_of_all_proportion_is_refused():
    # x/32^33 - e/32^33 from 32768^33 (about 10^149): the next point is e, but the height was
    # rounded at both precisions, both runs gave 0 and they agreed.
    fields = {"function": "x/32^33 - e/32^33", "start": "32768^33", "steps": 1}
    for answer in ("0", "3"):
        assert refused(newton(answer, decimal_places=0, **fields))


def test_a_small_gradient_that_is_not_zero_is_followed():
    # The gradient 1/32^13 is about 3e-20: small, but a number, so the method goes on.
    assert newton("5", function="x/32^13 - 5/32^13", start="7")["ok"]


def test_a_trapezium_estimate_that_cancels_is_worked_out_before_it_is_rounded():
    # The same family in the other method: ordinates 10^90 and e - 10^90 add up to e.
    table = {"ordinates": ["10^45*10^45", "e - 10^45*10^45"], "width": "2"}
    assert trapezium("2.718", decimal_places=3, **table)["ok"]
    assert wrong(trapezium("0.000", decimal_places=3, **table))
    assert trapezium("2.718", tolerance=0.001, **table)["ok"]
    assert wrong(trapezium("0", tolerance=0.001, **table))


def test_a_surd_estimate_that_nearly_cancels_is_settled_before_it_is_rounded():
    # sqrt(10^90 + 1) - 10^45 is 5/10^46 to three figures. Rounding is decided on 50 figures,
    # and 90 of them cancel, so the estimate is worked out first, to figures that are right.
    table = {"ordinates": ["sqrt(10^45*10^45 + 1)", "-10^45"], "width": "2"}
    answer = "0." + "0" * 45 + "500"
    assert trapezium(answer, decimal_places=48, **table)["ok"]
    assert wrong(trapezium("0." + "0" * 48, decimal_places=48, **table))
    assert wrong(trapezium("0." + "0" * 45 + "501", decimal_places=48, **table))


# --- an exact value however close to a rounding boundary (the rounding is exact since #965) -------

def test_an_exact_value_just_off_a_rounding_boundary_is_rounded_the_right_way():
    # 1/2 - 10^-80 rounds to 0. The rounding once worked on 50 figures, where it is 0.5, so these
    # were refused; it is exact now, and they are decided.
    table = {"ordinates": ["1/2 - 1/(10^40*10^40)", "1/2 - 1/(10^40*10^40)"], "width": "1"}
    assert trapezium("0", decimal_places=0, **table)["ok"]
    assert wrong(trapezium("1", decimal_places=0, **table))
    assert trapezium("1/2 - 1/(10^40*10^40)", **table)["ok"]           # compared exactly: fine
    # Exactly on the boundary is decided (half rounds up), and so is anything clearly off it.
    assert trapezium("1", decimal_places=0, ordinates=["1/2", "1/2"], width="1")["ok"]
    assert trapezium("0", decimal_places=0, ordinates=["0.49", "0.49"], width="1")["ok"]
    assert trapezium("2.13", decimal_places=2, ordinates=["2.125", "2.125"], width="1")["ok"]
    # The same for Newton-Raphson, whose exact steps can land as close: from 1/2 - 10^-80 the
    # function x - (1/2 - 10^-80) steps to itself.
    near = "x - (1/2 - 1/(10^40*10^40))"
    assert newton("0", function=near, start="3", decimal_places=0)["ok"]
    assert wrong(newton("1", function=near, start="3", decimal_places=0))
    # ... and with significant figures: 1.5 - 10^-80 to 1 figure is 1, and 1.5 + 10^-80 is 2.
    below = ["3/2 - 1/(10^40*10^40)"] * 2
    above = ["3/2 + 1/(10^40*10^40)"] * 2
    assert trapezium("1", significant_figures=1, ordinates=below, width="1")["ok"]
    assert wrong(trapezium("2", significant_figures=1, ordinates=below, width="1"))
    assert trapezium("2", significant_figures=1, ordinates=above, width="1")["ok"]
    assert wrong(trapezium("1", significant_figures=1, ordinates=above, width="1"))


def test_a_surd_estimate_just_off_a_rounding_boundary_is_rounded_the_right_way():
    # Not a fraction, and off the boundary by 10^-80: sqrt(1/4 + 10^-80) is just over 1/2.
    over = {"ordinates": ["sqrt(1/4 + 1/(10^40*10^40))"] * 2, "width": "1"}
    assert trapezium("1", decimal_places=0, **over)["ok"]
    assert wrong(trapezium("0", decimal_places=0, **over))
    under = {"ordinates": ["sqrt(1/4 - 1/(10^40*10^40))"] * 2, "width": "1"}
    assert trapezium("0", decimal_places=0, **under)["ok"]
    assert wrong(trapezium("1", decimal_places=0, **under))


def test_significant_figures_of_a_number_just_under_a_power_of_ten():
    # two significant figures of 0.0999...9 are 0.10, decided at the right digit
    nines = "0.0" + "9" * 25
    assert trapezium("0.10", significant_figures=2, ordinates=[nines, nines], width="1")["ok"]
    assert wrong(trapezium("0.099", significant_figures=2, ordinates=[nines, nines], width="1"))


# --- fifth pass (Codex on #957): agreement is judged at the scale the answer is rounded at --------


# --- steps that are not fractions (lead ruling 2026-12-15: nothing is carried as an approximation) --
#
# A step between fractions is exact arithmetic. Any other step keeps the point as an exact
# expression (cos 1 stays cos 1), and only the one exact rounding ever turns it into figures.
# The expected values here were worked out separately, in mpmath at 60 figures.

NOT_FRACTIONS = [
    ({"function": "cos(x) - x", "start": "1"}, "0.750363867840"),          # 1 - (cos 1 - 1)/(-sin 1 - 1)
    ({"function": "cos(x) - x", "start": "1", "steps": 3}, "0.739085133385"),
    ({"function": "e^x - 3x", "start": "0", "steps": 2}, "0.610059654959"),  # the second step meets e^0.5
    ({"function": "e^x - 3x", "start": "0", "steps": 3}, "0.618996779742"),
    ({"function": "x - e", "start": "3"}, "2.718281828459"),
    ({"function": "ln(x) - 1", "start": "2"}, "2.613705638880"),
    ({"function": "ln(x) - 1", "start": "2", "steps": 2}, "2.716243926356"),
    ({"function": "sqrt(x) - 2", "start": "2"}, "3.656854249492"),
    ({"function": "x^2 - 2", "start": "sqrt(2)"}, "1.414213562373"),         # the start itself
    ({"function": "x^2 - pi", "start": "1"}, "2.070796326795"),
    ({"function": "x^2 - pi", "start": "1", "steps": 2}, "1.793945156392"),
    ({"function": "ln(x) + x - 3", "start": "2", "steps": 3}, "2.207940031569"),
]


def _to_places(value: str, places: int) -> str:
    from decimal import ROUND_HALF_UP, Decimal
    return str(Decimal(value).quantize(Decimal(1).scaleb(-places), rounding=ROUND_HALF_UP))


def _one_out(value: str) -> str:
    from decimal import Decimal
    number = Decimal(value)
    return str(number + Decimal(1).scaleb(number.as_tuple().exponent))


@pytest.mark.parametrize("places", [0, 2, 4, 9])
@pytest.mark.parametrize("fields, value", NOT_FRACTIONS)
def test_a_step_that_is_not_a_fraction_is_followed_exactly_and_rounded_once(fields, value, places):
    right = _to_places(value, places)
    assert newton(right, decimal_places=places, **fields)["ok"], right
    assert wrong(newton(_one_out(right), decimal_places=places, **fields))


@pytest.mark.parametrize("fields, value", NOT_FRACTIONS)
def test_a_value_that_is_not_a_fraction_is_rounded_to_significant_figures_too(fields, value):
    from decimal import Decimal
    right = _to_places(value, 4 - 1 - Decimal(value).adjusted())
    assert newton(right, significant_figures=4, **fields)["ok"], right
    assert wrong(newton(_one_out(right), significant_figures=4, **fields))


@pytest.mark.parametrize("comparison", [{}, {"tolerance": 0.001}, {"tolerance": 0}])
@pytest.mark.parametrize("fields, value", NOT_FRACTIONS)
def test_a_value_that_is_not_a_fraction_is_only_compared_to_a_rounding(fields, value, comparison):
    """A tolerance is judged on a few figures of the difference and an answer with no rounding
    would have to equal the nested expression itself. Neither is a decision the engine can stand
    behind for a value like this, so both are refused, whatever the answer."""
    for answer in (value, "1"):
        result = newton(answer, **fields, **comparison)
        assert refused(result) and "decimal_places or significant_figures" in result["error"], result


def test_the_two_items_that_waited_for_this_are_checked():
    exp = {"function": "e^x - 3x", "start": "0", "steps": 2, "decimal_places": 4}
    assert newton("0.6101", **exp)["ok"] and wrong(newton("0.6100", **exp))
    assert wrong(newton("0.5", **exp))                                  # x_2, one step short
    cos = {"function": "cos(x) - x", "start": "1", "steps": 1, "decimal_places": 4}
    assert newton("0.7504", **cos)["ok"] and wrong(newton("0.7503", **cos))


def test_fractions_and_other_values_mix_in_one_run():
    # x^2 - 2 from 1 stays in fractions (3/2, 17/12); from sqrt(2) the first step is already
    # sqrt(2), and every later one too.
    assert newton("17/12", function="x^2 - 2", start="1", steps=2)["ok"]
    assert newton("1.41421", function="x^2 - 2", start="sqrt(2)", steps=3, decimal_places=5)["ok"]
    # e^x - 3x from 0: 1/2 exactly, then no longer a fraction.
    assert newton("1/2", function="e^x - 3x", start="0")["ok"]
    assert refused(newton("0.61", function="e^x - 3x", start="0", steps=2))


def test_a_value_just_off_a_rounding_boundary_is_rounded_the_right_way_after_such_a_step():
    # x - c steps to c exactly, from anywhere. sqrt(1/4 + 10^-80) is just over a half.
    over = {"function": "x - sqrt(1/4 + 1/(10^40*10^40))", "start": "3", "decimal_places": 0}
    assert newton("1", **over)["ok"] and wrong(newton("0", **over))
    under = {"function": "x - sqrt(1/4 - 1/(10^40*10^40))", "start": "3", "decimal_places": 0}
    assert newton("0", **under)["ok"] and wrong(newton("1", **under))


def test_a_gradient_that_cannot_be_told_from_zero_is_refused():
    # The gradient is sin^2 1 + cos^2 1 - 1: zero, though it does not look it. It is never
    # divided by, and never called a number.
    hidden = {"function": "x*(sin(1)^2 + cos(1)^2 - 1) + 1", "start": "2"}
    for rounding in ({"decimal_places": 3}, {"significant_figures": 3}, {}):
        result = newton("1", **hidden, **rounding)
        assert refused(result) and "zero" in result["error"], result
    # A small gradient that is not zero and not a fraction is followed: e/10^30.
    small = {"function": "(x - 2)*e/10^30", "start": "5", "decimal_places": 0}
    assert newton("2", **small)["ok"]


@pytest.mark.parametrize("function, start", [
    ("ln(x) - (-1 - pi/(10^40*10^40))", "1"),          # steps to -pi/10^80: just outside x > 0
    ("sqrt(x) - (1 - pi/(10^41*10^40))/sqrt(2)", "2"),  # steps to -2 pi/10^81: just outside x >= 0
])
def test_a_step_that_lands_just_outside_the_domain_is_refused(function, start):
    for steps in (1, 2):
        result = newton("0", function=function, start=start, steps=steps, decimal_places=0)
        assert refused(result) and "not defined" in result["error"], result


@pytest.mark.parametrize("function, start", [
    ("ln(x) - (-1 + pi/(10^40*10^40))", "1"),          # steps to pi/10^80: just inside
    ("sqrt(x) - (1 + pi/(10^41*10^40))/sqrt(2)", "2"),  # steps to 2 pi/10^81: just inside
])
def test_a_step_that_lands_just_inside_the_domain_is_followed(function, start):
    assert newton("0", function=function, start=start, decimal_places=0)["ok"]
    assert wrong(newton("1", function=function, start=start, decimal_places=0))


def test_a_point_that_cannot_be_told_from_the_edge_of_the_domain_is_refused():
    # ln(x) + sin^2 1 + cos^2 1 from 1 steps to 1 - sin^2 1 - cos^2 1: zero in disguise, on the
    # edge of x > 0. No number of figures shows which side it is on.
    edge = {"function": "ln(x) + sin(1)^2 + cos(1)^2", "start": "1"}
    for answer in ("0", "1"):
        result = newton(answer, decimal_places=0, **edge)
        assert refused(result), result


def test_a_function_with_a_corner_or_a_jump_is_only_followed_between_fractions():
    # The gradient of |x| is the sign of x, which jumps at 0. Reading a sign off an expression
    # that is close to the jump is not a decision the engine can stand behind, so away from
    # fractions only smooth functions are followed.
    for function in ("|x| - e", "|x - pi| - 1", "x*|x| - e"):
        result = newton("2.718", function=function, start="2", decimal_places=3)
        assert refused(result) and "smooth" in result["error"], result
    assert newton("3", function="|x| - 3", start="1")["ok"]              # fractions: as before


def test_a_function_whose_domain_cannot_be_decided_at_the_point_is_refused():
    # tan x is undefined at infinitely many points. Whether a point is one of them is not decided
    # here, at a fraction or anywhere else, so the check is refused. A limit, not a wrong answer.
    for start in ("1.2", "sqrt(2)"):
        result = newton("1.16556119", function="tan(x) - 2x", start=start, decimal_places=8)
        assert refused(result), result


def test_a_point_that_outgrows_the_size_bound_is_refused():
    # What bounds the work: the point as an expression roughly quadruples at every step
    # (7, 35, 146, 590 operations here), and the bound is 300.
    fields = {"function": "cos(x) - x", "start": "1", "decimal_places": 6}
    assert newton("0.739085", steps=3, **fields)["ok"]
    for steps in (4, 6, 10):
        result = newton("0.739085", steps=steps, **fields)
        assert refused(result) and "too large to follow exactly" in result["error"], result


def test_a_step_that_would_outgrow_the_bound_is_refused_before_it_is_built(monkeypatch):
    """Live marking has 5 seconds. Building a point only to find it too large cost up to 26
    seconds (sqrt(x) - x + 1, five steps), so the size of the next point is estimated first:
    the point goes in once for every x in the function and its gradient."""
    from app import numerical
    built = []
    real = numerical.value_at
    monkeypatch.setattr(numerical, "value_at", lambda *a, **k: built.append(a[2]) or real(*a, **k))
    result = newton("1", function="sqrt(x) - x + 1", start="2", steps=5, decimal_places=6)
    assert refused(result) and "too large to follow exactly" in result["error"], result
    # Three steps are worked out (a height and a gradient each): 9, 46 and 194 operations. The
    # fourth would be about 800, and is refused before either is asked for.
    assert len(built) == 6, len(built)


def test_the_slowest_checks_fit_the_live_marking_budget():
    """A measurement kept as a test: the functions that were slowest when the bound was 1,000
    operations (7.6 seconds followed, 26 refused). Generous, so that a slow machine passes."""
    import time
    slowest = 0.0
    for function in ("sqrt(x) - x + 1", "e^(-x) - x", "x*e^x - cos(x)*ln(x+2) + sqrt(x+1)/(x^2+1)",
                     "sin(x)cos(2x)sin(3x)cos(4x)sin(5x)cos(6x)sin(7x)cos(8x) - x*e^x*ln(x+3)",
                     "x^5 - e^x*sin(x) + ln(x+1)*cos(x) - sqrt(x+2)"):
        for steps in (2, 3, 5):
            began = time.perf_counter()
            newton("1", function=function, start="1.5", steps=steps, decimal_places=6)
            slowest = max(slowest, time.perf_counter() - began)
    assert slowest < 4, slowest


SWEEP = [
    ("x^3 - 2x - 5 + sqrt(2)", "2", lambda m, x: x**3 - 2*x - 5 + m.sqrt(2), lambda m, x: 3*x**2 - 2),
    ("e^x - 3x", "0", lambda m, x: m.exp(x) - 3*x, lambda m, x: m.exp(x) - 3),
    ("e^x - 3x", "2", lambda m, x: m.exp(x) - 3*x, lambda m, x: m.exp(x) - 3),
    ("cos(x) - x", "1", lambda m, x: m.cos(x) - x, lambda m, x: -m.sin(x) - 1),
    ("cos(x) - x", "1/2", lambda m, x: m.cos(x) - x, lambda m, x: -m.sin(x) - 1),
    ("sin(x) - x/2", "2", lambda m, x: m.sin(x) - x/2, lambda m, x: m.cos(x) - m.mpf(1)/2),
    ("ln(x) + x - 3", "2", lambda m, x: m.log(x) + x - 3, lambda m, x: 1/x + 1),
    ("ln(x) - 1", "3", lambda m, x: m.log(x) - 1, lambda m, x: 1/x),
    ("sqrt(x) - x + 1", "2", lambda m, x: m.sqrt(x) - x + 1, lambda m, x: 1/(2*m.sqrt(x)) - 1),
    ("x^2 - pi", "2", lambda m, x: x**2 - m.pi, lambda m, x: 2*x),
    ("x^3 + sin(x) - 1", "1", lambda m, x: x**3 + m.sin(x) - 1, lambda m, x: 3*x**2 + m.cos(x)),
    ("e^(-x) - x", "0.5", lambda m, x: m.exp(-x) - x, lambda m, x: -m.exp(-x) - 1),
    ("x*e^x - 1", "1", lambda m, x: x*m.exp(x) - 1, lambda m, x: (x + 1)*m.exp(x)),
    ("2^x - 5", "2.5", lambda m, x: 2**x - 5, lambda m, x: 2**x*m.log(2)),
]


@pytest.mark.parametrize("steps", [1, 2, 3])
@pytest.mark.parametrize("function, start, f, g", SWEEP)
def test_the_engine_agrees_with_a_separate_high_precision_iteration(function, start, f, g, steps):
    """A failure-finder, not a proof: mpmath follows the same steps at 100 and 300 figures, and
    the engine must accept that value to 8 places and refuse its neighbours."""
    import mpmath
    values = []
    for figures in (100, 300):
        with mpmath.workdps(figures):
            x = mpmath.mpf(start) if "/" not in start else mpmath.mpf(1) / 2
            for _ in range(steps):
                x = x - f(mpmath, x) / g(mpmath, x)
            values.append(mpmath.nstr(x, 40, strip_zeros=False))
    assert values[0][:35] == values[1][:35]
    right = _to_places(values[1], 8)
    fields = {"function": function, "start": start, "steps": steps, "decimal_places": 8}
    assert newton(right, **fields)["ok"], right
    assert wrong(newton(_one_out(right), **fields))
    assert wrong(newton(_to_places(values[1], 7) + "9" if not right.endswith("9") else right[:-1] + "8",
                        **fields))


def test_a_step_between_fractions_is_followed_even_when_the_function_is_not_a_polynomial():
    # e^x - 3x from 0: the height is 1 and the gradient -2, both fractions, so one step is exact.
    assert newton("0.5", function="e^x - 3x", start="0")["ok"]
    assert newton("3", function="sqrt(x) - 2", start="1")["ok"]          # -1 over 1/2


def test_exact_steps_are_compared_exactly_or_to_a_rounding_or_a_tolerance():
    fields = {"function": "x^2 - 2", "start": "1", "steps": 2}           # 3/2, then 17/12
    assert newton("17/12", **fields)["ok"]
    assert newton("1.4167", decimal_places=4, **fields)["ok"]
    assert newton("1.42", significant_figures=3, **fields)["ok"]
    assert newton("1.417", tolerance=0.001, **fields)["ok"]
    assert newton("17/12", tolerance=0, **fields)["ok"]
    assert wrong(newton("1.5", tolerance=0.001, **fields))
    assert wrong(newton("1.4166", decimal_places=4, **fields))


def test_fractions_that_grow_too_long_are_refused():
    # A cubic roughly triples the digits at every step. What bounds the work: 2,000 digits.
    fields = {"function": "x^3 - 2x - 5", "start": "2"}
    assert newton("2.0946", steps=4, decimal_places=4, **fields)["ok"]
    for rounding in ({}, {"decimal_places": 10}):
        result = newton("2.0945514815", steps=10, **fields, **rounding)
        assert refused(result) and "too long" in result["error"], result


# --- Codex on the train for #957: a tolerance is compared against the exact estimate ---------------

def test_a_tolerance_is_compared_against_the_exact_estimate_not_an_approximation():
    # Ordinates e and e, width 1: the estimate is exactly e. Settling it to 120 figures before a
    # tolerance of 0 rejected "e" and accepted the 120-figure decimal.
    table = {"ordinates": ["e", "e"], "width": "1"}
    assert trapezium("e", tolerance=0, **table)["ok"]
    approx = "2.71828182845904523536028747135266249775724709369995957496696762772407663035354759457138217852516642742746639193200305992181741359662904357290033429526059563"
    assert not trapezium(approx[:122], tolerance=0, **table)["ok"]
    assert not trapezium(approx, tolerance=0, **table)["ok"]
    assert trapezium("2.718", tolerance=0.001, **table)["ok"]
    assert wrong(trapezium("2.72", tolerance=0.001, **table))
    assert trapezium("e", **table)["ok"]                                # compared exactly
    assert trapezium("2.718", decimal_places=3, **table)["ok"]           # rounding still settles


@pytest.mark.parametrize("gap", [5, 29, 30, 31, 47, 48, 49, 50, 51, 60, 80, 200])
@pytest.mark.parametrize("rounding, boundary, down, up", [
    ({"decimal_places": 0}, "5/2", "2", "3"),
    ({"decimal_places": 2}, "1005/1000", "1.00", "1.01"),
    ({"significant_figures": 3}, "1235", "1230", "1240"),
    ({"significant_figures": 2}, "995/100000", "0.0099", "0.010"),
])
def test_either_side_of_a_boundary_is_decided_at_every_distance(gap, rounding, boundary, down, up):
    # The old rounding held 50 figures: the gaps here run from well inside that to well past it.
    step = "1/(" + "*".join(["10^40"] * (gap // 40) + [f"10^{gap % 40}"]) + ")"
    for sign, right, other in (("-", down, up), ("+", up, down)):
        table = {"ordinates": [f"{boundary} {sign} {step}"] * 2, "width": "1"}
        assert trapezium(right, **rounding, **table)["ok"], (sign, gap)
        assert wrong(trapezium(other, **rounding, **table)), (sign, gap)
        fields = {"function": f"x - ({boundary} {sign} {step})", "start": "7"}
        assert newton(right, **rounding, **fields)["ok"], (sign, gap)
        assert wrong(newton(other, **rounding, **fields)), (sign, gap)
