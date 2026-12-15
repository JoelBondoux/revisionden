"""Exact checking of maths working with SymPy. No AI involved.

Student input is untrusted. Before anything reaches SymPy's parser it must pass these checks:

- only digits, single letters, a short list of function names, + - * / ^ ( ) . | and spaces;
- at most ``MAX_LENGTH`` characters;
- no scientific-notation literals (``1e999``) and no powers inside exponents (``9^9^9``);
- numeric exponents no larger than ``MAX_EXPONENT``.

Names are looked up in a fixed table with Python builtins switched off, so nothing other than
the symbols and functions listed here can be reached.
"""

import re
import string

from sympy import (
    Abs,
    acos,
    acosh,
    asin,
    asinh,
    atan,
    atanh,
    cos,
    cosh,
    E,
    exp,
    expand,
    Expr,
    factor,
    Function,
    I,
    log,
    N,
    nan,
    oo,
    pi,
    Pow,
    preorder_traversal,
    Rational,
    simplify,
    sin,
    sinh,
    solve,
    sqrt,
    Symbol,
    tan,
    tanh,
    zoo,
)
from sympy import re as real_part
from sympy.parsing.sympy_parser import (
    convert_xor,
    implicit_multiplication,
    parse_expr,
    rationalize,
    standard_transformations,
)

from app.notation import normalise

MAX_LENGTH = 200
MAX_EXPONENT = 50
# No number longer than this is built while reading. Python itself will not print one longer.
MAX_DIGITS = 4300
# A number may be written as one function inside another, and no deeper (sin(arccos(3/5))).
MAX_NESTED = 2

ALLOWED = re.compile(r"^[0-9a-zA-Z+\-*/^().|\s]+$")
SCIENTIFIC_LITERAL = re.compile(r"\d\.?[eE][+-]?\d")
FUNCTIONS = {
    "sqrt": sqrt,
    "sin": sin,
    "cos": cos,
    "tan": tan,
    "log": log,
    "ln": log,
    "exp": exp,
    "pi": pi,
    "abs": Abs,
    # Hyperbolic and inverse functions, under the names A-Level uses (S7).
    "sinh": sinh,
    "cosh": cosh,
    "tanh": tanh,
    "arsinh": asinh,
    "arcosh": acosh,
    "artanh": atanh,
    "arcsin": asin,
    "arccos": acos,
    "arctan": atan,
}
TRANSFORMATIONS = standard_transformations + (implicit_multiplication, convert_xor)
# Reciprocal trigonometric functions (S7, for A-Level Maths). They are not functions of their own
# here: the text is rewritten to the reciprocal before it is read, so sec(x) and 1/cos(x) are the
# same thing to every check, evaluated or as written, and the division is there to be seen.
RECIPROCALS = {
    "sec": "(1/cos({0}))", "cosec": "(1/sin({0}))", "cot": "(cos({0})/sin({0}))",
    "sech": "(1/cosh({0}))", "cosech": "(1/sinh({0}))", "coth": "(cosh({0})/sinh({0}))",
}
MAX_REWRITTEN = 2000


def _as_written(function):
    # SymPy's parser passes evaluate=False itself, but only to the names it knows: not to abs
    # or to the A-Level names (arcsin, arsinh), which then work out everything inside them.
    if function is sqrt:
        return lambda inside, evaluate=False: Pow(inside, Rational(1, 2), evaluate=False)
    return lambda *inside, evaluate=False: function(*inside, evaluate=False)


# The reader's functions, building what was written and working nothing out.
_AS_WRITTEN = {name: _as_written(function) for name, function in FUNCTIONS.items()
               if name != "pi"}


def is_name(word: str, extra=()) -> bool:
    """True when a run of letters is a name the reader knows (a function, pi, or a reciprocal such
    as sec or sech), or one of the ``extra`` names an opt-in mode adds for this reading (complex
    mode: ``arg``).
    The one rule for this: anything that splits or checks runs of letters asks here."""
    return word in FUNCTIONS or word in RECIPROCALS or word in extra


