"""Working-lines checker: finds the first line that does not follow from the one before."""
import pytest

from app.working import check_working


def test_a_correct_linear_chain_has_no_wrong_line():
    result = check_working(["2x + 3 = 7", "2x = 4", "x = 2"])
    assert result.first_wrong_line is None


def test_a_sign_slip_is_reported_on_the_line_where_it_happens():
    result = check_working(["2x + 3 = 7", "2x = 7 + 3", "x = 5"])
    assert result.first_wrong_line == 1


def test_a_sign_slip_when_expanding_a_negative_bracket_is_caught():
    result = check_working(["5 - 2(x - 3) = 1", "5 - 2x - 6 = 1", "-2x = 2", "x = -1"])
    assert result.first_wrong_line == 1


def test_a_correct_factorisation_passes():
    result = check_working(["x^2 + 5x + 6", "(x + 2)(x + 3)"])
    assert result.first_wrong_line is None


def test_a_wrong_factorisation_is_caught():
    result = check_working(["x^2 + 5x + 6", "(x + 1)(x + 6)"])
    assert result.first_wrong_line == 1


def test_a_wrong_expansion_of_a_square_is_caught():
    result = check_working(["(x + 3)^2", "x^2 + 9"])
    assert result.first_wrong_line == 1


def test_a_correct_expansion_passes():
    result = check_working(["(x + 3)^2", "(x + 3)(x + 3)", "x^2 + 6x + 9"])
    assert result.first_wrong_line is None


def test_fraction_steps_that_are_right_pass():
    result = check_working(["x/2 + x/3 = 5", "3x/6 + 2x/6 = 5", "5x/6 = 5", "5x = 30", "x = 6"])
    assert result.first_wrong_line is None


def test_adding_fractions_by_adding_denominators_is_caught():
    result = check_working(["x/2 + x/3 = 5", "2x/5 = 5", "x = 25/2"])
    assert result.first_wrong_line == 1


def test_a_quadratic_solved_by_factorising_with_two_roots_passes():
    result = check_working(
        ["3x^2 + 5x - 2 = 0", "(3x - 1)(x + 2) = 0", "x = 1/3 or x = -2"],
        expected={"solutions": ["1/3", "-2"]},
    )
    assert result.first_wrong_line is None
    assert result.final_answer_correct is True


def test_losing_a_root_when_square_rooting_is_caught():
    result = check_working(["x^2 = 9", "x = 3"])
    assert result.first_wrong_line == 1


def test_rearranging_a_formula_with_two_letters_passes():
    result = check_working(["y = 2x + 3", "y - 3 = 2x", "x = (y - 3)/2"])
    assert result.first_wrong_line is None


def test_a_wrong_rearrangement_is_caught():
    result = check_working(["y = 2x + 3", "y + 3 = 2x"])
    assert result.first_wrong_line == 1


def test_switching_from_an_expression_to_an_equation_is_reported():
    result = check_working(["x^2 + 5x + 6", "x = 2"])
    assert result.first_wrong_line == 1


def test_final_answer_is_wrong_when_the_chain_ends_on_the_wrong_value():
    result = check_working(["2x + 3 = 7", "2x = 10", "x = 5"], expected={"solutions": ["2"]})
    assert result.first_wrong_line == 1
    assert result.final_answer_correct is False


def test_final_answer_is_not_correct_until_the_unknown_is_on_its_own():
    result = check_working(["2x + 3 = 7", "2x = 4"], expected={"solutions": ["2"]})
    assert result.first_wrong_line is None
    assert result.final_answer_correct is False


def test_final_expression_is_checked_against_the_expected_expression():
    result = check_working(["x^2 + 5x + 6", "(x + 2)(x + 3)"], expected={"expression": "(x+3)(x+2)"})
    assert result.final_answer_correct is True


def test_an_unfactorised_final_line_is_not_accepted_when_factorised_form_is_required():
    result = check_working(
        ["x^2 + 5x + 6", "x^2 + 2x + 3x + 6"],
        expected={"expression": "(x+2)(x+3)", "form": "factorised"},
    )
    assert result.first_wrong_line is None
    assert result.final_answer_correct is False


