"""Complex mode shares the engine's one reader and one equality rule (workstream S7).

No value is ever "equal" because it is close: a long decimal is not pi, and two roots are a set
only when each is proved to satisfy the equation and they are proved distinct.
"""
import pytest
from sympy import Float

from app.complex_numbers import complex_equal, parse_complex, roots_match

THIRD = "0." + "3" * 45
ROOT_TWO = "1.41421356237309504880168872420969807856967187537694"
PI = "3.14159265358979323846264338327950288419716939937510"


@pytest.mark.parametrize("a,b", [
    ("1/3", THIRD),
    ("sqrt(2)", ROOT_TWO),
    ("pi", PI),
    ("arg(-1)", PI),
    (f"{THIRD}i", "i/3"),
    (f"1 + {ROOT_TWO}i", "1 + sqrt(2)i"),
    ("e^(i pi/4)", f"({ROOT_TWO}/2)(1 + i)"),
])
def test_a_long_decimal_never_equals_an_exact_value(a, b):
    assert not complex_equal(a, b)
    assert not complex_equal(b, a)


@pytest.mark.parametrize("a,b", [
    ("0.1 + 0.2i", "(1 + 2i)/10"),
    ("(0.5 + 0.5i)^2", "0.5i"),
    ("sqrt(2)e^(i pi/4)", "1 + i"),
    ("2(cos(pi/3) + i sin(pi/3))", "1 + sqrt(3)i"),
    ("(1 + i)^8", "16"),
    ("(x + i y)(x - i y)", "x^2 + y^2"),
    ("|3 + 4i|", "5"),
    ("arg(1 + i)", "pi/4"),
    ("conj(2 - 3i)", "2 + 3i"),
])
def test_equal_complex_values_are_proved_equal_exactly(a, b):
    assert complex_equal(a, b)
    assert complex_equal(b, a)


def test_roots_are_exact_a_close_decimal_is_not_a_root():
    assert roots_match("z^2 = 2", ["sqrt(2)", "-sqrt(2)"])
    assert not roots_match("z^2 = 2", [ROOT_TWO, "-" + ROOT_TWO])
    assert not roots_match("z^2 + 1 = 0", ["i", "-" + "0." + "9" * 45 + "i"])


def test_the_same_root_written_twice_is_one_root_not_two():
    assert roots_match("z^2 + 4z + 13 = 0", ["-2 + 3i", "-2 - 3i"])
    assert not roots_match("z^2 + 4z + 13 = 0", ["-2 + 3i", "(-4 + 6i)/2"])
    assert not roots_match("z^2 + 4z + 13 = 0", ["-2 + 3i", "-2 + 3i"])
    assert not roots_match("z^3 = 1", ["1", "e^(2 pi i/3)", "cos(2pi/3) + i sin(2pi/3)"])


@pytest.mark.parametrize("equation,roots", [
    ("z^3 = 1", ["1", "-1/2 + sqrt(3)i/2", "-1/2 - sqrt(3)i/2"]),
    ("z^3 = 1", ["1", "e^(2 pi i/3)", "e^(-2 pi i/3)"]),
    ("z^4 = -16", ["sqrt(2) + sqrt(2)i", "-sqrt(2) + sqrt(2)i", "-sqrt(2) - sqrt(2)i", "sqrt(2) - sqrt(2)i"]),
    ("z^3 = 8i", ["sqrt(3) + i", "-sqrt(3) + i", "-2i"]),
    ("z^3 = 8i", ["2(cos(pi/6) + i sin(pi/6))", "2(cos(5pi/6) + i sin(5pi/6))", "2(cos(-pi/2) + i sin(-pi/2))"]),
    ("z^2 = -5 + 12i", ["2 + 3i", "-2 - 3i"]),
    ("z^5 = 32", ["2", "2e^(2 pi i/5)", "2e^(4 pi i/5)", "2e^(-2 pi i/5)", "2e^(-4 pi i/5)"]),
    ("z^6 = 1", ["1", "-1", "e^(i pi/3)", "e^(-i pi/3)", "e^(2 i pi/3)", "e^(-2 i pi/3)"]),
    ("(z^3 - 4z^2 + 9z - 10)/(z - 2) = 0", ["1 + 2i", "1 - 2i"]),
    ("z^2 - 2z + 1 = 0", ["1"]),
])
def test_root_sets_in_any_exact_form_match(equation, roots):
    assert roots_match(equation, roots)
    assert roots_match(equation, roots[::-1])
    assert not roots_match(equation, roots[:-1])
    assert not roots_match(equation, [*roots, "7"])
    assert not roots_match(equation, [*roots[:-1], f"({roots[-1]}) + 1"])