def _names() -> dict:
    names: dict = {letter: Symbol(letter) for letter in string.ascii_letters}
    names.update(FUNCTIONS)
    return names


def _check_text(text: str, extra=(), characters: str = "") -> None:
    if not text.strip():
        raise ValueError("Expression is empty")
    if len(text) > MAX_LENGTH:
        raise ValueError(f"Expression is longer than {MAX_LENGTH} characters")
    if not ALLOWED.match("".join(c for c in text if c not in characters)):
        raise ValueError(f"Unsupported characters in expression: {text!r}")
    if SCIENTIFIC_LITERAL.search(text):
        raise ValueError("Write standard form as a x 10^n, not with e")
    for word in re.findall(r"[a-zA-Z]+", text):
        if len(word) > 1 and not is_name(word, extra):
            raise ValueError(f"Unknown name {word!r}: use single letters for unknowns")


def _reciprocals(text: str) -> str:
    """Rewrite ``sec(...)``, ``cosec(...)``, ``cot(...)`` and their hyperbolic counterparts as the
    reciprocals they are."""
    out, index = "", 0
    while index < len(text):
        word = re.match(r"[a-zA-Z]+", text[index:])
        if not word:
            out += text[index]
            index += 1
            continue
        name, after = word.group(0), index + len(word.group(0))
        if name not in RECIPROCALS:
            out += name
            index = after
            continue
        opening = after + len(text[after:]) - len(text[after:].lstrip())
        if opening >= len(text) or text[opening] != "(":
            raise ValueError(f"Write {name} with brackets: {name}(x)")
        depth, closing = 0, opening
        while closing < len(text):
            depth += {"(": 1, ")": -1}.get(text[closing], 0)
            if depth == 0:
                break
            closing += 1
        if depth != 0:
            raise ValueError(f"Unmatched bracket after {name} in {text!r}")
        inside = _reciprocals(text[opening + 1:closing])
        if not inside.strip():
            raise ValueError(f"{name}() needs something inside its brackets")
        out += RECIPROCALS[name].format(inside)
        if len(out) > MAX_REWRITTEN:
            raise ValueError("Expression is too long once sec, cosec, cot, sech, cosech and coth are written out")
        index = closing + 1
    return out


def _bars(text: str) -> str:
    """Rewrite a modulus written with bars as abs(...): ``|2x - 1|`` becomes ``abs(2x - 1)``.

    Bars pair up from left to right, so ``|x - 1||x + 1|`` is a product of two moduli. Bars inside
    bars are refused, because ``||x| - 3|`` can be read two ways: write the inner one as abs(...).
    """
    if "|" not in text:
        return text
    pieces = text.split("|")
    if len(pieces) % 2 == 0:
        raise ValueError(f"Unmatched | in {text!r}: a modulus needs a bar on each side")
    out = pieces[0]
    for inside, after in zip(pieces[1::2], pieces[2::2]):
        if not inside.strip():
            raise ValueError(f"Empty modulus in {text!r}: for a modulus inside a modulus, use abs(...)")
        if inside.strip()[0] in "+*/^)" or inside.strip()[-1] in "+-*/^(":
            raise ValueError(f"Could not read the modulus bars in {text!r}: use abs(...) instead")
        before = "*" if re.search(r"[0-9a-zA-Z)]\s*$", out) else ""
        then = "*" if re.match(r"\s*[0-9a-zA-Z(]", after) else ""
        out += f"{before}abs({inside}){then}{after}"
    return out


def writes_modulus(text: str) -> bool:
    """True when the text is written with a modulus, ``|...|`` or ``abs(...)``.

    Decided from the text, before anything is parsed or subtracted: a modulus that cancels
    (``|x| + x^2 = |x| - 1``) still makes the equation one about real numbers. The text is split
    into runs of letters exactly as the parser's name check splits it, so ``2abs(x)`` is seen as
    the name ``abs`` just as the parser reads it. A run of letters longer than one is always a
    function name (anything else is refused), so the run ``abs`` can only be the modulus.
    """
    text = normalise(text)
    return "|" in text or "abs" in re.findall(r"[a-zA-Z]+", text)


