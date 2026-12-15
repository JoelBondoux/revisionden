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
    from app.equivalence import parse
    for typed in ("9^(9^9)", "2^(10^6)", "(1/0)^(9^9)"):
        try:
            parse(typed)
        except ValueError as err:
            assert "Exponents larger" in str(err) or "inside exponents" in str(err)
        assert _steps_to_read(typed) < MAX_STEPS, typed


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
    from app.equivalence import parse
    for evaluate in (True, False):
        with pytest.raises(ValueError, match="Exponents larger than 50"):
            parse(typed, evaluate=evaluate)
    assert _steps_to_read(typed) < MAX_STEPS, typed


@pytest.mark.parametrize("depth", [20, 40])
@pytest.mark.parametrize("wrap", ["({})^1", "({})^(1/2)", "1^({})", "sin(({})^1)"])
def test_checking_a_deeply_nested_power_does_not_visit_each_part_twice(wrap, depth):
    """Codex on #724: the check looked at the base of every power twice, so each extra layer of
    brackets doubled the work. x wrapped as (...)^1 forty times is 161 characters, within every
    limit, and took about 2^40 steps. The work must grow with the length of what is written."""
    from app.equivalence import parse
    typed = "x"
    while len(wrap.format(typed)) <= 200 and typed.count("^") < depth:
        typed = wrap.format(typed)
    for evaluate in (True, False):
        try:
            parse(typed, evaluate=evaluate)
        except ValueError:
            pass                      # refused or read: either way, promptly
    assert _steps_to_read(typed) < MAX_STEPS, typed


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
    from app.equivalence import parse
    for evaluate in (True, False):
        with pytest.raises(ValueError, match="Exponents larger than 50"):
            parse(typed, evaluate=evaluate)
    assert _steps_to_read(typed) < MAX_STEPS, typed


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
    from app.equivalence import parse
    for evaluate in (True, False):
        try:
            parse(typed, evaluate=evaluate)
        except ValueError:
            pass
    assert _steps_to_read(typed) < MAX_STEPS, typed


# --- no huge number is ever built while reading (Codex on #724, third shape, 2026-12-10) ------

def _wrap(inner: str, layer: str, layers: int) -> str:
    for _ in range(layers):
        inner = layer.format(inner)
    return inner


BUILDS_A_HUGE_NUMBER = [
    # Codex: exp(50*log(s)) is s^50, built by SymPy when exp is rebuilt, never met as a power.
    "2^(" + _wrap("9^1", "exp(50*log({}))", 6) + ")", _wrap("9", "exp(50*log({}))", 6),
    _wrap("9", "exp(50ln({}))", 6), "sqrt(" + _wrap("9", "exp(50*log({}))", 5) + ")",
    _wrap("9", "exp(log({})*50)", 6), _wrap("9", "exp(50ln(abs({})))", 6),
    _wrap("3", "exp(49ln({}))*3", 6),
    "exp(50ln(" + "9^50*" * 20 + "9^50))", "exp(10000)*exp(-10000) + exp(99999999999)",
    # Codex again: a huge negative exponent is a tiny number with a huge denominator.
    "2^(exp(-1000000000000*ln(9^1)))", "exp(-1000000000000*ln(9))", "exp(-(10^12)ln(9))",
    "abs(exp(-99999999ln(9)))", "sqrt(exp(-99999999ln(9)))", "exp(99999999ln(1/9))",
    "1/exp(99999999ln(9))",
    # And beside a letter: SymPy takes the number out of e^(x - 10^12 ln 9) and works it out.
    "exp(x - 1000000000000ln(9))", "exp(x + 1000000000000ln(9))", "exp(99999ln(9) + x)*exp(-x)",
    "exp(1000000000000(ln(9) - x))", "exp(x)*exp(y - 99999999ln(9))",
    # The same through a letter: the power is worked out to (x + 1)^2500.
    _wrap("x + 1", "exp(50ln({}))", 2), _wrap("x", "exp(50ln({}))", 3),
    "exp(50ln(x^50))", "exp(51ln(x))", "exp(2ln(x^26))",
    # Products and sums of numbers that are each within the limit.
    "*".join(["99999999999999999999^50"] * 5), "x + " + "*".join(["(1/99999999999999999999)^50"] * 5),
]


