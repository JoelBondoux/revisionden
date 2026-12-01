"""Red/green tests for the modulus of real expressions: abs(...) and |...| (workstream S7)."""
import pytest

from app.content_check import run_check
from app.equivalence import are_equivalent, parse, solutions_match


@pytest.mark.parametrize(
    "a,b",
    [
        ("abs(-3)", "3"),
        ("|-3|", "3"),
        ("|2x - 1|", "abs(2x - 1)"),
        ("|2x - 1|", "|1 - 2x|"),
        ("|3 - 7| + |2|", "6"),
        ("2|x|", "|2x|"),
        ("|abs(x) - 3|", "abs(abs(x) - 3)"),
        ("|x - 1||x + 1|", "|x^2 - 1|"),
    ],
)
def test_a_modulus_compares_equal_to_the_same_modulus_written_another_way(a, b):
    assert are_equivalent(a, b)


@pytest.mark.parametrize(
    "a,b",
    [
        ("|2x - 1|", "2x - 1"),
        ("|x|", "x"),
        ("|x|", "-x"),
        ("|x + 1|", "|x| + 1"),
        ("|-3|", "-3"),
    ],
)
def test_a_modulus_is_not_the_expression_inside_it(a, b):
    assert not are_equivalent(a, b)


def test_letters_are_not_assumed_real_so_a_squared_modulus_is_not_the_square():
    # True for real x only. The engine's letters carry no assumption, so it does not claim this.
    assert not are_equivalent("|x|^2", "x^2")


def test_bars_and_abs_parse_to_the_same_expression():
    assert parse("|2x - 1|") == parse("abs(2x - 1)")


@pytest.mark.parametrize("text", ["|x", "x|", "|x| + |", "||", "| |", "|+x|", "|x -|", "3 |* x|"])
def test_unbalanced_or_empty_bars_are_refused(text):
    with pytest.raises(ValueError):
        parse(text)


@pytest.mark.parametrize("text", ["||x| - 3|", "|x - |y||", "||x||"])
def test_bars_nested_inside_bars_are_refused_because_they_can_be_read_two_ways(text):
    # "||x| - 3|" could be |(|x| - 3)| or (||) x (| - 3|): write the inner one as abs(...).
    with pytest.raises(ValueError):
        parse(text)


@pytest.mark.parametrize("text", ["absx", "abs", "ab(x)", "Abs(x)"])
def test_only_the_name_abs_followed_by_brackets_is_a_modulus(text):
    with pytest.raises(ValueError):
        parse(text)


def test_the_length_limit_still_applies_to_an_expression_with_bars():
    with pytest.raises(ValueError):
        parse("|" + "x + " * 60 + "1|")


def test_a_modulus_equation_is_solved_for_real_values():
    assert solutions_match("|2x - 1| = 5", ["3", "-2"])
    assert not solutions_match("|2x - 1| = 5", ["3"])


def test_a_numeric_item_can_use_a_modulus_in_its_check():
    result = run_check({"id": "m1", "kind": "value", "expression": "|3 - 7|", "answer": "4"})
    assert result == {"id": "m1", "ok": True}
    wrong = run_check({"id": "m2", "kind": "value", "expression": "abs(3 - 7)", "answer": "-4"})
    assert wrong["ok"] is False


def test_expressions_without_a_modulus_are_read_as_before():
    assert are_equivalent("2*(x + 3)", "2x + 6")
    assert parse("2x") == parse("2*x")
