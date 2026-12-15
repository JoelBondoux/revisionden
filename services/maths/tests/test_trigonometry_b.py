"""Trigonometry checks, part B (A-Level E2, E6, E7): equations in an interval, the form
R cos(x - alpha), and small-angle approximations."""
import math
import random

import pytest

from app.content_check import run_check


def ok(kind: str, **check) -> bool:
    return run_check({"id": "t", "kind": kind, **check})["ok"]


def error(kind: str, **check) -> str:
    result = run_check({"id": "t", "kind": kind, **check})
    assert not result["ok"] and result["error"].startswith("could not check"), result
    return result["error"]


DEG = {"interval": ["0", "360"], "unit": "degrees"}
RAD = {"interval": ["0", "2pi"], "unit": "radians"}


# --- trig_solve -------------------------------------------------------------------------------

def test_every_solution_in_the_interval_and_no_other():
    assert ok("trig_solve", equation="sin(x) = 1/2", **DEG, solutions=["30", "150"])
    assert not ok("trig_solve", equation="sin(x) = 1/2", **DEG, solutions=["30"])
    assert not ok("trig_solve", equation="sin(x) = 1/2", **DEG, solutions=["30", "150", "390"])
    assert not ok("trig_solve", equation="sin(x) = 1/2", **DEG, solutions=["30", "210"])
    assert ok("trig_solve", equation="cos(x) = -1/2", **RAD, solutions=["2pi/3", "4pi/3"])
    assert ok("trig_solve", equation="tan(x) = 1", **DEG, solutions=["45", "225"])
    assert ok("trig_solve", equation="sin(x) = 1/2", interval=["-180", "180"], unit="degrees",
              solutions=["30", "150"])


def test_multiples_of_the_angle_and_shifted_angles():
    assert ok("trig_solve", equation="sin(2x) = 1/2", **DEG, solutions=["15", "75", "195", "255"])
    assert ok("trig_solve", equation="cos(x - 30) = 1/2", **DEG, solutions=["90", "330"])
    assert ok("trig_solve", equation="tan(3x) = 0", interval=["0", "90"], unit="degrees",
              solutions=["0", "60"])
    assert ok("trig_solve", equation="cos(2x) = 0", **RAD,
              solutions=["pi/4", "3pi/4", "5pi/4", "7pi/4"])


def test_quadratics_in_sin_cos_and_tan():
    assert ok("trig_solve", equation="2sin(x)^2 - sin(x) - 1 = 0", **DEG,
              solutions=["90", "210", "330"])
    assert ok("trig_solve", equation="2cos(x)^2 = 1 + cos(x)", **DEG,
              solutions=["0", "120", "240", "360"])
    assert ok("trig_solve", equation="tan(x)^2 = 3", **DEG, solutions=["60", "120", "240", "300"])
    assert not ok("trig_solve", equation="2sin(x)^2 - sin(x) - 1 = 0", **DEG,
                  solutions=["90", "210"])


def test_rounded_solutions_must_be_rounded_half_up_and_all_present():
    third = {"equation": "sin(x) = 1/3", **DEG}
    assert ok("trig_solve", **third, solutions=["19.5", "160.5"], decimal_places=1)
    assert not ok("trig_solve", **third, solutions=["19.4", "160.5"], decimal_places=1)
    assert not ok("trig_solve", **third, solutions=["19.5"], decimal_places=1)
    assert not ok("trig_solve", **third, solutions=["19.47", "160.53"], decimal_places=1)
    assert ok("trig_solve", equation="3cos(x) = 2", **RAD, solutions=["0.841", "5.44"],
              significant_figures=3)
    assert ok("trig_solve", equation="tan(x) = 2", **DEG, solutions=["63.4", "243.4"],
              decimal_places=1)


def test_the_ends_of_the_interval_are_closed_unless_the_item_says_otherwise():
    zero = {"equation": "sin(x) = 0", **DEG}
    assert ok("trig_solve", **zero, solutions=["0", "180", "360"])
    assert ok("trig_solve", **zero, ends="open", solutions=["180"])
    assert ok("trig_solve", **zero, ends="left_open", solutions=["180", "360"])
    assert ok("trig_solve", **zero, ends="right_open", solutions=["0", "180"])
    assert not ok("trig_solve", **zero, ends="open", solutions=["0", "180", "360"])
    # A rounded answer within rounding of an end needs the item to say whether the end counts.
    near = {"equation": "sin(x) = 0.0001", **DEG, "solutions": ["0.0", "180.0"],
            "decimal_places": 1}
    assert "ends" in error("trig_solve", **near)
    assert ok("trig_solve", **near, ends="closed")


