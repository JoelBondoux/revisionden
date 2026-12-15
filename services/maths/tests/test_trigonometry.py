"""Trigonometry checks (A-Level E1): the engine solves the triangle or sector itself."""
import math
import random

import pytest

from app.trigonometry import KINDS, VALUES


def run(kind: str, **check):
    return KINDS[kind](check)


def ok(kind: str, **check) -> bool:
    try:
        return run(kind, **check) is None
    except (ValueError, KeyError, TypeError, ArithmeticError, NotImplementedError):
        return False


def error(kind: str, **check) -> str:
    with pytest.raises((ValueError, KeyError, TypeError)) as caught:
        run(kind, **check)
    return str(caught.value)


def value(kind: str, **check) -> float:
    return float(VALUES[kind](check))


# --- triangle ---------------------------------------------------------------------------------

def test_the_cosine_rule_is_chosen_for_two_sides_and_the_angle_between():
    given = {"a": "5", "b": "7", "C": "60", "unit": "degrees"}
    assert ok("triangle", **given, find="c", answer="sqrt(39)")
    assert not ok("triangle", **given, find="c", answer="sqrt(109)")      # plus instead of minus
    assert ok("triangle", **given, find="area", answer="35sqrt(3)/4")
    assert value("triangle", **given, find="A") == pytest.approx(43.8979, abs=1e-3)


def test_three_sides_give_the_angles():
    assert ok("triangle", a="3", b="4", c="5", unit="degrees", find="C", answer="90")
    assert ok("triangle", a="1", b="1", c="1", unit="radians", find="A", answer="pi/3")
    assert ok("triangle", a="3", b="4", c="5", find="area", answer="6")
    assert "triangle" in error("triangle", a="1", b="2", c="3", unit="degrees", find="C",
                               answer="180")
    assert "triangle" in error("triangle", a="1", b="2", c="5", unit="degrees", find="C",
                               answer="1")


def test_the_sine_rule_is_chosen_for_two_angles_and_a_side():
    given = {"A": "30", "B": "45", "a": "10", "unit": "degrees"}
    assert ok("triangle", **given, find="b", answer="10sqrt(2)")
    assert ok("triangle", **given, find="C", answer="105")
    assert "180" in error("triangle", A="100", B="80", a="10", unit="degrees", find="b",
                          answer="1")


def test_the_ambiguous_case_must_say_which_triangle():
    given = {"a": "7", "b": "10", "A": "30", "unit": "degrees"}       # sin B = 5/7: two triangles
    assert "two triangles" in error("triangle", **given, find="B", answer="45.6")
    assert value("triangle", **given, find="B", case="acute") == pytest.approx(45.5847, abs=1e-3)
    assert value("triangle", **given, find="B", case="obtuse") == pytest.approx(134.4153, abs=1e-3)
    # Only one triangle fits when the side opposite the given angle is the longer one.
    assert value("triangle", a="10", b="7", A="30", unit="degrees",
                 find="B") == pytest.approx(20.4873, abs=1e-3)
    assert "no triangle" in error("triangle", a="2", b="10", A="30", unit="degrees", find="B",
                                  answer="1")
    assert ok("triangle", a="5", b="10", A="30", unit="degrees", find="B", answer="90")
    assert "case" in error("triangle", a="10", b="7", A="30", unit="degrees", find="B",
                           case="obtuse", answer="1")


@pytest.mark.parametrize("bad", [
    {"a": "5", "b": "7"}, {"A": "30", "B": "60", "C": "90", "unit": "degrees"},
    {"a": "5", "b": "7", "c": "8", "C": "60", "unit": "degrees"},
    {"a": "-5", "b": "7", "C": "60", "unit": "degrees"}, {"a": "5", "b": "7", "C": "60"},
    {"a": "5", "b": "7", "C": "0", "unit": "degrees"},
    {"a": "5", "b": "7", "C": "180", "unit": "degrees"},
    {"a": "5", "b": "7", "C": "60", "unit": "turns"}, {"a": "k", "b": "7", "C": "60",
                                                      "unit": "degrees"},
    {"a": "5", "b": "7", "C": "60", "unit": "degrees", "case": "wide"},
])
def test_a_triangle_that_is_not_pinned_down_is_an_error(bad):
    error("triangle", find="c", answer="1", **bad)
    assert "find" in error("triangle", a="3", b="4", c="5", unit="degrees", find="d", answer="1")
    assert "given" in error("triangle", a="3", b="4", c="5", unit="degrees", find="a",
                            answer="3")


