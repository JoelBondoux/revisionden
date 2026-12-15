"""The one rounding rule rounds exactly (S6, 2026-12-15; found by Codex on #957).

``content_check._rounded`` read every value to 50 significant figures before rounding it, so a
value that was off a rounding boundary by less than those figures show was rounded as if on it,
and a value with more than 28 figures could not be compared at all. Every method that rounds
uses this one rule, so each is held to it here.
"""
from decimal import Decimal

import pytest
from sympy import Rational, pi, sqrt

from app.content_check import _exact_decimal, _rounded, run_check

TINY = "1/(10^40*10^40)"                 # 10^-80
BELOW_HALF = f"1/2 - {TINY}"             # rounds to 0, not 1


def ok(kind: str, answer: str, **fields) -> bool:
    return run_check({"id": "r", "kind": kind, "answer": answer, **fields})["ok"]


def refused(kind: str, answer: str, **fields) -> bool:
    result = run_check({"id": "r", "kind": kind, "answer": answer, **fields})
    return not result["ok"] and result["error"].startswith("could not check")


# --- the rule itself ----------------------------------------------------------------------------

@pytest.mark.parametrize("value, check, expected", [
    (Rational(1, 2) - Rational(1, 10**80), {"decimal_places": 0}, "0"),
    (Rational(1, 2), {"decimal_places": 0}, "1"),                       # half rounds up
    (Rational(1, 2) + Rational(1, 10**80), {"decimal_places": 0}, "1"),
    (-Rational(1, 2), {"decimal_places": 0}, "-1"),                     # ... away from zero
    (-Rational(1, 2) + Rational(1, 10**80), {"decimal_places": 0}, "0"),
    (Rational(2675, 1000), {"decimal_places": 2}, "2.68"),
    (Rational(2675, 1000) - Rational(1, 10**70), {"decimal_places": 2}, "2.67"),
    (Rational(15, 100) - Rational(1, 10**80), {"significant_figures": 1}, "0.1"),
    (Rational(15, 100), {"significant_figures": 1}, "0.2"),
    (Rational(99999, 100000), {"significant_figures": 2}, "1.0"),       # rounds up a decade
    (Rational("0.0999999999999999999999999"), {"significant_figures": 2}, "0.10"),
    (Rational(0), {"significant_figures": 3}, "0"),
    (Rational(10**55) + Rational(4, 10), {"decimal_places": 0}, "1" + "0" * 55),
    (Rational(10**55) + Rational(1, 2), {"decimal_places": 0}, "1" + "0" * 54 + "1"),
    (Rational("12345678901234567890123456789.5"), {"decimal_places": 0}, "12345678901234567890123456790"),
    (Rational(123456, 1), {"significant_figures": 2}, "120000"),
])
def test_a_fraction_is_rounded_exactly(value, check, expected):
    assert _rounded(value, check) == Decimal(expected)


@pytest.mark.parametrize("value, check, expected", [
    (sqrt(2), {"decimal_places": 3}, "1.414"),
    (pi, {"significant_figures": 5}, "3.1416"),
    (Rational(1, 2) - sqrt(2) / 10**70, {"decimal_places": 0}, "0"),    # 70 figures below a half
    (Rational(1, 2) + sqrt(2) / 10**70, {"decimal_places": 0}, "1"),
    (10**60 * pi, {"decimal_places": 0}, "3141592653589793238462643383279502884197169399375105820974945"),
    (sqrt(2) / 10**30, {"significant_figures": 3}, "0.00000000000000000000000000000141"),
])
def test_a_value_that_is_not_a_fraction_is_worked_out_far_enough_to_decide(value, check, expected):
    assert _rounded(value, check) == Decimal(expected)


def test_a_value_exactly_on_a_boundary_without_looking_it_is_settled_not_guessed():
    # 1/2 + (sin^2 1 + cos^2 1 - 1) is exactly 1/2. No number of figures shows which side of the
    # boundary it is on, so the figures are not trusted: it is simplified, and rounds up.
    from sympy import cos, log, sin
    on_a_half = Rational(1, 2) + (sin(1) ** 2 + cos(1) ** 2 - 1)
    assert _rounded(on_a_half, {"decimal_places": 0}) == Decimal("1")
    assert _rounded(-on_a_half, {"decimal_places": 0}) == Decimal("-1")
    assert _rounded(log(8) / log(4), {"decimal_places": 0}) == Decimal("2")      # exactly 3/2