def test_a_root_must_satisfy_the_equation_as_written():
    # Multiplying sin(x)/cos(x) = 2sin(x) through by cos(x) is fine, but tan(x) = sin(x)/cos(x)
    # style equations must not pick up points where the written equation is not defined.
    written = {"equation": "sin(x)cos(x)/cos(x) = 0", **DEG}
    assert ok("trig_solve", **written, solutions=["0", "180", "360"])
    assert ok("trig_solve", equation="sin(2x)/cos(x) = 0", **DEG, solutions=["0", "180", "360"])
    assert not ok("trig_solve", equation="sin(2x)/cos(x) = 0", **DEG,
                  solutions=["0", "90", "180", "270", "360"])
    assert ok("trig_solve", equation="tan(x) = 2sin(x)", **DEG,
              solutions=["0", "60", "180", "300", "360"])


@pytest.mark.parametrize("bad", [
    {"equation": "sin(x) = 1/2", "unit": "degrees"},
    {"equation": "sin(x) = 1/2", "interval": ["0", "360"]},
    {"equation": "sin(x) = 1/2", "interval": ["360", "0"], "unit": "degrees"},
    {"equation": "sin(x) = 1/2", "interval": ["0"], "unit": "degrees"},
    {"equation": "sin(x)", "interval": ["0", "360"], "unit": "degrees"},
    {"equation": "sin(x) = sin(x)", "interval": ["0", "360"], "unit": "degrees"},
    {"equation": "sin(x) = x/90", "interval": ["0", "360"], "unit": "degrees"},
    {"equation": "sin(x) = k", "interval": ["0", "360"], "unit": "degrees"},
    {"equation": "sin(x) = 1/2", "interval": ["0", "360"], "unit": "degrees", "ends": "ajar"},
    {"equation": "sin(x) = 1/2", "interval": ["0", "360"], "unit": "degrees",
     "decimal_places": 1, "significant_figures": 3},
])
def test_an_equation_the_engine_cannot_settle_is_an_error(bad):
    error("trig_solve", solutions=["30", "150"], **bad)


def test_an_equation_with_no_solution_in_the_interval_has_none():
    assert not ok("trig_solve", equation="sin(x) = 2", **DEG, solutions=["30"])
    assert not ok("trig_solve", equation="sin(x) = 1/2", interval=["200", "300"],
                  unit="degrees", solutions=["210"])


def test_property_solutions_match_a_brute_force_scan():
    rng = random.Random(20261214)
    for _ in range(40):
        name = rng.choice(["sin", "cos", "tan"])
        multiple, shift = rng.choice([1, 2, 3]), rng.choice([0, 20, 45])
        target = rng.choice(["1/2", "-1/2", "0.3", "-0.8", "1", "0"])
        if name == "tan":
            target = rng.choice(["1", "-2", "0.5"])
        equation = f"{name}({multiple}x + {shift}) = {target}"
        value = eval(target.replace("/", "/"))       # noqa: S307 (a fixed list of fractions)
        def f(angle):
            return getattr(math, name)(math.radians(multiple * angle + shift)) - value
        # Brute force: scan the interval finely for sign changes that are real crossings.
        scan, step = [], 0.01
        for k in range(1, int(360 / step) - 1):
            a, b = k * step, (k + 1) * step
            if f(a) == 0 or f(a) * f(b) < 0 and abs(f(a)) < 1 and abs(f(b)) < 1:
                scan.append((a + b) / 2)
        result = run_check({"id": "p", "kind": "trig_solve", "equation": equation,
                            "interval": ["0.005", "359.985"], "unit": "degrees",
                            "solutions": [f"{round(s, 1)}" for s in scan], "decimal_places": 1,
                            "ends": "closed"})
        if any(abs(round(s, 1) * 10 % 1 - 0.5) < 0.02 for s in scan):
            continue        # a scan value on a rounding edge proves nothing either way
        assert result["ok"], (equation, scan, result)
        if scan:
            assert not ok("trig_solve", equation=equation, interval=["0.005", "359.985"],
                          unit="degrees", solutions=[f"{round(s, 1)}" for s in scan[:-1]] or ["1"],
                          decimal_places=1, ends="closed")


# --- harmonic_form ----------------------------------------------------------------------------

def test_r_and_alpha_for_each_form():
    assert ok("harmonic_form", expression="3cos(x) + 4sin(x)", target="cos_minus", unit="degrees",
              find="R", answer="5")
    assert ok("harmonic_form", expression="3cos(x) + 4sin(x)", target="cos_minus", unit="degrees",
              find="alpha", answer="53.13", decimal_places=2)
    assert ok("harmonic_form", expression="3cos(x) + 4sin(x)", target="sin_plus", unit="degrees",
              find="alpha", answer="36.87", decimal_places=2)
    assert ok("harmonic_form", expression="cos(x) + sin(x)", target="cos_minus", unit="radians",
              find="alpha", answer="pi/4")
    assert ok("harmonic_form", expression="cos(x) + sin(x)", target="sin_plus", unit="radians",
              find="R", answer="sqrt(2)")
    assert ok("harmonic_form", expression="sqrt(3)cos(x) - sin(x)", target="cos_plus",
              unit="degrees", find="alpha", answer="30")
    assert ok("harmonic_form", expression="sin(x) - sqrt(3)cos(x)", target="sin_minus",
              unit="degrees", find="alpha", answer="60")
    assert not ok("harmonic_form", expression="3cos(x) + 4sin(x)", target="cos_minus",
                  unit="degrees", find="alpha", answer="36.87", decimal_places=2)


