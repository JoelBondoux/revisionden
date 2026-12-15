"""As written, in the shared paths (S6, 2026-12-10).

Every A-Level method judges its inputs as they are written, not as they simplify. Three shared
paths did not: the reader's own as-written tree had already worked a modulus out; an answer
that reads as a number was never held to being a number as written (and with rounding or a
tolerance it skipped each method's own checks); and a domain took SymPy's word that 0^x and
x^(1/3) are defined everywhere, which the engine's own point-by-point rule refuses."""
import pytest
from sympy import Abs, Integer, Interval, S, Union, oo

from app.calculus import letter, read, written_domain, written_here
from app.content_check import A_LEVEL, COMPUTED_VALUES, run_check
from app.equivalence import parse

# One check for every method whose answer can be a number, with the exact answer 2.675
# (2.68 to 2 decimal places).
NUMERIC = [
    ("derivative", {"function": "2.675x", "at": "1"}),
    ("integral", {"function": "2.675", "lower": "0", "upper": "1"}),
    ("compose", {"functions": {"f": "2.675x"}, "composite": "f", "at": "1"}),
    ("inverse", {"function": "x - 2.675", "at": "0"}),
    ("implicit_derivative", {"equation": "y = 2.675x", "point": ["1", "2.675"]}),
    ("parametric_derivative", {"x": "t", "y": "2.675t", "at": "1"}),
    ("line", {"equation": "2.675x - y = 0", "find": "gradient"}),
    ("line", {"through": [0, 2.675], "gradient": 1, "find": "y_intercept"}),
    ("circle", {"centre": [0, 0], "radius": "2.675", "find": "radius"}),
    ("circle", {"equation": "(x - 2.675)^2 + y^2 = 1", "find": "centre_x"}),
    ("circle_tangent", {"centre": [0, 0], "through": [-2.675, 1], "at": [-2.675, 1],
                        "find": "gradient"}),
    # Sequences and series (#529).
    ("binomial", {"expression": "(1 + 2.675x)^1", "find": "coefficient", "power": 1}),
    ("sequence", {"nth_term": "2.675n", "find": "term", "n": 1}),
    ("series_sum", {"term": "2.675r", "lower": 1, "upper": 1}),
    ("arithmetic", {"first": "2.675", "difference": "3", "find": "term", "n": 1}),
    ("geometric", {"first": "2.675", "ratio": "3", "find": "term", "n": 1}),
    # Trigonometry (#553).
    ("triangle", {"a": "2", "b": "2.675", "C": "90", "unit": "degrees", "find": "area"}),
    ("sector", {"radius": "2.675", "angle": "1", "unit": "radians", "find": "arc_length"}),
    ("trig_graph", {"function": "2.675*sin(x)", "unit": "radians", "find": "amplitude"}),    # Trigonometry, second part (#567).
    ("harmonic_form", {"expression": "2.14*cos(x) + 1.605*sin(x)", "target": "cos_minus",
                       "unit": "radians", "find": "R"}),
    ("small_angle", {"expression": "2.675*tan(x)/sin(x)"}),
    # Numerical methods.
    ("trapezium", {"ordinates": ["2.675", "2.675"], "width": "1"}),
    ("newton_raphson", {"function": "x - 2.675", "start": "1"}),
]
# A method whose answer is always a whole number, so it cannot share the 2.675 above.
WHOLE = [("choose", {"n": 7, "r": 3}, "35")]
NOT_A_NUMBER_AS_WRITTEN = [
    " + sqrt(-1) - sqrt(-1)", " + 0*ln(-1)", " + sqrt(-2)^2 + 2",       # a part that is not real
    " + 0*abs(sqrt(-4))", " + abs(sqrt(-4)) - 2", " + 0*|ln(-1)|",      # hidden by a modulus
    " + 0/x", "*x/x", " + 0*ln(k)", " + x - x",                         # a letter that cancels
]