def test_property_triangles_from_coordinates_match_plain_geometry():
    rng = random.Random(20261211)
    for _ in range(60):
        points = [(rng.randint(-9, 9), rng.randint(-9, 9)) for _ in range(3)]
        (px, py), (qx, qy), (rx, ry) = points
        twice_area = abs((qx - px) * (ry - py) - (rx - px) * (qy - py))
        if twice_area == 0:
            continue
        # Side a is opposite the first point, and so on; measured here with plain distances.
        a2 = (qx - rx) ** 2 + (qy - ry) ** 2
        b2 = (px - rx) ** 2 + (py - ry) ** 2
        c2 = (px - qx) ** 2 + (py - qy) ** 2
        sides = {"a": f"sqrt({a2})", "b": f"sqrt({b2})", "c": f"sqrt({c2})"}
        angle_c = math.degrees(math.atan2(twice_area, (px - rx) * (qx - rx) + (py - ry) * (qy - ry)))
        assert value("triangle", **sides, unit="degrees", find="C") == pytest.approx(angle_c, abs=1e-6)
        assert value("triangle", **sides, find="area") == pytest.approx(twice_area / 2, abs=1e-9)
        two = {"a": sides["a"], "b": sides["b"], "C": repr(angle_c), "unit": "degrees"}
        assert value("triangle", **two, find="c") == pytest.approx(math.sqrt(c2), abs=1e-6)
        assert value("triangle", **two, find="area") == pytest.approx(twice_area / 2, abs=1e-6)
        angle_a = value("triangle", **sides, unit="degrees", find="A")
        asa = {"A": repr(angle_a), "C": repr(angle_c), "b": sides["b"], "unit": "degrees"}
        assert value("triangle", **asa, find="a") == pytest.approx(math.sqrt(a2), abs=1e-6)


# --- sector -----------------------------------------------------------------------------------

def test_arc_length_and_sector_area_in_radians_and_degrees():
    assert ok("sector", radius="6", angle="pi/3", unit="radians", find="arc_length",
              answer="2pi")
    assert ok("sector", radius="6", angle="pi/3", unit="radians", find="area", answer="6pi")
    assert ok("sector", radius="6", angle="60", unit="degrees", find="area", answer="6pi")
    assert ok("sector", radius="5", angle="1.2", unit="radians", find="arc_length", answer="6")
    assert ok("sector", radius="5", angle="1.2", unit="radians", find="perimeter", answer="16")
    assert not ok("sector", radius="6", angle="60", unit="radians", find="area", answer="6pi")
    assert ok("sector", radius="4", angle="pi/2", unit="radians", find="segment_area",
              answer="4pi - 8")


def test_the_angle_or_radius_from_an_arc_or_an_area():
    assert ok("sector", radius="5", arc_length="6", unit="radians", find="angle", answer="1.2")
    assert ok("sector", radius="6", area="6pi", unit="degrees", find="angle", answer="60")
    assert ok("sector", angle="2", area="36", unit="radians", find="radius", answer="6")
    assert ok("sector", angle="1.5", arc_length="12", unit="radians", find="radius", answer="8")
    assert ok("sector", arc_length="6", area="15", unit="radians", find="radius", answer="5")


@pytest.mark.parametrize("bad", [
    {"radius": "6", "unit": "radians", "find": "area"},
    {"radius": "6", "angle": "pi/3", "area": "6pi", "unit": "radians", "find": "arc_length"},
    {"radius": "6", "angle": "pi/3", "find": "area"},
    {"radius": "-6", "angle": "pi/3", "unit": "radians", "find": "area"},
    {"radius": "6", "angle": "0", "unit": "radians", "find": "area"},
    {"radius": "6", "angle": "7", "unit": "radians", "find": "area"},
    {"radius": "6", "angle": "400", "unit": "degrees", "find": "area"},
    {"radius": "6", "arc_length": "60", "unit": "radians", "find": "angle"},
    {"radius": "6", "angle": "pi/3", "unit": "radians", "find": "volume"},
    {"radius": "6", "angle": "pi/3", "unit": "radians", "find": "radius"},
    {"radius": "r", "angle": "pi/3", "unit": "radians", "find": "area"},
])
def test_a_sector_that_is_not_pinned_down_is_an_error(bad):
    error("sector", answer="1", **bad)