def test_greatest_and_least_values():
    wave = {"expression": "5cos(x) + 12sin(x) + 2", "target": "cos_minus", "unit": "degrees"}
    assert ok("harmonic_form", **wave, find="maximum", answer="15")
    assert ok("harmonic_form", **wave, find="minimum", answer="-11")
    assert ok("harmonic_form", **wave, find="R", answer="13")


@pytest.mark.parametrize("bad", [
    {"expression": "3cos(x) - 4sin(x)", "target": "cos_minus"},     # alpha would not be acute
    {"expression": "3cos(x) + 4sin(x)", "target": "cos_plus"},
    {"expression": "3cos(x) + 4sin(x)", "target": "sin_minus"},
    {"expression": "3cos(x)", "target": "cos_minus"},
    {"expression": "3cos(x) + 4sin(2x)", "target": "cos_minus"},
    {"expression": "3cos(x)^2 + 4sin(x)", "target": "cos_minus"},
    {"expression": "3cos(x) + 4sin(x) + x", "target": "cos_minus"},
    {"expression": "3cos(x) + 4sin(x)", "target": "tan_plus"},
    {"expression": "k cos(x) + 4sin(x)", "target": "cos_minus"},
])
def test_a_form_that_does_not_fit_is_an_error(bad):
    error("harmonic_form", unit="degrees", find="alpha", answer="1", **bad)
    assert "unit" in error("harmonic_form", expression="3cos(x) + 4sin(x)", target="cos_minus",
                           find="alpha", answer="1")
    assert "find" in error("harmonic_form", expression="3cos(x) + 4sin(x)", target="cos_minus",
                           unit="degrees", find="beta", answer="1")


def test_property_the_form_really_equals_the_expression():
    from app.trigonometry import VALUES

    rng = random.Random(20261215)
    signs = {"cos_minus": (1, 1), "cos_plus": (1, -1), "sin_plus": (1, 1), "sin_minus": (-1, 1)}
    for _ in range(60):
        form = rng.choice(list(signs))
        p, q = rng.randint(1, 9) * signs[form][0], rng.randint(1, 9) * signs[form][1]
        given = {"expression": f"({p})*cos(x) + ({q})*sin(x)", "target": form, "unit": "radians"}
        big = float(VALUES["harmonic_form"]({**given, "find": "R"}))
        alpha = float(VALUES["harmonic_form"]({**given, "find": "alpha"}))
        assert 0 < alpha < math.pi / 2
        for angle in (0.3, 1.7, 4.1):
            rebuilt = {"cos_minus": big * math.cos(angle - alpha),
                       "cos_plus": big * math.cos(angle + alpha),
                       "sin_plus": big * math.sin(angle + alpha),
                       "sin_minus": big * math.sin(angle - alpha)}[form]
            assert rebuilt == pytest.approx(p * math.cos(angle) + q * math.sin(angle), abs=1e-9)


# --- small_angle ------------------------------------------------------------------------------

def test_small_angle_approximations_are_substituted_by_the_engine():
    assert ok("small_angle", expression="(1 - cos(4x))/(x sin(3x))", answer="8/3")
    assert ok("small_angle", expression="sin(2x) + tan(3x)", answer="5x")
    assert ok("small_angle", expression="cos(2x)", answer="1 - 2x^2")
    assert ok("small_angle", expression="(sin(3x) + 4cos(x))", answer="4 + 3x - 2x^2")
    assert ok("small_angle", expression="tan(2x)/sin(5x)", answer="2/5")
    assert not ok("small_angle", expression="(1 - cos(4x))/(x sin(3x))", answer="4/3")
    assert not ok("small_angle", expression="cos(2x)", answer="1 - x^2/2")
    assert ok("small_angle", expression="(1 - cos(4x))/(x sin(3x))", answer="2.67",
              decimal_places=2)


@pytest.mark.parametrize("expression", [
    "sin(x + 1)", "cos(x^2)", "sin(x)", "x^2 + 1", "sin(k x)", "sin(y)",
])
def test_only_sin_cos_and_tan_of_a_multiple_of_the_angle_are_replaced(expression):
    if expression == "sin(x)":
        assert ok("small_angle", expression=expression, answer="x")
    else:
        error("small_angle", expression=expression, answer="1")


