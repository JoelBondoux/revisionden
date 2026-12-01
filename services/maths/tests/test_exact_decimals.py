"""Decimals are exact, on every path (workstream S7).

A decimal someone types is an exact number: 0.1 is one tenth, not the nearest binary fraction.
The engine reads every decimal as an exact fraction at its one way in (``equivalence.parse``), so
no comparison is ever made in floating point. These tests push decimal pairs through every path
that compares values, and check that nothing the parser returns holds a floating-point number.
"""
import ast
import pathlib
import re

import pytest
from sympy import Float, Rational

from app.content_check import run_check
from app.equivalence import are_equivalent, parse, solutions_match
from app.formula import formulas_match
from app.working import check_working

SAME = [
    ("0.1 + 0.2", "0.3"),
    ("1.2*3", "3.6"),
    ("0.5", "1/2"),
    ("2.50", "2.5"),
    (".5", "0.5"),
    ("0.1*0.1", "0.01"),
    ("1.1^2", "1.21"),
    ("0.3/0.1", "3"),
    ("4.35*100", "435"),
    ("0.7 + 0.1", "0.8"),
    ("1 - 0.9", "0.1"),
    ("0.125", "1/8"),
    ("sqrt(0.25)", "0.5"),
    ("0.1x + 0.2x", "0.3x"),
    ("1.5(x + 2)", "1.5x + 3"),
    ("0.123456789012345678901234567890", "123456789012345678901234567890/10^30"),
]
DIFFERENT = [
    ("1/3", "0.3333333333"),
    ("1/3", "0.333333333333333333333333333333"),
    ("2/3", "0.6666666667"),
    ("sqrt(2)", "1.41421356237"),
    ("pi", "3.14159265358979"),
    # Floating point cannot tell these apart; an exact reading can.
    ("0.12345678901234567890", "0.12345678901234567891"),
    ("1.0000000000000000001", "1"),
    ("0.1 + 0.2", "0.30000000000000004"),
    ("0.1x", "0.10000000000000000001x"),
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
        "formula": formulas_match(f"y = {a}", f"y = {b}"),
    }


@pytest.mark.parametrize("a,b", SAME)
def test_equal_decimals_are_equal_on_every_path(a, b):
    assert paths(a, b) == {name: True for name in paths(a, b)}, (a, b)
    assert paths(b, a) == {name: True for name in paths(b, a)}, (b, a)


@pytest.mark.parametrize("a,b", DIFFERENT)
def test_a_decimal_never_equals_a_different_value_on_any_path(a, b):
    assert paths(a, b) == {name: False for name in paths(a, b)}, (a, b)
    assert paths(b, a) == {name: False for name in paths(b, a)}, (b, a)


@pytest.mark.parametrize("equation,roots", [
    ("x^2 = 0.25", ["0.5", "-0.5"]),
    ("0.1x = 0.3", ["3"]),
    ("x^2 - 0.3x + 0.02 = 0", ["0.1", "0.2"]),
    ("2x = 0.2", ["1/10"]),
    ("x + 0.1 = 0.3", ["0.2"]),
])
def test_an_equation_with_decimals_has_exact_solutions(equation, roots):
    assert solutions_match(equation, roots)
    assert not solutions_match(equation, [*roots[:-1], roots[-1] + "0000000001"])


@pytest.mark.parametrize("text", [
    "0.1", ".5", "5.", "2.50", "2.675", "1.5x", "x^0.5", "sqrt(0.25)", "sin(0.5)", "0.1 + 0.2", "3.0", "10.0/4",
    "-0.75", "(0.1)(0.2)", "0.000000000000000000001", "123456789.987654321", "1.2e", "abs(-0.5)", "ln(2.5)",
])
def test_nothing_the_parser_returns_holds_a_floating_point_number(text):
    for evaluate in (True, False):
        for exact in (True, False):  # the old switch no longer changes anything
            assert not parse(text, evaluate=evaluate, exact=exact).atoms(Float), (text, evaluate, exact)


