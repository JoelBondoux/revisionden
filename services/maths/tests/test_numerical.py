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


def test_a_function_with_cos_or_e_is_followed_numerically():
    fields = {"function": "cos(x) - x", "start": "1"}
    assert newton("0.7504", steps=1, decimal_places=4, **fields)["ok"]
    assert newton("0.7391", steps=2, decimal_places=4, **fields)["ok"]
    assert wrong(newton("0.7390", steps=2, decimal_places=4, **fields))


def test_e_to_the_x_from_zero():
    # f = e^x - 3x, f' = e^x - 3. x1 = 0 - 1/(-2) = 0.5; x2 = 0.5 - (e^0.5 - 1.5)/(e^0.5 - 3)
    fields = {"function": "e^x - 3x", "start": "0"}
    assert newton("0.5", steps=1, **fields)["ok"]
    assert newton("0.6101", steps=2, decimal_places=4, **fields)["ok"]      # 0.61005965...
    assert wrong(newton("0.6100", steps=2, decimal_places=4, **fields))


def test_a_value_that_is_not_a_fraction_needs_rounding_to_be_compared():
    assert refused(newton("0.7504", steps=1, function="cos(x) - x", start="1"))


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


def test_exact_fractions_that_grow_too_long_are_followed_numerically():
    # Ten exact steps of a cubic would triple the digits each time; the value is still right.
    fields = {"function": "x^3 - 2x - 5", "start": "2", "steps": 10}
    assert newton("2.0945514815", decimal_places=10, **fields)["ok"]
    assert refused(newton("2.0945514815", **fields))                # no longer a fraction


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


def test_a_numerical_value_on_a_rounding_boundary_is_not_decided():
    from sympy import Float
    from app import numerical
    with pytest.raises(ValueError, match="rounding boundary"):
        numerical._comparable(Float("0.12345", 60), {"decimal_places": 4})
    with pytest.raises(ValueError, match="rounding boundary"):
        numerical._comparable(Float("123.5", 60), {"significant_figures": 3})
    assert numerical._comparable(Float("0.12346", 60), {"decimal_places": 4}) == Float("0.12346", 60)


def test_a_tolerance_compares_a_numerical_value_too():
    fields = {"function": "cos(x) - x", "start": "1", "steps": 2}
    assert newton("0.739", tolerance=0.001, **fields)["ok"]
    assert wrong(newton("0.75", tolerance=0.001, **fields))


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


def test_a_subtraction_that_cancels_70_figures_is_still_right():
    # x - e from 10^70 (written 100^35): the step is 10^70 - (10^70 - e). Rounded to 60 figures
    # first it was 0; written out exactly and then worked out, it is e.
    fields = {"function": "x - e", "start": "100^35", "steps": 1}
    assert newton("3", decimal_places=0, **fields)["ok"]
    assert wrong(newton("0", decimal_places=0, **fields))
    assert refused(newton("3", **fields))                      # not a fraction: needs rounding


def test_a_value_whose_accuracy_cannot_be_established_is_refused():
    # A difference that is zero, but that no number of figures can tell from zero, is not a
    # value: the engine says so instead of returning whatever is left.
    from sympy import cos, sin
    from app import numerical
    with pytest.raises(ValueError, match="accurately"):
        numerical._to(sin(1) ** 2 + cos(1) ** 2 - 1, 30)


def test_a_value_too_large_for_the_rounding_asked_for_is_refused():
    # Rounding is decided on 50 significant figures: a value with more than that before the
    # rounded digit is not compared.
    assert refused(trapezium("2000000000000000000000000000000000000000000000",
                             ordinates=["10^45", "10^45"], width="2", decimal_places=0))
    assert refused(newton("1", function="cos(x) + x - 10^12", start="10^12", decimal_places=5))
    assert trapezium("2000000", ordinates=["10^6", "10^6"], width="2", decimal_places=0)["ok"]


# --- accuracy, third pass (Codex on #957): cancellation beyond both precisions --------------------

def test_a_start_out_of_all_proportion_is_refused():
    # x/32^33 - e/32^33 from 32768^33 (about 10^149): the next point is e, but the height was
    # rounded at both precisions, both runs gave 0 and they agreed.
    fields = {"function": "x/32^33 - e/32^33", "start": "32768^33", "steps": 1}
    for answer in ("0", "3"):
        assert refused(newton(answer, decimal_places=0, **fields))


def test_the_subtraction_is_worked_out_exactly_before_anything_is_rounded():
    # The same shape inside the bounds: from 32^19 (about 10^28) the next point is e.
    fields = {"function": "x/32^13 - e/32^13", "start": "32^19", "steps": 1}
    assert newton("3", decimal_places=0, **fields)["ok"]
    assert newton("2.718281828", decimal_places=9, **fields)["ok"]
    assert wrong(newton("0", decimal_places=0, **fields))


def test_a_cancellation_of_130_figures_still_gives_the_right_value():
    # From 10^90 the next point is e/10^40: 130 figures cancel, more than either precision holds.
    from sympy import E, N
    from app import numerical
    check = {"function": "x/32^13 - e/(10^40*32^13)", "start": "10^45*10^45", "steps": 1}
    value, exact = numerical._followed(check)
    assert not exact
    assert abs(N(value * 10**40 - E, 50)) < 10**-30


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