def test_property_the_approximation_is_close_for_a_small_angle():
    from app.calculus import letter
    from app.trigonometry import small_angle_approximation

    x = letter("x")
    for expression, true in [
        ("(1 - cos(4x))/(x sin(3x))", lambda a: (1 - math.cos(4 * a)) / (a * math.sin(3 * a))),
        ("sin(2x) + tan(3x)", lambda a: math.sin(2 * a) + math.tan(3 * a)),
        ("cos(2x) + sin(x)", lambda a: math.cos(2 * a) + math.sin(a)),
        ("tan(2x)/sin(5x)", lambda a: math.tan(2 * a) / math.sin(5 * a)),
    ]:
        approximation = small_angle_approximation({"expression": expression})
        for angle in (0.01, -0.02):
            assert float(approximation.subs(x, angle)) == pytest.approx(true(angle), abs=1e-3)


# --- assumptions audit (2026-12-08): what bounds the work; non-numbers; one scan ----------------

def _refused(kind: str, **check) -> str:
    result = run_check({"id": "t", "kind": kind, **check})
    assert not result["ok"] and result["error"].startswith("could not check"), result
    return result["error"]


def test_an_equation_too_large_to_solve_is_refused_before_any_solving():
    import time
    degrees = {"unit": "degrees", "interval": ["0", "360"], "solutions": ["30"]}
    start = time.monotonic()
    # 1000 turns of the wave in the interval: thousands of solutions, far too fine for the scan.
    assert "too many turns" in _refused("trig_solve", equation="sin(1000x) = 1/2", **degrees)
    assert "too many turns" in _refused("trig_solve", equation="sin(x) = 1/2", unit="degrees",
                                        interval=["0", "360000"], solutions=["30"])
    assert "powers above" in _refused("trig_solve", equation="sin(x)^20 + cos(3x)^15 = 1/2",
                                      **degrees)
    assert "multiple of" in _refused("trig_solve", equation="sin(x^2) = 1/2", unit="radians",
                                     interval=["0", "3"], solutions=["1"])
    assert time.monotonic() - start < 5
    # Ordinary equations are far inside the limits.
    assert run_check({"id": "t", "kind": "trig_solve", "equation": "3sin(x)^2 - 2cos(x) = 2",
                      "unit": "degrees", "interval": ["0", "360"], "decimal_places": 1,
                      "solutions": ["70.5", "289.5", "180"]})["ok"]
    assert run_check({"id": "t", "kind": "trig_solve", "equation": "sin(3x) = 1/2",
                      "unit": "degrees", "interval": ["0", "180"],
                      "solutions": ["10", "50", "130", "170"]})["ok"]


@pytest.mark.parametrize("kind, check", [
    ("trig_solve", {"equation": "sin(x) = 1/2 + 1/0", "interval": ["0", "360"],
                    "solutions": ["30", "150"], "unit": "degrees"}),
    ("trig_solve", {"equation": "sin(x) = 1/2", "interval": ["1/0", "360"],
                    "solutions": ["30", "150"], "unit": "degrees"}),
    ("trig_solve", {"equation": "sin(x) = 1/2", "interval": ["0", "360"],
                    "solutions": ["30", "1/0"], "unit": "degrees"}),
    ("harmonic_form", {"expression": "3cos(x) + 4sin(x) + 1/0", "target": "cos_minus",
                       "find": "R", "answer": "5", "unit": "degrees"}),
    ("harmonic_form", {"expression": "3cos(x) + 4sin(x)", "target": "cos_minus", "find": "R",
                       "answer": "1/0", "unit": "degrees"}),
    ("small_angle", {"expression": "sin(2x)/x + 1/0", "answer": "2"}),
    ("small_angle", {"expression": "sin(2x)/x", "answer": "2 + 0/0"}),
])
def test_a_value_that_is_not_a_number_is_refused_in_every_trig_b_input(kind, check):
    assert "not a number" in _refused(kind, **check)


def test_there_is_one_numeric_scan_and_one_root_finder():
    from pathlib import Path
    source = (Path(__file__).resolve().parents[1] / "app" / "trigonometry.py").read_text()
    assert "lambdify" not in source and "solveset(" not in source
    assert "roots_in(" in source and "scanned_roots(" in source


# --- completeness is proved or it is not claimed (lead ruling, 2026-12-08) ----------------------

def _outcome(kind: str, **check) -> dict:
    return run_check({"id": "t", "kind": kind, **check})


