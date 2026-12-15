"""Roots of polynomial equations (workstream S7, A-Level Further Maths D1 and D2).

Opt-in (``verify.mode: "roots"``). The engine never solves the equation: it uses the relations
between the roots and the coefficients, which is what the topic is. These tests check it against
polynomials built from roots we know, where the same quantity can be worked out directly.
"""
import itertools

import pytest
from sympy import Rational, Symbol, expand, prod

from app.content_check import run_check
from app.equivalence import parse
from app.polynomial_roots import parse_roots, roots_equal
from app.working import check_working

x, w = Symbol("x"), Symbol("w")
NAMES = ["alpha", "beta", "gamma", "delta"]
CUBIC = "x^3 - 2x^2 + 5x - 7"


def built_from(roots) -> str:
    """The expanded polynomial with these roots, as text."""
    return str(expand(prod(x - r for r in roots))).replace("**", "^").replace("*", " ")


def at_roots(expression: str, roots):
    """The expression with the root names replaced by the actual roots."""
    values = dict(zip(NAMES, roots))
    text = expression
    for name in NAMES:
        if name in values:
            text = text.replace(name, f"({values[name]})")
    return parse(text)


# ---- the relations between roots and coefficients ---------------------------------------------------

@pytest.mark.parametrize("expression,value", [
    ("alpha + beta + gamma", "2"),
    ("alpha beta + beta gamma + gamma alpha", "5"),
    ("alpha beta gamma", "7"),
    ("alpha^2 + beta^2 + gamma^2", "-6"),
    ("1/alpha + 1/beta + 1/gamma", "5/7"),
    ("alpha^3 + beta^3 + gamma^3", "-1"),
    ("(alpha + 1)(beta + 1)(gamma + 1)", "15"),
    ("alpha^2 beta gamma + alpha beta^2 gamma + alpha beta gamma^2", "14"),
    ("(alpha - beta)^2 + (beta - gamma)^2 + (gamma - alpha)^2", "-22"),
    ("1/(alpha beta) + 1/(beta gamma) + 1/(gamma alpha)", "2/7"),
    ("5", "5"),
])
def test_symmetric_functions_of_the_roots_of_a_cubic(expression, value):
    assert roots_equal(f"roots({CUBIC}, x, {expression})", value)
    assert not roots_equal(f"roots({CUBIC}, x, {expression})", f"({value}) + 1")


@pytest.mark.parametrize("polynomial,expression,value", [
    ("x^2 - 5x + 6", "alpha + beta", "5"),
    ("x^2 - 5x + 6", "alpha beta", "6"),
    ("x^2 - 5x + 6", "alpha^2 + beta^2", "13"),
    ("2x^2 - 3x + 5", "alpha + beta", "3/2"),
    ("2x^2 - 3x + 5", "alpha^2 + beta^2", "-11/4"),
    ("2x^2 - 3x + 5", "1/alpha + 1/beta", "3/5"),
    ("x^4 - 3x^3 + 2x - 2", "alpha + beta + gamma + delta", "3"),
    ("x^4 - 3x^3 + 2x - 2", "alpha beta gamma delta", "-2"),
    ("x^4 - 3x^3 + 2x - 2", "alpha^2 + beta^2 + gamma^2 + delta^2", "9"),
    ("3x^3 + 6x - 1", "alpha + beta + gamma", "0"),
    ("3x^3 + 6x - 1", "alpha beta gamma", "1/3"),
    ("x^3 - 2x^2 + 5x - 7 = 0", "alpha + beta + gamma", "2"),      # written as an equation
    ("x^3 + 5x = 2x^2 + 7", "alpha + beta + gamma", "2"),
    ("z^3 - z + 4", "alpha^2 + beta^2 + gamma^2", "2"),
])
def test_the_relations_for_quadratics_cubics_and_quartics(polynomial, expression, value):
    letter = "z" if "z" in polynomial else "x"
    assert roots_equal(f"roots({polynomial}, {letter}, {expression})", value)