@pytest.mark.parametrize("text", ["0.5 + 0.25i", "1.5e^(0.5i)", "arg(0.5 + 0.5i)", "|0.3 + 0.4i|", "0.1z + 0.2"])
def test_complex_mode_reads_decimals_exactly_too(text):
    for evaluate in (True, False):
        assert not parse_complex(text, evaluate=evaluate).atoms(Float)


# ---- every root, and only an equation whose roots can all be counted (Codex on #495) --------------

@pytest.mark.parametrize("equation,answers", [
    ("exp(z) = 1", ["0"]),                 # every 2 pi i k is a root; a solver returns only 0
    ("e^z = 1", ["0"]),
    ("sin(z) = 0", ["0"]),
    ("cos(z) = 2", ["0"]),
    ("z^(1/2) = 2", ["4"]),
    ("z = z", ["1"]),                      # every number is a root
    ("z^2 = a", ["1", "-1"]),              # a letter in the equation
    ("|z| = 1", ["1", "-1", "i", "-i"]),   # a circle of roots
    ("conj(z) = z", ["1"]),
])
def test_an_equation_whose_roots_cannot_all_be_counted_is_refused(equation, answers):
    with pytest.raises(ValueError):
        roots_match(equation, answers)
    from app.content_check import run_check

    assert not run_check({"id": "c", "kind": "complex_solve", "equation": equation, "solutions": answers})["ok"]


@pytest.mark.parametrize("equation,roots", [
    ("z^2 - (3 + 2i)z + (1 + 3i) = 0", ["1 + i", "2 + i"]),          # complex coefficients
    ("(z - 1)^2 (z + 2) = 0", ["1", "-2"]),                           # a repeated root counts once
    ("(z^2 + 1)^2 = 0", ["i", "-i"]),
    ("(z^2 - 1)/(z - 1) = 0", ["-1"]),                                # 1 is not a root: the equation is not defined there
    ("(z - 1)^2 (z + 2)/(z - 1) = 0", ["-2"]),
    ("z + 4/z = 0", ["2i", "-2i"]),
    ("z^2 = 3 + 4i", ["2 + i", "-2 - i"]),
    ("z^2 - 2 sqrt(3) z + 4 = 0", ["sqrt(3) + i", "sqrt(3) - i"]),
    ("z^4 + 4 = 0", ["1 + i", "1 - i", "-1 + i", "-1 - i"]),
    ("2z = 6", ["3"]),
    ("z^2 = pi", ["sqrt(pi)", "-sqrt(pi)"]),                          # pi as a coefficient is still a polynomial
    ("z^2 - 2 pi z + pi^2 = 0", ["pi"]),
])
def test_the_number_of_roots_is_counted_exactly_from_the_polynomial(equation, roots):
    assert roots_match(equation, roots)
    assert not roots_match(equation, roots[:-1])
    assert not roots_match(equation, [*roots, "5"])
    assert not roots_match(equation, [*roots, roots[0]])


def test_a_root_of_the_denominator_is_never_a_root_of_the_equation():
    assert not roots_match("(z^2 - 1)/(z - 1) = 0", ["1", "-1"])
    assert not roots_match("(z^2 - 1)/(z - 1) = 0", ["1"])
    assert not roots_match("(z - 1)^2 (z + 2)/(z - 1) = 0", ["1", "-2"])


# ---- the decision comes from the equation as written (Codex on #495, second finding) ---------------