@pytest.mark.parametrize("typed", sorted(set(BUILDS_A_HUGE_NUMBER)))
def test_nothing_that_would_build_a_huge_number_is_worked_out(typed):
    """The invariant: no number of more than 4300 digits is built while an expression is read.
    A power, a product, a sum and e^(...) are sized from their parts before they are built;
    whatever any other function returns is measured before anything is built on top of it."""
    from app.equivalence import parse
    assert len(typed) <= 200, len(typed)
    for evaluate in (True, False):
        with pytest.raises(ValueError, match="Exponents larger than 50|too large to read|nested more"):
            parse(typed, evaluate=evaluate)
    assert _steps_to_read(typed) < MAX_STEPS, typed


@pytest.mark.parametrize("typed", sorted(set(BUILDS_A_HUGE_NUMBER)))
def test_the_size_rules_refuse_a_huge_number_without_the_help_of_the_nesting_limit(typed, monkeypatch):
    """Two rules, each on its own: with the nesting limit lifted, e^(50 ln(e^(50 ln 9))) is
    still refused for the size of what it would build."""
    from app import equivalence
    monkeypatch.setattr(equivalence, "MAX_NESTED", 99)
    for evaluate in (True, False):
        with pytest.raises(ValueError, match="Exponents larger than 50|too large to read"):
            equivalence.parse(typed, evaluate=evaluate)
    assert _steps_to_read(typed) < MAX_STEPS, typed


ADVERSARIAL = sorted(set(BUILDS_A_HUGE_NUMBER)) + [
    "9^50*" * 30 + "9^50", _wrap("9^50", "({0})*({0})", 4), "(99999999999999999999^5)^10",
    _wrap("9", "cosh(50*arcosh({}))", 5), _wrap("9", "sinh(ln({}))^7", 3),
    _wrap("3", "exp({})", 6), "tanh(ln(99999999999999999999^50))^50", "exp(50)^50",
    "abs(" * 20 + "9^50" + ")" * 20, "cosh(ln(9^50))*sinh(ln(9^50))*tanh(ln(9^50))",
    "(1/3 + 1/7)^50*(2/9 - 5/11)^50", "sqrt(9^50)^50", "exp(50ln(9))^(1/50)",
]


def _twins(typed: str) -> list[str]:
    """The same input with its signs flipped: every way a big number can hide underneath."""
    flipped = [
        f"1/({typed})", f"({typed})^-1", f"({typed})^(-1/2)", f"-({typed})", f"exp(-ln({typed}))",
        typed.replace("50", "-50"), typed.replace("exp(", "exp(-"), typed.replace("^", "^-"),
        typed.replace("ln(", "ln(1/").replace("log(", "log(1/"), typed.replace("*", "/"),
        typed.replace("9", "(1/9)"), typed.replace("9", "(-9)"), typed.replace("+", "-"),
    ]
    return [twin for twin in flipped if twin != typed and len(twin) <= 200]