def test_property_a_sector_is_the_same_fraction_of_the_circle_in_arc_and_in_area():
    rng = random.Random(20261212)
    for _ in range(60):
        radius, degrees = rng.randint(1, 20), rng.randint(1, 360)
        fraction = degrees / 360
        given = {"radius": str(radius), "angle": str(degrees), "unit": "degrees"}
        assert value("sector", **given, find="arc_length") == pytest.approx(
            fraction * 2 * math.pi * radius)
        assert value("sector", **given, find="area") == pytest.approx(
            fraction * math.pi * radius**2)
        arc = value("sector", **given, find="arc_length")
        assert value("sector", radius=str(radius), arc_length=repr(arc), unit="degrees",
                     find="angle") == pytest.approx(degrees)


# --- trig_graph -------------------------------------------------------------------------------

def test_period_amplitude_and_greatest_and_least_values():
    wave = {"function": "3 + 2sin(4x)", "unit": "degrees"}
    assert ok("trig_graph", **wave, find="period", answer="90")
    assert ok("trig_graph", **wave, find="amplitude", answer="2")
    assert ok("trig_graph", **wave, find="maximum", answer="5")
    assert ok("trig_graph", **wave, find="minimum", answer="1")
    assert not ok("trig_graph", **wave, find="period", answer="1440")
    assert ok("trig_graph", function="5cos(x/2 + pi/3) - 1", unit="radians", find="period",
              answer="4pi")
    assert ok("trig_graph", function="-3cos(2x)", unit="radians", find="amplitude", answer="3")
    assert ok("trig_graph", function="-3cos(2x)", unit="radians", find="maximum", answer="3")
    assert ok("trig_graph", function="tan(3x)", unit="degrees", find="period", answer="60")
    assert ok("trig_graph", function="tan(x)", unit="radians", find="period", answer="pi")
    assert ok("trig_graph", function="sin(x - 30)", unit="degrees", find="period", answer="360")


@pytest.mark.parametrize("bad", [
    {"function": "sin(x) + cos(x)", "unit": "degrees", "find": "period"},
    {"function": "sin(x)^2", "unit": "degrees", "find": "period"},
    {"function": "sin(x^2)", "unit": "degrees", "find": "period"},
    {"function": "x sin(x)", "unit": "degrees", "find": "period"},
    {"function": "3x + 1", "unit": "degrees", "find": "period"},
    {"function": "sin(x)", "find": "period"},
    {"function": "sin(x)", "unit": "degrees", "find": "wavelength"},
    {"function": "tan(x)", "unit": "degrees", "find": "amplitude"},
    {"function": "tan(x)", "unit": "degrees", "find": "maximum"},
    {"function": "0sin(x) + 2", "unit": "degrees", "find": "period"},
    {"function": "sin(k x)", "unit": "degrees", "find": "period"},
    {"function": "sin(x)/x", "unit": "degrees", "find": "period"},
])
def test_a_graph_that_is_not_one_plain_wave_is_an_error(bad):
    error("trig_graph", answer="1", **bad)