def test_an_unexpanded_final_line_is_not_accepted_when_expanded_form_is_required():
    result = check_working(
        ["(x + 3)^2", "(x + 3)(x + 3)"],
        expected={"expression": "x^2 + 6x + 9", "form": "expanded"},
    )
    assert result.final_answer_correct is False
    result = check_working(
        ["(x + 3)^2", "x^2 + 6x + 9"],
        expected={"expression": "x^2 + 6x + 9", "form": "expanded"},
    )
    assert result.final_answer_correct is True


def test_a_factorised_final_line_is_accepted_when_factorised_form_is_required():
    result = check_working(
        ["x^2 + 5x + 6", "(x + 2)(x + 3)"],
        expected={"expression": "(x+2)(x+3)", "form": "factorised"},
    )
    assert result.final_answer_correct is True


def test_final_answer_correctness_is_unknown_without_an_expected_answer():
    assert check_working(["2x = 4", "x = 2"]).final_answer_correct is None


def test_an_expected_expression_does_not_match_an_equation_line():
    result = check_working(["2x = 4", "x = 2"], expected={"expression": "2"})
    assert result.final_answer_correct is False


def test_expected_solutions_do_not_match_an_expression_line():
    result = check_working(["2 + 2", "4"], expected={"solutions": ["4"]})
    assert result.final_answer_correct is False


def test_a_final_line_stating_the_declared_subject_is_the_answer():
    expected = {"expression": "(v - u)/a", "subject": "t"}
    result = check_working(["v = u + a t", "a t = v - u", "t = (v - u)/a"], expected=expected)
    assert result.first_wrong_line is None
    assert result.final_answer_correct is True


def test_with_a_declared_subject_a_step_may_not_divide_by_the_subject_itself():
    result = check_working(["a t = v - u", "a = (v - u)/t"],
                           expected={"expression": "(v - u)/a", "subject": "t"})
    assert result.first_wrong_line == 1  # divides by t, so it could lose t = 0
    result = check_working(["t - 1 = 0", "t^2 - t = 0"],
                           expected={"expression": "1", "subject": "t"})
    assert result.first_wrong_line == 1


def test_without_a_subject_dividing_by_a_letter_still_does_not_follow():
    assert check_working(["a t = v - u", "t = (v - u)/a"]).first_wrong_line == 1


def test_a_final_line_stating_a_different_letter_is_not_the_answer():
    result = check_working(["a t = v - u", "u = v - a t"],
                           expected={"expression": "v - a t", "subject": "t"})
    assert result.final_answer_correct is False


def test_without_a_declared_subject_an_equation_line_is_still_not_an_expression_answer():
    result = check_working(["a t = v - u", "t = (v - u)/a"], expected={"expression": "(v - u)/a"})
    assert result.final_answer_correct is False


def test_an_inverse_function_answer_follows_from_the_line_that_solves_for_it():
    expected = {"expression": "(x + 3)/2", "subject": "f^-1(x)"}
    result = check_working(["y = (x + 3)/2", "f^-1(x) = (x + 3)/2"], expected=expected)
    assert result.first_wrong_line is None
    assert result.final_answer_correct is True


def test_an_inverse_function_line_with_a_slip_is_caught():
    expected = {"expression": "(x + 3)/2", "subject": "f^-1(x)"}
    result = check_working(["y = (x + 3)/2", "f^-1(x) = (x - 3)/2"], expected=expected)
    assert result.first_wrong_line == 1
    assert result.final_answer_correct is False


def test_at_least_one_line_is_needed():
    with pytest.raises(ValueError):
        check_working([])


def test_too_many_lines_are_rejected():
    with pytest.raises(ValueError):
        check_working(["x = 1"] * 51)


@pytest.mark.parametrize(
    "line",
    [
        "__import__('os').system('ls') = 1",
        "exit() = 1",
        "x = = 2",
        "x == 2",
        "",
    ],
)
def test_unsafe_or_malformed_lines_are_rejected(line):
    with pytest.raises(ValueError):
        check_working(["x = 2", line])


def test_a_solved_value_may_be_in_other_letters():
    result = check_working(["x + a = 3a", "x = 2a"], expected={"solutions": ["2a"]})
    assert result.final_answer_correct is True
    result = check_working(["x + a = 3a", "x = 2a"], expected={"solutions": ["3a"]})
    assert result.final_answer_correct is False


