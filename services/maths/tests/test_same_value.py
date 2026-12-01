"""One rule for "the same value", on every path (workstream S7; Codex review on #498).

Every way the engine compares two values (expression equivalence, a line of working, the final
answer, the content checks, a solution set, a formula) must agree. These tests take one table of
pairs and push each pair through every path, so a new kind of equality cannot be added to one
path and missed on another.
"""
import itertools

import pytest

from app.content_check import run_check
from app.equivalence import are_equivalent, solutions_match, writes_modulus
from app.working import check_working

SAME = [
    ("artanh(1/2)", "ln(3)/2"),
    ("arcosh(2)", "ln(2 + sqrt(3))"),
    ("arsinh(1)", "ln(1 + sqrt(2))"),
    ("2artanh(1/2)", "ln(3)"),
    ("arsinh(1) + 1", "1 + ln(1 + sqrt(2))"),
    ("arcsin(1/2)", "pi/6"),
    ("cosh(x)^2 - sinh(x)^2", "1"),
    ("sinh(x)", "(exp(x) - exp(-x))/2"),
    ("|2x - 1|", "|1 - 2x|"),
    ("2(x + 3)", "2x + 6"),
    ("sqrt(8)", "2sqrt(2)"),
]
DIFFERENT = [
    ("artanh(1/2)", "ln(3)/3"),
    ("arcosh(2)", "ln(2 - sqrt(3))"),
    ("arsinh(1)", "ln(2)"),
    ("arcsin(1/2)", "pi/3"),
    ("sinh(x)", "cosh(x)"),
    ("|x|", "x"),
    ("2(x + 3)", "2x + 3"),
]


def paths(a: str, b: str) -> dict[str, bool]:
    """Whether each comparison path says a and b are the same value."""
    working = check_working([a, b], {"expression": a})
    return {
        "are_equivalent": are_equivalent(a, b),
        "working step": working.first_wrong_line is None,
        "working final answer": bool(working.final_answer_correct),
        "check: expression": run_check({"id": "e", "kind": "expression", "expression": a, "answer": b})["ok"],
        "check: value": run_check({"id": "v", "kind": "value", "expression": a, "answer": b})["ok"],
        "check: working": run_check({"id": "w", "kind": "working", "lines": [a, b], "expected": {"expression": a}})["ok"],
        "check: identity": run_check({"id": "i", "kind": "identity", "equation": f"{a} = {b}"})["ok"],
    }


@pytest.mark.parametrize("a,b", SAME)
def test_the_same_value_is_the_same_on_every_path(a, b):
    assert paths(a, b) == {name: True for name in paths(a, b)}, (a, b)
    assert paths(b, a) == {name: True for name in paths(b, a)}, (b, a)


@pytest.mark.parametrize("a,b", DIFFERENT)
def test_different_values_are_different_on_every_path(a, b):
    assert paths(a, b) == {name: False for name in paths(a, b)}, (a, b)


@pytest.mark.parametrize("a,b", [p for p in SAME if "x" not in p[0] + p[1]])
def test_a_solution_set_matches_a_value_written_either_way(a, b):
    assert solutions_match(f"y = {a}", [b], "y")
    assert solutions_match(f"y = {b}", [a], "y")


@pytest.mark.parametrize("a,b", [p for p in DIFFERENT if "x" not in p[0] + p[1]])
def test_a_solution_set_refuses_a_different_value(a, b):
    assert not solutions_match(f"y = {a}", [b], "y")


def test_a_solution_set_is_compared_by_value_in_both_directions():
    assert solutions_match("(y - artanh(1/2))(y - 1) = 0", ["1", "ln(3)/2"], "y")
    assert not solutions_match("(y - artanh(1/2))(y - 1) = 0", ["ln(3)/2"], "y")
    assert not solutions_match("(y - artanh(1/2))(y - 1) = 0", ["1", "ln(3)/2", "2"], "y")
    assert solutions_match("y = 2", ["2", "4/2"], "y")  # the same value twice is one value


# ---- a modulus is recognised however it is spelt ----------------------------------------------

INSIDES = ["x", "2x - 1", "x^2 - 4", "3 - x"]
SPELLINGS = ["|{}|", "abs({})", "abs ({})", "2abs({})", "2 abs({})", "2|{}|", "x abs({})", "(x + 1)abs({})", "3*abs({})",
             "-abs({})", "abs({})^2", "1/abs({})", "sqrt(abs({}))", "abs({}) + x", "x + abs({})", "abs(abs({}) - 1)"]


@pytest.mark.parametrize("spelling,inside", itertools.product(SPELLINGS, INSIDES))
def test_every_spelling_of_a_modulus_is_recognised(spelling, inside):
    assert writes_modulus(spelling.format(inside))
    assert writes_modulus(f"{spelling.format(inside)} = 5")


@pytest.mark.parametrize("text", ["x", "2x - 1 = 5", "a*b*s", "a b s(x)", "sqrt(x) + sin(x)", "arcsin(x)", "tanh(a) + cosh(b)",
                                  "ln(x) - exp(s)", "b(a + s)", "pi + s"])
def test_text_without_a_modulus_is_not_mistaken_for_one(text):
    assert not writes_modulus(text)


@pytest.mark.parametrize("equation,roots", [
    ("2abs(x) = 4", ["2", "-2"]),
    ("2 abs(x) = 4", ["2", "-2"]),
    ("2|x| = 4", ["2", "-2"]),
    ("3*abs(x - 1) = 6", ["3", "-1"]),
    ("(1/2)abs(2x) = 3", ["3", "-3"]),
    ("x abs(x) = 4", ["2"]),
])
def test_a_modulus_equation_is_solved_over_the_reals_however_it_is_spelt(equation, roots):
    assert solutions_match(equation, roots)
    working = check_working([equation, " or ".join(f"x = {r}" for r in roots)], {"solutions": roots})
    assert working.first_wrong_line is None and working.final_answer_correct
