"""Every name the reader knows, through every way into the engine (workstream S7; lead on #554).

A name is known in one place (``equivalence.is_name``). This file takes every such name and sends
it through each entry point, so a path that splits letters, or keeps a list of its own, shows up
for all names at once: the functions from the start, the hyperbolic and inverse names (#498) and
sec, cosec and cot (#554).
"""
import pathlib
import re

import pytest
from fastapi.testclient import TestClient

from app.content_check import run_check
from app.equivalence import FUNCTIONS, RECIPROCALS, is_name, parse
from app.formula import formulas_match
from app.main import app

client = TestClient(app)
APPLIED = sorted(name for name in [*FUNCTIONS, *RECIPROCALS] if name != "pi")
# A point where every one of them is defined and real: arcosh needs 1 or more, the rest 1 or less.
POINT = {"arcosh": "2", "artanh": "1/2", "arcsin": "1/2", "arccos": "1/2"}


def letters(name: str) -> str:
    """The name read as a product of letters: what a path that does not know the name would see."""
    return "*".join(name)


def test_the_list_under_test_is_every_name():
    assert set(APPLIED) | {"pi"} == {word for word in [*FUNCTIONS, *RECIPROCALS]}
    assert len(APPLIED) >= 20


@pytest.mark.parametrize("name", APPLIED)
def test_the_reader_keeps_the_name_whole(name):
    assert parse(f"{name}(x)") != parse(f"{letters(name)}*(x)")
    assert parse(f"2{name}(x)") == 2 * parse(f"{name}(x)")
    assert parse(f"{name}(x) y") == parse(f"{name}(x)") * parse("y")


@pytest.mark.parametrize("name", APPLIED)
def test_equivalent_endpoint(name):
    def same(a, b):
        return client.post("/equivalent", json={"a": a, "b": b}).json()["equivalent"]

    assert same(f"{name}(x) + 1", f"1 + {name}(x)")
    assert same(f"2{name}(x) - {name}(x)", f"{name}(x)")
    assert not same(f"{name}(x)", f"{letters(name)}*x")
    assert not same(f"{name}(x)", f"{name}(x) + 1")


@pytest.mark.parametrize("name", APPLIED)
def test_check_working_endpoint(name):
    reply = client.post("/check-working", json={
        "lines": [f"3{name}(x) - {name}(x)", f"2{name}(x)"], "expected": {"expression": f"2{name}(x)"}}).json()
    assert reply["first_wrong_line"] is None and reply["final_answer_correct"] is True
    wrong = client.post("/check-working", json={
        "lines": [f"3{name}(x) - {name}(x)", f"2*{letters(name)}*x"], "expected": {"expression": f"2{name}(x)"}}).json()
    assert wrong["first_wrong_line"] == 1 and wrong["final_answer_correct"] is False


@pytest.mark.parametrize("name", APPLIED)
def test_solutions_endpoint_reads_the_name_in_an_answer(name):
    point = POINT.get(name, "1")
    reply = client.post("/solutions", json={"expression": f"y = {name}({point})", "answers": [f"{name}({point})"],
                                            "variable": "y"}).json()
    assert reply["correct"] is True
    reply = client.post("/solutions", json={"expression": f"y = {name}({point})", "answers": [f"{name}({point}) + 1"],
                                            "variable": "y"}).json()
    assert reply["correct"] is False


@pytest.mark.parametrize("name", APPLIED)
def test_content_check_kinds(name):
    point = POINT.get(name, "1")

    def ok(kind, **fields):
        return run_check({"id": "n", "kind": kind, **fields})["ok"]

    assert ok("expression", expression=f"2{name}(x)", answer=f"{name}(x) + {name}(x)")
    assert not ok("expression", expression=f"2{name}(x)", answer=f"2*{letters(name)}*x")
    assert ok("value", expression=f"{name}({point})", answer=f"{name}({point})")
    assert not ok("value", expression=f"{name}({point})", answer=f"{name}({point}) + 1")
    assert ok("identity", equation=f"{name}(x) + {name}(x) = 2{name}(x)")
    assert not ok("identity", equation=f"{name}(x) = {letters(name)}*x")
    assert ok("working", lines=[f"{name}(x) + {name}(x)", f"2{name}(x)"], expected={"expression": f"2{name}(x)"})
    assert ok("formula", expected=f"y = 2{name}(x)", given=f"y = {name}(x) + {name}(x)")
    assert not ok("formula", expected=f"y = {name}(x)", given=f"y = {letters(name)}*x")
    assert ok("solve", equation=f"y = {name}({point})", solutions=[f"{name}({point})"], variable="y")


@pytest.mark.parametrize("name", APPLIED)
def test_a_formula_keeps_the_name_whole_and_still_splits_letters_that_are_not_names(name):
    assert formulas_match(f"y = k {name}(x)", f"y = {name}(x) k")
    assert not formulas_match(f"y = {name}(x)", f"y = {letters(name)}*x")
    assert formulas_match("A = pi r^2", "A = r^2 pi")
    assert not formulas_match("A = pi r^2", "A = p*i*r^2")
    assert formulas_match("x = (-b +- sqrt(b^2 - 4ac))/(2a)", "x = (-b +- sqrt(b^2 - 4 a c))/(2 a)")   # 4ac is 4·a·c


def test_no_module_keeps_a_list_of_names_of_its_own():
    """Only equivalence.py says what a name is. Another module that imports the names table, or
    writes the names out, would be a second list waiting to fall behind."""
    root = pathlib.Path(__file__).resolve().parent.parent / "app"
    offenders = []
    for path in sorted(root.rglob("*.py")):
        if path.name == "equivalence.py" or "cs" in path.parts:
            continue
        source = path.read_text()
        if re.search(r"from app\.equivalence import[^)]*?\bFUNCTIONS\b", source, re.S):
            offenders.append(f"{path.name}: imports FUNCTIONS")
        code = "\n".join(line.split("#")[0] for line in source.splitlines() if not line.lstrip().startswith(('"', "-", "`")))
        if re.search(r"""["'](arsinh|arcosh|artanh|arcsin|arccos|arctan|cosec)["']""", code):
            offenders.append(f"{path.name}: writes function names out")
    assert offenders == []
    assert is_name("sin") and is_name("cot") and not is_name("s")