def test_a_solved_value_never_contains_the_unknown_itself():
    result = check_working(["2x = x + a", "x = (x + a)/2"], expected={"solutions": ["a"]})
    assert result.final_answer_correct is False


def test_a_letter_answer_may_be_written_either_way_round():
    for final in ("a = x", "x = a"):
        result = check_working(["x + a = 2a", final], expected={"solutions": ["a"]})
        assert result.final_answer_correct is True, final


def test_many_repeated_letter_alternatives_try_only_a_bounded_number_of_readings(monkeypatch):
    # What "quickly" protected: a line of letter-to-letter alternatives (a = x) has several
    # readings each, so trying every combination grows exponentially. Repeats are dropped and
    # at most MAX_READINGS combinations are tried, so count the combinations rather than time
    # them (a wall-clock limit flaked on a busy CI runner).
    import app.working as working

    tried = []
    real_product = working.product

    def counting_product(*groups):
        for combination in real_product(*groups):
            tried.append(combination)
            yield combination

    monkeypatch.setattr(working, "product", counting_product)

    line = ", ".join(["a = x"] * 30)
    result = check_working(["x + a = 2a", line], expected={"solutions": ["2"]})
    assert result.final_answer_correct is False
    result = check_working(["x + a = 2a", line], expected={"solutions": ["a"]})
    assert result.final_answer_correct is True
    many = ", ".join(f"{a} = {b}" for a, b in zip("abcdefghijklm", "nopqrstuvwxyz"))
    result = check_working([many], expected={"solutions": list("abcdefghijklm")})
    assert result.final_answer_correct is True
    # 30 repeats are one equation; 13 different pairs keep one wanted reading each.
    assert len(tried) <= 2


def test_more_readings_than_the_limit_are_refused_without_trying_them(monkeypatch):
    import app.working as working

    tried = []
    monkeypatch.setattr(working, "product", lambda *groups: tried.append(groups) or iter(()))
    # Seven different pairs, each readable either way round and both readings wanted: 2^7 = 128
    # combinations, over MAX_READINGS (64), so none is tried and the answer is not accepted.
    letters = "abcdefg"
    others = "hijklmn"
    line = ", ".join(f"{a} = {b}" for a, b in zip(letters, others))
    result = check_working([line], expected={"solutions": list(letters + others)})
    assert working.MAX_READINGS < 2 ** len(letters)
    assert result.final_answer_correct is False
    assert tried == []


def test_decimals_in_working_are_compared_exactly_not_as_rounded_floats():
    # 600 × 1.6 × 10^8 and 6 × 1.6 × 10^10 differ in floating point but are the same number.
    result = check_working(["(6*10^2)*(1.6*10^8)", "(6*1.6)*10^(2+8)", "9.6*10^10"],
                           {"expression": "(6*10^2)*(1.6*10^8)"})
    assert result.first_wrong_line is None
    assert result.final_answer_correct is True


def test_a_wrong_decimal_step_is_still_caught():
    result = check_working(["(6*10^2)*(1.6*10^8)", "9.7*10^10"])
    assert result.first_wrong_line == 1


# F27: a line the engine cannot read is named, so the student can fix it (never marked wrong).
def test_an_unreadable_line_is_named_by_its_index():
    from app.working import UnreadableLine

    with pytest.raises(UnreadableLine) as raised:
        check_working(["x^2 = 9", "x = 3 @ 4"], {"solutions": ["3", "-3"]})
    assert raised.value.line == 1
    assert isinstance(raised.value, ValueError)


# F33 (lead, from a Codex review of the staging release): "factorised" means factorised fully over
# the integers, and "expanded" means no bracket is left, both judged on the line as written.


def _final(line: str, expression: str, form: str) -> bool | None:
    return check_working([line], expected={"expression": expression, "form": form}).final_answer_correct


def test_a_common_factor_left_inside_a_bracket_is_not_factorised_fully():
    assert _final("x(6x - 15)", "6x^2 - 15x", "factorised") is False
    assert _final("3(2x^2 - 5x)", "6x^2 - 15x", "factorised") is False


