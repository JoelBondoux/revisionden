"""The inverse check: the answer must lie on the branch the domain point picks out.

A branch is the stretch of the function's domain around the domain point on which the function is
one to one: it ends at turning points (which belong to it) and at breaks in the function.
"""
import pytest
from sympy import Interval, S, Symbol, pi, solveset, sympify

from app.calculus import letter
from app.functions import inverse

x = letter("x")      # the engine's own real variable


def passes(check: dict) -> bool:
    return inverse(check) is None


def test_a_single_candidate_is_still_checked_against_the_branch():
    # x^3 - 3x = 18 only at x = 3, but the branch holding 0 runs from -1 to 1 and reaches [-2, 2].
    check = {"function": "x^3 - 3x", "at": "18", "domain_point": "0", "answer": "3"}
    with pytest.raises(ValueError, match="not a value of the function"):
        inverse(check)
    assert passes({**check, "domain_point": "2"})


def test_a_turning_point_belongs_to_the_branches_on_both_sides():
    # x^3 - 3x for x <= -1 includes its end: f(-1) = 2.
    assert passes({"function": "x^3 - 3x", "at": "2", "domain_point": "-2", "answer": "-1"})
    assert passes({"function": "x^3 - 3x", "at": "2", "domain_point": "0", "answer": "-1"})
    assert not passes({"function": "x^3 - 3x", "at": "2", "domain_point": "-2", "answer": "2"})
    assert passes({"function": "x^3 - 3x", "at": "2", "domain_point": "3", "answer": "2"})
    assert passes({"function": "x^2", "at": "0", "domain_point": "1", "answer": "0"})


def test_a_break_in_the_function_never_belongs_to_a_branch():
    check = {"function": "1/x^2", "at": "1/9", "domain_point": "1"}
    assert passes({**check, "answer": "3"})
    assert not passes({**check, "answer": "-3"})


def test_inverse_expressions_are_compared_for_real_numbers():
    assert passes({"function": "ln(x)", "answer": "e^x"})
    assert passes({"function": "e^x", "answer": "ln(x)"})
    assert passes({"function": "e^(2x)", "answer": "ln(x)/2"})
    assert not passes({"function": "ln(x)", "answer": "e^(2x)"})


def test_an_inverse_expression_must_stay_on_the_branch():
    assert passes({"function": "x^2", "domain_point": "2", "answer": "sqrt(x)"})
    assert not passes({"function": "x^2", "domain_point": "2", "answer": "-sqrt(x)"})
    assert passes({"function": "x^2", "domain_point": "-2", "answer": "-sqrt(x)"})
    assert passes({"function": "1/x^2", "domain_point": "-1", "answer": "-1/sqrt(x)"})
    assert not passes({"function": "1/x^2", "domain_point": "-1", "answer": "1/sqrt(x)"})
    assert passes({"function": "x^2 + 1", "domain_point": "2", "answer": "sqrt(x - 1)"})


def test_a_function_that_is_not_one_to_one_needs_a_domain_point_or_a_domain():
    for function in ("x^2", "x^3 - 3x", "1/x^2"):
        with pytest.raises(ValueError, match="one to one"):
            inverse({"function": function, "at": "1", "answer": "1"})
    with pytest.raises(ValueError, match="one to one"):
        inverse({"function": "x^2", "answer": "sqrt(x)"})
    # One to one on its whole domain: nothing more is needed, even across a break.
    assert passes({"function": "3x - 5", "at": "7", "answer": "4"})
    assert passes({"function": "(2x + 1)/(x - 3)", "at": "5", "answer": "16/3"})
    assert passes({"function": "(2x + 1)/(x - 3)", "answer": "(3x + 1)/(x - 2)"})
    assert passes({"function": "sqrt(x + 1)", "at": "3", "answer": "8"})


def test_a_declared_domain_makes_a_periodic_function_one_to_one():
    quarter = {"function": "sin(x)", "domain": ["-pi/2", "pi/2"]}
    assert passes({**quarter, "at": "1/2", "answer": "pi/6"})
    assert not passes({**quarter, "at": "1/2", "answer": "5pi/6"})
    with pytest.raises(ValueError, match="one to one|domain"):
        inverse({"function": "sin(x)", "at": "1/2", "answer": "pi/6"})
    with pytest.raises(ValueError, match="domain"):
        inverse({"function": "sin(x)", "domain": ["pi/2"], "at": "1/2", "answer": "pi/6"})
    assert passes({"function": "x^2", "domain": ["0", "5"], "at": "9", "answer": "3"})
    assert not passes({"function": "x^2", "domain": ["0", "5"], "at": "9", "answer": "-3"})
    with pytest.raises(ValueError, match="not a value of the function"):
        inverse({"function": "x^2", "domain": ["0", "5"], "at": "36", "answer": "6"})


