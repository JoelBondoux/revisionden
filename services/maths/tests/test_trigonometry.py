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