def test_a_letter_in_the_coefficients_stays_a_letter():
    assert roots_equal("roots(x^3 - k x^2 + 5x - 7, x, alpha + beta + gamma)", "k")
    assert roots_equal("roots(x^3 - k x^2 + 5x - 7, x, alpha^2 + beta^2 + gamma^2)", "k^2 - 10")
    assert roots_equal("roots(x^2 + p x + q, x, alpha^2 + beta^2)", "p^2 - 2q")
    assert not roots_equal("roots(x^2 + p x + q, x, alpha^2 + beta^2)", "p^2 + 2q")


ROOT_SETS = [
    (1, 2), (-3, 5), (Rational(1, 2), 4), (2, 2),
    (1, 2, 3), (-1, 2, 5), (Rational(1, 2), -2, 3), (1, 1, 4), (2, -2, 7),
    (1, 2, 3, 4), (-1, 1, 2, 5), (Rational(1, 3), 3, -2, 1), (1, -1, 2, -2),
]
SYMMETRIC = {
    2: ["alpha + beta", "alpha beta", "alpha^2 + beta^2", "alpha^3 + beta^3", "1/alpha + 1/beta",
        "(alpha - beta)^2", "alpha/beta + beta/alpha", "(alpha + 2)(beta + 2)", "alpha^2 beta + alpha beta^2"],
    3: ["alpha + beta + gamma", "alpha beta + beta gamma + gamma alpha", "alpha beta gamma",
        "alpha^2 + beta^2 + gamma^2", "alpha^3 + beta^3 + gamma^3", "1/alpha + 1/beta + 1/gamma",
        "(alpha + 1)(beta + 1)(gamma + 1)", "alpha^2 beta^2 + beta^2 gamma^2 + gamma^2 alpha^2",
        "(alpha + beta)(beta + gamma)(gamma + alpha)", "(2alpha - 1)(2beta - 1)(2gamma - 1)"],
    4: ["alpha + beta + gamma + delta", "alpha beta gamma delta", "alpha^2 + beta^2 + gamma^2 + delta^2",
        "1/alpha + 1/beta + 1/gamma + 1/delta",
        "alpha beta + alpha gamma + alpha delta + beta gamma + beta delta + gamma delta",
        "alpha beta gamma + alpha beta delta + alpha gamma delta + beta gamma delta",
        "alpha^3 + beta^3 + gamma^3 + delta^3"],
}


@pytest.mark.parametrize("roots,expression", [
    (roots, expression) for roots in ROOT_SETS for expression in SYMMETRIC[len(roots)]])
def test_the_relations_agree_with_the_roots_themselves(roots, expression):
    """For a polynomial built from known roots, the engine's value (from the coefficients alone)
    is the value of the expression at those roots."""
    worked = parse_roots(f"roots({built_from(roots)}, x, {expression})")
    assert worked == at_roots(expression, roots), (roots, expression)


@pytest.mark.parametrize("text", [
    f"roots({CUBIC}, x, alpha - beta)",                       # depends on which root is which
    f"roots({CUBIC}, x, alpha^2 beta)",
    f"roots({CUBIC}, x, alpha + beta)",                       # leaves a root out
    f"roots({CUBIC}, x, alpha + beta + gamma + delta)",       # a cubic has three roots
    f"roots({CUBIC}, x, alpha + beta + gamma + x)",
    f"roots({CUBIC}, x, sin(alpha) + sin(beta) + sin(gamma))",
    f"roots({CUBIC}, x, 1/(alpha - beta) + 1/(beta - gamma) + 1/(gamma - alpha))",
    "roots(x - 4, x, alpha)", "roots(x^5 - 1, x, alpha)", "roots(7, x, alpha)", "roots(1/x + x, x, alpha + beta)",
    "roots(sin(x), x, alpha)", f"roots({CUBIC}, 3, alpha + beta + gamma)", f"roots({CUBIC}, x)",
    f"roots({CUBIC}, x, alpha, beta)", "roots()", "roots", "alpha + beta", f"roots({CUBIC}, y, alpha + beta + gamma)",
    "roots(x^2 - 5x + 6, x, alpha + beta + gamma)", "roots(0x^3 + 1, x, alpha)",
    "roots(alpha x^2 - 5x + 6, x, alpha + beta)",             # a root name is not a coefficient
])
def test_what_is_not_a_function_of_the_whole_set_of_roots_is_refused(text):
    with pytest.raises(ValueError):
        parse_roots(text)