def test_a_value_that_is_zero_without_looking_it_is_an_error_not_a_guess():
    from sympy import cos, sin
    with pytest.raises(ValueError, match="accurately"):
        _rounded(sin(1) ** 2 + cos(1) ** 2 - 1, {"significant_figures": 3})


def test_only_a_real_number_is_rounded():
    from sympy import I
    with pytest.raises(ValueError, match="real"):
        _rounded(sqrt(2) + I, {"decimal_places": 1})


def test_a_long_answer_is_read_exactly():
    long = "12345678901234567890123456789012345678.25"
    assert _exact_decimal(Rational(long)) == Decimal(long)
    assert _exact_decimal(Rational(long)) != Decimal("12345678901234567890123456789012345678.26")
    assert _exact_decimal(Rational(1, 8)) == Decimal("0.125")


# --- every method that rounds ---------------------------------------------------------------------

def test_value():
    assert ok("value", "0", expression=BELOW_HALF, decimal_places=0)
    assert not ok("value", "1", expression=BELOW_HALF, decimal_places=0)
    assert ok("value", "0.1", expression=f"0.15 - {TINY}", significant_figures=1)
    assert not ok("value", "0.2", expression=f"0.15 - {TINY}", significant_figures=1)
    assert ok("value", "0", expression=f"1/2 - sqrt(2)*{TINY}", decimal_places=0)
    assert not ok("value", "1", expression=f"1/2 - sqrt(2)*{TINY}", decimal_places=0)
    # more than 28 figures: the default decimal context could not hold them
    assert ok("value", "12345678901234567890123456790", expression="12345678901234567890123456789.5",
              decimal_places=0)
    assert not ok("value", "12345678901234567890123456789", expression="12345678901234567890123456789.5",
                  decimal_places=0)


def test_an_a_level_method():
    fields = {"function": f"({BELOW_HALF})*x", "at": "1"}
    assert ok("derivative", "0", decimal_places=0, **fields)
    assert not ok("derivative", "1", decimal_places=0, **fields)


def test_complex_value():
    assert ok("complex_value", "0", expression=BELOW_HALF, decimal_places=0)
    assert not ok("complex_value", "1", expression=BELOW_HALF, decimal_places=0)


def test_matrix_value():
    expression = f"det([[{BELOW_HALF}, 0], [0, 1]])"
    assert ok("matrix_value", "0", expression=expression, decimal_places=0)
    assert not ok("matrix_value", "1", expression=expression, decimal_places=0)


def test_roots_value():
    # x^2 - (1/2 - 10^-80) x has roots 0 and 1/2 - 10^-80: their sum is just below a half.
    expression = f"roots(x^2 - ({BELOW_HALF})x, x, alpha + beta)"
    assert ok("roots_value", "0", expression=expression, decimal_places=0)
    assert not ok("roots_value", "1", expression=expression, decimal_places=0)


def test_trig_solve():
    # sin x = 1/2 in degrees: 30 and 150, exact, still rounded as before.
    fields = {"equation": "sin(x) = 1/2", "interval": ["0", "360"], "unit": "degrees", "decimal_places": 1}
    assert run_check({"id": "t", "kind": "trig_solve", "solutions": ["30.0", "150.0"], **fields})["ok"]
    assert not run_check({"id": "t", "kind": "trig_solve", "solutions": ["30.1", "150.0"], **fields})["ok"]


def test_what_passed_before_still_passes():
    assert ok("value", "2.68", expression="2.675", decimal_places=2)
    assert ok("value", "26.8", expression="2.675*10", significant_figures=3)
    assert ok("value", "1.414", expression="sqrt(2)", decimal_places=3)
    assert not ok("value", "1.41", expression="sqrt(2)", decimal_places=3)
    assert ok("value", "0.005", expression="0.0045", significant_figures=1)


# --- Codex on #965: an answer is read to every digit, however many ---------------------------------

