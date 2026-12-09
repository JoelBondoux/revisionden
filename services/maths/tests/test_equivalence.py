"""Red/green tests for the maths engine: checks a student's line of working exactly."""
import pytest

from app.equivalence import are_equivalent, solutions_match


@pytest.mark.parametrize(
    "a,b",
    [
        ("3*x**2 + 5*x - 2", "(3*x - 1)*(x + 2)"),
        ("2*(x + 3)", "2*x + 6"),
        ("x/2 + x/2", "x"),
    ],
)
def test_equivalent_expressions(a, b):
    assert are_equivalent(a, b)


@pytest.mark.parametrize(
    "a,b",
    [
        ("3*x**2 + 5*x - 2", "(3*x + 1)*(x - 2)"),
        ("2*(x + 3)", "2*x + 3"),
    ],
)
def test_non_equivalent_expressions(a, b):
    assert not are_equivalent(a, b)


def test_solution_sets_compare_regardless_of_order():
    assert solutions_match("3*x**2 + 5*x - 2", ["-2", "1/3"])
    assert not solutions_match("3*x**2 + 5*x - 2", ["-2", "-1/3"])


def test_rejects_unsafe_input():
    with pytest.raises(ValueError):
        are_equivalent("__import__('os').system('ls')", "1")


def test_implicit_multiplication_is_understood():
    assert are_equivalent("3x^2 + 5x - 2", "(3x - 1)(x + 2)")


def test_square_roots_and_pi_are_allowed():
    assert are_equivalent("sqrt(8)", "2sqrt(2)")
    assert are_equivalent("2pi", "pi + pi")


@pytest.mark.parametrize(
    "text",
    [
        "exit()",
        "globals()",
        "getattr(x, 'a')",
        "Symbol('y')",
        "ab + 1",
        "x" * 201,
        "9^9^9^9",
        "x^(10^6)",
        "1e999999",
        "",
        "   ",
        "x +",
    ],
)
def test_rejects_unsafe_or_unsupported_input(text):
    with pytest.raises(ValueError):
        are_equivalent(text, "1")


def test_solutions_can_be_given_as_an_equation():
    assert solutions_match("3x^2 + 5x = 2", ["1/3", "-2"])


# --- a written part that is not a number (found by S7 on dev, 2026-12-09) ------------------------

@pytest.mark.parametrize("typed", [
    "(1/0)^-1", "x/(1/0)", "1/log(0)", "0*(1/0) + 0", "1/(1/0)", "x - x/(0/0)", "2^(1/0)",
    "1/(x/0)", "sqrt(1/0)^-1", "1/0", "0/0", "x/0", "log(0)", "1/(2 - 2)", "tan(pi/2)",
])
def test_a_written_part_that_is_not_a_number_makes_the_whole_expression_not_one(typed):
    """SymPy turns 1/(1/0) into 0 while reading, so a typed answer that divides by zero could be
    marked right: (1/0)^-1, x/(1/0) and 1/log(0) all equalled 0. The reader now walks the
    expression as written, and a part that is not a number makes the whole value not a number,
    which nothing equals, itself included."""
    from sympy import nan, oo, zoo

    from app.equivalence import are_equivalent, parse
    assert parse(typed).has(zoo, oo, -oo, nan), parse(typed)
    for other in ("0", "1", "x", typed):
        assert are_equivalent(typed, other) is False, other
        assert are_equivalent(other, typed) is False, other


def test_a_huge_power_is_refused_before_it_is_worked_out():
    import time

    from app.equivalence import parse
    start = time.monotonic()
    for typed in ("9^(9^9)", "2^(10^6)", "(1/0)^(9^9)"):
        try:
            parse(typed)
        except ValueError as err:
            assert "Exponents larger" in str(err) or "inside exponents" in str(err)
    assert time.monotonic() - start < 2


def test_ordinary_expressions_are_still_read():
    from app.equivalence import are_equivalent, parse
    assert are_equivalent("1/(1/2)", "2")
    assert are_equivalent("x^3/x", "x^2")
    assert are_equivalent("0/5 + x", "x")
    assert are_equivalent("log(1)", "0")
    assert parse("1/x").free_symbols and parse("tan(x)").free_symbols
    assert parse("(x - x)/1") == 0


# Each name the reader knows that has a pole, with a point where it is not a number. The
# hyperbolic names (S7) join this list by themselves on a branch whose reader knows them.
POLES = {
    "cot": "0", "cosec": "0", "sec": "pi/2", "tan": "pi/2", "log": "0", "ln": "0",
    "coth": "0", "cosech": "0",
}


def _pole_cases():
    from app.equivalence import is_name
    known = [f"{name}({at})" for name, at in POLES.items() if is_name(name)]
    more = ["cot(pi)", "cosec(pi)", "cosec(2pi)", "sec(3pi/2)", "cot(x - x)", "sec(pi/2 + x - x)"]
    # coth, cosech and sech written out as the reciprocals they are, which is how they are read.
    written_out = ["cosh(0)/sinh(0)", "1/sinh(0)"]
    return known + more + written_out


@pytest.mark.parametrize("pole", _pole_cases())
@pytest.mark.parametrize("around", ["{}", "1/{}", "x/{}", "({})^-1", "0*{}", "1/(1 + {})", "x - x/{}"])
def test_a_function_at_a_pole_is_not_a_number_wherever_it_is_written(pole, around):
    """Not only a literal division by zero: 1/cot(0), 1/cosec(0), 1/sec(pi/2), 1/log(0) and (S7's
    cases) 1/coth(0), 1/cosech(0) all read as 0 before, and could be marked right."""
    from sympy import nan, oo, zoo

    from app.equivalence import are_equivalent, parse
    typed = around.format(pole)
    assert parse(typed).has(zoo, oo, -oo, nan), parse(typed)
    for other in ("0", "1", "x", typed):
        assert are_equivalent(typed, other) is False, other
        assert are_equivalent(other, typed) is False, other


@pytest.mark.parametrize(("typed", "value"), [
    ("cot(pi/2)", "0"), ("1/sec(0)", "1"), ("cosec(pi/2)", "1"), ("log(1)", "0"),
    ("1/cosh(0)", "1"), ("tan(pi/4)", "1"), ("x/sec(0)", "x"),
])
def test_a_function_away_from_its_poles_is_still_read(typed, value):
    from app.equivalence import are_equivalent
    assert are_equivalent(typed, value) is True