def test_no_number_of_more_than_the_limit_is_ever_built_while_reading(monkeypatch):
    """Counted, not timed. Every whole number and every fraction SymPy makes while these are read
    is measured as it is made: the top and the bottom, as they are handed over (before any
    cancelling) and as they come out. Read or refused, none is longer than the limit. Each input
    is tried as written and with its signs flipped, since a huge denominator is as much work
    as a huge numerator."""
    from sympy import Integer, Rational

    from app import equivalence

    longest = 0

    def measure(*numbers) -> None:
        nonlocal longest
        for number in numbers:
            if isinstance(number, int):
                longest = max(longest, abs(number).bit_length())

    whole, fraction = Integer.__new__.__wrapped__, Rational.__new__.__wrapped__

    def measured_whole(cls, i):
        measure(i)
        number = whole(cls, i)
        measure(number.p)
        return number

    def measured_fraction(cls, p, q=None, gcd=None):
        measure(p, q)
        number = fraction(cls, p, q, gcd)
        measure(getattr(number, "p", None), getattr(number, "q", None))
        return number

    monkeypatch.setattr(Integer, "__new__", measured_whole)
    monkeypatch.setattr(Rational, "__new__", measured_fraction)
    inputs = [twin for typed in ADVERSARIAL for twin in [typed, *_twins(typed)]]
    assert len(inputs) > 300
    refused = 0
    for typed in inputs:
        for evaluate in (True, False):
            try:
                equivalence.parse(typed, evaluate=evaluate)
            except ValueError:
                refused += 1
    assert 0 < longest * 30103 // 100000 + 1 <= equivalence.MAX_DIGITS, longest
    assert 0 < refused < 2 * len(inputs)                   # some are read, some refused


def _steps_to_read(typed: str) -> int:
    """How much work reading takes, counted in steps (Python calls) and not in seconds, from
    cold: nothing SymPy remembers from an earlier test is allowed to hide the work."""
    import sys

    from sympy.core.cache import clear_cache

    from app.equivalence import parse
    steps = 0

    def count(_frame, event, _arg):
        nonlocal steps
        if event == "call":
            steps += 1

    clear_cache()
    before = sys.getprofile()
    sys.setprofile(count)
    try:
        for evaluate in (True, False):
            try:
                parse(typed, evaluate=evaluate)
            except ValueError:
                pass
    finally:
        sys.setprofile(before)
    return steps


# Measured: the costliest string in the question bank takes about 22,000 steps and the costliest
# input in this file about 73,000, the same to within 1% whatever the hash seed. The inputs this
# guards against took millions (17 million for the one that failed the train) or never finished.
MAX_STEPS = 400_000


@pytest.mark.parametrize("typed", sorted({twin for typed in ADVERSARIAL for twin in _twins(typed)}))
def test_an_adversarial_input_with_its_signs_flipped_is_read_or_refused_at_once(typed):
    """Counted, not timed, and from cold. This was a one-second stopwatch, and it passed only
    because an earlier test had already read the same inputs and SymPy remembered the answers:
    alone, cosh(50 arcosh(...(-9))) took two seconds, and on a slow runner its 1/9 twin took
    1.2 s and failed the train for #724."""
    assert _steps_to_read(typed) < MAX_STEPS, typed


NESTED_TOO_DEEP = [
    # The two the stopwatch let through, and the shortest slow ones found by trying every pair
    # and triple of functions over a few numbers.
    _wrap("(1/9)", "cosh(50*arcosh({}))", 5), _wrap("(-9)", "cosh(50*arcosh({}))", 5),
    _wrap("(-9)", "cosh(50*arcosh({}))", 2), "arcsin(50*cosh(50*arcosh(50*(-9))))",
    _wrap("9", "sin(arcsin({}))", 12), _wrap("(pi/7)", "arctan(50*tan({}))", 9),
    _wrap("7", "ln(cos({}))", 20), "sin(cos(tan(1)))", "abs(abs(abs(2)))", "exp(exp(exp(1)))",
    # The letters cancel or are multiplied by nothing, so it is still a number.
    "sin(cos(tan(1 + x - x)))", "sin(cos(tan(1) + 0*x))", "x + sin(cos(tan(1)))",
    "sin(cos(x/x*tan(1)))", "sin(cos(tan(1)))^2", "sin(2*cos(3 + tan(1)))",
]


