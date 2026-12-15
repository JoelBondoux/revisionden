"""Second order differential equations with constant coefficients, and a coupled pair of first
order equations (workstream S6; asked for by the Further Maths items of #868).

``second_order_equation``: a y'' + b y' + c y = rhs. ``coupled_equations``: x' = a x + b y + f,
y' = c x + d y + g, with the answer for one of the two.
"""
import pytest

from app.content_check import run_check


def refused(result: dict) -> bool:
    return not result["ok"] and result["error"].startswith("could not check")


def wrong(result: dict) -> bool:
    return not result["ok"] and not result["error"].startswith("could not check")


def second(answer: str, **fields) -> dict:
    return run_check({"id": "s", "kind": "second_order_equation", "answer": answer, **fields})


TWO_ROOTS = {"coefficients": ["1", "-3", "2"]}                    # y'' - 3y' + 2y = 0
REPEATED = {"coefficients": ["1", "-4", "4"]}                     # y'' - 4y' + 4y = 0
COMPLEX = {"coefficients": ["1", "2", "5"]}                       # y'' + 2y' + 5y = 0
SHM = {"coefficients": ["1", "0", "4"], "variable": "t", "dependent": "x"}
FORCED = {"coefficients": ["1", "-3", "2"], "rhs": "4x"}          # particular integral 2x + 3
AT_ZERO = [{"at": "0", "value": "1"}, {"at": "0", "gradient": "0"}]


# --- the general solution -----------------------------------------------------------------------

@pytest.mark.parametrize("fields, answer", [
    (TWO_ROOTS, "A e^x + B e^(2x)"),
    (TWO_ROOTS, "y = A e^x + B e^(2x)"),
    (TWO_ROOTS, "(A + B) e^x + (A - B) e^(2x)"),          # another pair of constants, as general
    (TWO_ROOTS, "e^x (P + Q e^x)"),
    (REPEATED, "(A + B x) e^(2x)"),
    (COMPLEX, "e^(-x) (A cos(2x) + B sin(2x))"),
    (SHM, "A cos(2t) + B sin(2t)"),
    (SHM, "R sin(2t + k)"),                                # amplitude and phase
    (SHM, "R cos(2t - k)"),
    (FORCED, "A e^x + B e^(2x) + 2x + 3"),
    ({"coefficients": ["1", "0", "-1"], "rhs": "e^(2x)"}, "A e^x + B e^(-x) + e^(2x)/3"),
    ({"coefficients": ["1", "0", "1"], "rhs": "sin(2x)"}, "A cos(x) + B sin(x) - sin(2x)/3"),
    ({"coefficients": ["2", "0", "8"]}, "A cos(2x) + B sin(2x)"),
    ({"coefficients": ["1", "1", "0"]}, "A + B e^(-x)"),
])
def test_a_general_solution_satisfies_the_equation_with_two_constants_that_reach_every_solution(
        fields, answer):
    subject = {"subject": answer[0]} if " = " in answer else {}
    assert second(answer, **fields, **subject) == {"id": "s", "ok": True}


@pytest.mark.parametrize("fields, answer", [
    (TWO_ROOTS, "A e^x + B e^(3x)"),                       # does not satisfy the equation
    (TWO_ROOTS, "A e^x"),                                  # one constant
    (TWO_ROOTS, "e^x + e^(2x)"),                           # none
    (TWO_ROOTS, "A e^x + B e^x"),                          # two letters, one constant
    (TWO_ROOTS, "(A + B) e^x + (A + B) e^(2x)"),
    (TWO_ROOTS, "A e^x + B e^(2x) + C e^x"),               # three letters
    (REPEATED, "A e^(2x) + B e^(2x)"),
    (FORCED, "A e^x + B e^(2x)"),                          # the complementary function alone
    (FORCED, "A e^x + B e^(2x) + 2x"),
    (SHM, "A cos(2t)"),
    (SHM, "R sin(2t)"),
])
def test_what_is_not_the_general_solution_is_wrong(fields, answer):
    assert wrong(second(answer, **fields))


@pytest.mark.parametrize("fields, answer", [
    (TWO_ROOTS, "A^2 e^x + B e^(2x)"),                     # A^2 is never negative
    (TWO_ROOTS, "e^A e^x + B e^(2x)"),
    (TWO_ROOTS, "A^3 e^x + B e^(2x)"),                     # reaches everything, but not decided
    (SHM, "R^2 sin(2t + k)"),
])
def test_constants_that_are_not_plain_multipliers_are_never_passed(fields, answer):
    assert not second(answer, **fields)["ok"]


# --- a particular solution ----------------------------------------------------------------------

def test_a_particular_solution_satisfies_the_equation_and_both_conditions():
    assert second("2e^x - e^(2x)", **TWO_ROOTS, conditions=AT_ZERO)["ok"]
    assert wrong(second("e^x", **TWO_ROOTS, conditions=AT_ZERO))                # gradient 1 at 0
    assert wrong(second("2e^x - e^(2x) + 1", **TWO_ROOTS, conditions=AT_ZERO))  # not a solution
    assert wrong(second("A e^x + (1 - A) e^(2x)", **TWO_ROOTS, conditions=AT_ZERO))  # a letter left
    assert second("3cos(2t) + sin(2t)", **SHM,
                  conditions=[{"at": "0", "value": "3"}, {"at": "0", "gradient": "2"}])["ok"]