def test_all_the_roots_is_certified_only_when_it_is_proved():
    degrees = {"unit": "degrees", "interval": ["0", "360"]}
    # One wave, or a polynomial in one wave: every root follows from the wave's own period.
    assert _outcome("trig_solve", equation="sin(x) = 1/2", solutions=["30", "150"], **degrees)["ok"]
    assert _outcome("trig_solve", equation="2cos(x)^2 - cos(x) - 1 = 0",
                    solutions=["0", "120", "240", "360"], **degrees)["ok"]
    # Reduced to one wave by an identity: sin 2x = cos x is cos x (2 sin x - 1) = 0.
    assert _outcome("trig_solve", equation="sin(2x) = cos(x)",
                    solutions=["30", "90", "150", "270"], **degrees)["ok"]
    assert _outcome("trig_solve", equation="3sin(x)^2 - 2cos(x) = 2", decimal_places=1,
                    solutions=["70.5", "289.5", "180"], **degrees)["ok"]


def test_a_mixed_equation_is_checked_but_not_certified_complete():
    degrees = {"unit": "degrees", "interval": ["0", "360"]}
    # sin x + sin 3x = cos x does not reduce to one wave by the identities the engine tries.
    mixed = "sin(x) + sin(3x) = cos(x)"
    every = ["15", "75", "90", "195", "255", "270"]
    # The right set: each root is verified and the scan finds no other, but that is not a proof.
    result = _outcome("trig_solve", equation=mixed, solutions=every, **degrees)
    assert not result["ok"] and result["error"].startswith("completeness not proved")
    assert result.get("outcome") == "completeness_not_proved"
    # A wrong or short set is still plainly wrong: sampling may disprove.
    for wrong in (every[:-1], every + ["300"], ["16"] + every[1:]):
        result = _outcome("trig_solve", equation=mixed, solutions=wrong, **degrees)
        assert not result["ok"] and "are not the solutions" in result["error"], result
        assert "outcome" not in result
    # The R sin(x + alpha) form and products of waves ARE reduced to one wave, so are proved.
    assert _outcome("trig_solve", equation="sin(x) + cos(x) = 1", solutions=["0", "90", "360"],
                    **degrees)["ok"]
    assert _outcome("trig_solve", equation="2sin(x)cos(x) = 1/2",
                    solutions=["15", "75", "195", "255"], **degrees)["ok"]
    assert _outcome("trig_solve", equation="tan(x) = 2sin(x)",
                    solutions=["0", "60", "180", "300", "360"], **degrees)["ok"]


def test_stationary_points_are_certified_only_when_proved_complete():
    # A polynomial gradient, a single wave, and e^x times a polynomial are all proved.
    assert _outcome("derivative_roots", function="x^3 - 3x", solutions=["1", "-1"])["ok"]
    assert _outcome("derivative_roots", function="sin(x)", interval=["0", "2pi"],
                    solutions=["pi/2", "3pi/2"])["ok"]
    assert _outcome("derivative_roots", function="x*e^x", solutions=["-1"])["ok"]
    # ln(x) is zero at 1 and nowhere else, but the engine has no proof of "nowhere else".
    # (e^x - 2, the example here before, is a polynomial in e^x and is proved since #840.)
    result = _outcome("derivative_roots", function="x*ln(x) - x", interval=["1/2", "3"],
                      solutions=["1"])
    assert not result["ok"] and result.get("outcome") == "completeness_not_proved"
    result = _outcome("derivative_roots", function="x*ln(x) - x", interval=["1/2", "3"],
                      solutions=["2"])
    assert not result["ok"] and "outcome" not in result


def test_an_inverse_needs_its_turning_points_proved_complete():
    # One to one on the branch cannot rest on an unproved set of turning points.
    result = _outcome("inverse", function="x*ln(x) - x", domain=["2", "3"], answer="x")
    assert not result["ok"] and "completeness not proved" in result["error"]


# --- self-review for wrong passes (2026-12-09): what is written, not what it simplifies to -----

HARMONIC = {"target": "cos_minus", "unit": "degrees", "find": "maximum", "answer": "5"}


@pytest.mark.parametrize("expression", [
    "3cos(x) + 4sin(x) + 0/x", "(3cos(x) + 4sin(x))*x/x", "3cos(x) + 4sin(x)^2/sin(x)",
    "3cos(x) + 4sin(x) + 0*ln(x)", "3cos(x) + 4sin(x) + 0*tan(x)", "3cos(x^2/x) + 4sin(x)",
])
def test_a_harmonic_expression_must_have_its_form_as_written(expression):
    """Each reads as 3 cos x + 4 sin x, but as written is not defined everywhere, so 5 is not
    simply its greatest value."""
    assert "as written" in error("harmonic_form", expression=expression, **HARMONIC)


def test_a_plain_harmonic_expression_still_passes():
    assert ok("harmonic_form", expression="3cos(x) + 4sin(x)", **HARMONIC)
    assert ok("harmonic_form", expression="4sin(x) + 3cos(x) + 1", **{**HARMONIC, "answer": "6"})
    assert ok("harmonic_form", expression="cos(x)/2 + sin(x)/2", target="cos_minus",
              unit="degrees", find="alpha", answer="45")


