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


# --- what bounds the work: a power of a power (found reviewing S6 engine kinds, 2026-12-10) -----

@pytest.mark.parametrize("typed", [
    "((((3^50)^50)^50)^50)^50", "((((x+1)^50)^50)^50)^50", "(x^10)^10", "((x^50 + 1)^50)^2",
    "(1/(x+1)^50)^50", "(2^(-50))^(-50)", "((x+1)^50)^50 + 1", "sqrt((x^50 + 1)^50)^4",
    "sin(((x+1)^50)^50)", "abs((x^7)^8)", "((1/0)^50)^50",
    # Codex on #724: a tower inside an exponent was worked out before the exponent was refused.
    "2^((((((9^50)^50)^50)^50)^50)^50)", "x^(((3^50)^50)^50)",
    # An exponent that is itself a power or a product, and negative or fractional nesting.
    "x^(5^5)", "2^(10*10)", "x^(2^(2^3))", "(x^-10)^-10", "(x^(1/2))^200", "(x^(-1/2))^(-200)",
    "(x^(1/2))^100",                 # a root counts as 1: it never makes room for a bigger power
    "((x^(1/3))^30)^5", "2^(50 + 1)", "(x^10)^(2*3)",
])
def test_a_power_of_a_power_counts_as_one_exponent(typed):
    """Each written exponent is within the limit, but ((((3^50)^50)^50)^50)^50 did not finish
    being read, and ((((x+1)^50)^50)^50)^50 ran whatever multiplied it out out of memory. The
    exponents of a power of a power multiply, so the limit is on that product, read from what is
    written before anything is worked out."""
    import time

    from app.equivalence import parse
    start = time.monotonic()
    for evaluate in (True, False):
        with pytest.raises(ValueError, match="Exponents larger than 50"):
            parse(typed, evaluate=evaluate)
    assert time.monotonic() - start < 1


@pytest.mark.parametrize("depth", [20, 40])
@pytest.mark.parametrize("wrap", ["({})^1", "({})^(1/2)", "1^({})", "sin(({})^1)"])
def test_checking_a_deeply_nested_power_does_not_visit_each_part_twice(wrap, depth):
    """Codex on #724: the check looked at the base of every power twice, so each extra layer of
    brackets doubled the work. x wrapped as (...)^1 forty times is 161 characters, within every
    limit, and took about 2^40 steps. The work must grow with the length of what is written."""
    import time

    from app.equivalence import parse
    typed = "x"
    while len(wrap.format(typed)) <= 200 and typed.count("^") < depth:
        typed = wrap.format(typed)
    start = time.monotonic()
    for evaluate in (True, False):
        try:
            parse(typed, evaluate=evaluate)
        except ValueError:
            pass                      # refused or read: either way, promptly
    assert time.monotonic() - start < 1, typed


@pytest.mark.parametrize("layer", [
    lambda inner: ("pow", inner, 1), lambda inner: ("pow", inner, -1),
    lambda inner: ("pow", 1, inner), lambda inner: ("pow", 2, inner),
    lambda inner: ("sin", ("pow", inner, 1)), lambda inner: ("add", ("pow", inner, 1), 1),
])
@pytest.mark.parametrize("start", ["x", "1", "2"])
def test_the_power_of_a_power_check_looks_at_each_written_part_exactly_once(layer, start):
    """Counted, not timed: 150 layers, far deeper than 200 characters allow, and the number of
    parts looked at equals the number of parts in the tree, whether it is read or refused."""
    import sys

    from sympy import Add, Integer, Pow, Symbol, preorder_traversal, sin

    from app import equivalence

    def build(shape):
        if not isinstance(shape, tuple):
            return shape if not isinstance(shape, int) else Integer(shape)
        kind, *parts = shape
        parts = [build(part) for part in parts]
        return {"pow": Pow, "add": Add, "sin": sin}[kind](*parts, evaluate=False)

    tree = Symbol("x") if start == "x" else Integer(int(start))
    for _ in range(150):
        tree = build(layer(tree))
    parts = sum(1 for _ in preorder_traversal(tree))
    visits = 0

    def count(frame, event, _arg):
        nonlocal visits
        if (event == "call" and frame.f_code.co_name == "value_of"
                and frame.f_code.co_filename == equivalence.__file__):
            visits += 1

    sys.setprofile(count)
    try:
        equivalence._hidden_non_number(tree)
    except ValueError:
        pass
    finally:
        sys.setprofile(None)
    assert 0 < visits <= parts, (visits, parts)


@pytest.mark.parametrize(("typed", "same"), [
    ("(x^2)^3", "x^6"), ("sqrt(x^2 + 1)^4", "(x^2 + 1)^2"), ("(x^5)^10", "x^50"),
    ("((x+1)^2)^2*((x+1)^5)^5", "(x+1)^29"), ("(2^5)^10", "2^50"), ("1/(x^25)^2", "x^(-50)"),
    ("x^50*x^50", "x^25*x^25*x^50"), ("(x^(1/2))^50", "x^25"),
    ("((((1^50)^50)^50)^50)^50*x", "x"), ("((0^50)^50)^50 + x", "x"), ("(((-1)^50)^50)^3*x", "x"),
    # A big base with small exponents is no more work than its length.
    ("(123456789^2)^3", "123456789^6"), ("(99999999999999999999^5)^10", "99999999999999999999^50"),
    ("x^(2*25)", "x^50"), ("(x^-5)^-10", "x^50"),
])
def test_a_power_of_a_power_within_the_limit_is_still_read(typed, same):
    from app.equivalence import parse
    assert parse(typed, evaluate=False) is not None
    from sympy import simplify, symbols
    x = symbols("x", positive=True)
    difference = parse(typed) - parse(same)
    assert simplify(difference.subs(next(iter(difference.free_symbols), x), x)) == 0