# ---- an equation whose roots are a linear change of the roots ---------------------------------------

@pytest.mark.parametrize("polynomial,change,result", [
    ("x^3 - 2x^2 + 5x - 7", "x", "w^3 - 2w^2 + 5w - 7"),
    ("x^3 - 2x^2 + 5x - 7", "2x", "w^3 - 4w^2 + 20w - 56"),
    ("x^3 - 2x^2 + 5x - 7", "x + 1", "w^3 - 5w^2 + 12w - 15"),
    ("x^3 - 2x^2 + 5x - 7", "x - 2", "w^3 + 4w^2 + 9w + 3"),
    ("x^3 - 6x^2 + 11x - 6", "2x + 1", "w^3 - 15w^2 + 71w - 105"),     # roots 1, 2, 3 become 3, 5, 7
    ("x^3 - 6x^2 + 11x - 6", "-x", "w^3 + 6w^2 + 11w + 6"),
    ("x^2 - 5x + 6", "3x - 1", "w^2 - 13w + 40"),                      # 2, 3 become 5, 8
    ("2x^3 + x - 4", "x/2", "2w^3 + w/4 - 1/2"),
    ("x^4 - 1", "x + 1", "w^4 - 4w^3 + 6w^2 - 4w"),
])
def test_the_equation_with_changed_roots(polynomial, change, result):
    assert roots_equal(f"transformed({polynomial}, x, {change}, w)", result)
    assert not roots_equal(f"transformed({polynomial}, x, {change}, w)", f"{result} + w")


@pytest.mark.parametrize("roots,scale,shift", itertools.product(
    ROOT_SETS, [1, 2, -1, 3, Rational(1, 2), -2], [0, 1, -3, Rational(1, 2)]))
def test_every_changed_root_satisfies_the_new_equation_and_nothing_else_does(roots, scale, shift):
    change = f"({scale}) x + ({shift})"
    new = parse_roots(f"transformed({built_from(roots)}, x, {change}, w)")
    assert new.as_poly(w).degree() == len(roots)
    assert expand(new - prod(w - (scale * r + shift) for r in roots)) == 0   # exactly these roots, as often


@pytest.mark.parametrize("polynomial", ["x^3 - 2x^2 + 5x - 7", "2x^3 + x - 4", "x^4 - 3x^3 + 2x - 2", "3x^2 - x + 9"])
def test_changing_the_roots_and_changing_them_back_gives_the_same_equation(polynomial):
    there = parse_roots(f"transformed({polynomial}, x, 3x - 2, w)")
    back = parse_roots(f"transformed({str(there).replace('**', '^').replace('*', ' ')}, w, (w + 2)/3, x)")
    assert expand(back - parse(polynomial)) == 0


@pytest.mark.parametrize("roots", [r for r in ROOT_SETS if len(r) == 3])
def test_the_sum_of_the_changed_roots_follows_from_the_relations(roots):
    new = str(parse_roots(f"transformed({built_from(roots)}, x, 2x + 1, w)")).replace("**", "^").replace("*", " ")
    assert parse_roots(f"roots({new}, w, alpha + beta + gamma)") == 2 * sum(roots) + 3