def test_a_small_angle_answer_must_be_defined_wherever_the_expression_is():
    plain = {"expression": "1 - cos(2x)"}
    assert ok("small_angle", **plain, answer="2x^2")
    for answer in ("2x^3/x", "2sqrt(x)^4", "2x^2*ln(x)/ln(x)"):
        result = run_check({"id": "t", "kind": "small_angle", **plain, "answer": answer})
        assert not result["ok"] and "not defined everywhere" in result["error"], result
    # Where the expression itself is not defined (here at 0), the answer need not be either.
    assert ok("small_angle", expression="sin(3x)/x", answer="3")
    # An answer that reads as a number is a number as written (the engine's one rule, #820):
    # 3x/x is not the number 3, even though the expression has the same gap at 0.
    assert "must be a number" in error("small_angle", expression="sin(3x)/x", answer="3x/x")
    assert ok("small_angle", expression="1/cos(x)", answer="1/(1 - x^2/2)")
    assert ok("small_angle", expression="(1 - cos(4x))/(x sin(3x))", answer="8/3")


def test_a_small_angle_must_be_a_multiple_of_the_letter_as_written():
    for expression in ("sin(sqrt(x)^2)", "sin(x^2/x)", "cos(2x*ln(x)/ln(x))"):
        assert "as written" in error("small_angle", expression=expression, answer="x")
    assert ok("small_angle", expression="sin(x/2)", answer="x/2")


BIG = "((((x+1)^50)^50)^50)^50"
BIG_NUMBER = "((((3^50)^50)^50)^50)^50"


@pytest.mark.parametrize("kind, fields", [
    ("trig_solve", {"equation": f"sin({BIG}) = 1/2", "interval": ["0", "360"], "unit": "degrees",
                    "solutions": ["30"]}),
    ("trig_solve", {"equation": "sin(x) = 1/2", "interval": ["0", "360"], "unit": "degrees",
                    "solutions": [BIG_NUMBER, "150"]}),
    ("harmonic_form", {"expression": "((((cos(x)+sin(x))^50)^50)^50)^50", "target": "cos_minus",
                       "unit": "degrees", "find": "R", "answer": "5"}),
    ("harmonic_form", {"expression": "3cos(x) + 4sin(x)", "target": "cos_minus",
                       "unit": "degrees", "find": "R", "answer": BIG_NUMBER}),
    ("small_angle", {"expression": "((((sin(2x)+1)^50)^50)^50)^50", "answer": "5x"}),
    ("small_angle", {"expression": "sin(2x) + tan(3x)", "answer": BIG}),
])
def test_an_oversized_input_is_refused_by_the_reader_in_every_field(kind, fields):
    assert "Exponents larger than 50" in error(kind, **fields)


def test_a_small_angle_expression_with_high_powers_is_refused_before_any_work():
    # What bounds the work: the powers that are multiplied out. Inside the reader's own limit,
    # (..)^50 over (..)^50 took seconds; real approximations stop at small powers.
    heavy = "(sin(2x) + cos(3x) + tan(x))^50/(tan(x) + cos(x) + sin(5x))^50"
    assert "too large" in error("small_angle", expression=heavy, answer="1")
    assert ok("small_angle", expression="(sin(2x) + cos(3x))^12", answer="(2x + 1 - 9x^2/2)^12")
    assert "too large" in error("small_angle", expression="sin(x)^13", answer="x^13")


DEGREES = {"interval": ["0", "360"], "unit": "degrees"}


def test_in_degrees_an_angle_is_converted_before_any_identity_is_used():
    """Found in review: sin(x + pi) in degrees is the sine of (x + 3.14...) degrees. Worked out
    first, it became -sin(x), and 0, 180, 360 were accepted as its solutions."""
    assert not run_check({"id": "t", "kind": "trig_solve", "equation": "sin(x + pi) = 0",
                          **DEGREES, "solutions": ["0", "180", "360"]})["ok"]
    assert ok("trig_solve", equation="sin(x + pi) = 0", **DEGREES,
              solutions=["180 - pi", "360 - pi"])
    assert not run_check({"id": "t", "kind": "trig_solve", "equation": "cos(x + pi/2) = 0",
                          **DEGREES, "solutions": ["0", "180", "360"]})["ok"]
    assert ok("trig_solve", equation="cos(x + pi/2) = 0", **DEGREES,
              solutions=["90 - pi/2", "270 - pi/2"])
    # A shift written in degrees is a shift in degrees.
    assert ok("trig_solve", equation="sin(x + 180) = 0", **DEGREES, solutions=["0", "180", "360"])
    assert ok("trig_solve", equation="cos(x - 90) = 1/2", **DEGREES, solutions=["30", "150"])
    # In radians the same text is the identity it looks like.
    assert ok("trig_solve", equation="sin(x + pi) = 0", interval=["0", "2pi"], unit="radians",
              solutions=["0", "pi", "2pi"])
    assert ok("trig_solve", equation="tan(x + pi/2) = 1", interval=["0", "2pi"], unit="radians",
              solutions=["3pi/4", "7pi/4"])