def test_the_unchanged_expression_times_one_is_not_factorised():
    assert _final("1*(6x^2 - 15x)", "6x^2 - 15x", "factorised") is False


def test_a_bracket_that_still_factorises_is_not_factorised_fully():
    assert _final("(x^2 - 4)(x + 1)", "(x - 2)(x + 2)(x + 1)", "factorised") is False


def test_fully_factorised_answers_are_accepted_in_any_order_or_sign_arrangement():
    assert _final("3x(2x - 5)", "6x^2 - 15x", "factorised") is True
    assert _final("x(2x - 5)3", "6x^2 - 15x", "factorised") is True
    assert _final("(x + 3)^2", "x^2 + 6x + 9", "factorised") is True
    assert _final("(x + 3)(x + 3)", "x^2 + 6x + 9", "factorised") is True
    assert _final("-3x(5 - 2x)", "6x^2 - 15x", "factorised") is True
    assert _final("(x - 2)(x + 2)(x + 1)", "(x^2 - 4)(x + 1)", "factorised") is True
    assert _final("2(x + 1)(x - 3)", "2x^2 - 4x - 6", "factorised") is True


def test_a_bracket_still_multiplied_out_is_not_expanded():
    assert _final("2(x - 1) + 1", "2x - 1", "expanded") is False
    assert _final("-(x + 1) + 3", "2 - x", "expanded") is False


def test_an_expanded_line_is_accepted():
    assert _final("2x - 1", "2x - 1", "expanded") is True
    assert _final("x^2 + 6x + 9", "(x + 3)^2", "expanded") is True


def test_a_factor_that_is_not_a_polynomial_is_left_as_written():
    assert _final("x*sqrt(x + 1)", "x*sqrt(x + 1)", "factorised") is True
    assert _final("x/(x + 1)", "x/(x + 1)", "factorised") is True


def test_a_bracket_inside_a_function_or_over_a_number_is_judged_correctly():
    assert _final("sqrt(x + 1) + 2", "sqrt(x + 1) + 2", "expanded") is True
    assert _final("(x + 1)/2", "x/2 + 1/2", "expanded") is False


# F33 follow-up (Codex on #595): bounded work, every supported function, and non-numbers.


def test_stacked_powers_in_a_factorised_answer_are_checked_without_repeating_each_factor():
    from app.equivalence import parse
    from app.working import _written_factors

    line = "((((1^50)^50)^50)^50)^50*3x(2x - 5)"
    # Each written factor is looked at once, however high the powers stack (not 50^5 copies).
    assert len(_written_factors(parse(line, evaluate=False))) <= 4
    assert _final(line, "6x^2 - 15x", "factorised") is True


def test_a_powered_bracket_is_one_factor_for_the_fully_factorised_check():
    assert _final("(x + 1)^50", "(x + 1)^50", "factorised") is True
    assert _final("(2x + 2)^3", "8(x + 1)^3", "factorised") is False


def test_a_bracket_inside_any_supported_function_is_not_a_bracket_to_expand():
    for name in ["sinh", "cosh", "tanh", "arsinh", "arcosh", "artanh", "arcsin", "sec", "cot"]:
        line = f"{name}(x + 1) + 2"
        assert _final(line, line, "expanded") is True, name


def test_a_non_number_in_the_line_or_the_expected_answer_is_never_marked_right():
    for line in ["x(1/0)", "1/0", "x*(0/0)"]:
        assert _final(line, "6x^2 - 15x", "factorised") is False, line
        assert _final(line, "2x - 1", "expanded") is False, line
    assert _final("3x(2x - 5)", "1/0", "factorised") is False
    assert _final("2x - 1", "0/0", "expanded") is False


def test_a_minus_sign_that_is_not_a_subtraction_does_not_make_a_bracket_a_sum():
    # Codex on #595: only a binary + or - inside the bracket makes it a sum to expand.
    assert _final("2(x^-1) + 3", "2/x + 3", "expanded") is True
    assert _final("2(x*-1) + 3", "3 - 2x", "expanded") is True
    assert _final("2(x - 1) + 1", "2x - 1", "expanded") is False
    assert _final("2(-x + 1) + 1", "3 - 2x", "expanded") is False