def _result(kind: str, check: dict, answer: str, **more) -> dict:
    return run_check({"id": "w", "kind": kind, **check, "answer": answer, **more})


def test_the_sweep_covers_every_method_that_compares_a_number():
    assert {kind for kind, _ in NUMERIC} | {kind for kind, _, _ in WHOLE} == set(COMPUTED_VALUES)
    assert set(COMPUTED_VALUES) <= set(A_LEVEL)


@pytest.mark.parametrize("extra", NOT_A_NUMBER_AS_WRITTEN)
@pytest.mark.parametrize("kind, check", NUMERIC)
def test_an_answer_that_reads_as_a_number_is_a_number_as_written(kind, check, extra):
    """2.675 + sqrt(-1) - sqrt(-1) and 2.675x/x both read as 2.675. Neither is the number."""
    assert _result(kind, check, "2.675")["ok"]
    result = _result(kind, check, "2.675" + extra)
    assert not result["ok"] and result["error"].startswith("could not check"), result


@pytest.mark.parametrize("rounding", [{"decimal_places": 2}, {"significant_figures": 3},
                                      {"tolerance": 0.01}])
@pytest.mark.parametrize("extra", NOT_A_NUMBER_AS_WRITTEN)
@pytest.mark.parametrize("kind, check", NUMERIC)
def test_rounding_or_a_tolerance_does_not_skip_the_as_written_rule(kind, check, extra, rounding):
    """With decimal_places, significant_figures or a tolerance the answer is compared in the
    shared path, which never ran the method's own checks on it."""
    assert _result(kind, check, "2.68", **rounding)["ok"]
    result = _result(kind, check, "2.68" + extra, **rounding)
    assert not result["ok"] and result["error"].startswith("could not check"), result


@pytest.mark.parametrize("rounding", [{}, {"decimal_places": 0}, {"significant_figures": 2},
                                      {"tolerance": 0.01}])
@pytest.mark.parametrize("extra", NOT_A_NUMBER_AS_WRITTEN)
@pytest.mark.parametrize("kind, check, answer", WHOLE)
def test_a_whole_number_answer_is_held_to_the_same_rule(kind, check, answer, extra, rounding):
    assert _result(kind, check, answer, **rounding)["ok"]
    result = _result(kind, check, answer + extra, **rounding)
    assert not result["ok"] and result["error"].startswith("could not check"), result


def test_a_check_with_no_answer_is_left_to_its_method():
    """Found by CI on the merge with #529: "this sequence is increasing" has no answer to hold
    to the rule, and looking for one was an error."""
    assert run_check({"id": "w", "kind": "sequence", "nth_term": "(n + 1)/(n + 2)",
                      "behaviour": "increasing"})["ok"]
    assert run_check({"id": "w", "kind": "sequence", "nth_term": "(-1)^n",
                      "behaviour": "periodic"})["ok"]


def test_an_answer_with_a_letter_that_stays_is_still_an_expression():
    """The rule is for answers that read as a number. An expression keeps its own rules."""
    assert run_check({"id": "w", "kind": "derivative", "function": "x^2", "answer": "2x"})["ok"]
    assert run_check({"id": "w", "kind": "tangent", "function": "x^2 + 3x", "at": "1",
                      "answer": "5x - 1"})["ok"]
    assert run_check({"id": "w", "kind": "line", "through": [0, 1], "gradient": 2,
                      "answer": "y = 2x + 1"})["ok"]
    assert run_check({"id": "w", "kind": "integral", "function": "2x",
                      "answer": "x^2 + c"})["ok"]


NUMBER_FIELDS = ("at", "lower", "upper", "point", "through", "gradient", "centre", "radius",
                 "first", "difference", "ratio", "a", "b", "C", "angle")


def _with_each_number_changed(check: dict, extra: str):
    """The check once for every number it is given, with ``extra`` written after that number."""
    for field in NUMBER_FIELDS:
        value = check.get(field)
        if isinstance(value, list):
            for place, part in enumerate(value):
                yield field, {**check, field: [*value[:place], f"{part}{extra}",
                                               *value[place + 1:]]}
        elif value is not None:
            yield field, {**check, field: f"{value}{extra}"}