def test_a_power_inside_an_exponent_is_refused_as_it_always_was():
    from app.equivalence import parse
    for typed in ("2^(2^3)", "x^(x^2)", "2^(3^2 + 1)"):
        with pytest.raises(ValueError, match="inside exponents|Exponents larger"):
            parse(typed)


@pytest.mark.parametrize("typed", [
    "((((1+0)^50)^50)^50)^50", "(((2-1)^50)^50)^50", "((0*x)^50)^50", "((x/x)^50)^50",
    "((1*1)^50)^50", "((sin(0))^50)^50",
])
def test_only_a_written_0_1_or_minus_1_is_exempt_never_a_base_that_works_out_to_one(typed):
    """The exemption is decided from the base as written (the literal 0, 1 or -1), never by
    working the base out: (1+0) and (2-1) are refused like any other base."""
    from app.equivalence import parse
    with pytest.raises(ValueError, match="Exponents larger than 50"):
        parse(typed)


def test_a_sign_written_on_the_literal_is_part_of_the_literal():
    """--1 and -(1) reach the tree already as the literals 1 and -1 (the parser folds a sign into
    a number it is written on), so they are the written literal, not a base worked out."""
    from app.equivalence import parse
    assert parse("((--1)^50)^50*x") == parse("x")
    assert parse("((-(1))^50)^50*x") == parse("x")


# --- an exponent that only becomes a number when its letters cancel (Codex on #724) -----------

def _tower(base: str, exponent: str, layers: int) -> str:
    typed = base
    for _ in range(layers):
        typed = f"({typed})^({exponent})"
    return typed


@pytest.mark.parametrize("typed", [
    # Codex: x-x+50 holds a letter as written, so a check of written numbers alone passed it by;
    # then each x-x cancelled and the tower was worked out. 71 characters.
    f"2^({_tower('9', 'x-x+50', 6)})", _tower("9", "x-x+50", 6), _tower("9", "50x/x", 4),
    _tower("x+1", "x-x+50", 4),                         # read as (x + 1)^6250000
    "(9^(x-x+50))^(y-y+50)", "((x+1)^(x-x+50))^50", "((x+1)^50)^(x-x+50)", "(x^10)^(10x/x)",
    "((x-x+1)^50)^(x-x+50) + ((x-x+2)^50)^(x-x+50)", "9^(x-x+51)", "((x+1)^(50+x-x))^2",
    # The same number written other ways, inside the 2^(...) of the review's example and bare.
    f"2^({_tower('9', 'x/x*50', 6)})", f"2^({_tower('9', '0*x+50', 6)})",
    f"2^({_tower('9', '(x+50)-x', 6)})", _tower("9", "0*x+50", 6), _tower("x", "(x+50)-x", 3),
])
def test_an_exponent_whose_letters_cancel_counts_as_the_number_it_works_out_to(typed):
    """The exponents of a power of a power multiply whether each is written as a number or only
    works out to one. The rule is applied where each exponent is worked out, before the power
    itself is, so nothing larger than the limit is ever built."""
    import time

    from app.equivalence import parse
    start = time.monotonic()
    for evaluate in (True, False):
        with pytest.raises(ValueError, match="Exponents larger than 50"):
            parse(typed, evaluate=evaluate)
    assert time.monotonic() - start < 1


@pytest.mark.parametrize(("typed", "same"), [
    ("(9^(x-x+5))^(y-y+5)", "9^25"), ("(x^(x-x+2))^3", "x^6"), ("(e^x)^2", "e^(2x)"),
    ("(2^x)^x*x", "x*(2^x)^x"), ("((x+1)^(2x/x))^(5x/x)", "(x+1)^10"),
])
def test_a_letter_in_an_exponent_is_still_read_within_the_limit(typed, same):
    from app.equivalence import are_equivalent
    assert are_equivalent(typed, same) is True


@pytest.mark.parametrize("typed", [
    _tower("9", "x+50", 6), f"2^({_tower('9', 'x+50', 6)})", _tower("x+1", "x+50", 5),
    _tower("2", "x", 12), f"e^({_tower('x', 'x', 5)})",
])
def test_a_tower_whose_exponents_keep_their_letter_is_read_or_refused_at_once(typed):
    """An exponent that does not work out to a number (x + 50) builds nothing large: the tower
    stays a short expression in x. Read or refused, it takes no time."""
    import time

    from app.equivalence import parse
    start = time.monotonic()
    for evaluate in (True, False):
        try:
            parse(typed, evaluate=evaluate)
        except ValueError:
            pass
    assert time.monotonic() - start < 1, typed