@pytest.mark.parametrize("text", [
    "transformed(x^3 - 1, x, x^2, w)", "transformed(x^3 - 1, x, 1/x, w)", "transformed(x^3 - 1, x, 5, w)",
    "transformed(x^3 - 1, x, 0x + 2, w)", "transformed(x^3 - 1, x, x + 1, x)", "transformed(x^3 - 1, x, x + 1, 2)",
    "transformed(x^3 - 1, x, x + 1)", "transformed(x^3 - w, x, x + 1, w)", "transformed(x - 1, x, x + 1, w)",
    "transformed(x^3 - 1, x, k x + 1, w)", "transformed(sin(x), x, x + 1, w)", "transformed(x^3 - 1, x, y + 1, w)",
])
def test_a_change_that_is_not_linear_or_is_written_wrongly_is_refused(text):
    with pytest.raises(ValueError):
        parse_roots(text)


def test_roots_are_only_read_in_roots_mode():
    for text in (f"roots({CUBIC}, x, alpha + beta + gamma)", "transformed(x^2 - 1, x, x + 1, w)", "alpha + 1"):
        with pytest.raises(ValueError):
            parse(text)
    assert not run_check({"id": "x", "kind": "value", "expression": f"roots({CUBIC}, x, alpha beta gamma)",
                          "answer": "7"})["ok"]


# ---- the check kinds ------------------------------------------------------------------------------

def run(kind, **fields):
    return run_check({"id": "r", "kind": kind, **fields})


def test_roots_value_checks_a_number_with_the_usual_rounding():
    sum_of_squares = f"roots({CUBIC}, x, alpha^2 + beta^2 + gamma^2)"
    assert run("roots_value", expression=sum_of_squares, answer="-6")["ok"]
    assert not run("roots_value", expression=sum_of_squares, answer="6")["ok"]
    reciprocals = f"roots({CUBIC}, x, 1/alpha + 1/beta + 1/gamma)"
    assert run("roots_value", expression=reciprocals, answer="5/7")["ok"]
    assert run("roots_value", expression=reciprocals, answer="0.71", decimal_places=2)["ok"]
    assert not run("roots_value", expression=reciprocals, answer="0.72", decimal_places=2)["ok"]
    assert run("roots_value", expression=reciprocals, answer="0.714", tolerance=0.001)["ok"]
    lettered = "roots(x^2 + p x + q, x, alpha + beta)"
    assert not run("roots_value", expression=lettered, answer="1", decimal_places=0)["ok"]


def test_roots_expression_checks_an_expression_exactly_and_an_equation_up_to_a_multiple():
    new = "transformed(x^3 - 2x^2 + 5x - 7, x, 2x, w)"
    # Asked for as an expression: the same expression, nothing else.
    assert run("roots_expression", expression=new, answer="w^3 - 4w^2 + 20w - 56")["ok"]
    assert not run("roots_expression", expression=new, answer="2w^3 - 8w^2 + 40w - 112")["ok"]
    # Asked for as an equation (the item writes "= 0"): any non-zero multiple, however arranged.
    equation = f"{new} = 0"
    for answer in ["w^3 - 4w^2 + 20w - 56 = 0", "2w^3 - 8w^2 + 40w - 112 = 0", "w^3 + 20w = 4w^2 + 56",
                   "0 = 56 - 20w + 4w^2 - w^3", "(w^3 - 4w^2 + 20w - 56)/8 = 0"]:
        assert run("roots_expression", expression=equation, answer=answer)["ok"], answer
    for answer in ["w^3 - 4w^2 + 20w + 56 = 0", "0 = 0", "w^3 - 4w^2 + 20w - 56 = w", "w = 2",
                   "(w^3 - 4w^2 + 20w - 56)(w - 1) = 0", "w^3 - 4w^2 + 20w - 56 = 0 = 0"]:
        assert not run("roots_expression", expression=equation, answer=answer)["ok"], answer
    lettered = "roots(x^2 + p x + q, x, alpha^2 + beta^2)"
    assert run("roots_expression", expression=lettered, answer="p^2 - 2q")["ok"]
    assert not run("roots_expression", expression=lettered, answer="p^2 - q")["ok"]


