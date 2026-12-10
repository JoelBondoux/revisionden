"""sech, cosech and coth (workstream S7, for A-Level Further Maths strand H; lead 2026-12-01).

They join sec, cosec and cot in the one table of reciprocals: sech x is 1/cosh x, cosech x is
1/sinh x and coth x is cosh x/sinh x, rewritten before anything is read. The rules are stated for
every name in that table, so a seventh name could not behave differently from the first six.
"""
import pytest
from sympy import zoo

from app.content_check import run_check
from app.equivalence import RECIPROCALS, are_equivalent, is_name, parse, solutions_match
from app.working import check_working

HYPERBOLIC = {"sech": "1/cosh({0})", "cosech": "1/sinh({0})", "coth": "cosh({0})/sinh({0})"}
INSIDES = ["x", "2x + 1", "ln(2)", "x^2", "3", "-1/2", "x/3 - y"]


def paths(a: str, b: str) -> dict[str, bool]:
    working = check_working([a, b], {"expression": a})
    return {
        "are_equivalent": are_equivalent(a, b),
        "working step": working.first_wrong_line is None,
        "working final answer": bool(working.final_answer_correct),
        "check: expression": run_check({"id": "e", "kind": "expression", "expression": a, "answer": b})["ok"],
        "check: value": run_check({"id": "v", "kind": "value", "expression": a, "answer": b})["ok"],
        "check: identity": run_check({"id": "i", "kind": "identity", "equation": f"{a} = {b}"})["ok"],
    }


def test_the_three_hyperbolic_reciprocals_are_in_the_one_table():
    assert set(HYPERBOLIC) <= set(RECIPROCALS)
    assert set(RECIPROCALS) == {"sec", "cosec", "cot", *HYPERBOLIC}
    assert all(is_name(name) for name in HYPERBOLIC)


@pytest.mark.parametrize("name", sorted(HYPERBOLIC))
@pytest.mark.parametrize("inside", INSIDES)
def test_each_name_is_read_as_exactly_its_reciprocal_evaluated_or_as_written(name, inside):
    named, written = f"{name}({inside})", HYPERBOLIC[name].format(inside)
    for evaluate in (True, False):
        assert parse(named, evaluate=evaluate) == parse(written, evaluate=evaluate)


@pytest.mark.parametrize("name", sorted(RECIPROCALS))
@pytest.mark.parametrize("other", ["1", "x", "tanh(x)", "sech(x)", "1/sinh(x)", "cosh(x)/sinh(x)", "2/(e^x + e^(-x))",
                                   "1/cos(x)", "coth(x)^2 - 1"])
def test_every_name_in_the_table_gets_the_verdict_its_reciprocal_gets_on_every_path(name, other):
    written = RECIPROCALS[name].format("x")
    assert paths(f"{name}(x)", other) == paths(written, other)
    assert paths(other, f"{name}(x)") == paths(other, written)


@pytest.mark.parametrize("a,b", [
    ("sech(x)", "1/cosh(x)"), ("cosech(x)", "1/sinh(x)"), ("coth(x)", "1/tanh(x)"),
    ("sech(x)^2", "1 - tanh(x)^2"), ("cosech(x)^2", "coth(x)^2 - 1"),
    ("sech(ln(2))", "4/5"), ("cosech(ln(2))", "4/3"), ("coth(ln(3))", "5/4"), ("sech(0)", "1"),
    ("sech(x) tanh(x)", "sinh(x)/cosh(x)^2"), ("2sech(2x)", "2/cosh(2x)"),
])
def test_equal_things_are_equal_on_every_path(a, b):
    assert all(paths(a, b).values()), paths(a, b)


@pytest.mark.parametrize("a,b", [
    ("sech(x)", "cosh(x)"), ("sech(x)", "sec(x)"), ("cosech(x)", "sech(x)"), ("coth(x)", "tanh(x)"),
    ("sech(x)^2", "1 + tanh(x)^2"), ("cosech(x)^2", "1 - coth(x)^2"), ("sech(ln(2))", "5/4"),
    ("coth(x)", "cot(x)"),
])
def test_different_things_are_different_on_every_path(a, b):
    assert not any(paths(a, b).values()), paths(a, b)


@pytest.mark.parametrize("name", ["cosech", "coth"])
def test_where_the_reciprocal_is_not_defined_neither_is_the_name(name):
    named, written = parse(f"{name}(0)"), parse(HYPERBOLIC[name].format("0"))
    assert named == written and named.has(zoo)
    for value in ["0", "1", "10^6", f"{name}(0)"]:
        assert not are_equivalent(f"{name}(0)", value)


@pytest.mark.parametrize("text, reciprocal", [
    ("1/coth(0)", "1/(cosh(0)/sinh(0))"), ("1/cosech(0)", "1/(1/sinh(0))"), ("0*coth(0)", "0*(cosh(0)/sinh(0))"),
])
def test_dividing_by_a_name_that_has_no_value_has_no_value_either(text, reciprocal):
    # 1/(1/0) is not 0: the reader no longer cancels a division by zero away, and the names get
    # exactly what their reciprocals get.
    for value in ["0", "1", text, reciprocal]:
        assert not are_equivalent(text, value)
        assert not are_equivalent(reciprocal, value)


def test_equations_with_the_names_are_solved_like_their_reciprocals():
    assert solutions_match("sech(x) = 4/5", ["ln(2)", "-ln(2)"]) == solutions_match(
        "1/cosh(x) = 4/5", ["ln(2)", "-ln(2)"])


@pytest.mark.parametrize("text", ["sech", "coth x", "cosech + 1", "csch(x)", "arsech(x)", "arcoth(x)", "sechx",
                                  "cothh(x)", "sech()", "asech(x)", "cosechh(x)"])
def test_other_spellings_and_names_without_brackets_are_refused(text):
    with pytest.raises(ValueError):
        parse(text)


@pytest.mark.parametrize("text", ["sech(x) +", "coth(x))", "cosech(x)^^2"])
def test_an_error_names_what_was_typed_not_the_reciprocal(text):
    with pytest.raises(ValueError) as error:
        parse(text)
    assert "cosh" not in str(error.value) and "sinh" not in str(error.value)


def test_the_hyperbolic_names_are_bounded_by_the_names_they_are_written_with():
    """A name here is text for its reciprocal, so it can build nothing its reciprocal cannot: the
    reciprocal uses only names with a stated bound, and one inside another over awkward numbers
    is read within the same count of steps as every other pair of functions."""
    import re

    from tests.test_equivalence import BOUNDED_BY, MAX_STEPS, _steps_to_read

    for name in ("sech", "cosech", "coth"):
        assert set(re.findall(r"[a-z]+", RECIPROCALS[name])) <= set(BOUNDED_BY)
    names = ["sech", "cosech", "coth"]
    others = ["cosh", "sinh", "arsinh", "ln", "exp"]
    worst = max(
        (_steps_to_read(f"{outer}({scale}{inner}({number}))"), outer, inner, scale, number)
        for outer in names + others for inner in names + others
        if outer in names or inner in names
        for scale in ("", "50*") for number in ("9", "(1/9)", "(-9)", "(pi/7)")
    )
    assert worst[0] < MAX_STEPS, worst