def test_conditions_at_two_points_are_checked_when_they_fix_one_solution():
    ends = [{"at": "0", "value": "0"}, {"at": "pi/4", "value": "1"}]
    assert second("sin(2t)", **SHM, conditions=ends)["ok"]
    assert wrong(second("cos(2t)", **SHM, conditions=ends))


@pytest.mark.parametrize("conditions", [
    [{"at": "0", "value": "0"}, {"at": "pi/2", "value": "0"}],       # sin(2t) times anything fits
    [{"at": "0", "value": "0"}, {"at": "0", "value": "0"}],          # the same condition twice
    [{"at": "0", "value": "0"}],                                      # one condition
    [{"at": "0", "value": "0"}, {"at": "1", "value": "0"}, {"at": "2", "value": "0"}],
    [{"at": "0"}, {"at": "0", "gradient": "1"}],
    [{"at": "0", "value": "1", "gradient": "1"}, {"at": "1", "value": "0"}],
    [{"at": "k", "value": "1"}, {"at": "0", "gradient": "1"}],
    "y(0) = 1",
])
def test_conditions_that_do_not_fix_exactly_one_solution_are_refused(conditions):
    assert refused(second("sin(2t)", **SHM, conditions=conditions))


# --- what is refused ----------------------------------------------------------------------------

@pytest.mark.parametrize("fields", [
    {"coefficients": ["0", "1", "2"]},                     # not second order
    {"coefficients": ["1", "2"]},
    {"coefficients": ["1", "k", "2"]},                     # a letter: not decided for every value
    {"coefficients": ["1", "sqrt(-1)", "2"]},
    {"coefficients": ["1", "1/0", "2"]},
    {"coefficients": ["1", "0", "1"], "rhs": "1/x"},       # not defined everywhere: not decided
    {"coefficients": ["1", "0", "1"], "rhs": "k x"},
    {"coefficients": ["1", "0", "1"], "rhs": "y"},
    {"coefficients": ["1", "0", "1"], "rhs": "0/0"},
    {"coefficients": ["1", "0", "1"], "dependent": "x"},   # the same letter twice
    {},
])
def test_a_badly_stated_equation_is_refused(fields):
    assert refused(second("A cos(x) + B sin(x)", **fields))


@pytest.mark.parametrize("answer", [
    "A e^x + B e^(2x) + 0/0",
    "A e^x + B e^(2x) + sqrt(-1) - sqrt(-1)",
    "A e^x + B e^(2x) + y - y",                            # y in terms of itself
])
def test_an_answer_that_is_not_a_real_function_of_the_variable_is_refused(answer):
    assert refused(second(answer, **TWO_ROOTS))


@pytest.mark.parametrize("answer", [
    "A e^x + B e^(2x) + x/x - 1",                          # says nothing at 0
    "A e^x + B e^(2x) + ln(x) - ln(x)",
    "A e^x/A + B e^(2x)",                                  # a constant divided by itself
])
def test_an_answer_not_defined_everywhere_as_written_is_never_passed(answer):
    assert not second(answer, **TWO_ROOTS)["ok"]


def test_an_answer_too_large_to_put_into_the_equation_is_refused_before_any_work():
    assert refused(second("A e^x + B e^(2x) + ((x + 1)^30)^30 - ((x + 1)^30)^30", **TWO_ROOTS))
    assert refused(second("A e^x + B e^(2x) + (x^26)^2 - x^52", **TWO_ROOTS))


# --- a coupled pair -----------------------------------------------------------------------------

def coupled(answer: str, **fields) -> dict:
    return run_check({"id": "c", "kind": "coupled_equations", "answer": answer, **fields})


# x' = x + 2y, y' = 3x + 2y: x = A e^(4t) + B e^(-t), y = (3A/2) e^(4t) - B e^(-t)
PAIR = {"matrix": [["1", "2"], ["3", "2"]]}
START = {"initial": {"at": "0", "values": ["2", "1"]}}             # A = 6/5, B = 4/5


def test_the_general_solution_for_one_of_a_coupled_pair():
    assert coupled("A e^(4t) + B e^(-t)", **PAIR, find="x")["ok"]
    assert coupled("3A e^(4t)/2 - B e^(-t)", **PAIR, find="y")["ok"]
    assert coupled("P e^(4t) + Q e^(-t)", **PAIR, find="y")["ok"]
    assert wrong(coupled("A e^(4t) + B e^(t)", **PAIR, find="x"))
    assert wrong(coupled("A e^(4t)", **PAIR, find="x"))