def _check_powers(expr: Expr) -> None:
    for node in expr.atoms(Pow):
        exponent = node.exp
        nested = [p for p in exponent.atoms(Pow) if p.exp != -1]
        if nested:
            raise ValueError("Powers inside exponents are not supported")
        if not exponent.free_symbols and abs(exponent) > MAX_EXPONENT:
            raise ValueError(f"Exponents larger than {MAX_EXPONENT} are not supported")


def _hidden_non_number(tree: Expr) -> bool:
    """A written part is not a number (1/0, 0/0, log(0)), wherever it sits in the expression.

    SymPy turns 1/(1/0) into 0 while it reads, so the finished value alone cannot show that the
    expression divided by zero: (1/0)^-1, x/(1/0) and 1/log(0) would all read as 0 and could be
    marked right. So the expression is walked as written, from the inside out, and each part's
    value is looked at.

    Also what bounds that work, in the same single pass (each written part is looked at once):
    an exponent is checked when it has been worked out and before its power is, so nothing
    beyond the limit is ever built. A huge power (9^(9^9)) is refused, and so is a power of a
    power, whose exponents multiply: ((((3^50)^50)^50)^50)^50 keeps every written exponent
    within the limit and does not finish being worked out, and ((x + 1)^50)^50 is one short
    term of degree 2500. An exponent counts as the number it works out to, so x - x + 50 is 50.
    A root counts as 1, so sqrt(x)^4 is 4. A written 0, 1 or -1 to any power is no work, so
    ((1^50)^50)^50 is still read (typed working relies on it); that is decided from the written
    literal, never from a base that only works out to 1.

    And a number written as functions inside functions is refused past two deep, before the
    outer one is worked out. SymPy decides what a function of a number is (which branch, whether
    it is real, whether it is a whole multiple of pi) by working the number out to more and more
    places, and each layer roughly trebles that: cosh(50 arcosh(cosh(50 arcosh(...)))) eight
    deep took 6 to 18 seconds in under 200 characters. Round a letter nothing is worked out
    like that, so depth there is not limited."""
    found = False
    too_long = ValueError("The expression is too large to read: it works out to a number of more "
                          f"than {MAX_DIGITS} digits")

    def value_of(part: Expr) -> tuple[Expr, Rational, bool, int, int]:
        """The part's value, the largest product of exponents in it, whether it is a written
        0, 1 or -1 to some power, an upper bound on the digits of the numbers in it, and how
        deep the functions in it are nested."""
        nonlocal found
        if not part.args:
            return part, Rational(1), part in (0, 1, -1), _digits(part), 0
        below = [value_of(argument) for argument in part.args]
        inside = [value for value, _, _, _, _ in below]
        size = max(size for _, size, _, _, _ in below)
        # Sized from the parts before it is built: a product or a sum is no longer than its
        # parts together, and nor is a power whose exponent keeps a letter.
        digits = sum(digits for _, _, _, digits, _ in below)
        is_function = _is_e_to_the(part) or not (part.is_Add or part.is_Mul or part.is_Pow)
        nested = max(nested for _, _, _, _, nested in below) + is_function
        if is_function and nested > MAX_NESTED and not any(v.free_symbols for v in inside):
            raise ValueError(f"A number written as functions nested more than {MAX_NESTED} deep "
                             "is not supported")
        no_work = False
        if part.is_Pow and inside[1].is_number and not inside[1].has(zoo, oo, -oo, nan):
            if not abs(inside[1]) <= MAX_EXPONENT:
                raise ValueError(f"Exponents larger than {MAX_EXPONENT} are not supported")
            no_work = below[0][2]
            size = Rational(1) if no_work else max(abs(inside[1]), 1) * below[0][1]
            if not size <= MAX_EXPONENT:
                raise ValueError(f"Exponents larger than {MAX_EXPONENT} are not supported "
                                 "(the exponents of a power of a power multiply)")
            if not no_work:                               # 1 to any power is still 1
                digits = below[1][3] + below[0][3] * (int(abs(inside[1])) + 1)
        if _is_e_to_the(part):
            _check_e_to_the(inside[-1], too_long)
        if digits > MAX_DIGITS:
            raise too_long
        value = part.func(*inside)
        if is_function:
            # A function can hand back a power or a number its parts did not show: e^(50 ln 9)
            # is 9^50, sinh(ln 9) is 40/9. What came back is measured before anything is built
            # on it, and a power it worked out to is held to the exponent limit.
            if any(power.exp.is_number and not abs(power.exp) <= MAX_EXPONENT
                   for power in value.atoms(Pow)):
                raise ValueError(f"Exponents larger than {MAX_EXPONENT} are not supported")
            digits = max(digits, sum(_digits(number) for number in value.atoms(Rational)))
            if digits > MAX_DIGITS:
                raise too_long
        found = found or value.has(zoo, oo, -oo, nan)
        return value, size, no_work, digits, nested

    value_of(tree)
    return found


