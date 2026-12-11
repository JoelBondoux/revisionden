"""Partial fractions form check: the answer equals the fraction and is written as partial fractions.

``partial_fractions``: ``expression`` (the rational function), ``answer``; optional ``variable``.
Returns ``None`` when right, or the reason it is not. Bad input raises ``ValueError``.

Written as partial fractions means a sum of terms, with no two terms over the same denominator,
each either a polynomial, a constant over a power of one linear factor, or a linear numerator
(Ax + B, either of which may be zero) over a power of one quadratic factor that does not
factorise: one with number coefficients and a negative discriminant (x^2 + 1, x^2 + 2x + 5).
x^2 - 2 factorises, with surds, so 1/(x^2 - 2) is not a partial fraction; nor is anything over a
cubic or higher factor, which always factorises further over the real numbers.
"""

from sympy import Add, Expr, Poly, Symbol, cancel, factor_list, fraction, together
from sympy.polys.polyerrors import BasePolynomialError

from app.calculus import read, same, undefined_somewhere, variable_of, written_domain


def _term_denominator(term: Expr, x: Symbol) -> Expr | None:
    """The term's denominator (1 for a polynomial), or None when it is not a partial fraction."""
    numerator, denominator = fraction(together(term))
    if not denominator.has(x):
        return denominator / denominator if numerator.is_polynomial(x) else None
    try:
        _, factors = factor_list(denominator, x)
        if len(factors) != 1:
            return None
        base, power = factors[0]
        factor, top = Poly(base, x), Poly(numerator, x)
    except BasePolynomialError:
        return None
    if factor.degree() == 2:
        a, b, c = factor.all_coeffs()
        # Does not factorise over the real numbers: decided only for number coefficients.
        if any(part.free_symbols for part in (a, b, c)) or (b**2 - 4 * a * c < 0) != True:  # noqa: E712
            return None
    elif factor.degree() != 1:
        return None
    if top.degree() >= factor.degree():
        return None
    return factor.monic().as_expr() ** power


def _terms(expr: Expr) -> list[Expr]:
    """The terms of a sum as typed (an unevaluated parse nests its additions)."""
    if isinstance(expr, Add):
        return [term for arg in expr.args for term in _terms(arg)]
    return [expr]


def _in_form(answer: Expr, x: Symbol) -> bool:
    seen = set()
    for term in _terms(answer):
        denominator = _term_denominator(term, x)
        if denominator is None or (denominator != 1 and denominator in seen):
            return False
        seen.add(denominator)
    return True


def partial_fractions(check: dict) -> str | None:
    x = variable_of(check)
    expression = read(check["expression"])
    if not same(cancel(expression), cancel(read(check["answer"]))):
        return f"{check['answer']} is not equal to {check['expression']}"
    # Keep the shape the writer typed: an evaluated parse would let SymPy regroup the terms.
    if not _in_form(read(check["answer"], evaluate=False), x):
        return f"{check['answer']} is not written as partial fractions"
    return undefined_somewhere(check, x, lambda window: written_domain(
        check["expression"], x, window), (), "the fraction")


KINDS = {"partial_fractions": partial_fractions}