@pytest.mark.parametrize("equation,answers", [
    ("z + arg(z) - arg(z) = 0", ["0"]),            # arg(0) is not defined: the written equation has no roots
    ("z |z|/|z| = 0", ["0"]),
    ("z + conj(z) - conj(z) = 1", ["1"]),
    ("exp(z) - exp(z) + z = 0", ["0"]),
    ("z + sin(z) = sin(z)", ["0"]),
    ("z sqrt(z)/sqrt(z) = 4", ["4"]),
    ("z^(1/2) z^(1/2) = 4", ["4"]),
    ("z + 2^z - 2^z = 3", ["3"]),
    ("z + re(z) - re(z) = 2", ["2"]),
    ("ln(z) - ln(z) + z^2 = 1", ["1", "-1"]),
    ("z^(-1/2) z^(1/2) z = 5", ["5"]),
])
def test_a_function_of_the_unknown_that_cancels_on_reading_still_makes_the_equation_refused(equation, answers):
    with pytest.raises(ValueError):
        roots_match(equation, answers)
    from app.content_check import run_check

    assert not run_check({"id": "c", "kind": "complex_solve", "equation": equation, "solutions": answers})["ok"]


@pytest.mark.parametrize("equation,roots,not_roots", [
    ("(z^2 - 1)/(z - 1) = 0", ["-1"], ["1"]),
    ("z (z - 2)/(z - 2) = 0", ["0"], ["2"]),
    ("z/z = 1", [], ["0", "1"]),                                   # true wherever it is defined, so no finite root set
    ("(z - 1)(z - 3)/((z - 1)(z + 5)) = 0", ["3"], ["1", "-5"]),
    ("z^2/z = 0", [], ["0"]),
    ("1/z + z = 1/z + 2", ["2"], ["0"]),                           # the 1/z cancels, but 0 is still excluded
    ("(z^2 - 4) z^(-1) = 0", ["2", "-2"], ["0"]),
])
def test_every_written_denominator_excludes_its_zeros_cancelled_or_not(equation, roots, not_roots):
    if roots:
        assert roots_match(equation, roots)
    for extra in not_roots:
        try:
            assert not roots_match(equation, [*roots, extra])
        except ValueError:
            pass                                                   # refused is as good as wrong
    if not roots:
        try:
            assert not roots_match(equation, ["1"])
        except ValueError:
            pass


@pytest.mark.parametrize("equation,roots", [
    ("z^2 = arg(i)", ["sqrt(pi/2)", "-sqrt(pi/2)"]),               # a function of a number is just a number
    ("z^2 + |3 + 4i| z = 0", ["0", "-5"]),
    ("sqrt(3) z = 3", ["sqrt(3)"]),
    ("e^(i pi) z = 2", ["-2"]),
    ("z/2 + 1/3 = 0", ["-2/3"]),
    ("conj(1 + i) z = 2", ["1 + i"]),
])
def test_functions_of_numbers_only_do_not_stop_an_equation_being_a_polynomial(equation, roots):
    assert roots_match(equation, roots)
    assert not roots_match(equation, [*roots, "7"])


def test_the_list_of_restricted_parts_is_shared_not_rewritten_here():
    """One list of what "restricted as written" means, in equivalence.py, used by complex mode."""
    import pathlib
    import re

    from sympy import Symbol

    from app.equivalence import parse, restricted_parts

    z = Symbol("z")
    parts = list(restricted_parts(parse("z^2 + 1/(z - 1) + sqrt(z) + sin(z) + z^(-2) + 3^(1/2)", evaluate=False)))
    assert {str(part) for part in parts} == {"1/(z - 1)", "sqrt(z)", "sin(z)", "z**(-2)", "sqrt(3)", "1/2"}
    assert all(part.has(z) or part.is_number for part in parts)
    source = (pathlib.Path(__file__).resolve().parent.parent / "app" / "complex_numbers.py").read_text()
    assert "restricted_parts" in source and not re.search(r"preorder_traversal", source)


def test_complex_mode_reads_sec_cosec_and_cot_through_the_same_reader():
    from app.complex_numbers import parse_complex
    from app.equivalence import is_name, is_zero, parse

    assert is_zero(parse_complex("sec(pi/3) + i cot(pi/4)") - parse_complex("2 + i"))
    assert is_zero(parse_complex("cosec(z)") - parse_complex("1/sin(z)"))
    # The complex names are names only for a complex reading: the one rule decides both.
    assert is_name("arg", {"arg": None}) and not is_name("arg")
    with pytest.raises(ValueError, match="Unknown name 'arg'"):
        parse("arg(x)")
    with pytest.raises(ValueError, match="Unknown name 'csch'"):
        parse_complex("csch(z)")
    assert is_zero(parse_complex("sech(i pi/3)") - parse_complex("2"))