@pytest.mark.parametrize("extra", [" + sqrt(-1) - sqrt(-1)", " + 0*abs(sqrt(-4))", " + 0/k",
                                   " + 0*ln(k)", "*k/k"])
@pytest.mark.parametrize("kind, check", [pair for pair in NUMERIC
                                         if any(field in pair[1] for field in NUMBER_FIELDS)])
def test_a_given_that_is_a_number_is_a_number_as_written(kind, check, extra):
    """A point, a limit, a gradient, a centre, a radius: 1 + 0/k reads as 1 and was taken as 1
    by every method here."""
    changed = list(_with_each_number_changed(check, extra))
    assert changed, check
    for field, holed in changed:
        result = _result(kind, holed, "2.675")
        assert not result["ok"] and result["error"].startswith("could not check"), (field, result)


# --- the reader's as-written tree -----------------------------------------------------------

@pytest.mark.parametrize("typed", ["abs(sqrt(-4))", "|sqrt(-4)|", "33 + |sqrt(-4)|",
                                   "abs(x/x)", "0*abs(ln(-1))", "abs(1/3 - 1/2)"])
def test_nothing_inside_a_modulus_is_worked_out_in_the_as_written_tree(typed):
    """SymPy's own evaluate=False passes that flag to the names it knows and not to abs, so
    |sqrt(-4)| was already 2 and |x/x| already 1 in the tree every as-written rule reads."""
    for tree in (parse(typed, evaluate=False), read(typed, evaluate=False)):
        [modulus] = tree.atoms(Abs)
        assert not modulus.args[0].is_Number, (typed, tree)
    assert parse(typed.replace("x/x", "1")) == read(typed.replace("x/x", "1"))   # the value


@pytest.mark.parametrize("typed", ["33 + |sqrt(-4)|", "0*abs(sqrt(-4))", "abs(ln(-1))",
                                   "|sqrt(-2)^2|"])
def test_a_part_that_is_not_real_is_seen_inside_a_modulus(typed):
    with pytest.raises(ValueError, match="real"):
        written_here(typed, {}, "it")
    written_here("|3 - 5| + abs(-sqrt(2))", {}, "it")


# --- where a power is defined ----------------------------------------------------------------

@pytest.mark.parametrize("typed, defined", [
    ("x^(1/3)", Interval(0, oo)), ("(x - 2)^(3/5)", Interval(2, oo)),
    ("x^(2/3)", Interval(0, oo)), ("x^(-1/3)", Interval.open(0, oo)),
    ("0^x", Interval(0, oo)), ("0^(x - 2)", Interval(2, oo)),
    ("sqrt(x)", Interval(0, oo)), ("x^(-2)", Union(Interval.open(-oo, 0), Interval.open(0, oo))),
    ("(x^2 + 1)^(1/3)", S.Reals), ("2^x", S.Reals),
])
def test_a_power_is_defined_where_the_point_by_point_rule_gives_it_a_value(typed, defined):
    """SymPy calls x^(1/3) and 0^x continuous on all the reals. The engine's own rule at a
    point (real_here) refuses (-8)^(1/3) and 0^(-1), and a domain must not disagree with it."""
    x = letter("x")
    assert written_domain(typed, x) == defined
    for point in (-8, -1, 0, 1, 3):
        try:
            written_here(typed, {x: Integer(point)}, "it")
            has_a_value = True
        except ValueError:
            has_a_value = False
        assert has_a_value == (Integer(point) in defined), (typed, point)


def test_an_answer_with_a_power_that_has_no_value_is_not_defined_everywhere():
    cube = {"id": "w", "kind": "derivative", "function": "x^3"}
    assert run_check({**cube, "answer": "3x^2"})["ok"]
    for answer in ("3x^2 + 0*x^(1/3)", "3x^2 + 0*0^x", "3x^2 + 0*(x - 2)^(3/5)"):
        assert not run_check({**cube, "answer": answer})["ok"], answer


