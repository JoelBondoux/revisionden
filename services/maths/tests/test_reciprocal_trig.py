"""sec, cosec and cot (workstream S7, asked for by A-Level Maths, lead 2026-12-01).

They are read as the reciprocals they are: sec x is 1/cos x, cosec x is 1/sin x and cot x is
cos x/sin x. So nothing can treat sec x and 1/cos x differently, and where the reciprocal is not
defined (cos x = 0 for sec x) neither is the name.
"""
import pytest
from sympy import Symbol, cos, pi, sin, zoo

from app.content_check import run_check
from app.equivalence import are_equivalent, parse, solutions_match
from app.working import check_working

x = Symbol("x")
PAIRS = [("sec(x)", "1/cos(x)"), ("cosec(x)", "1/sin(x)"), ("cot(x)", "cos(x)/sin(x)")]


@pytest.mark.parametrize("name,reciprocal", PAIRS)
def test_each_name_is_read_as_exactly_its_reciprocal(name, reciprocal):
    for evaluate in (True, False):
        assert parse(name, evaluate=evaluate) == parse(reciprocal, evaluate=evaluate)
    inside = name.replace("(x)", "(2x + pi/6)")
    assert parse(inside) == parse(reciprocal.replace("(x)", "(2x + pi/6)"))


SAME = [
    ("sec(x)", "1/cos(x)"), ("cosec(x)", "1/sin(x)"), ("cot(x)", "cos(x)/sin(x)"), ("cot(x)", "1/tan(x)"),
    ("sec(x)^2", "1 + tan(x)^2"), ("cosec(x)^2", "1 + cot(x)^2"), ("sec(x) tan(x)", "sin(x)/cos(x)^2"),
    ("sec(pi/3)", "2"), ("cosec(pi/6)", "2"), ("cot(pi/4)", "1"), ("sec(0)", "1"), ("cot(pi/2)", "0"),
    ("sec(pi/4)", "sqrt(2)"), ("cosec(pi/3)", "2sqrt(3)/3"), ("cot(pi/6)", "sqrt(3)"),
    ("2sec(x)", "2/cos(x)"), ("sec(2x)", "1/cos(2x)"), ("sec(x) + cosec(x)", "(sin(x) + cos(x))/(sin(x) cos(x))"),
]
DIFFERENT = [
    ("sec(x)", "cos(x)"), ("cosec(x)", "sec(x)"), ("cot(x)", "tan(x)"), ("sec(x)^2", "1 - tan(x)^2"),
    ("sec(pi/3)", "1/2"), ("cosec(x)", "1/cos(x)"), ("cot(x)", "sin(x)/cos(x)"),
]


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


@pytest.mark.parametrize("a,b", SAME)
def test_equal_values_are_equal_on_every_path(a, b):
    assert paths(a, b) == {name: True for name in paths(a, b)}, (a, b)
    assert paths(b, a) == {name: True for name in paths(b, a)}, (b, a)


@pytest.mark.parametrize("a,b", DIFFERENT)
def test_different_values_are_different_on_every_path(a, b):
    assert paths(a, b) == {name: False for name in paths(a, b)}, (a, b)


@pytest.mark.parametrize("name,reciprocal", PAIRS)
def test_the_name_and_its_reciprocal_get_the_same_verdict_against_anything(name, reciprocal):
    """Whatever the engine says about the reciprocal written out, it says about the name."""
    for other in ["1", "cos(x)", "sin(x)", "tan(x)", "1/cos(x)", "1/sin(x)", "cos(x)/sin(x)", "sec(x)", "cosec(x)",
                  "cot(x)", "x", "sqrt(1 + tan(x)^2)", "2", "1/x"]:
        assert paths(name, other) == paths(reciprocal, other), (name, other)
        product_name, product_reciprocal = f"({name})({other})", f"({reciprocal})({other})"
        assert are_equivalent(product_name, product_reciprocal)
        assert paths(product_name, "1") == paths(product_reciprocal, "1"), (name, other)


@pytest.mark.parametrize("name,reciprocal,undefined_at", [
    ("sec", "1/cos({})", ["pi/2", "3pi/2", "-pi/2"]),
    ("cosec", "1/sin({})", ["0", "pi", "2pi"]),
    ("cot", "cos({})/sin({})", ["0", "pi", "-pi"]),
])
def test_where_the_reciprocal_is_not_defined_neither_is_the_name(name, reciprocal, undefined_at):
    for point in undefined_at:
        named, written = parse(f"{name}({point})"), parse(reciprocal.format(point, point))
        assert named == written
        assert named.has(zoo)                                   # not a number: nothing equals it
        for value in ["0", "1", "10^6", f"{name}({point})"]:
            assert not are_equivalent(f"{name}({point})", value)
            assert not are_equivalent(reciprocal.format(point, point), value)


def test_the_restriction_is_still_there_to_be_seen_in_what_was_written():
    """Read without evaluating, sec(x) is a division by cos(x), so a routine that looks for the
    values a written expression is not defined at finds the same thing in both."""
    from sympy import Pow, preorder_traversal

    def denominators(text):
        written = parse(text, evaluate=False)
        return {node.base for node in preorder_traversal(written) if isinstance(node, Pow) and node.exp == -1}

    assert denominators("sec(x)") == denominators("1/cos(x)") == {cos(x)}
    assert denominators("cosec(x)") == denominators("1/sin(x)") == {sin(x)}
    assert denominators("cot(x)") == denominators("cos(x)/sin(x)") == {sin(x)}
    assert denominators("sec(x) cos(x)") == {cos(x)}          # not cancelled away in what was written


