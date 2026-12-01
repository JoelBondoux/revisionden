"""Red/green tests for complex mode (workstream S7): opt-in, so ``i`` is the imaginary unit only
when a check asks for it. Everywhere else ``i`` stays an ordinary letter."""
import pytest

from app.complex_numbers import (
    complex_equal,
    in_complex_form,
    parse_complex,
    roots_match,
)
from app.content_check import run_check
from app.equivalence import are_equivalent, parse, solutions_match


# ---- i is the imaginary unit only in complex mode -------------------------------------------

def test_outside_complex_mode_i_is_an_ordinary_letter():
    # GCSE and A-Level Maths items use i as an unknown (for example a counter or a current).
    assert not are_equivalent("i^2", "-1")
    assert are_equivalent("2i + 3i", "5i")
    assert are_equivalent("i*i", "i^2")
    assert parse("i").free_symbols == {parse("i")}
    assert solutions_match("2i + 6 = 0", ["-3"], "i")


def test_the_real_check_kinds_never_switch_to_complex_mode():
    assert run_check({"id": "a", "kind": "value", "expression": "i^2", "answer": "-1"})["ok"] is False
    assert run_check({"id": "b", "kind": "identity", "equation": "i^2 = -1"})["ok"] is False
    real = run_check({"id": "c", "kind": "solve", "equation": "x^2 + 4 = 0", "solutions": ["2i", "-2i"]})
    assert real["ok"] is False


def test_in_complex_mode_i_squared_is_minus_one():
    assert complex_equal("i^2", "-1")
    assert complex_equal("i^7", "-i")


# ---- a + bi equivalence ----------------------------------------------------------------------

@pytest.mark.parametrize(
    "a,b",
    [
        ("(3 + 4i) + (2 - 7i)", "5 - 3i"),
        ("(2 + 3i)(1 - 4i)", "14 - 5i"),
        ("(3 + 4i)/(1 - 2i)", "-1 + 2i"),
        ("-1 + 2i", "2i - 1"),
        ("(1 + 3i)/(2 - i)", "-1/5 + (7/5)i"),
        ("(1 + 3i)/(2 - i)", "-0.2 + 1.4i"),
        ("(1 - i)^6", "8i"),
        ("3 + 0i", "3"),
    ],
)
def test_complex_numbers_compare_equal_however_they_are_written(a, b):
    assert complex_equal(a, b)


@pytest.mark.parametrize(
    "a,b",
    [
        ("(3 + 4i)/(1 - 2i)", "-1 - 2i"),
        ("(2 + 3i)(1 - 4i)", "2 - 12i"),
        ("3 + 4i", "4 + 3i"),
        ("3 + 4i", "3 - 4i"),
        ("8i", "-8i"),
    ],
)
def test_different_complex_numbers_do_not_compare_equal(a, b):
    assert not complex_equal(a, b)


def test_complex_input_is_still_limited_to_safe_maths():
    for text in ["__import__('os')", "3 + 4i; 1", "x" * 300, "9^9^9", "foo(2)", "arg", "", "2e5 + i"]:
        with pytest.raises(ValueError):
            parse_complex(text)


# ---- modulus and argument --------------------------------------------------------------------

@pytest.mark.parametrize(
    "expression,value",
    [
        ("abs(3 + 4i)", "5"),
        ("|-6 + 8i|", "10"),
        ("abs(2 - 3i)", "sqrt(13)"),
        ("abs((3 + 4i)(1 - i))", "5*sqrt(2)"),
        ("arg(1 + i)", "pi/4"),
        ("arg(-1 + sqrt(3)i)", "2pi/3"),
        ("arg(-2 - 2i)", "-3pi/4"),
        ("arg(-5)", "pi"),
        ("arg(-3i)", "-pi/2"),
        ("re((2 + i)(3 - 2i))", "8"),
        ("im((4 - 3i)^2)", "-24"),
        ("conj(4 - 7i)", "4 + 7i"),
    ],
)
def test_modulus_argument_and_parts_are_exact(expression, value):
    assert complex_equal(expression, value)