def test_the_rounding_keys_are_the_ones_content_checking_uses():
    from app import content_check, numerical
    assert numerical.ROUNDING == content_check.ROUNDING


# --- fourth pass (Codex on #957): an exact value closer to a boundary than the rounding sees ------

def test_an_exact_value_too_close_to_a_rounding_boundary_is_not_decided():
    # 1/2 - 10^-80 rounds to 0, but the shared rounding works on 50 figures, where it is 0.5 and
    # rounds to 1. Until that rounding is exact, a value it cannot tell from a boundary is refused.
    table = {"ordinates": ["1/2 - 1/(10^40*10^40)", "1/2 - 1/(10^40*10^40)"], "width": "1"}
    for answer in ("0", "1"):
        result = trapezium(answer, decimal_places=0, **table)
        assert refused(result) and "rounding boundary" in result["error"], result
    assert trapezium("1/2 - 1/(10^40*10^40)", **table)["ok"]           # compared exactly: fine
    # Exactly on the boundary is decided (half rounds up), and so is anything clearly off it.
    assert trapezium("1", decimal_places=0, ordinates=["1/2", "1/2"], width="1")["ok"]
    assert trapezium("0", decimal_places=0, ordinates=["0.49", "0.49"], width="1")["ok"]
    assert trapezium("2.13", decimal_places=2, ordinates=["2.125", "2.125"], width="1")["ok"]
    # The same for Newton-Raphson, whose exact steps can land as close: from 1/2 - 10^-80 the
    # function x - (1/2 - 10^-80) steps to itself.
    near = "x - (1/2 - 1/(10^40*10^40))"
    assert refused(newton("0", function=near, start="3", decimal_places=0))
    assert refused(newton("1", function=near, start="3", decimal_places=0))
    # ... and with significant figures: 1.5 - 10^-80 to 1 figure.
    assert refused(trapezium("2", significant_figures=1,
                             ordinates=["3/2 - 1/(10^40*10^40)", "3/2 - 1/(10^40*10^40)"], width="1"))


def test_the_first_figure_of_a_number_is_found_exactly():
    from sympy import Rational
    from app import numerical
    for text, power in [("123.4", 2), ("100", 2), ("99.999", 1), ("1", 0), ("0.05", -2),
                        ("0.1", -1), ("0.0999999999999999999999999", -2), ("999999999999999999999999.9", 23)]:
        assert numerical._magnitude(Rational(text)) == power, text
        assert numerical._magnitude(-Rational(text)) == power, text
    # ... so two significant figures of 0.0999...9 are 0.10, decided at the right digit
    nines = "0.0" + "9" * 25
    assert trapezium("0.10", significant_figures=2, ordinates=[nines, nines], width="1")["ok"]


# --- fifth pass (Codex on #957): agreement is judged at the scale the answer is rounded at --------

def test_two_values_that_share_no_figures_do_not_agree_for_significant_figures():
    # x^2 - e x + e^2 from 0: the steps are e and then exactly 0. Carrying e to 60 and to 120
    # figures leaves about 5e-60 and -4e-120: close in absolute terms, with no figure in common.
    fields = {"function": "x^2 - e*x + e^2", "start": "0", "steps": 2}
    for answer in ("-3.63/(10^40*10^40*10^40)", "4.74/(10^30*10^30)", "0"):
        result = newton(answer, significant_figures=3, **fields)
        assert refused(result) and "accurately" in result["error"], result
    # To decimal places the same value is decided: it is 0 to any number of places asked for.
    assert newton("0.000", decimal_places=3, **fields)["ok"]
    assert wrong(newton("0.001", decimal_places=3, **fields))
    assert newton("0", tolerance=0.001, **fields)["ok"]


def test_a_small_value_that_is_really_there_is_still_compared_to_significant_figures():
    # From 10^90 the next point is e/10^40 (the 130-figure cancellation above): small, and right.
    fields = {"function": "x/32^13 - e/(10^40*32^13)", "start": "10^45*10^45", "steps": 1}
    assert newton("2.72/10^40", significant_figures=3, **fields)["ok"]
    assert wrong(newton("2.71/10^40", significant_figures=3, **fields))


def test_a_tolerance_finer_than_the_value_is_known_is_refused():
    # A value followed numerically is known to about 48 figures. A tolerance of 0, or one finer
    # than that, would compare it as if it were exact.
    fields = {"function": "cos(x) - x", "start": "1", "steps": 2}
    assert newton("0.7391", tolerance=0.0001, **fields)["ok"]
    for tolerance in (0, 1e-60):
        result = newton("0.739112890911361670360585290904890863523943520507", tolerance=tolerance,
                        **fields)
        assert refused(result) and "tolerance" in result["error"], result
    # An exact value has no such limit.
    assert newton("17/12", tolerance=0, function="x^2 - 2", start="1", steps=2)["ok"]