def test_property_the_period_is_the_least_shift_that_repeats_the_graph():
    rng = random.Random(20261213)
    for _ in range(60):
        a, b = rng.randint(-5, 5), rng.choice([-4, -1, 2, 3])
        c, d = rng.choice([1, 2, 3, 5, 0.5]), rng.choice([0, 30, 45])
        name = rng.choice(["sin", "cos", "tan"])
        function = f"{a} + {b}*{name}({c}*x + {d})"
        period = value("trig_graph", function=function, unit="degrees", find="period")
        def f(x_value):
            return a + b * getattr(math, name)(math.radians(c * x_value + d))
        points = [7.3, 61.9, 111.1, 203.7]
        assert all(f(p + period) == pytest.approx(f(p), abs=1e-6) for p in points), function
        for part in (2, 3, 4, 5):          # no shorter shift repeats it
            assert not all(f(p + period / part) == pytest.approx(f(p), abs=1e-6) for p in points)
        if name != "tan":
            samples = [f(k / 10) for k in range(0, 7200)]
            assert value("trig_graph", function=function, unit="degrees",
                         find="maximum") == pytest.approx(max(samples), abs=1e-3)
            assert value("trig_graph", function=function, unit="degrees",
                         find="minimum") == pytest.approx(min(samples), abs=1e-3)
            assert value("trig_graph", function=function, unit="degrees",
                         find="amplitude") == pytest.approx((max(samples) - min(samples)) / 2,
                                                             abs=1e-3)


# --- assumptions audit (2026-12-08): non-numbers; what bounds the work --------------------------

def _refused(kind: str, **check) -> str:
    from app.content_check import run_check
    result = run_check({"id": "t", "kind": kind, **check})
    assert not result["ok"] and result["error"].startswith("could not check"), result
    return result["error"]


@pytest.mark.parametrize("kind, check", [
    ("triangle", {"a": "1/0", "b": "4", "c": "5", "find": "A", "unit": "degrees", "answer": "1"}),
    ("triangle", {"a": "3", "b": "4", "C": "1/0", "find": "c", "unit": "degrees", "answer": "1"}),
    ("triangle", {"a": "3", "b": "4", "c": "5", "find": "C", "unit": "degrees",
                  "answer": "90 + 0/0"}),
    ("sector", {"radius": "1/0", "angle": "2", "unit": "radians", "find": "area", "answer": "1"}),
    ("sector", {"radius": "2", "angle": "1/0", "unit": "radians", "find": "area", "answer": "1"}),
    ("sector", {"radius": "2", "angle": "1", "unit": "radians", "find": "area", "answer": "1/0"}),
    ("trig_graph", {"function": "3sin(2x) + 1/0", "unit": "degrees", "find": "period",
                    "answer": "180"}),
    ("trig_graph", {"function": "3sin(2x/0)", "unit": "degrees", "find": "period",
                    "answer": "180"}),
    ("trig_graph", {"function": "3sin(2x)", "unit": "degrees", "find": "period", "answer": "1/0"}),
])
def test_a_value_that_is_not_a_number_is_refused_in_every_trigonometry_input(kind, check):
    assert "not a number" in _refused(kind, **check)


TOWER = "((((3^50)^50)^50)^50)^50"
TOWER_X = "((((x + 1)^50)^50)^50)^50"
DEEP = "cosh(50*arcosh(cosh(50*arcosh(9))))"          # a number as functions four deep


@pytest.mark.parametrize("kind, check", [
    ("triangle", {"a": TOWER, "b": "4", "c": "5", "find": "area", "answer": "6"}),
    ("triangle", {"a": "3", "b": "4", "C": TOWER, "find": "c", "unit": "degrees", "answer": "1"}),
    ("triangle", {"a": "3", "b": "4", "c": "5", "find": "area", "answer": TOWER}),
    ("triangle", {"a": DEEP, "b": "4", "c": "5", "find": "area", "answer": "6"}),
    ("sector", {"radius": TOWER, "angle": "pi/3", "unit": "radians", "find": "area",
                "answer": "6pi"}),
    ("sector", {"radius": "2", "angle": TOWER, "unit": "radians", "find": "area", "answer": "1"}),
    ("sector", {"radius": "2", "angle": "1", "unit": "radians", "find": "area", "answer": TOWER}),
    ("sector", {"radius": "2", "angle": DEEP, "unit": "radians", "find": "area", "answer": "1"}),
    ("trig_graph", {"function": "((((sin(x) + 1)^50)^50)^50)^50", "unit": "degrees",
                    "find": "period", "answer": "90"}),
    ("trig_graph", {"function": "2sin(" + TOWER_X + ")", "unit": "degrees", "find": "period",
                    "answer": "90"}),
    ("trig_graph", {"function": "3sin(2x)", "unit": "degrees", "find": "period",
                    "answer": TOWER}),
    ("trig_graph", {"function": "3sin(2x) + " + DEEP, "unit": "degrees", "find": "period",
                    "answer": "180"}),
])
def test_an_oversized_input_to_any_trigonometry_check_is_refused_by_the_reader(kind, check):
    """What bounds the work of reading: the shared reader (#724). A tower of powers keeps every
    written exponent within the limit, and a number written as functions inside functions is
    slow to work out; before the reader's limits, 20 of the 23 shapes tried across the sequences
    and trigonometry checks ran out of memory or did not finish. Each is refused as it is read."""
    message = _refused(kind, **check)
    assert "Exponents larger than 50" in message or "nested more than 2 deep" in message, message