def test_in_degrees_a_solution_is_checked_against_the_equation_as_written_in_degrees():
    # 1/sin(x + pi) is not defined at 180 - pi degrees, which read in radians looked like 0.
    assert ok("trig_solve", equation="tan(x - 90) = 0", **DEGREES, solutions=["90", "270"])
    assert not run_check({"id": "t", "kind": "trig_solve",
                          "equation": "cos(x + pi)/sin(x + pi) = 0", **DEGREES,
                          "solutions": ["90", "270"]})["ok"]


def test_a_root_just_inside_an_open_end_is_kept():
    """Found in review: with open ends, a scanned root close to an end was dropped whether or
    not the end itself was a root, so a correct answer was refused."""
    assert ok("trig_solve", equation="sin(x) = 1/2", interval=["29.999", "360"], ends="open",
              unit="degrees", solutions=["30", "150"])
    assert ok("trig_solve", equation="sin(x) = 1/2", interval=["0", "150.001"], ends="open",
              unit="degrees", solutions=["30", "150"])
    # The end itself, when it is a root, is still left out of an open interval.
    assert ok("trig_solve", equation="sin(x) = 1/2", interval=["30", "360"], ends="open",
              unit="degrees", solutions=["150"])
    assert ok("trig_solve", equation="sin(x) = 0", interval=["0", "360"], ends="open",
              unit="degrees", solutions=["180"])
    assert not run_check({"id": "t", "kind": "trig_solve", "equation": "sin(x) = 1/2",
                          "interval": ["30", "360"], "ends": "open", "unit": "degrees",
                          "solutions": ["30", "150"]})["ok"]


def test_a_value_ruled_out_as_written_is_not_counted_as_a_missing_solution():
    """Found in review: sin(2x) sin(x)/sin(x) = 0 has no value at 0, 180 and 360, so its
    solutions are 90 and 270. The scan saw the ruled-out values as roots and the right answer
    was refused as incomplete."""
    equation = "sin(2x)*sin(x)/sin(x) = 0"
    assert ok("trig_solve", equation=equation, **DEGREES, solutions=["90", "270"])
    result = run_check({"id": "t", "kind": "trig_solve", "equation": equation, **DEGREES,
                        "solutions": ["0", "90", "180", "270", "360"]})
    assert not result["ok"] and not result["error"].startswith("could not check"), result
    assert not run_check({"id": "t", "kind": "trig_solve", "equation": equation, **DEGREES,
                          "solutions": ["90"]})["ok"]
    assert ok("trig_solve", equation="sin(x)*cos(x)/cos(x) = 0", interval=["0", "2pi"],
              unit="radians", solutions=["0", "pi", "2pi"])


@pytest.mark.parametrize("equation, solutions", [
    ("sin(x)^6 = 0", ["0", "180", "360"]),
    ("sin(x)^5 = 0", ["0", "180", "360"]),
    ("cos(x)^6 = 0", ["90", "270"]),
    ("(sin(x) - 1)^6 = 0", ["90"]),
    ("(2sin(x) - 1)^6 = 0", ["30", "150"]),
])
def test_a_flat_root_is_one_root_to_the_scan(equation, solutions):
    """Found in review: near a root of a sixth power the curve is so flat that many scan points
    in a row read as zero. Each was counted as a root, so the right answers were refused."""
    assert ok("trig_solve", equation=equation, **DEGREES, solutions=solutions)
    assert not run_check({"id": "t", "kind": "trig_solve", "equation": equation, **DEGREES,
                          "solutions": solutions[:-1]})["ok"]


def test_the_scan_counts_a_run_of_zero_readings_once_and_still_sees_separate_roots():
    from sympy import sin

    from app.calculus import letter, scanned_roots
    x = letter("x")
    assert len(scanned_roots(x**6, x, -1.0, 1.0)) == 1
    assert len(scanned_roots((x - 0.3)**6 * (x + 0.4)**6, x, -1.0, 1.0)) == 2
    assert len(scanned_roots(sin(x)**6, x, 0.5, 7.0)) == 2            # pi and 2 pi
    assert len(scanned_roots(x**2 - 0.01, x, -1.0, 1.0)) == 2         # ordinary crossings
    assert len(scanned_roots(x**2, x, -1.0, 1.0)) == 1                # a touch
    assert len(scanned_roots((x - 0.001) * (x + 0.001), x, -1.0, 1.0)) == 2   # close, not flat