def test_the_argument_is_the_principal_value():
    assert not complex_equal("arg(-2 - 2i)", "5pi/4")
    assert not complex_equal("arg(-5)", "-pi")


def test_a_numeric_item_in_complex_mode_is_checked_and_rounded():
    ok = run_check({"id": "n1", "kind": "complex_value", "expression": "abs(3 + 4i)", "answer": "5"})
    assert ok == {"id": "n1", "ok": True}
    rounded = run_check({"id": "n2", "kind": "complex_value", "expression": "arg(3 + 4i)",
                         "answer": "0.927", "significant_figures": 3})
    assert rounded == {"id": "n2", "ok": True}
    not_rounded = run_check({"id": "n3", "kind": "complex_value", "expression": "arg(3 + 4i)",
                             "answer": "0.93", "significant_figures": 3})
    assert not_rounded["ok"] is False
    wrong = run_check({"id": "n4", "kind": "complex_value", "expression": "abs(3 + 4i)", "answer": "7"})
    assert wrong["ok"] is False


def test_a_numeric_answer_that_is_not_real_is_refused():
    result = run_check({"id": "n5", "kind": "complex_value", "expression": "3 + 4i", "answer": "3 + 4i",
                        "decimal_places": 1})
    assert result["ok"] is False


# ---- forms -----------------------------------------------------------------------------------

@pytest.mark.parametrize("text", ["5 - 3i", "-1 + 2i", "2i - 1", "8i", "-1/5 + (7/5)i", "3", "sqrt(3) + i",
                                  "-1 + sqrt(3)i", "3sqrt(3) - 3i", "1/2 + (sqrt(3)/2)i"])
def test_cartesian_form_is_a_real_part_plus_a_real_multiple_of_i(text):
    assert in_complex_form(text, "cartesian")


@pytest.mark.parametrize("text", ["(3 + 4i)/(1 - 2i)", "(2 + 3i)(1 - 4i)", "2(cos(pi/3) + i sin(pi/3))",
                                  "2e^(i pi/3)", "(1 + i)^2", "1 + i + 2i"])
def test_unfinished_working_is_not_cartesian_form(text):
    assert not in_complex_form(text, "cartesian")


@pytest.mark.parametrize("text", ["2(cos(pi/6) + i sin(pi/6))", "sqrt(2)(cos(3pi/4) + i sin(3pi/4))",
                                  "3(cos(-pi/2) + i sin(-pi/2))", "cos(pi/3) + i sin(pi/3)",
                                  "10(cos(pi/2) + i*sin(pi/2))", "5(cos(pi) + i sin(pi))"])
def test_modulus_argument_form_has_a_positive_modulus_and_a_principal_argument(text):
    assert in_complex_form(text, "modulus_argument")


@pytest.mark.parametrize("text", ["3(cos(3pi/2) + i sin(3pi/2))", "-3(cos(pi/2) + i sin(pi/2))",
                                  "2(cos(pi/6) - i sin(pi/6))", "2(cos(pi/6) + i sin(pi/3))", "sqrt(3) + i",
                                  "2e^(i pi/6)", "3(cos(-pi) + i sin(-pi))", "2(sin(pi/6) + i cos(pi/6))"])
def test_other_writings_are_not_modulus_argument_form(text):
    assert not in_complex_form(text, "modulus_argument")


@pytest.mark.parametrize("text", ["2e^(i pi/2)", "sqrt(2)e^(i pi/4)", "4e^(i pi)", "6e^(-i pi/6)", "e^(2i pi/3)",
                                  "8e^(3i pi/4)", "2 e^(pi i/2)"])
def test_exponential_form_has_a_positive_modulus_and_a_principal_argument(text):
    assert in_complex_form(text, "exponential")