def test_the_question_decides_whether_the_answer_is_an_equation_not_the_person_answering():
    new = "transformed(x^3 - 2x^2 + 5x - 7, x, 2x, w)"
    lettered = "roots(x^2 + p x + q, x, alpha^2 + beta^2)"
    # An expression is asked for: writing "= 0" after it claims something else, so it is wrong.
    assert not run("roots_expression", expression=lettered, answer="p^2 - 2q = 0")["ok"]
    assert not run("roots_expression", expression=new, answer="w^3 - 4w^2 + 20w - 56 = 0")["ok"]
    # An equation is asked for: the polynomial on its own is not an equation.
    assert not run("roots_expression", expression=f"{new} = 0", answer="w^3 - 4w^2 + 20w - 56")["ok"]
    # The item may write the polynomial as an equation inside the brackets as well.
    inside = "transformed(x^3 - 2x^2 + 5x - 7 = 0, x, 2x, w) = 0"
    assert run("roots_expression", expression=inside, answer="w^3 - 4w^2 + 20w - 56 = 0")["ok"]
    assert roots_equal("roots(x^3 + 5x = 2x^2 + 7, x, alpha + beta + gamma)", "2")


def test_an_answer_may_not_just_repeat_what_it_was_asked_for():
    new = "transformed(x^3 - 2x^2 + 5x - 7, x, 2x, w)"
    assert not run("roots_expression", expression=new, answer=new)["ok"]
    assert not run("roots_expression", expression=f"{new} = 0", answer=f"{new} = 0")["ok"]
    value = f"roots({CUBIC}, x, alpha beta gamma)"
    assert not run("roots_value", expression=value, answer=value)["ok"]
    assert not run("roots_value", expression=value, answer="alpha beta gamma")["ok"]


# ---- lines of working -----------------------------------------------------------------------------

def working(lines, **expected):
    return check_working(lines, {"mode": "roots", **expected})


def test_working_towards_a_value():
    result = working(["2^2 - 2*5", "4 - 10", "-6"], expression=f"roots({CUBIC}, x, alpha^2 + beta^2 + gamma^2)")
    assert result.first_wrong_line is None and result.final_answer_correct
    wrong = working(["2^2 - 2*5", "6"], expression=f"roots({CUBIC}, x, alpha^2 + beta^2 + gamma^2)")
    assert wrong.first_wrong_line == 1 and not wrong.final_answer_correct


def test_working_towards_a_new_equation():
    new = "transformed(x^3 - 2x^2 + 5x - 7, x, 2x, w) = 0"
    result = working(["(w/2)^3 - 2(w/2)^2 + 5(w/2) - 7 = 0", "w^3/8 - w^2/2 + 5w/2 - 7 = 0", "w^3 - 4w^2 + 20w - 56 = 0"],
                     expression=new)
    assert result.first_wrong_line is None and result.final_answer_correct
    slip = working(["w^3/8 - w^2/2 + 5w/2 - 7 = 0", "w^3 - 4w^2 + 20w - 7 = 0"], expression=new)
    assert slip.first_wrong_line == 1 and not slip.final_answer_correct
    assert not working(["w^3 - 4w^2 + 20w - 56"], expression=new).final_answer_correct       # not an equation
    assert not working(["0 = 0"], expression=new).final_answer_correct
    as_expression = "transformed(x^3 - 2x^2 + 5x - 7, x, 2x, w)"
    assert working(["w^3 - 4w^2 + 20w - 56"], expression=as_expression).final_answer_correct
    assert not working(["w^3 - 4w^2 + 20w - 56 = 0"], expression=as_expression).final_answer_correct
    assert working(["x = 1", "x = 1"]).final_answer_correct is None


def test_an_expression_never_follows_from_an_equation_or_the_other_way_round():
    assert working(["w^3 - 8", "w^3 - 8 = 0"]).first_wrong_line == 1
    assert working(["w^3 - 8 = 0", "w^3 - 8"]).first_wrong_line == 1


def test_roots_working_has_an_expression_as_its_answer_and_no_form():
    for expected in [{"solutions": ["1"]}, {"expression": "w", "form": "factorised"}]:
        with pytest.raises(ValueError):
            working(["w"], **expected)
    with pytest.raises(ValueError):
        working([], expression="w")
    with pytest.raises(ValueError):
        working(["w"] * 51, expression="w")