def test_separate_roots_at_neighbouring_scan_points_stay_separate():
    """Found in review of the flat-root fix: 0 and 0.1 degrees are neighbouring scan points and
    both are exact roots of sin(x) sin(x - 0.1). They are two roots, not one flat one: between
    them the curve is not zero."""
    assert ok("trig_solve", equation="sin(x)*sin(x - 0.1) = 0", **DEGREES,
              solutions=["0", "0.1", "180", "180.1", "360"])
    assert not run_check({"id": "t", "kind": "trig_solve", "equation": "sin(x)*sin(x - 0.1) = 0",
                          **DEGREES, "solutions": ["0", "180", "360"]})["ok"]
    from app.calculus import letter, scanned_roots
    x = letter("x")
    step = 2.0 / 3600
    # (Scaled so that the dip between the two roots is deeper than the scan's own threshold for
    # "touches zero", 1e-7: closer or shallower than that is beyond what a scan can tell apart.)
    assert len(scanned_roots(1000 * x * (x - step), x, -1.0, 1.0)) == 2        # both on scan points
    assert len(scanned_roots(1000 * x * (x - 3 * step / 2), x, -1.0, 1.0)) == 2    # one between
    assert len(scanned_roots(x**6 * (x - step), x, -1.0, 1.0)) == 1       # inside one flat stretch
    assert len(scanned_roots(x**6 * (x - 0.5)**6, x, -1.0, 1.0)) == 2


@pytest.mark.parametrize("expression, answer", [
    ("sin(x + pi)", "-x"), ("cos(x + pi/2)", "-x"), ("sin(pi - x)", "x"), ("tan(x + pi)", "x"),
    ("sin(2x + pi)", "-2x"), ("cos(x - pi)", "-1 + x^2/2"),
])
def test_a_shifted_angle_is_not_a_multiple_of_the_letter_as_written(expression, answer):
    """Found in review: sin(x + pi) is worked out to -sin(x), whose angle is a multiple of x. As
    written the angle is x + pi, and only multiples of the letter are approximated."""
    assert "as written" in error("small_angle", expression=expression, answer=answer)


# --- degrees: nothing is worked out in radians first, not even to refuse it ------------------------

def test_a_constant_that_is_zero_only_in_radians_does_not_refuse_an_equation_in_degrees():
    # sin(pi) is the sine of 3.14 degrees here, not zero: the equation is sin(x) = 0.
    assert ok("trig_solve", equation="sin(x)/sin(pi) = 0", **DEG, solutions=["0", "180", "360"])
    assert not ok("trig_solve", equation="sin(x)/sin(pi) = 0", **DEG, solutions=["0", "180"])
    assert ok("trig_solve", equation="sin(x) = 0*cos(pi/2)/cos(pi/2)", **DEG,
              solutions=["0", "180", "360"])


@pytest.mark.parametrize("equation", ["sin(x)/sin(180) = 0", "sin(x) = 1/cos(90)", "sin(x)/tan(90) = 0"])
def test_a_constant_that_is_not_a_number_in_degrees_is_refused(equation):
    assert "not a number" in error("trig_solve", equation=equation, **DEG, solutions=["0"])


def test_in_radians_the_same_constants_are_judged_in_radians():
    assert "not a number" in error("trig_solve", equation="sin(x)/sin(pi) = 0", **RAD, solutions=["0"])
    assert ok("trig_solve", equation="sin(x)/sin(180) = 0", **RAD, solutions=["0", "pi", "2pi"])


# --- small angles: rounding does not skip what the expression says as written ---------------------

@pytest.mark.parametrize("expression", [
    "sin(x)/x + sqrt(-1) - sqrt(-1)",       # parts that are not real, cancelling
    "sin(x)/x + ln(-2) - ln(-2)",
    "sin(x)/x + 0*sqrt(-1 - x^2)",          # defined for no small angle at all
])
@pytest.mark.parametrize("rounding", [{"decimal_places": 0}, {"significant_figures": 2}, {"tolerance": "0.01"}, {}])
def test_an_expression_not_real_as_written_is_refused_with_or_without_rounding(expression, rounding):
    error("small_angle", expression=expression, answer="1", **rounding)


def test_a_rounded_small_angle_value_is_still_checked():
    assert ok("small_angle", expression="sin(3x)/x", answer="3", decimal_places=0)
    assert not ok("small_angle", expression="sin(3x)/x", answer="2", decimal_places=0)


def test_a_constant_wave_is_a_number_but_the_equation_still_needs_a_wave_of_the_unknown():
    assert ok("trig_solve", equation="sin(x)*cos(60) = 1/4", **DEG, solutions=["30", "150"])
    assert ok("trig_solve", equation="sin(x) = sin(30)", **DEG, solutions=["30", "150"])
    assert not ok("trig_solve", equation="sin(x) = sin(30)", **DEG, solutions=["30"])
    for equation in ("sin(1) = cos(1)", "x = sin(1)", "x*sin(1) = 1"):
        assert "trigonometric equation" in error("trig_solve", equation=equation, **RAD, solutions=[])