@pytest.mark.parametrize("text", ["-4e^(i pi)", "4e^(3i pi/2)", "4e^(2)", "2i", "2(cos(pi/2) + i sin(pi/2))",
                                  "4e^(-i pi)", "4e^(i pi) + 1"])
def test_other_writings_are_not_exponential_form(text):
    assert not in_complex_form(text, "exponential")


def test_an_answer_must_have_the_right_value_and_the_asked_form():
    base = {"kind": "complex_expression", "expression": "-3i"}
    assert run_check({**base, "id": "f1", "answer": "3(cos(-pi/2) + i sin(-pi/2))", "form": "modulus_argument"})["ok"]
    assert not run_check({**base, "id": "f2", "answer": "3(cos(3pi/2) + i sin(3pi/2))", "form": "modulus_argument"})["ok"]
    assert not run_check({**base, "id": "f3", "answer": "3(cos(pi/2) + i sin(pi/2))", "form": "modulus_argument"})["ok"]
    assert run_check({**base, "id": "f4", "answer": "3e^(-i pi/2)", "form": "exponential"})["ok"]
    assert not run_check({**base, "id": "f5", "answer": "-3i", "form": "exponential"})["ok"]
    assert run_check({**base, "id": "f6", "answer": "-3i", "form": "cartesian"})["ok"]
    assert run_check({**base, "id": "f7", "answer": "-3i"})["ok"]
    assert not run_check({**base, "id": "f8", "answer": "3i"})["ok"]


def test_products_and_quotients_in_modulus_argument_and_exponential_form():
    assert complex_equal("2(cos(pi/6) + i sin(pi/6)) * 5(cos(pi/3) + i sin(pi/3))", "10(cos(pi/2) + i sin(pi/2))")
    assert complex_equal("8e^(2i pi/3) / (4e^(i pi/6))", "2e^(i pi/2)")
    assert complex_equal("(cos(pi/12) + i sin(pi/12))^4", "1/2 + (sqrt(3)/2)i")
    assert not complex_equal("8e^(2i pi/3) / (4e^(i pi/6))", "2e^(5i pi/6)")


def test_an_unknown_form_is_an_error_not_a_pass():
    result = run_check({"id": "u", "kind": "complex_expression", "expression": "1 + i", "answer": "1 + i",
                        "form": "polar"})
    assert result["ok"] is False


# ---- solving ---------------------------------------------------------------------------------

def test_complex_roots_are_compared_as_a_set_in_any_order():
    assert roots_match("z^2 + 4z + 13 = 0", ["-2 + 3i", "-2 - 3i"], "z")
    assert roots_match("z^2 + 4z + 13 = 0", ["-2 - 3i", "-2 + 3i"], "z")
    assert roots_match("z^3 - 4z^2 + 9z - 10 = 0", ["2", "1 + 2i", "1 - 2i"], "z")
    assert roots_match("z^4 = -16", ["sqrt(2) + sqrt(2)i", "sqrt(2) - sqrt(2)i", "-sqrt(2) + sqrt(2)i",
                                     "-sqrt(2) - sqrt(2)i"], "z")
    assert roots_match("z^3 = 8i", ["sqrt(3) + i", "-sqrt(3) + i", "-2i"], "z")
    assert roots_match("z^2 = 2i", ["1 + i", "-1 - i"], "z")


def test_a_missing_extra_or_repeated_root_fails():
    assert not roots_match("z^2 + 4z + 13 = 0", ["-2 + 3i"], "z")
    assert not roots_match("z^2 + 4z + 13 = 0", ["-2 + 3i", "-2 - 3i", "0"], "z")
    assert not roots_match("z^2 + 4z + 13 = 0", ["-2 + 3i", "-2 + 3i"], "z")
    assert not roots_match("z^2 + 4z + 13 = 0", ["2 + 3i", "2 - 3i"], "z")
    assert not roots_match("z^3 = 8", ["2"], "z")