@pytest.mark.parametrize("typed", NESTED_TOO_DEEP)
def test_a_number_written_as_functions_more_than_two_deep_is_refused_before_it_is_worked_out(typed):
    """SymPy decides what a function of a number is by working the number out to more and more
    places, and each function wrapped round another roughly trebles that: five deep took 0.2 s,
    eight deep 6 to 18 s, all within 200 characters. Two deep is the most the reader works out;
    the question bank never goes past one."""
    from app.equivalence import parse
    for evaluate in (True, False):
        with pytest.raises(ValueError, match="nested more than 2 deep"):
            parse(typed, evaluate=evaluate)
    assert _steps_to_read(typed) < MAX_STEPS, typed


@pytest.mark.parametrize("typed", [
    "sin(arccos(3/5))", "ln(sin(pi/6))", "exp(ln(3)/2)", "tan(arcsin(1/3))^2 + cos(arctan(2))",
    "sqrt(sin(arccos(sqrt(3)/2)))", "abs(ln(1/2))*sin(cos(1))",
    # With a letter in it nothing is worked out to decimal places, so depth is no work.
    "sin(cos(tan(x)))", "ln(sin(arcsin(cos(x))))", "cosh(arcosh(cosh(arcosh(x))))",
    "exp(sin(ln(x + 1)))", "sin(cos(tan(1)*x))",
])
def test_functions_two_deep_and_any_depth_round_a_letter_are_still_read(typed):
    from app.equivalence import parse
    for evaluate in (True, False):
        parse(typed, evaluate=evaluate)
    assert _steps_to_read(typed) < MAX_STEPS, typed


def test_every_pair_of_functions_round_a_number_is_read_in_few_steps():
    """What is left after the limit: every one function inside another, over numbers chosen to
    be awkward (negative, below one, a multiple of pi, large). A sample: it can show a slow
    one, it cannot prove there is none, and the engine's budget is what stops the rest."""
    from app.equivalence import FUNCTIONS
    names = sorted(name for name in FUNCTIONS if name not in ("pi", "sqrt"))
    worst = max(
        (_steps_to_read(f"{outer}({scale}{inner}({number}))"), outer, inner, scale, number)
        for outer in names for inner in names
        for scale in ("", "50*") for number in ("9", "(1/9)", "(-9)", "(pi/7)")
    )
    assert worst[0] < MAX_STEPS, worst


BOUNDED_BY = {
    # Every name the reader accepts, and what bounds the size of what it gives back.
    "sqrt": "a power (exponent 1/2): the power rules; a root is never longer than what it is of",
    "exp": "sized before it is worked out: refused if e^(...) would have more digits than the "
           "limit, and refused if it works out to a power above the exponent limit",
    "log": "shorter than what it is of", "ln": "shorter than what it is of",
    "sin": "stays as written or an exact value", "cos": "stays as written or an exact value",
    "tan": "stays as written or an exact value",
    "pi": "a constant", "abs": "the same size as what it is of",
    "sinh": "of a logarithm it is a fraction about twice as long; measured after",
    "cosh": "of a logarithm it is a fraction about twice as long; measured after",
    "tanh": "of a logarithm it is a fraction about twice as long; measured after",
    "arsinh": "stays as written or a logarithm", "arcosh": "stays as written or a logarithm",
    "artanh": "stays as written or a logarithm", "arcsin": "stays as written or an exact value",
    "arccos": "stays as written or an exact value", "arctan": "stays as written or an exact value",
}


def test_every_name_the_reader_accepts_has_a_stated_bound_on_what_it_builds():
    """A new name (a factorial, a binomial) could build a huge number in one step. Adding one to
    the reader fails here until its bound is thought about and written down."""
    from app.equivalence import FUNCTIONS, RECIPROCALS
    assert set(BOUNDED_BY) == set(FUNCTIONS)
    # Rewritten as text to 1/cos, 1/sin, cos/sin and 1/cosh, 1/sinh, cosh/sinh before anything is
    # read, so each is bounded by the names above it is written with (and by MAX_REWRITTEN).
    assert set(RECIPROCALS) == {"sec", "cosec", "cot", "sech", "cosech", "coth"}