B = "1" + "0" * 41                       # the reader takes numbers of up to this length


def test_an_answer_longer_than_any_fixed_precision_is_still_read_exactly():
    # B^50 has 2,051 digits. Reading the answer to 2,000 figures dropped the 1 added at the end,
    # so the wrong answer B^50 + 1 was approved.
    assert ok("value", f"{B}^50", expression=f"{B}^50", decimal_places=0)
    assert not ok("value", f"{B}^50 + 1", expression=f"{B}^50", decimal_places=0)
    assert not ok("value", f"{B}^50", expression=f"{B}^50 + 1", decimal_places=0)
    huge = Rational(10) ** 3000 + Rational(1, 8)
    assert _exact_decimal(huge) == Decimal("1" + "0" * 3000 + ".125")
    assert _exact_decimal(huge) != _exact_decimal(huge + Rational(1, 1000))
    # (Arithmetic on a Decimal rounds to the context, so the negative is written out.)
    assert _exact_decimal(-huge) == Decimal("-1" + "0" * 3000 + ".125")
    assert _exact_decimal(Rational(0)) == Decimal(0)


def test_an_answer_that_is_not_a_terminating_decimal_is_never_a_rounded_value():
    # 1/3 has no last digit, so it is not what any rounding gives. It is wrong, not an error,
    # and no approximation of it is compared.
    assert _exact_decimal(Rational(1, 3)).is_nan()
    assert not ok("value", "1/3", expression="1/3", decimal_places=2)
    assert ok("value", "0.33", expression="1/3", decimal_places=2)
    assert not ok("value", "1/3", expression="1/3", decimal_places=40)
    result = run_check({"id": "t", "kind": "trig_solve", "equation": "sin(x) = 1/2",
                        "interval": ["0", "360"], "unit": "degrees", "decimal_places": 1,
                        "solutions": ["30.0", "450/3 + 1/3 - 1/3"]})
    assert result["ok"]                                   # 150 exactly, however it is written
    result = run_check({"id": "t", "kind": "trig_solve", "equation": "sin(x) = 1/2",
                        "interval": ["0", "360"], "unit": "degrees", "decimal_places": 1,
                        "solutions": ["30.0", "451/3"]})
    assert not result["ok"] and not result["error"].startswith("could not check")


def test_a_number_too_long_to_write_out_is_an_error_never_an_approval():
    # Python will not turn a whole number of more than 4,300 digits into text. Such a value or
    # answer cannot be rounded or read digit by digit here, so the check is refused, both ways.
    longer = f"{B}^50 * {B}^50 * {B}^50"                   # 6,151 digits
    assert refused("value", f"{longer} + 1", expression=longer, decimal_places=0)
    assert refused("value", longer, expression=longer, decimal_places=0)


# --- the fallback is bounded (S6, the Newton-Raphson exact path) -----------------------------------

def _half_in_disguise(terms: int):
    """3/2 written so that no figures show it: log 8 / log 4, plus pairs that cancel."""
    from sympy import Rational, log
    value = log(8) / log(4)
    for k in range(2, 2 + terms):
        value += log(k) / log(k * k) - Rational(1, 2)
    return value


def test_a_small_value_on_a_boundary_in_disguise_is_still_simplified():
    from app import content_check
    assert str(content_check._rounded(_half_in_disguise(0), {"decimal_places": 0})) == "2"
    assert str(content_check._rounded(_half_in_disguise(3), {"decimal_places": 0})) == "2"


def test_a_large_value_that_figures_do_not_decide_is_refused_without_simplifying(monkeypatch):
    """What bounds the work: simplifying is only tried on a small expression. On a large one it
    can take minutes (36 seconds measured at 146 operations), so the value is refused."""
    from sympy import count_ops
    from app import content_check
    value = _half_in_disguise(60)
    assert count_ops(value) > content_check.MAX_SIMPLIFIED

    def never(*args, **kwargs):
        raise AssertionError("simplify was called on a large expression")

    monkeypatch.setattr(content_check, "simplify", never)
    with pytest.raises(ValueError, match="too close to a rounding boundary"):
        content_check._rounded(value, {"decimal_places": 0})