def test_roots_given_in_exponential_form_match_too():
    assert roots_match("z^3 = 8", ["2", "2e^(2i pi/3)", "2e^(-2i pi/3)"], "z")


def test_the_complex_solve_check_reports_through_the_content_checker():
    ok = run_check({"id": "s1", "kind": "complex_solve", "equation": "z^2 - 6z + 25 = 0", "variable": "z",
                    "solutions": ["3 + 4i", "3 - 4i"]})
    assert ok == {"id": "s1", "ok": True}
    bad = run_check({"id": "s2", "kind": "complex_solve", "equation": "z^2 - 6z + 25 = 0", "variable": "z",
                     "solutions": ["3 + 4i", "3 + 4i"]})
    assert bad["ok"] is False
    form = run_check({"id": "s3", "kind": "complex_solve", "equation": "z^2 = 2i", "variable": "z",
                      "solutions": ["1 + i", "sqrt(2)e^(-3i pi/4)"], "form": "cartesian"})
    assert form["ok"] is False


def test_the_variable_may_not_be_i_in_complex_mode():
    result = run_check({"id": "v", "kind": "complex_solve", "equation": "i^2 + 1 = 0", "variable": "i",
                        "solutions": ["1"]})
    assert result["ok"] is False


# ---- edges -----------------------------------------------------------------------------------

def test_expressions_in_letters_compare_as_identities():
    assert complex_equal("(x + i y)(x - i y)", "x^2 + y^2")
    assert not complex_equal("(x + i y)^2", "x^2 + y^2")


def test_an_equation_needs_one_equals_sign_and_a_letter_to_solve_for():
    with pytest.raises(ValueError):
        roots_match("z^2 = 1 = 1", ["1", "-1"], "z")
    with pytest.raises(ValueError):
        roots_match("z^2 + 1 = 0", ["i", "-i"], "zz")
    with pytest.raises(ValueError):
        roots_match("z^2 + w = 0", ["i", "-i"], "z")
    assert roots_match("z^2 + 1", ["i", "-i"], "z")


def test_a_tolerance_compares_real_values_only():
    close = {"kind": "complex_value", "expression": "abs(1 + i)", "answer": "1.41", "tolerance": 0.01}
    assert run_check({**close, "id": "t1"})["ok"] is True
    assert run_check({**close, "id": "t2", "answer": "1.5"})["ok"] is False


def test_an_unknown_form_is_refused_for_roots_and_by_the_form_check():
    result = run_check({"id": "u2", "kind": "complex_solve", "equation": "z^2 + 1 = 0", "solutions": ["i", "-i"],
                        "form": "polar"})
    assert result["ok"] is False
    with pytest.raises(ValueError):
        in_complex_form("1 + i", "polar")


def test_roots_in_the_asked_form_pass_and_the_default_unknown_is_z():
    assert run_check({"id": "r", "kind": "complex_solve", "equation": "z^2 + 1 = 0", "solutions": ["i", "-i"],
                      "form": "cartesian"}) == {"id": "r", "ok": True}


@pytest.mark.parametrize("text", ["2(cos(pi/6) + sin(pi/6))", "2(cos(pi/6) + i sin(pi/6) + 1)", "(1 + i)(cos(pi/6) + i sin(pi/6))",
                                  "2(cos(x) + i sin(x))", "x(cos(pi/6) + i sin(pi/6))"])
def test_more_writings_that_are_not_modulus_argument_form(text):
    assert not in_complex_form(text, "modulus_argument")


@pytest.mark.parametrize("text", ["i e^(i pi/2)", "x e^(i pi/2)", "e^(i x)", "2e^(i pi/2) e^(i pi/3)"])
def test_more_writings_that_are_not_exponential_form(text):
    assert not in_complex_form(text, "exponential")


@pytest.mark.parametrize("text", ["i^2", "sqrt(i)", "x + i", "abs(3 + 4i)"])
def test_more_writings_that_are_not_cartesian_form(text):
    assert not in_complex_form(text, "cartesian")
