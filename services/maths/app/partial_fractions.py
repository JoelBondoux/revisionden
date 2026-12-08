"""Partial fractions form check: the answer equals the fraction and is written as partial fractions.

``partial_fractions``: ``expression`` (the rational function), ``answer``; optional ``variable``.
Returns ``None`` when right, or the reason it is not. Bad input raises ``ValueError``.

Written as partial fractions means a sum of terms, each either a polynomial or a constant over a
power of one linear factor, with no two terms over the same denominator.
"""

from sympy import Add, Expr, Poly, Symbol, cancel, factor_list, fraction, together

from app.calculus import read, same, undefined_somewhere, variable_of, written_domain


def _term_denominator(term: Expr, x: Symbol) -> Expr | None:
    """The term's denominator (1 for a polynomial), or None when it is not a partial fraction."""
    numerator, denominator = fraction(together(term))
    if not denominator.has(x):
        return denominator / denominator if numerator.is_polynomial(x) else None
    if numerator.has(x):
        return None
    _, factors = factor_list(denominator, x)
    if len(factors) != 1 or Poly(factors[0][0], x).degree() != 1:
        return None
    base, power = factors[0]
    return Poly(base, x).monic().as_expr() ** power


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