def test_the_domain_point_must_be_inside_one_branch():
    with pytest.raises(ValueError, match="domain_point"):
        inverse({"function": "x^2", "at": "9", "domain_point": "0", "answer": "3"})
    with pytest.raises(ValueError, match="domain_point"):
        inverse({"function": "1/x^2", "at": "1/9", "domain_point": "0", "answer": "3"})
    with pytest.raises(ValueError, match="domain_point"):
        inverse({"function": "ln(x)", "at": "0", "domain_point": "-1", "answer": "1"})


# function, the domain point of each branch with that branch, values to try, declared domain
FAMILY = [
    ("x^3 - 3x", [("-2", Interval(-S.Infinity, -1)), ("0", Interval(-1, 1)), ("2", Interval(1, S.Infinity))],
     ["-18", "-2", "0", "2", "18", "52"], None),
    ("x^2 + 1", [("-3", Interval(-S.Infinity, 0)), ("3", Interval(0, S.Infinity))],
     ["0", "1", "2", "5", "10"], None),
    ("1/x^2", [("-1", Interval.open(-S.Infinity, 0)), ("1", Interval.open(0, S.Infinity))],
     ["-1", "0", "1/9", "1", "4"], None),
    ("ln(x)", [("1", Interval.open(0, S.Infinity))], ["-2", "0", "1", "3"], None),
    ("e^x", [("0", S.Reals)], ["-1", "0", "1", "e", "5"], None),
    ("sin(x)", [("0", Interval(-pi / 2, pi / 2))], ["-1", "-1/2", "0", "1/2", "1", "2"], ["-pi/2", "pi/2"]),
    ("x^4 - 2x^2", [("-2", Interval(-S.Infinity, -1)), ("-1/2", Interval(-1, 0)), ("1/2", Interval(0, 1)),
                    ("2", Interval(1, S.Infinity))], ["-2", "-1", "-1/2", "0", "3", "8"], None),
]


def _typed(value) -> str:
    """A SymPy value as a content writer would type it (e for Euler's number, ^ for powers)."""
    return str(value).replace("**", "^").replace("E", "e")


def _engine_function(text: str):
    from app.calculus import read

    return read(text)


@pytest.mark.parametrize("function, branches, values, domain", FAMILY)
def test_only_the_preimage_on_the_branch_passes_and_values_outside_the_image_are_errors(
        function, branches, values, domain):
    f = _engine_function(function)
    whole = S.Reals if domain is None else Interval(*(sympify(d) for d in domain))
    for point, branch in branches:
        for value in values:
            check = {"function": function, "at": value, "domain_point": point}
            if domain:
                check["domain"] = domain
            target = _engine_function(value)
            everywhere = solveset(f - target, x, domain=whole)
            on_branch = solveset(f - target, x, domain=branch & whole)
            assert everywhere.is_FiniteSet or everywhere == S.EmptySet, (function, value)
            if not on_branch:
                # No preimage on this branch: the value is outside its image.
                with pytest.raises(ValueError, match="not a value of the function"):
                    inverse({**check, "answer": "0"})
                continue
            assert len(on_branch) == 1, (function, point, value)
            [true] = on_branch
            assert passes({**check, "answer": _typed(true)}), (function, point, value)
            for other in everywhere - on_branch:
                wrong = inverse({**check, "answer": _typed(other)})
                assert wrong is not None, (function, point, value, other)


def test_a_value_whose_preimage_has_no_plain_closed_form_is_an_error_not_a_pass():
    # x^3 - 3x = 1 has three real roots that SymPy can only write through complex cube roots.
    with pytest.raises(ValueError, match="could not find|not a value"):
        inverse({"function": "x^3 - 3x", "at": "1", "domain_point": "0", "answer": "0"})


def test_a_domain_made_of_something_other_than_intervals_is_an_error():
    with pytest.raises(ValueError, match="declare a domain"):
        inverse({"function": "tan(x)", "at": "1", "answer": "pi/4"})
    assert passes({"function": "tan(x)", "domain": ["-1", "1"], "at": "1", "answer": "pi/4"})