@pytest.mark.parametrize("kind, check", [
    ("triangle", {"a": "3", "b": "4", "c": "5", "find": "area", "answer": "6"}),
    ("triangle", {"a": "3", "b": "4", "c": "5", "find": "C", "unit": "degrees", "answer": "90"}),
    ("sector", {"radius": "6", "angle": "pi/3", "unit": "radians", "find": "area",
                "answer": "6pi"}),
    ("trig_graph", {"function": "3sin(2x)", "unit": "degrees", "find": "period",
                    "answer": "180"}),
    ("trig_graph", {"function": "3sin(2x)", "unit": "degrees", "find": "amplitude",
                    "answer": "3"}),
])
def test_an_answer_is_real_in_every_part_as_written(kind, check):
    """Found on #529 by Codex and the same here: 6 + sqrt(-1) - sqrt(-1) reads as 6 and was
    accepted. The givens were already held to "real in every part as written"."""
    from app.content_check import run_check
    assert run_check({"id": "t", "kind": kind, **check})["ok"]
    for extra in (" + sqrt(-1) - sqrt(-1)", " + 0*ln(-1)", " + sqrt(-2)^2 + 2"):
        holed = {**check, "answer": check["answer"] + extra}
        assert "not defined in the real numbers" in _refused(kind, **holed), holed


def test_a_graph_function_is_real_in_every_part_as_written():
    """The same rule for the one given that is a formula: 3sin(2x) + sqrt(-1) - sqrt(-1) reads
    as 3sin(2x) and was accepted."""
    wave = {"unit": "degrees", "find": "period", "answer": "180"}
    assert ok("trig_graph", function="3sin(2x)", **wave)
    assert ok("trig_graph", function="sqrt(9)sin(2x + sqrt(2))", **wave)
    for function in ("3sin(2x) + sqrt(-1) - sqrt(-1)", "(3 + sqrt(-1) - sqrt(-1))sin(2x)",
                     "3sin((2 + sqrt(-1) - sqrt(-1))x)", "3sin(2x + sqrt(-1) - sqrt(-1))",
                     "3sin(2x) + 0*ln(-1)", "3sin(2x) + sqrt(-2)^2 + 2"):
        assert "real" in _refused("trig_graph", function=function, **wave), function


@pytest.mark.parametrize("kind, check", [
    ("triangle", {"a": "3x/x", "b": "4", "c": "5", "find": "area", "answer": "6"}),
    ("triangle", {"a": "3", "b": "4", "C": "90 + 0/x", "find": "c", "unit": "degrees",
                  "answer": "5"}),
    ("triangle", {"a": "3", "b": "4", "c": "5", "find": "area", "answer": "6 + 0/x"}),
    ("triangle", {"a": "3", "b": "4", "c": "5", "find": "area", "answer": "6x/x"}),
    ("sector", {"radius": "6 + 0*ln(x)", "angle": "pi/3", "unit": "radians", "find": "area",
                "answer": "6pi"}),
    ("sector", {"radius": "6", "angle": "pi/3", "unit": "radians", "find": "area",
                "answer": "6pi*k/k"}),
    ("trig_graph", {"function": "3sin(2x)", "unit": "degrees", "find": "period",
                    "answer": "180x/x"}),
])
def test_a_number_has_no_letter_in_it_as_written(kind, check):
    """Found by reviewing the sequences checks and the same here: x/x reads as 1 and 6 + 0/x as
    6, so a letter that cancels got through every field that should hold a number."""
    assert "number" in _refused(kind, **check)