def test_equations_with_the_names_are_solved_like_their_reciprocals():
    assert solutions_match("sec(x) = 2", ["pi/3", "5pi/3"]) == solutions_match("1/cos(x) = 2", ["pi/3", "5pi/3"])
    assert solutions_match("cot(x) = 1", ["pi/4"]) == solutions_match("cos(x)/sin(x) = 1", ["pi/4"])


@pytest.mark.parametrize("text", ["sec", "cosec", "cot", "csc(x)", "sech(x)", "cosech(x)", "coth(x)", "arcsec(x)",
                                  "secant(x)", "cotan(x)", "sec()", "cot(x, 2)"])
def test_only_these_three_spellings_are_read(text):
    with pytest.raises(ValueError):
        parse(text)


def test_expressions_without_the_names_are_read_as_before():
    assert parse("s e c") == Symbol("s") * Symbol("e") * Symbol("c")
    assert parse("c o t x") == Symbol("c") * Symbol("o") * Symbol("t") * x
    assert parse("cos(x)") == cos(x) and parse("pi") == pi


def test_names_inside_names_and_spaces_before_the_bracket():
    assert parse("sec(cot(x))") == parse("1/cos(cos(x)/sin(x))")
    assert parse("cot (x)") == parse("cos(x)/sin(x)")
    assert parse("3sec(x)^2") == parse("3/cos(x)^2")
    assert parse("sec(x)cosec(x)") == parse("1/(cos(x) sin(x))")
    assert are_equivalent("cot(cot(pi/4) pi/4)", "1")


@pytest.mark.parametrize("text", ["sec x", "2cot", "cosec + 1", "sec(x", "sec(", "cot(cot(x)"])
def test_a_name_without_its_brackets_is_refused(text):
    with pytest.raises(ValueError):
        parse(text)


def test_a_tower_of_names_that_would_write_out_too_long_is_refused_quickly():
    import time

    tower = "cot(" * 30 + "x" + ")" * 30
    started = time.time()
    with pytest.raises(ValueError):
        parse(tower)
    assert time.time() - started < 2



# ---- formulas, the forms people type, and what an error says (Codex and lead on #554) --------------

def test_a_formula_keeps_the_names_whole_like_every_other_function_name():
    from app.formula import formulas_match

    for name, reciprocal in PAIRS:
        assert formulas_match(f"y = {name}", f"y = {reciprocal}"), name
        assert formulas_match(f"y = {reciprocal}", f"y = {name}"), name
        letters = "*".join(name[:name.index("(")]) + "*x"            # s*e*c*x: a product of letters
        assert not formulas_match(f"y = {name}", f"y = {letters}"), name
        assert not formulas_match(f"y = {letters}", f"y = {name}"), name
    assert formulas_match("A = (1/2) a b cosec(C)", "A = a b/(2 sin(C))")
    assert run_check({"id": "f", "kind": "formula", "expected": "y = cot(x)", "given": "y = cos(x)/sin(x)"})["ok"]
    assert not run_check({"id": "f", "kind": "formula", "expected": "y = cot(x)", "given": "y = c*o*t*x"})["ok"]


def test_one_rule_says_which_runs_of_letters_are_names():
    """formula.py asks equivalence what a name is; it has no list of its own to fall behind."""
    import pathlib
    import re

    from app.equivalence import FUNCTIONS, RECIPROCALS, is_name

    assert all(is_name(word) for word in [*FUNCTIONS, *RECIPROCALS])
    assert not any(is_name(word) for word in ["x", "ab", "second", "cotx", "secx", "csc", "sech", "or"])
    app = pathlib.Path(__file__).resolve().parent.parent / "app"
    importers = [path.name for path in sorted(app.rglob("*.py")) if path.name != "equivalence.py"
                 and re.search(r"from app\.equivalence import[^)]*?\bFUNCTIONS\b", path.read_text(), re.S)]
    assert importers == []


@pytest.mark.parametrize("a,b", [
    ("1/sec(x)", "cos(x)"), ("1/cosec(x)", "sin(x)"), ("1/cot(x)", "tan(x)"), ("cot(2x + 1)", "cos(2x + 1)/sin(2x + 1)"),
    ("sec(x)^2 - tan(x)^2", "1"), ("sec(x)^(1/2)", "(1/cos(x))^(1/2)"), ("x sec(x)", "x/cos(x)"),
    ("sec(-x)", "sec(x)"), ("cosec(-x)", "-cosec(x)"),
])
def test_the_forms_people_type(a, b):
    assert are_equivalent(a, b)


def test_a_power_before_the_bracket_is_treated_as_it_is_for_sin():
    """sin^2(x) is not read by this engine, so sec^2(x) is not either: write sec(x)^2."""
    for text in ("sin^2(x)", "sec^2(x)", "cosec^2(x)", "cot^2(x)"):
        with pytest.raises(ValueError):
            parse(text)


@pytest.mark.parametrize("text", ["second", "cotx", "secx", "cosecx", "xsec(x)", "sector", "cotangent(x)", "secs(x)"])
def test_a_word_that_only_contains_the_letters_is_refused_not_rewritten(text):
    with pytest.raises(ValueError) as error:
        parse(text)
    assert text.split("(")[0] in str(error.value)                  # it names the word that was typed
    assert "1/cos" not in str(error.value) and "1/sin" not in str(error.value)


@pytest.mark.parametrize("text", ["sec(x) +", "cosec(x))", "2 cot(x) *", "sec(x)^^2", "cot(x) + 9^9^9", "sec(x)^99"])
def test_an_error_names_what_was_typed_not_the_reciprocal_it_was_rewritten_to(text):
    with pytest.raises(ValueError) as error:
        parse(text)
    message = str(error.value)
    assert "1/cos" not in message and "1/sin" not in message and "cos(x)/sin" not in message
    if "Could not read" in message:
        assert text.strip() in message                              # quoted as typed