def _digits(number: Expr) -> int:
    """How many digits a written number has (top and bottom of a fraction together)."""
    if not number.is_Rational:
        return 0
    return sum(abs(int(side)).bit_length() * 30103 // 100000 + 1 for side in (number.p, number.q))


def _is_e_to_the(part: Expr) -> bool:
    return part.func == exp or (part.is_Pow and part.args[0] == E)


def _check_e_to_the(exponent: Expr, too_long: ValueError) -> None:
    """e^(...) is sized before it is worked out: e^(50 ln N) is N^50, however it is written.

    e to a number v has about |v| / ln 10 digits: above the decimal point when v is positive,
    in the denominator when it is negative (e^(-50 ln 9) is 1/9^50). Beside a letter, SymPy
    takes the number out and works it out all the same (e^(x + 50 ln 9) is 9^50 e^x), so it is
    the part of the exponent without a letter that is sized."""
    number = exponent.as_independent(*exponent.free_symbols, as_Add=True)[0]
    if number.has(zoo, oo, -oo, nan):
        return
    size = real_part(number.evalf(15))
    if not abs(size) <= MAX_DIGITS * 2.302585:
        raise too_long


def parse(
    text: str, evaluate: bool = True, functions: dict | None = None, exact: bool = False,
    euler: bool = False,
    names: dict | None = None, characters: str = "",
) -> Expr:
    """Parse one untrusted expression safely, or raise ValueError.

    With ``evaluate=False`` the expression keeps the shape the student wrote, which is what
    form checks (factorised, expanded) need. ``functions`` maps single letters to SymPy
    functions (for example ``f`` to an undefined function, for graph transformations).

    This is the engine's one way in for an expression, and a decimal is always read as the exact
    fraction it writes (0.1 is 1/10, 2.675 is 2675/1000): nothing it returns holds a
    floating-point number, so no comparison or rounding is ever made in floating point.
    ``exact`` is kept so existing callers still work; it no longer changes anything.
    With ``euler=True`` the letter e is Euler's number (A-Level); by default it is an unknown.

    ``names`` adds the names of an opt-in mode to the ordinary ones (complex mode adds ``i``,
    ``e``, ``arg``, ``re``, ``im`` and ``conj``), so a mode never needs a reader of its own.
    ``characters`` allows a mode a few extra characters (roots mode: the comma between the
    arguments of ``roots(p, x, expression)``).
    """
    del exact
    transformations = TRANSFORMATIONS + (rationalize,)
    typed = normalise(text)
    _check_text(typed, names or (), characters)
    # Errors quote what was typed, not the text after bars and the reciprocal names are rewritten.
    text = _reciprocals(_bars(typed))
    euler_name = {"e": E} if euler else {}
    names = {**_names(), **(functions or {}), **euler_name, **(names or {})}
    try:
        # Read twice with nothing multiplied out. ``written`` works nothing out at all, so the
        # walk below meets every part before SymPy has built it. ``unevaluated`` is SymPy's own
        # evaluate=False, which still works out each function call as it reads (abs(exp(50 ln 9))
        # is already 9^50 in its tree), so it is only read once the walk has passed.
        written, unevaluated = (
            lambda known=known: parse_expr(
                text,
                local_dict=known,
                global_dict={"__builtins__": {}, **_sympy_core()},
                transformations=transformations,
                evaluate=False,
            )
            for known in ({**names, **_AS_WRITTEN}, names)
        )
        written = written()
        if not isinstance(written, Expr):  # a bare function name such as "abs"
            raise ValueError(f"Could not read expression: {typed!r}")
        not_a_number = _hidden_non_number(written)
        unevaluated = unevaluated()
        if not not_a_number:
            _check_powers(unevaluated)
        if not evaluate:
            # The tree in which nothing at all is worked out. SymPy's own evaluate=False still
            # works out what is inside abs(...): |sqrt(-4)| is already 2 in it and |x/x| is 1,
            # so a rule that reads "as written" would not see the root or the letter.
            return written
        value = parse_expr(
            text,
            local_dict=names,
            global_dict={"__builtins__": {}, **_sympy_core()},
            transformations=transformations,
            evaluate=True,
        )
        # A part that is not a number makes the whole expression not one: never a value that
        # another answer could equal (see _hidden_non_number). Every comparison already treats
        # zoo, oo and nan as equal to nothing, itself included.
        return nan if not_a_number and not value.has(zoo, oo, -oo, nan) else value
    except ValueError:
        raise
    except Exception as err:  # SymPy raises many error types for malformed input
        raise ValueError(f"Could not read expression: {typed!r}") from err


def _sympy_core() -> dict:
    """The constructors SymPy's parser emits for number literals and names."""
    from sympy import Add, Float, Function, Integer, Mul, Rational

    return {
        "Add": Add,
        "Mul": Mul,
        "Pow": Pow,
        "Integer": Integer,
        "Float": Float,
        "Rational": Rational,
        "Symbol": Symbol,
        "Function": Function,
    }


# Letters as real variables, for items that work in the real numbers (A-Level calculus), so that
# sqrt(x^2) is |x| and ln|x| differentiates to 1/x. Said once, here.
REAL_LETTERS = {name: Symbol(name, real=True) for name in string.ascii_letters}


def reader(euler: bool = False, real: bool = False):
    """The reader for one way of reading an item: ``read(text, evaluate=True)``.

    Content checking and live marking must read an item the same way, so both get their reader
    here: ``euler`` makes the letter e Euler's number, ``real`` makes every letter a real number.
    With neither it is ``parse`` as it has always been.
    """
    if not isinstance(euler, bool) or not isinstance(real, bool):
        raise ValueError("euler and real must be true or false")
    functions = REAL_LETTERS if real else None

    def read(text: str, evaluate: bool = True) -> Expr:
        return parse(text, evaluate=evaluate, exact=True, euler=euler, functions=functions)
    return read


def parse_equation(text: str, euler: bool = False) -> Expr:
    """Parse ``lhs = rhs`` into ``lhs - rhs``, or a plain expression into itself."""
    parts = text.split("=")
    if len(parts) == 1:
        return parse(text, euler=euler)
    if len(parts) != 2:
        raise ValueError(f"Use exactly one = sign: {text!r}")
    return parse(parts[0], euler=euler) - parse(parts[1], euler=euler)


def _evaluated(tree: Expr) -> Expr:
    """An unevaluated tree, evaluated in the ordinary way."""
    return tree.func(*[_evaluated(argument) for argument in tree.args]) if tree.args else tree


def restricted_parts(tree: Expr):
    """The parts of an unevaluated expression that limit where it is defined, each evaluated.

    The one list of what "restricted as written" means, for every mode: every power with a
    negative or fractional (or non-numeric) exponent, so every denominator and root, and every
    function applied to something (ln, tan, arg, a modulus). Whether a part would cancel when the
    whole expression is read makes no difference: ``x^3/x`` reads as ``x^2``, but as written it
    is not defined at 0. Shared with the A-Level Maths checks (``app/calculus.py``).
    """
    for part in preorder_traversal(tree):
        if part.is_Pow and part.exp.is_Integer and part.exp > 0:
            continue
        if part.is_Pow or isinstance(part, Function):
            yield part.func(*[_evaluated(argument) for argument in part.args])


def is_zero(difference: Expr) -> bool:
    """True when an expression is proved to be zero. The engine's one rule for "the same value":
    every path that compares two values (equivalence, working lines, final answers, content
    checks, solution sets, formulas, complex mode, matrices) asks this, so they cannot disagree.

    Every step is exact. Nothing is ever zero because it is small: a value that cannot be proved
    to be zero is not zero."""
    forms = [difference]
    if difference.has(I):
        # Complex numbers (complex mode only: ordinary input has no imaginary unit). Written out
        # in real and imaginary parts, or with every sine and cosine as an exponential.
        forms += [expand(difference, complex=True), difference.rewrite(exp)]
    if not difference.free_symbols and difference.has(asinh, acosh, atanh):
        # A number written with an inverse hyperbolic function (artanh(1/2)) against its
        # logarithm (ln(3)/2): SymPy shows these are equal only once both are logarithms.
        forms.append(difference.rewrite(log))
    if not difference.free_symbols and difference.has(cosh, sinh):
        # A number with cosh or sinh under a root (sqrt(cosh(2)^2 - 1) against sinh(2)): written
        # in e, with what is under each root factorised, the root of a square comes out exactly.
        forms.append(difference.rewrite(exp).replace(
            lambda part: part.is_Pow and part.exp.is_Rational and not part.exp.is_Integer,
            lambda part: Pow(factor(part.base), part.exp)))
    return any(simplify(form) == 0 for form in forms)


def clearly_different(a: Expr, b: Expr) -> bool:
    """True when two numbers are proved to be different: worked out to 60 digits, they are more
    than 10^-40 apart. This can prove a difference, never an equality (that is ``is_zero``)."""
    difference = simplify(a - b)
    if difference.free_symbols:
        return False
    if difference.is_Rational:
        return difference != 0  # exact arithmetic: any fraction that is not 0 is a difference
    return bool(abs(N(difference, 60)) > Rational(1, 10**40))


def same_value(a: Expr, b: Expr) -> bool:
    """True when two parsed expressions are mathematically identical (see ``is_zero``)."""
    return is_zero(a - b)


def are_equivalent(a: str, b: str, euler: bool = False) -> bool:
    """True when two expressions are mathematically identical."""
    return same_value(parse(a, euler=euler), parse(b, euler=euler))


def solutions_match(
    expression: str, answers: list[str], variable: str = "x", real: bool = False,
    euler: bool = False,
) -> bool:
    """True when the answers are exactly the solutions of the equation (or expression = 0).

    Complex solutions count unless ``real=True`` (A-Level: x^3 = 8 has the one real root 2).
    """
    x = Symbol(variable)
    equation = parse_equation(expression, euler=euler)
    if writes_modulus(expression):
        # A modulus equation is solved over the real numbers (SymPy needs to be told x is real).
        real_x = Symbol(variable, real=True)
        found = solve(equation.subs(x, real_x), real_x)
    else:
        found = solve(equation, x)
    if real and any(s.is_real is None for s in found):
        raise ValueError("could not tell whether every root is real")
    expected = [s for s in found if not (real and s.is_real is False)]
    given = [parse(s, euler=euler) for s in answers]
    # Compared as sets, by value: every solution is given and every given value is a solution.
    return all(any(same_value(e, g) for g in given) for e in expected) and all(
        any(same_value(g, e) for e in expected) for g in given
    )