def test_a_decimal_is_read_as_the_fraction_it_writes():
    assert parse("2.675") == Rational(2675, 1000)
    assert parse("0.1") == Rational(1, 10)
    assert parse("0.1") == parse("0.1", exact=True)
    assert parse("3.0") == 3
    assert parse("1.5x").coeff(parse("x")) == Rational(3, 2)


# ---- rounding still follows the rounding rule (docs/VERIFICATION.md): the exact value, half up ----

def rounds(expression: str, answer: str, **accuracy) -> bool:
    return run_check({"id": "r", "kind": "value", "expression": expression, "answer": answer, **accuracy})["ok"]


@pytest.mark.parametrize("expression,answer,accuracy,right", [
    ("2.675", "2.68", {"decimal_places": 2}, True),      # half up; binary floating point gives 2.67
    ("2.675", "2.67", {"decimal_places": 2}, False),
    ("1.005", "1.01", {"decimal_places": 2}, True),
    ("1.005", "1.00", {"decimal_places": 2}, False),
    ("0.125", "0.13", {"decimal_places": 2}, True),
    ("2.5", "3", {"decimal_places": 0}, True),
    ("0.5 + 2", "3", {"decimal_places": 0}, True),
    ("1.15*3", "3.5", {"decimal_places": 1}, True),      # 3.45 exactly, half up
    ("1.15*3", "3.4", {"decimal_places": 1}, False),
    ("2.675*10", "26.8", {"significant_figures": 3}, True),
    ("2.675*10", "26.7", {"significant_figures": 3}, False),
    ("0.0045", "0.005", {"significant_figures": 1}, True),
    ("2/3", "0.67", {"decimal_places": 2}, True),
    ("2/3", "0.66", {"decimal_places": 2}, False),
    ("28.2743", "28.27", {"decimal_places": 2}, True),
    ("28.2743", "28.274", {"decimal_places": 2}, False),  # right value, wrong accuracy
])
def test_rounding_uses_the_exact_value_and_rounds_half_up(expression, answer, accuracy, right):
    assert rounds(expression, answer, **accuracy) is right


def test_a_tolerance_is_still_a_tolerance():
    check = {"id": "t", "kind": "value", "expression": "pi", "answer": "3.14", "tolerance": 0.01}
    assert run_check(check)["ok"]
    assert not run_check({**check, "answer": "3.2"})["ok"]
    assert not run_check({**check, "tolerance": 0.001})["ok"]


# ---- one way in ---------------------------------------------------------------------------------

APP = pathlib.Path(__file__).resolve().parent.parent / "app"


def test_only_one_place_in_the_engine_turns_text_into_an_expression():
    """Every module reads expressions through ``equivalence.parse``; none calls SymPy's readers
    itself, so decimals cannot be read as floating point somewhere else."""
    readers = re.compile(r"\b(parse_expr|sympify|S)\(|\bFloat\(")
    found = {}
    for path in sorted(APP.rglob("*.py")):
        hits = [line.strip() for line in path.read_text().splitlines() if readers.search(line)]
        if hits:
            found[path.relative_to(APP).as_posix()] = len(hits)
    assert found == {"equivalence.py": 2}, found


def test_no_comparison_is_made_outside_the_one_equality_rule():
    """``simplify(a - b) == 0`` written out anywhere but inside ``is_zero`` would be a second rule."""
    second = re.compile(r"simplify\([^\n]*\)\s*(==|!=)\s*0")
    source = (APP / "equivalence.py").read_text()
    rule = next(node for node in ast.walk(ast.parse(source))
                if isinstance(node, ast.FunctionDef) and node.name == "is_zero")
    found = []
    for path in sorted(APP.rglob("*.py")):
        for number, line in enumerate(path.read_text().splitlines(), start=1):
            inside_the_rule = path.name == "equivalence.py" and rule.lineno <= number <= rule.end_lineno
            if second.search(line) and not inside_the_rule:
                found.append(f"{path.relative_to(APP).as_posix()}:{number}: {line.strip()}")
    assert found == []
    assert second.search(source), "is_zero itself should still be where the comparison is made"
