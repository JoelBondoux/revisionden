"""Opt-in A-Level reading of expressions: Euler's number and real roots only."""
from sympy import E, Symbol

from app.equivalence import are_equivalent, parse, solutions_match


def test_e_is_a_letter_by_default_and_eulers_number_on_request():
    assert parse("e^2") == Symbol("e") ** 2
    assert parse("e^2", euler=True) == E**2
    assert parse("2e x", euler=True) == 2 * E * Symbol("x")
    # Only the letter on its own: exp and other names are untouched.
    assert parse("exp(2)", euler=True) == E**2


def test_equivalence_can_read_e_as_eulers_number():
    assert not are_equivalent("ln(e^3)", "3")
    assert are_equivalent("ln(e^3)", "3", euler=True)
    assert are_equivalent("e^(ln(5))", "5", euler=True)
    assert not are_equivalent("ln(e^3)", "4", euler=True)


def test_solutions_can_be_limited_to_real_roots():
    assert not solutions_match("x^3 = 8", ["2"])
    assert solutions_match("x^3 = 8", ["2"], real=True)
    assert solutions_match("x^4 = 16", ["2", "-2"], real=True)
    assert not solutions_match("x^4 = 16", ["2"], real=True)
    # No real roots at all: nothing to list, so any listed answer is wrong.
    assert not solutions_match("x^2 + 1 = 0", ["1"], real=True)