def test_a_power_of_a_periodic_base_is_defined_in_every_period_not_only_the_first():
    """Codex on #820: SymPy solves sin(x) >= 0 for one period only, [0, pi], so sin(x)^(1/3)
    counted as not defined from 2pi to 3pi, where it is."""
    from sympy import pi
    x = letter("x")
    assert written_domain("sin(x)^(1/3)", x, Interval(2 * pi, 3 * pi)) == Interval(2 * pi, 3 * pi)
    assert written_domain("sin(x)^(1/3)", x, Interval(-2 * pi, 3 * pi)) == Union(
        Interval(-2 * pi, -pi), Interval(0, pi), Interval(2 * pi, 3 * pi))
    assert written_domain("cos(2x)^(3/5)", x, Interval(pi, 2 * pi)) == Union(
        Interval(pi, 5 * pi / 4), Interval(7 * pi / 4, 2 * pi))
    whole = {"id": "w", "kind": "integral", "lower": "2pi", "upper": "3pi", "answer": "pi"}
    assert run_check({**whole, "function": "1 + 0*sin(x)^(1/3)"})["ok"]
    # Where the base is negative it is still refused, in any period.
    result = run_check({**whole, "function": "1 + 0*sin(x)^(1/3)", "lower": "3pi", "upper": "4pi"})
    assert not result["ok"] and "not defined" in result["error"], result
    # Over all the reals SymPy cannot write the set down: undecided, never "defined everywhere".
    cube = {"id": "w", "kind": "derivative", "function": "x^3"}
    assert not run_check({**cube, "answer": "3x^2 + 0*sin(x)^(1/3)"})["ok"]


def test_a_periodic_base_that_is_never_negative_is_defined_everywhere_asked():
    """Codex on #820: for 2 + sin(x) the inequality comes back as all the reals, not as a set
    inside one period, and that was treated as "cannot describe"."""
    x = letter("x")
    assert written_domain("(2 + sin(x))^(1/3)", x, Interval(0, 1)) == Interval(0, 1)
    assert written_domain("(2 + sin(x))^(1/3)", x) == S.Reals
    assert written_domain("(sin(x) - 2)^(1/3)", x, Interval(0, 1)) is S.EmptySet
    assert run_check({"id": "w", "kind": "integral", "function": "1 + 0*(2 + sin(x))^(1/3)",
                      "lower": "0", "upper": "1", "answer": "1"})["ok"]
    assert run_check({"id": "w", "kind": "derivative", "function": "x^3",
                      "answer": "3x^2 + 0*(2 + sin(x))^(1/3)"})["ok"]


def test_a_value_at_a_point_only_asks_about_that_point():
    """Codex on #820: a value at one point asked for the domain over all the reals, which
    cannot be written down for sin(x)^(1/3), so the value at pi/2 was refused."""
    cube_root = {"functions": {"f": "sin(x)^(1/3)"}, "composite": "f"}
    assert run_check({"id": "w", "kind": "compose", **cube_root, "at": "pi/2", "answer": "1"})["ok"]
    assert run_check({"id": "w", "kind": "compose", **cube_root, "at": "5pi/2",
                      "answer": "1"})["ok"]
    assert run_check({"id": "w", "kind": "derivative", "function": "sin(x)^(4/3)", "at": "pi/2",
                      "answer": "0"})["ok"]
    assert run_check({"id": "w", "kind": "compose", "functions": {"f": "sin(300x)^(1/3)"},
                      "composite": "f", "at": "pi/600", "answer": "1"})["ok"]
    # Where the base is negative there is still no value.
    result = run_check({"id": "w", "kind": "compose", **cube_root, "at": "3pi/2", "answer": "-1"})
    assert not result["ok"] and "not defined" in result["error"], result