def test_the_api_takes_roots_working():
    from fastapi.testclient import TestClient

    from app.main import app

    client = TestClient(app)
    reply = client.post("/check-working", json={
        "lines": ["w^3/8 - w^2/2 + 5w/2 - 7 = 0", "w^3 - 4w^2 + 20w - 56 = 0"],
        "expected": {"mode": "roots", "expression": "transformed(x^3 - 2x^2 + 5x - 7, x, 2x, w) = 0"}})
    assert reply.status_code == 200
    assert reply.json()["first_wrong_line"] is None and reply.json()["final_answer_correct"] is True
    for expected in [{"mode": "roots", "expression": "w", "form": "factorised"}, {"mode": "roots", "solutions": ["1"]}]:
        assert client.post("/check-working", json={"lines": ["w"], "expected": expected}).status_code == 422


# ---- assumptions about the input, each pinned (assumptions table, lead 2026-12-01) ----------------

QUARTIC = "x^4 - 2x^3 - x^2 + 3x + 5"
CUBIC = "x^3 - 2x^2 + 5x - 7"


@pytest.mark.parametrize("expression", [
    "alpha^50 + beta^50 + gamma^50 + delta^50", "alpha^30 + beta^30 + gamma^30 + delta^30",
    "(alpha + beta + gamma + delta)^50", "(alpha beta gamma delta)^20", "alpha^17 + beta^17 + gamma^17 + delta^17",
    "(alpha + 1)^9 (beta + 1)^9 (gamma + 1)^9 (delta + 1)^9", "((alpha + beta + gamma + delta)^5)^4",
    "1/(alpha^40 + beta^40 + gamma^40 + delta^40)", "(alpha^9 + beta^9 + gamma^9 + delta^9)^2",
])
def test_an_expression_of_too_high_a_degree_in_the_roots_is_refused_before_any_work(expression):
    import time

    started = time.monotonic()
    with pytest.raises(ValueError, match="degree"):
        parse_roots(f"roots({QUARTIC}, x, {expression})")
    assert time.monotonic() - started < 1, expression


@pytest.mark.parametrize("expression", [
    "alpha^16 + beta^16 + gamma^16 + delta^16", "(alpha + beta + gamma + delta)^16", "(alpha beta gamma delta)^4",
    "(alpha + 1)^4 (beta + 1)^4 (gamma + 1)^4 (delta + 1)^4", "(alpha^2 + beta^2 + gamma^2 + delta^2)^8",
    "1/alpha^16 + 1/beta^16 + 1/gamma^16 + 1/delta^16",
])
def test_the_highest_degree_allowed_is_worked_out_in_reasonable_time_and_is_right(expression):
    """The value from the coefficients equals the value from the actual roots, to 30 digits."""
    import time

    from sympy import Poly, Symbol, sympify

    started = time.monotonic()
    value = parse_roots(f"roots({QUARTIC}, x, {expression})")
    assert time.monotonic() - started < 10, expression
    names = [Symbol(n) for n in ("alpha", "beta", "gamma", "delta")]
    numbers = Poly(sympify(QUARTIC.replace("^", "**").replace("2x", "2*x").replace("3x", "3*x")), Symbol("x")).nroots(n=40)
    text = expression.replace("^", "**").replace(") (", ")*(").replace("4 (", "4*(").replace("alpha beta gamma delta", "alpha*beta*gamma*delta")
    direct = sympify(text, locals={str(n): n for n in names}).subs(dict(zip(names, numbers))).evalf(40)
    assert abs(direct - value) < 10 ** -20 * max(1, abs(value)), (expression, value, direct)


