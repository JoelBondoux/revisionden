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


# ---- model-solution working with a modulus (Codex review on #490) -----------------------------

from app.working import check_working  # noqa: E402


def test_working_that_solves_a_modulus_equation_is_followed_line_by_line():
    result = check_working(["|2x - 1| = 5", "2x - 1 = 5 or 2x - 1 = -5", "x = 3 or x = -2"],
                           {"solutions": ["3", "-2"]})
    assert result.first_wrong_line is None
    assert result.final_answer_correct


def test_working_that_loses_a_modulus_solution_is_caught_at_that_line():
    result = check_working(["|2x - 1| = 5", "2x - 1 = 5", "x = 3"], {"solutions": ["3", "-2"]})
    assert result.first_wrong_line == 1
    assert not result.final_answer_correct


def test_a_step_with_a_modulus_on_either_side_is_compared_over_the_real_numbers():
    assert check_working(["|x| = 2", "x^2 = 4", "x = 2 or x = -2"], {"solutions": ["2", "-2"]}).first_wrong_line is None
    # |x| = 2 to x^4 = 16 follows over the reals. The next step has no modulus, so it is compared
    # over the complex numbers as before, where x^4 = 16 has 2i and -2i as well.
    assert check_working(["|x| = 2", "x^4 = 16", "x = 2 or x = -2"], {"solutions": ["2", "-2"]}).first_wrong_line == 2
    assert check_working(["|x| = 2", "x = 2"], {"solutions": ["2", "-2"]}).first_wrong_line == 1


def test_a_modulus_equation_with_no_real_solution_does_not_follow_to_a_value():
    assert check_working(["|x| = -3", "x = 3"], {"solutions": ["3"]}).first_wrong_line == 1


def test_working_without_a_modulus_is_still_compared_over_the_complex_numbers():
    assert check_working(["x^4 = 16", "x^2 = 4", "x = 2 or x = -2"], {"solutions": ["2", "-2"]}).first_wrong_line == 1


def test_the_content_checker_validates_a_modulus_model_solution():
    result = run_check({"id": "w1", "kind": "working", "lines": ["|x + 3| = 7", "x + 3 = 7 or x + 3 = -7",
                                                                 "x = 4 or x = -10"],
                        "expected": {"solutions": ["4", "-10"]}})
    assert result == {"id": "w1", "ok": True}


# ---- a modulus that cancels (Codex review on #490, fixed in #498) ------------------------------

def test_a_modulus_on_both_sides_still_means_the_equation_is_about_real_numbers():
    # |x| cancels when the sides are subtracted, leaving x^2 + 1 = 0, which has no real solution.
    assert solutions_match("|x| + x^2 = |x| - 1", [])
    assert solutions_match("abs(x) + x^2 = abs(x) - 1", [])
    assert not solutions_match("|x| + x^2 = |x| - 1", ["1"])
    assert solutions_match("|x| + x^2 = |x| + 4", ["2", "-2"])


def test_a_modulus_that_cancels_inside_one_side_still_counts():
    assert solutions_match("|x| - |x| + x^2 + 1 = 0", [])
    assert solutions_match("x^4 = 16 + |x| - |x|", ["2", "-2"])


def test_an_answer_key_that_lists_imaginary_roots_for_a_modulus_equation_is_refused():
    # Without a modulus, x^4 = 16 is solved over the complex numbers and needs all four roots...
    assert not solutions_match("x^4 = 16", ["2", "-2"])
    # ...but with one, only the real roots are solutions, so a key with anything else is wrong.
    assert solutions_match("x^4 + |x| = 16 + |x|", ["2", "-2"])
    assert not solutions_match("x^4 + |x| = 16 + |x|", ["2", "-2", "2*sqrt(-1)", "-2*sqrt(-1)"])
    result = run_check({"id": "k", "kind": "solve", "equation": "|x| + x^2 = |x| - 1",
                        "solutions": ["sqrt(-1)", "-sqrt(-1)"]})
    assert result["ok"] is False


def test_working_lines_whose_modulus_cancels_are_compared_over_the_real_numbers():
    result = check_working(["|x| + x^4 = |x| + 16", "x = 2 or x = -2"], {"solutions": ["2", "-2"]})
    assert result.first_wrong_line is None and result.final_answer_correct
    lost = check_working(["|x| + x^4 = |x| + 16", "x = 2"], {"solutions": ["2", "-2"]})
    assert lost.first_wrong_line == 1