def test_the_work_is_closed_form_so_awkward_numbers_stay_quick():
    """Nothing here is solved, searched or expanded: each answer is one formula from the sine or
    cosine rule or the sector formulas, on input the reader has already bounded."""
    import time
    from app.content_check import run_check
    start = time.monotonic()
    awkward = [
        ("triangle", {"a": "sqrt(2)+sqrt(3)+sqrt(5)", "b": "sqrt(7)+sqrt(11)",
                      "c": "sqrt(13)+sqrt(17)", "find": "A", "unit": "degrees"}),
        ("triangle", {"a": "2^(1/3)+3^(1/5)", "b": "5^(1/7)+7^(1/9)", "c": "2", "find": "area",
                      "unit": "degrees"}),
        ("triangle", {"a": "7.123", "A": "33.71", "b": "9.87", "case": "acute", "find": "c",
                      "unit": "degrees"}),
        ("sector", {"radius": "sqrt(2)+pi^3", "angle": "1/7", "unit": "radians",
                    "find": "segment_area"}),
        ("trig_graph", {"function": "(sqrt(2)+pi)*cos((3^(1/7))*x + 5^(1/3)) - e^3",
                        "unit": "radians", "find": "maximum"}),
    ]
    for kind, check in awkward:
        result = run_check({"id": "t", "kind": kind, **check, "answer": "1",
                            "significant_figures": 3})
        assert not result["ok"] and not result["error"].startswith("could not check"), result
    assert time.monotonic() - start < 5


# --- self-review for wrong passes (2026-12-09): what is written, not what it simplifies to -----

@pytest.mark.parametrize("function", [
    "3 + 2sin(x)*x/x", "3 + 2sin(x) + 0*tan(x)", "3 + 2sin(x)^2/sin(x)", "3 + 2sin(x) + 0/x",
    "3 + 2sin(x)*sqrt(x)^2/x", "3 + 2sin(x) + 0*ln(x)", "3 + 2sin(x^2/x)",
])
def test_a_graph_must_be_one_plain_wave_as_written(function):
    """Each of these reads as 3 + 2 sin(x), but as written is not defined everywhere, so its
    greatest value is not simply 5: the check must refuse it, not answer for another function."""
    message = error("trig_graph", function=function, unit="degrees", find="maximum", answer="5")
    assert "as written" in message, message


def test_plain_waves_written_in_ordinary_ways_still_pass():
    assert ok("trig_graph", function="3 + 2sin(x)", unit="degrees", find="maximum", answer="5")
    assert ok("trig_graph", function="sin(x)/2 - 1", unit="degrees", find="minimum", answer="-3/2")
    assert ok("trig_graph", function="5cos((x + 30)/2)", unit="degrees", find="period",
              answer="720")
    assert ok("trig_graph", function="tan(2x)", unit="degrees", find="period", answer="90")


@pytest.mark.parametrize("function, find, answer", [
    ("tan(x + pi/2)", "period", "pi"),                 # SymPy rewrites this one as -cot(x)
    ("3 + 2tan(4x - pi/2)", "period", "pi/4"),
    ("2sin(x + pi)", "amplitude", "2"),                # and this one as -2sin(x)
    ("2sin(x + pi)", "maximum", "2"),
    ("1 - 3cos(2x + pi)", "minimum", "-2"),
    ("1 - 3cos(2x + pi)", "period", "pi"),
    ("5 + 2sin(pi/2 - x)", "maximum", "7"),            # rewritten as 5 + 2cos(x)
])
def test_a_shifted_wave_is_read_as_written_not_as_rewritten(function, find, answer):
    """Found in review: a shift of a quarter or half turn made SymPy rewrite the wave, and the
    graph was refused although it has exactly the documented form."""
    from app.content_check import run_check
    check = {"id": "t", "kind": "trig_graph", "function": function, "unit": "radians",
             "find": find}
    assert run_check({**check, "answer": answer})["ok"]
    assert not run_check({**check, "answer": f"{answer} + 1"})["ok"]