@pytest.mark.parametrize("text", [
    "roots(x^2 + 3x + 1/0, x, alpha + beta)", "roots(x^2 + (0/0)x + 1, x, alpha beta)",
    "roots(x^2/0 + 3x + 1, x, alpha + beta)", "roots(x^2 + 3x + 1, x, alpha + beta + 1/0)",
    "transformed(x^3 + 1, x, x/0, w)", "transformed(x^3 + 1, x, 2x + 1/0, w)", "transformed(x^3 + 1/0, x, 2x, w)",
    "1/0", "roots(x^2 + 3x + 1, x, alpha + beta)/0",
])
def test_a_value_or_a_coefficient_that_is_not_a_number_is_refused_everywhere(text):
    with pytest.raises(ValueError):
        parse_roots(text)
    assert run_check({"id": "v", "kind": "roots_value", "expression": text, "answer": "-3"})["ok"] is False
    assert run_check({"id": "e", "kind": "roots_expression", "expression": text, "answer": "-3"})["ok"] is False


def test_letters_in_the_coefficients_stand_for_values_where_the_equation_keeps_its_degree_and_the_answer_exists():
    """Known limit, stated: the engine answers for the general case; the question must say a is not 0,
    or q is not 0. What is 0 for every value is always refused."""
    assert roots_equal("roots(k x^2 + x + 1, x, alpha + beta)", "-1/k")
    assert roots_equal("roots(x^2 + p x + q, x, 1/alpha + 1/beta)", "-p/q")
    for text in ["roots(x^2 + 3x, x, 1/alpha + 1/beta)", "roots(x^2 + 3x + 1, x, (alpha + beta)/(alpha beta - 1))",
                 "roots(x^2 + p x + q - q, x, 1/alpha + 1/beta)"]:
        with pytest.raises(ValueError, match="not defined"):
            parse_roots(text)
    # A leading coefficient that is 0 for every value leaves a polynomial of lower degree.
    assert roots_equal("roots((k - k) x^3 + x^2 + x + 1, x, alpha + beta)", "-1")
    with pytest.raises(ValueError, match="quadratic, cubic or quartic"):
        parse_roots("roots((k - k) x^2 + x + 1, x, alpha)")


@pytest.mark.parametrize("answer", [
    "x^3 - 4x^2 + 20x - 56 = 0",                       # the right equation in the wrong letter
    "(w^3 - 4w^2 + 20w - 56)/w = 0",                   # multiplied through by something that is not a number
    "(w^3 - 4w^2 + 20w - 56)^2 = 0", "w(w^3 - 4w^2 + 20w - 56) = 0", "k(w^3 - 4w^2 + 20w - 56) = 0",
    "(w^3 - 4w^2 + 20w - 56)/0 = 0", "0(w^3 - 4w^2 + 20w - 56) = 0",
])
def test_an_equation_is_right_only_as_a_number_times_the_expected_one(answer):
    equation = "transformed(x^3 - 2x^2 + 5x - 7, x, 2x, w) = 0"
    assert not run("roots_expression", expression=equation, answer=answer)["ok"], answer
    try:
        assert check_working([answer], {"mode": "roots", "expression": equation}).final_answer_correct is False
    except ValueError:
        assert "/0" in answer      # a line that is not a number is an error, never a pass


@pytest.mark.parametrize("text", [
    # x^2 - x has the roots 0 and 1: dividing by a root is not defined, however it cancels.
    "roots(x^2 - x, x, (1/alpha)(alpha))",
    "roots(x^2 - x, x, alpha/alpha + beta/beta)",
    "roots(x^2 - x, x, alpha^-1 beta^-1 alpha beta)",
    "roots(x^2 - x, x, (alpha beta)/(alpha beta))",
    "roots(x^2 - x, x, (alpha + beta)/(alpha beta) - (alpha + beta)/(alpha beta))",
    "roots(x^2 - x, x, 0/(alpha beta))",
    "roots(x^3 - x, x, alpha beta gamma/(alpha beta gamma))",
    # x^2 - 3x + 2 has alpha + beta = 3.
    "roots(x^2 - 3x + 2, x, (alpha + beta - 3)/(alpha + beta - 3))",
    "roots(x^2 - 3x + 2, x, 1/(alpha + beta - 3) - 1/(alpha + beta - 3))",
    "roots(x^2 - 3x + 2, x, (alpha - 1)(beta - 1)/((alpha - 1)(beta - 1)))",
    "2 + roots(x^2 - x, x, (1/alpha)(alpha))",
])
def test_an_expression_that_divides_by_zero_at_the_roots_has_no_value_even_when_it_cancels(text):
    # Whether the expression is defined is decided from it AS WRITTEN: every written denominator
    # must be non-zero for the roots, whichever root each name stands for.
    with pytest.raises(ValueError, match="not defined for these roots"):
        parse_roots(text)