def test_a_particular_solution_for_one_of_a_coupled_pair():
    assert coupled("6e^(4t)/5 + 4e^(-t)/5", **PAIR, **START, find="x")["ok"]
    assert coupled("9e^(4t)/5 - 4e^(-t)/5", **PAIR, **START, find="y")["ok"]
    # x(0) = 2 is right, but y(0) would be 2, not 1
    assert wrong(coupled("e^(4t) + e^(-t)", **PAIR, **START, find="x"))
    assert wrong(coupled("6e^(4t)/5 + 4e^(-t)/5 + 1", **PAIR, **START, find="x"))


def test_a_coupled_pair_with_forcing_and_other_letters():
    # p' = -q + t, q' = p: p'' + p = 1, so p = A cos(t) + B sin(t) + 1, q = A sin(t) - B cos(t) + t
    forced = {"matrix": [["0", "-1"], ["1", "0"]], "forcing": ["t", "0"], "dependents": ["p", "q"]}
    assert coupled("A cos(t) + B sin(t) + 1", **forced, find="p")["ok"]
    assert coupled("A sin(t) - B cos(t) + t", **forced, find="q")["ok"]
    assert wrong(coupled("A cos(t) + B sin(t)", **forced, find="p"))
    assert coupled("1 - cos(t)", **forced, find="p", initial={"at": "0", "values": ["0", "0"]})["ok"]
    assert coupled("t - sin(t)", **forced, find="q", initial={"at": "0", "values": ["0", "0"]})["ok"]


@pytest.mark.parametrize("fields", [
    {"matrix": [["1", "0"], ["3", "2"]], "find": "x"},      # x' = x alone: not a coupled answer
    {"matrix": [["1", "2"], ["0", "2"]], "find": "y"},
    {"matrix": [["1", "2"], ["3", "2"]], "find": "z"},
    {"matrix": [["1", "2"], ["3", "2"]]},
    {"matrix": [["1", "2"], ["3"]], "find": "x"},
    {"matrix": [["1", "k"], ["3", "2"]], "find": "x"},
    {"matrix": [["1", "2"], ["3", "2"]], "find": "x", "forcing": ["1/t", "0"]},
    {"matrix": [["1", "2"], ["3", "2"]], "find": "x", "forcing": ["x", "0"]},
    {"matrix": [["1", "2"], ["3", "2"]], "find": "x", "dependents": ["x", "x"]},
    {"matrix": [["1", "2"], ["3", "2"]], "find": "x", "dependents": ["x", "t"]},
    {"matrix": [["1", "2"], ["3", "2"]], "find": "x", "initial": {"at": "0", "values": ["1"]}},
    {"matrix": [["1", "2"], ["3", "2"]], "find": "x", "initial": {"at": "k", "values": ["1", "2"]}},
])
def test_a_badly_stated_coupled_pair_is_refused(fields):
    assert refused(coupled("A e^(4t) + B e^(-t)", **fields))


def test_a_function_of_a_constant_that_is_defined_for_every_value_is_allowed():
    # the amplitude and phase form, multiplied out
    assert second("R sin(2t) cos(k) + R cos(2t) sin(k)", **SHM)["ok"]
    assert wrong(second("R sin(k) sin(2t + k)", **SHM))                 # cannot give cos(2t)
    assert wrong(second("R cos(k) sin(2t) + R sin(k) sin(2t)", **SHM))
    assert not second("A cos(2t) + sqrt(B) sin(2t)", **SHM)["ok"]       # sqrt(B) needs B >= 0
    assert not second("A cos(2t) + ln(B) sin(2t)", **SHM)["ok"]


# --- a number in the statement is a number as written ---------------------------------------------

@pytest.mark.parametrize("fields", [
    {"coefficients": ["x/x", "-3", "2"]},                               # not 1 where x is 0
    {"coefficients": ["1", "-3 + k - k", "2"]},
    {"coefficients": ["1", "-3", "2 + sqrt(-1) - sqrt(-1)"]},
    {"coefficients": ["1", "-3", "2"], "conditions": [{"at": "x/x - 1", "value": "1"},
                                                      {"at": "0", "gradient": "0"}]},
    {"coefficients": ["1", "-3", "2"], "conditions": [{"at": "0", "value": "k/k"},
                                                      {"at": "0", "gradient": "0"}]},
])
def test_a_coefficient_or_condition_that_is_not_a_number_as_written_is_refused(fields):
    answer = "2e^x - e^(2x)" if "conditions" in fields else "A e^x + B e^(2x)"
    assert refused(second(answer, **fields))


@pytest.mark.parametrize("fields", [
    {"matrix": [["t/t", "2"], ["3", "2"]], "find": "x"},
    {"matrix": [["1", "2"], ["3", "2 + sqrt(-1) - sqrt(-1)"]], "find": "x"},
    {"matrix": [["1", "2"], ["3", "2"]], "find": "x", "initial": {"at": "k - k", "values": ["2", "1"]}},
    {"matrix": [["1", "2"], ["3", "2"]], "find": "x", "initial": {"at": "0", "values": ["2x/x", "1"]}},
])
def test_a_matrix_entry_or_starting_value_that_is_not_a_number_as_written_is_refused(fields):
    assert refused(coupled("A e^(4t) + B e^(-t)", **fields))