@pytest.mark.parametrize("text,value", [
    ("roots(x^2 - 3x + 2, x, (1/alpha)(alpha))", "1"),
    ("roots(x^2 - 3x + 2, x, 1/alpha + 1/beta)", "3/2"),
    ("roots(x^2 - 3x + 2, x, alpha/beta + beta/alpha)", "5/2"),
    ("roots(x^2 - 3x + 2, x, (alpha + beta)/(alpha beta))", "3/2"),
    ("roots(x^2 - 3x + 2, x, 1/(alpha + beta))", "1/3"),
    ("roots(x^3 - 6x^2 + 11x - 6, x, 1/alpha + 1/beta + 1/gamma)", "11/6"),
    ("roots(a x^2 + b x + c, x, 1/alpha + 1/beta)", "-b/c"),
    ("roots(x^2 - 3x + 2, x, (alpha + beta)/2)", "3/2"),
])
def test_a_quotient_that_is_defined_at_the_roots_is_still_worked_out(text, value):
    assert roots_equal(text, value)


@pytest.mark.parametrize("text", [
    "roots((x+a+b+c+d+f+g+h)^50, x, alpha+beta)",                 # the polynomial itself
    "roots((a+b+c+d+f+g+h+k)^30 x^2 + x + 1, x, alpha+beta)",     # a coefficient
    "roots(x^2+x+1, x, (alpha+beta+a+b+c+d+f+g)^16)",             # letters beside the roots
    "roots(x^2+x+1, x, 1/((alpha+a+b+c+d+f+g+h)^12 + (beta+a+b+c+d+f+g+h)^12))",
    "transformed((x+a+b+c+d+f+g+h)^50, x, 2x+1, w)",
    "transformed(x^2+x+1, x, (x+a+b+c+d+f+g+h)^40, w)",
])
def test_what_would_take_too_long_to_multiply_out_is_refused_before_any_work(text):
    # Each fits in the length allowed and would multiply out to millions of terms. The size is
    # bounded from the expression as it stands, before anything is multiplied out.
    import time
    started = time.monotonic()
    with pytest.raises(ValueError, match="too large"):
        parse_roots(text)
    assert time.monotonic() - started < 2


@pytest.mark.parametrize("text, value", [
    ("roots(x^2-3x+2, x, (alpha^3-beta^3)/(alpha-beta))", 7),          # alpha^2 + alpha beta + beta^2
    ("roots(x^2-3x+2, x, (alpha^2-beta^2)/(alpha-beta))", 3),
    ("roots(x^2-3x+2, x, (alpha-beta)/(alpha^3-beta^3))", Rational(1, 7)),
    ("roots(x^2-3x+2, x, (alpha-beta)^3/(alpha-beta))", 1),
])
def test_a_quotient_whose_top_and_bottom_change_sign_together_is_a_function_of_the_roots(text, value):
    assert parse_roots(text) == value


@pytest.mark.parametrize("text", [
    "roots(x^2-2x+1, x, (alpha^3-beta^3)/(alpha-beta))",   # equal roots: 0/0 as written
    "roots(x^2-3x+2, x, (alpha^3-beta^3)/(alpha+beta))",   # changes sign when the roots are renamed
])
def test_such_a_quotient_still_needs_its_written_bottom_not_to_be_zero_and_the_whole_not_to_change(text):
    with pytest.raises(ValueError):
        parse_roots(text)
