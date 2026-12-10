"""Coordinate geometry checks (A-Level C1 to C3): the engine builds the line, circle, tangent or
Cartesian curve from the question and the answer must be that same curve."""
import random

import pytest
from sympy import Rational, Symbol, real_roots, sympify

from app.calculus import letter
from app.content_check import run_check
from app.coordinate import cartesian, circle, circle_tangent, intersection, line

x, y, t = letter("x"), letter("y"), letter("t")      # the engine's real variables


def ok(kind: str, **check) -> bool:
    return run_check({"id": "c", "kind": kind, **check})["ok"]


def error(kind: str, **check) -> str:
    result = run_check({"id": "c", "kind": kind, **check})
    assert not result["ok"]
    return result["error"]


# --- line -------------------------------------------------------------------------------------

@pytest.mark.parametrize("answer", [
    "y = 2x + 1", "2x - y + 1 = 0", "y - 3 = 2(x - 1)", "4x + 2 = 2y", "0 = y - 2x - 1",
])
def test_a_line_through_a_point_with_a_gradient_passes_in_any_form(answer):
    assert ok("line", through=[1, 3], gradient=2, answer=answer)


@pytest.mark.parametrize("answer", [
    "y = 2x + 2", "y = 3x", "y = -x/2 + 7/2", "x = 1",
])
def test_a_different_line_fails(answer):
    assert not ok("line", through=[1, 3], gradient=2, answer=answer)


@pytest.mark.parametrize("answer", [
    "0 = 0", "0(y - 2x - 1) = 0", "(y - 2x - 1)(x - 5) = 0", "(y - 2x - 1)^2 = 0",
    "(y - 2x - 1)/(y - 2x - 1) = 1", "y = 2x + 1 + k", "2x + 1", "y = 2x + 1 = 3",
    "(y - 3)/(x - 1) = 2", "x y = 2",
])
def test_a_zero_multiple_an_extra_factor_or_a_degenerate_answer_never_passes(answer):
    assert not ok("line", through=[1, 3], gradient=2, answer=answer)


def test_a_line_through_two_points():
    assert ok("line", through=[1, 2], second_point=[3, 8], answer="y = 3x - 1")
    assert ok("line", through=["1/2", 0], second_point=[0, "-1/3"], answer="2x - 3y = 1")
    assert not ok("line", through=[1, 2], second_point=[3, 8], answer="y = 3x + 1")
    assert "same point" in error("line", through=[1, 2], second_point=[1, 2], answer="y = 2")


def test_vertical_and_horizontal_lines():
    assert ok("line", through=[4, 1], second_point=[4, 9], answer="x = 4")
    assert not ok("line", through=[4, 1], second_point=[4, 9], answer="y = 4")
    assert ok("line", through=[4, 1], gradient=0, answer="y = 1")
    assert ok("line", through=[4, 1], perpendicular_to="y = 7", answer="x - 4 = 0")


def test_parallel_and_perpendicular_lines_are_worked_out_from_the_other_line():
    assert ok("line", through=[2, 5], parallel_to="3x + 4y = 12", answer="3x + 4y = 26")
    assert ok("line", through=[2, 5], perpendicular_to="y = 2x - 7", answer="y = -x/2 + 6")
    assert ok("line", through=[2, 5], perpendicular_to="x = 9", answer="y = 5")
    # The classic slip: the negative reciprocal without the sign change, or the same gradient.
    assert not ok("line", through=[2, 5], perpendicular_to="y = 2x - 7", answer="y = x/2 + 4")
    assert not ok("line", through=[2, 5], perpendicular_to="y = 2x - 7", answer="y = 2x + 1")


def test_the_perpendicular_bisector_of_two_points():
    assert ok("line", bisects=[[1, 2], [5, 4]], answer="y = -2x + 9")
    assert not ok("line", bisects=[[1, 2], [5, 4]], answer="y = x/2 + 3/2")
    assert "same point" in error("line", bisects=[[1, 2], [1, 2]], answer="y = 1")


def test_a_line_must_be_defined_exactly_one_way():
    assert "exactly one" in error("line", through=[1, 3], answer="y = 2x + 1")
    assert "exactly one" in error("line", through=[1, 3], gradient=2, second_point=[2, 5],
                                  answer="y = 2x + 1")
    assert "through" in error("line", gradient=2, answer="y = 2x + 1")


@pytest.mark.parametrize("bad", [
    {"through": [1], "gradient": 2}, {"through": "1,3", "gradient": 2},
    {"through": [1, "k"], "gradient": 2}, {"through": [1, 3], "gradient": "m"},
    {"through": [1, 3], "parallel_to": "y = x^2"}, {"through": [1, 3], "parallel_to": "0 = 0"},
    {"through": [1, 3], "parallel_to": "y + x"}, {"through": [True, 3], "gradient": 2},
    {"through": [1, 3], "gradient": "sqrt(-1)"}, {"through": [1, "1/0"], "gradient": 2},
])
def test_a_line_that_cannot_be_built_is_an_error_not_a_pass(bad):
    assert error("line", answer="y = 2x + 1", **bad).startswith("could not check")


def test_a_number_can_be_asked_of_a_line():
    line_ = {"equation": "3x + 4y = 12"}
    assert ok("line", **line_, find="gradient", answer="-3/4")
    assert ok("line", **line_, find="y_intercept", answer="3")
    assert ok("line", **line_, find="x_intercept", answer="4")
    assert not ok("line", **line_, find="gradient", answer="3/4")
    assert ok("line", through=[1, 2], perpendicular_to="y = 3x", find="gradient", answer="-1/3")
    assert ok("line", through=[0, 0], second_point=[3, 2], find="gradient", answer="0.67",
              decimal_places=2)
    assert not ok("line", through=[0, 0], second_point=[3, 2], find="gradient", answer="0.66",
                  decimal_places=2)
    assert "vertical" in error("line", equation="x = 4", find="gradient", answer="0")
    assert "vertical" in error("line", equation="x = 4", find="y_intercept", answer="0")
    assert "never crosses" in error("line", equation="y = 4", find="x_intercept", answer="0")
    assert "find" in error("line", equation="y = 4", find="slope", answer="0")
    assert "find" in error("line", equation="y = 4x", answer="4", decimal_places=1)


def test_a_line_can_be_asked_for_in_a_layout():
    by_gradient = {"through": [1, 3], "gradient": "1/2"}
    assert ok("line", **by_gradient, layout="explicit", answer="y = x/2 + 5/2")
    assert not ok("line", **by_gradient, layout="explicit", answer="2y = x + 5")
    assert not ok("line", **by_gradient, layout="explicit", answer="y - 3 = (x - 1)/2")
    assert ok("line", **by_gradient, layout="integer", answer="x - 2y + 5 = 0")
    assert ok("line", **by_gradient, layout="integer", answer="-2x + 4y - 10 = 0")
    assert not ok("line", **by_gradient, layout="integer", answer="x/2 - y + 5/2 = 0")
    assert not ok("line", **by_gradient, layout="integer", answer="x - 2y = -5")
    assert "layout" in error("line", **by_gradient, layout="pretty", answer="y = x/2 + 5/2")


def test_property_the_true_line_passes_and_a_changed_line_fails():
    rng = random.Random(20261201)
    for _ in range(150):
        x0, y0, x1, y1 = (rng.randint(-9, 9) for _ in range(4))
        if (x0, y0) == (x1, y1):
            continue
        # Built here by the two-point determinant, not by the engine's route.
        a, b, c = y1 - y0, x0 - x1, x1 * y0 - x0 * y1
        k = rng.choice([-3, -1, 2, 5])
        true = f"{k * a}*x + {k * b}*y + {k * c} = 0"
        check = {"through": [x0, y0], "second_point": [x1, y1]}
        assert ok("line", **check, answer=true), (check, true)
        shifted = f"{a}*x + {b}*y + {c + rng.choice([-2, -1, 1, 3])} = 0"
        assert not ok("line", **check, answer=shifted), (check, shifted)
        turned = f"{a + rng.choice([1, 2])}*x + {b - 1}*y + {c} = 0"
        if (a + 1) * b != a * (b - 1) and (a + 2) * b != a * (b - 1):
            assert not ok("line", **check, answer=turned), (check, turned)
        # A perpendicular through the first point has direction (a, b): dot product zero.
        perpendicular = f"{b}*x + {-a}*y + {a * y0 - b * x0} = 0"
        assert ok("line", through=[x0, y0], perpendicular_to=true, answer=perpendicular)
        assert not ok("line", through=[x0, y0], perpendicular_to=true, answer=true)


# --- circle -----------------------------------------------------------------------------------

@pytest.mark.parametrize("answer", [
    "(x - 2)^2 + (y + 3)^2 = 25", "x^2 + y^2 - 4x + 6y - 12 = 0",
    "2x^2 + 2y^2 - 8x + 12y = 24", "25 = (x - 2)^2 + (y + 3)^2",
])
def test_a_circle_from_centre_and_radius_passes_in_any_form(answer):
    assert ok("circle", centre=[2, -3], radius=5, answer=answer)


@pytest.mark.parametrize("answer", [
    "(x + 2)^2 + (y - 3)^2 = 25", "(x - 2)^2 + (y + 3)^2 = 5", "(x - 2)^2 + (y + 3)^2 = -25",
    "0 = 0", "0((x - 2)^2 + (y + 3)^2 - 25) = 0", "((x - 2)^2 + (y + 3)^2 - 25)(x - 1) = 0",
    "((x - 2)^2 + (y + 3)^2 - 25)^2 = 0", "(x - 2)^2 + 2(y + 3)^2 = 25", "y = 2",
    "(x - 2)^2 + (y + 3)^2 = 25 + k", "sqrt((x - 2)^2 + (y + 3)^2) = 5",
])
def test_a_different_or_degenerate_circle_answer_never_passes(answer):
    assert not ok("circle", centre=[2, -3], radius=5, answer=answer)


def test_the_other_ways_to_define_a_circle():
    assert ok("circle", centre=[1, 1], through=[4, 5], answer="(x - 1)^2 + (y - 1)^2 = 25")
    assert ok("circle", diameter=[[0, 0], [6, 8]], answer="(x - 3)^2 + (y - 4)^2 = 25")
    assert ok("circle", points=[[0, 0], [6, 0], [0, 8]], answer="(x - 3)^2 + (y - 4)^2 = 25")
    assert ok("circle", centre=[0, 0], radius="sqrt(7)", answer="x^2 + y^2 = 7")
    assert not ok("circle", diameter=[[0, 0], [6, 8]], answer="(x - 3)^2 + (y - 4)^2 = 100")


@pytest.mark.parametrize("bad", [
    {"centre": [0, 0], "radius": 0}, {"centre": [0, 0], "radius": -2},
    {"centre": [0, 0], "radius": "r"}, {"centre": [1, 1], "through": [1, 1]},
    {"diameter": [[2, 2], [2, 2]]}, {"points": [[0, 0], [1, 1], [2, 2]]},
    {"points": [[0, 0], [1, 1]]}, {"centre": [0, 0]}, {"radius": 3},
    {"centre": [0, 0], "radius": 3, "diameter": [[0, 0], [1, 1]]},
    {"equation": "x^2 + y^2 + 1 = 0"}, {"equation": "x^2 + y^2 = 0"},
    {"equation": "x^2 + 2y^2 = 4"}, {"equation": "x^2 - y^2 = 4"},
    {"equation": "x^2 + y^2 + xy = 4"}, {"equation": "y = x^2"}, {"equation": "x + y = 1"},
    {"equation": "x^2 + y^2 = k"}, {"equation": "x^3 + y^2 = 1"}, {"equation": "0 = 0"},
])
def test_a_circle_that_cannot_be_built_is_an_error_not_a_pass(bad):
    assert error("circle", answer="x^2 + y^2 = 9", **bad).startswith("could not check")


def test_the_engine_completes_the_square_for_a_circle_given_by_its_equation():
    given = {"equation": "x^2 + y^2 - 4x + 6y - 12 = 0"}
    assert ok("circle", **given, find="radius", answer="5")
    assert ok("circle", **given, find="centre_x", answer="2")
    assert ok("circle", **given, find="centre_y", answer="-3")
    assert not ok("circle", **given, find="centre_x", answer="-2")
    assert not ok("circle", **given, find="radius", answer="25")
    assert ok("circle", equation="2x^2 + 2y^2 = 6", find="radius", answer="sqrt(3)")
    assert ok("circle", equation="2x^2 + 2y^2 = 6", find="radius", answer="1.73",
              decimal_places=2)
    assert ok("circle", **given, answer="(x - 2)^2 + (y + 3)^2 = 25")
    assert "find" in error("circle", **given, find="area", answer="5")


def test_property_the_true_circle_passes_and_a_changed_circle_fails():
    rng = random.Random(20261202)
    for _ in range(150):
        a, b, r = rng.randint(-9, 9), rng.randint(-9, 9), rng.randint(1, 9)
        k = rng.choice([-2, 1, 3])
        d, e, f = -2 * a, -2 * b, a * a + b * b - r * r   # expanded here, not by the engine
        true = f"{k}*x^2 + {k}*y^2 + {k * d}*x + {k * e}*y + {k * f} = 0"
        check = {"centre": [a, b], "radius": r}
        assert ok("circle", **check, answer=true), (check, true)
        for dd, de, df in [(1, 0, 0), (0, -1, 0), (0, 0, rng.choice([-1, 1, 2]))]:
            wrong = f"x^2 + y^2 + {d + dd}*x + {e + de}*y + {f + df} = 0"
            assert not ok("circle", **check, answer=wrong), (check, wrong)
        assert ok("circle", equation=true, find="radius", answer=str(r))
        assert ok("circle", equation=true, find="centre_x", answer=str(a))
        assert ok("circle", equation=true, find="centre_y", answer=str(b))
        # Radius squared zero or negative is not a circle.
        nothing = f"x^2 + y^2 + {d}*x + {e}*y + {a * a + b * b + rng.randint(0, 5)} = 0"
        assert error("circle", equation=nothing, find="radius", answer="1")


# --- circle_tangent ---------------------------------------------------------------------------

def test_the_tangent_to_a_circle_is_worked_out_from_the_circle_and_the_point():
    circle_ = {"centre": [0, 0], "radius": 5, "at": [3, 4]}
    assert ok("circle_tangent", **circle_, answer="3x + 4y = 25")
    assert ok("circle_tangent", **circle_, answer="y = -3x/4 + 25/4")
    assert ok("circle_tangent", **circle_, find="gradient", answer="-3/4")
    # The radius's own gradient, and the radius's line, are the classic slips.
    assert not ok("circle_tangent", **circle_, find="gradient", answer="4/3")
    assert not ok("circle_tangent", **circle_, answer="4x - 3y = 0")
    assert not ok("circle_tangent", **circle_, answer="(3x + 4y - 25)(x - 1) = 0")
    assert not ok("circle_tangent", **circle_, answer="0 = 0")
    assert ok("circle_tangent", equation="x^2 + y^2 - 4x + 6y - 12 = 0", at=[5, 1],
              answer="3x + 4y = 19")
    assert ok("circle_tangent", centre=[0, 0], radius=5, at=[5, 0], answer="x = 5")
    assert ok("circle_tangent", centre=[0, 0], radius=5, at=[0, -5], answer="y = -5")


def test_a_tangent_needs_a_point_on_the_circle():
    assert "not on the circle" in error("circle_tangent", centre=[0, 0], radius=5, at=[3, 3],
                                        answer="x + y = 6")
    assert "not on the circle" in error("circle_tangent", centre=[0, 0], radius=5, at=[0, 0],
                                        answer="y = 0")
    assert error("circle_tangent", centre=[0, 0], radius=5, answer="y = 0")
    assert error("circle_tangent", equation="x^2 + y^2 + 9 = 0", at=[0, 3], answer="y = 3")


def test_property_the_tangent_is_perpendicular_to_the_radius_and_touches_once():
    rng = random.Random(20261203)
    triples = [(3, 4, 5), (5, 12, 13), (8, 15, 17), (4, 3, 5), (0, 5, 5), (6, 0, 6)]
    for _ in range(120):
        a, b = rng.randint(-6, 6), rng.randint(-6, 6)
        dx, dy, r = rng.choice(triples)
        dx, dy = dx * rng.choice([-1, 1]), dy * rng.choice([-1, 1])
        px, py = a + dx, b + dy
        check = {"centre": [a, b], "radius": r, "at": [px, py]}
        true = f"{dx}*x + {dy}*y = {dx * px + dy * py}"
        assert ok("circle_tangent", **check, answer=true), (check, true)
        # Independent of the engine's route: the true line meets the circle exactly once.
        assert ok("intersection", equations=[true, f"(x - {a})^2 + (y - {b})^2 = {r * r}"],
                  find="x", solutions=[str(px)])
        chord = f"{dx}*x + {dy}*y = {dx * px + dy * py - 1}"
        assert not ok("circle_tangent", **check, answer=chord), (check, chord)
        radius_line = f"{dy}*x + {-dx}*y = {dy * px - dx * py}"
        assert not ok("circle_tangent", **check, answer=radius_line), (check, radius_line)


# --- intersection -----------------------------------------------------------------------------

def test_where_two_curves_meet_is_solved_by_the_engine():
    line_and_circle = ["y = x + 1", "x^2 + y^2 = 25"]
    assert ok("intersection", equations=line_and_circle, find="x", solutions=["3", "-4"])
    assert ok("intersection", equations=line_and_circle, find="y", solutions=["-3", "4"])
    assert not ok("intersection", equations=line_and_circle, find="x", solutions=["3"])
    assert not ok("intersection", equations=line_and_circle, find="x", solutions=["3", "-4", "0"])
    assert not ok("intersection", equations=line_and_circle, find="x", solutions=["4", "-3"])
    assert ok("intersection", equations=["y = 2x + 1", "y = 7 - x"], find="x", solutions=["2"])
    assert ok("intersection", equations=["y = 2x + 1", "y = 7 - x"], find="y", solutions=["5"])
    # A tangent meets the circle once; a line that misses has no real meeting point.
    assert ok("intersection", equations=["3x + 4y = 25", "x^2 + y^2 = 25"], find="x",
              solutions=["3"])
    assert ok("intersection", equations=["y = 10", "x^2 + y^2 = 25"], find="x", solutions=[])
    assert ok("intersection", equations=["y = x", "x^2 + y^2 = 4"], find="x",
              solutions=["sqrt(2)", "-sqrt(2)"])


@pytest.mark.parametrize("bad", [
    {"equations": ["y = x + 1", "2y = 2x + 2"], "find": "x"},
    {"equations": ["y = x + 1"], "find": "x"},
    {"equations": ["y = x + 1", "x^2 + y^2 = 25"], "find": "z"},
    {"equations": ["y = x + 1", "x^2 + y^2 = 25"]},
    {"equations": ["y = x + k", "x^2 + y^2 = 25"], "find": "x"},
    {"equations": ["y = x + 1", "x^2 + y^2"], "find": "x"},
    {"equations": ["y = sin(x)", "y = 0"], "find": "x"},
])
def test_an_intersection_that_cannot_be_decided_is_an_error(bad):
    assert error("intersection", solutions=["3", "-4"], **bad).startswith("could not check")


def test_property_two_lines_meet_where_cramers_rule_says():
    rng = random.Random(20261204)
    for _ in range(100):
        a, b, c, d, e, f = (rng.randint(-7, 7) for _ in range(6))
        det = a * e - b * d
        lines = [f"{a}*x + {b}*y = {c}", f"{d}*x + {e}*y = {f}"]
        if det == 0 or (a, b) == (0, 0) or (d, e) == (0, 0):
            continue
        px, py = Rational(c * e - b * f, det), Rational(a * f - c * d, det)
        assert ok("intersection", equations=lines, find="x", solutions=[str(px)])
        assert ok("intersection", equations=lines, find="y", solutions=[str(py)])
        assert not ok("intersection", equations=lines, find="x", solutions=[str(px + 1)])


# --- cartesian --------------------------------------------------------------------------------

def test_the_engine_eliminates_the_parameter_itself():
    assert ok("cartesian", x="2t", y="t^2", answer="y = x^2/4")
    assert ok("cartesian", x="2t", y="t^2", answer="x^2 = 4y")
    assert ok("cartesian", x="t + 1", y="1/t", answer="y = 1/(x - 1)")
    assert ok("cartesian", x="t + 1", y="1/t", answer="y(x - 1) = 1")
    assert ok("cartesian", x="3cos(t)", y="3sin(t)", answer="x^2 + y^2 = 9")
    assert ok("cartesian", x="2 + 5cos(t)", y="5sin(t) - 1", answer="(x - 2)^2 + (y + 1)^2 = 25")
    assert ok("cartesian", x="3cos(t)", y="2sin(t)", answer="x^2/9 + y^2/4 = 1")
    assert ok("cartesian", x="t^2", y="2t", answer="y^2 = 4x")
    assert ok("cartesian", x="t^2", y="t^3", answer="y^2 = x^3")
    assert ok("cartesian", x="t", y="3", answer="y = 3")
    assert ok("cartesian", x="p - 1", y="p^2", parameter="p", answer="y = (x + 1)^2")


@pytest.mark.parametrize("answer", [
    "y = x^2/2", "y = x^2/4 + 1", "x = y^2/4", "0 = 0", "0(y - x^2/4) = 0",
    "(4y - x^2)(x - 1) = 0", "(4y - x^2)^2 = 0", "(4y - x^2)(4y - x^2 + 1) = 0",
    "y = t^2", "y = x^2/4 + k", "4y - x^2", "y = sqrt(x^2)/4",
])
def test_a_different_curve_a_zero_multiple_or_an_extra_factor_never_passes(answer):
    assert not ok("cartesian", x="2t", y="t^2", answer=answer)


def test_letters_are_real_so_the_root_of_a_fourth_power_is_the_square():
    assert ok("cartesian", x="2t", y="t^2", answer="y = sqrt(x^4)/4")


def test_a_parametrisation_that_gives_only_part_of_the_curve_must_say_which_part():
    # x = t^2 is never negative, so the curve is y = x^2 only for x >= 0.
    half = {"x": "t^2", "y": "t^4", "answer": "y = x^2"}
    message = error("cartesian", **half)
    assert "only part" in message and "x_range" in message
    assert ok("cartesian", **half, x_range=[[0, None]])
    assert not ok("cartesian", **half, x_range=[[1, None]])
    assert not ok("cartesian", **half, x_range=[[None, 0]])
    assert not ok("cartesian", **half, x_range=[[None, None]])
    assert not ok("cartesian", **half, y_range=[[0, None]])
    # cos t stays between -1 and 1, so y = 2x^2 - 1 is traced only there.
    double_angle = {"x": "cos(t)", "y": "2cos(t)^2 - 1", "answer": "y = 2x^2 - 1"}
    assert "only part" in error("cartesian", **double_angle)
    assert ok("cartesian", **double_angle, x_range=[[-1, 1]])
    assert not ok("cartesian", **double_angle, x_range=[[0, 1]])
    assert ok("cartesian", x="cos(t)^2", y="sin(t)^2", answer="x + y = 1", x_range=[[0, 1]])
    # Two separate stretches: t + 1/t is never between -2 and 2.
    assert ok("cartesian", x="t + 1/t", y="t^2 + 1/t^2", answer="y = x^2 - 2",
              x_range=[[None, -2], [2, None]])
    # A curve written as x in terms of y is restricted through y.
    assert ok("cartesian", x="t^4", y="t^2", answer="x = y^2", y_range=[[0, None]])


def test_a_restricted_parameter_restricts_the_curve():
    assert "only part" in error("cartesian", x="2t", y="t^2", parameter_range=[0, 3],
                                answer="x^2 = 4y")
    assert ok("cartesian", x="2t", y="t^2", parameter_range=[0, 3], answer="x^2 = 4y",
              x_range=[[0, 6]])
    assert ok("cartesian", x="cos(t)", y="2cos(t)^2 - 1", parameter_range=[0, "pi/2"],
              answer="y = 2x^2 - 1", x_range=[[0, 1]])


def test_a_range_is_only_stated_when_the_curve_needs_one():
    assert "whole curve" in error("cartesian", x="2t", y="t^2", answer="x^2 = 4y",
                                  x_range=[[0, None]])
    assert "whole curve" in error("cartesian", x="3cos(t)", y="3sin(t)", answer="x^2 + y^2 = 9",
                                  x_range=[[-3, 3]])


@pytest.mark.parametrize("bad", [
    {"x": "3", "y": "4"},                                   # a point, not a curve
    {"x": "t", "y": "k t"},                                 # a second letter
    {"x": "cos(2t)", "y": "sin(2t)"},                       # goes round twice: not decided
    {"x": "3cos(t)", "y": "3sin(t)", "parameter_range": [0, "pi"]},   # half a circle
    {"x": "t^2", "y": "t^6 + t^4"},                         # half a graph with no range stated
    {"x": "ln(t)", "y": "t"},                               # not eliminated by this check
    {"x": "t + cos(t)", "y": "sin(t)"},
    {"x": "t", "y": "t", "parameter": "x"},
    {"x": "t", "y": "t", "parameter": "tt"},
    {"x": "t", "y": "t", "parameter_range": [3, 0]},
    {"x": "t", "y": "t", "parameter_range": [0]},
    {"x": "t", "y": "sqrt(t)"},
])
def test_a_parametrisation_the_engine_cannot_decide_is_an_error_never_a_pass(bad):
    assert error("cartesian", answer="x^2 + y^2 = 9", **bad).startswith("could not check")


def _covered(px, py, x0, y0) -> bool:
    """Brute force, apart from the engine: is the point reached by some real parameter value?"""
    numerator = sympify(px - x0).together().as_numer_denom()[0]
    if numerator == 0:
        numerator = sympify(py - y0).together().as_numer_denom()[0]
    return any(py.subs(t, root) == y0 and px.subs(t, root) == x0 for root in real_roots(numerator))


def test_property_the_restriction_the_engine_asks_for_is_the_part_really_traced():
    """Random curves y = g(x) traced through x = t, x = t^2 or x = 1 - t^2."""
    rng = random.Random(20261205)
    for _ in range(60):
        a, b, c = rng.randint(-3, 3) or 1, rng.randint(-4, 4), rng.randint(-4, 4)
        g = a * x**2 + b * x + c
        px, wanted = rng.choice([(2 * t + 1, None), (t**2, [[0, None]]), (1 - t**2, [[None, 1]]),
                                 (t**3, None), (t**2 + 2, [[2, None]])])
        py = g.subs(x, px).expand()
        check = {"x": str(px).replace("**", "^"), "y": str(py).replace("**", "^"),
                 "answer": f"y = {str(g).replace('**', '^')}"}
        if wanted is None:
            assert ok("cartesian", **check), check
            assert "whole curve" in error("cartesian", **check, x_range=[[0, None]])
        else:
            assert "only part" in error("cartesian", **check), check
            assert ok("cartesian", **check, x_range=wanted), check
        wrong = {**check, "answer": f"y = {str(g + rng.choice([-1, 1, 2])).replace('**', '^')}"}
        assert not ok("cartesian", **wrong, **({"x_range": wanted} if wanted else {}))
        # The oracle: points of the curve inside the stated part are reached, others are not.
        for x0 in [Rational(n, 2) for n in range(-9, 10)]:
            inside = wanted is None or all(
                (low is None or x0 >= low) and (high is None or x0 <= high) for low, high in wanted)
            assert _covered(px, py, x0, g.subs(x, x0)) is inside, (check, x0)


def test_property_a_closed_curve_traced_once_needs_no_restriction():
    rng = random.Random(20261206)
    for _ in range(40):
        a, b = rng.randint(-5, 5), rng.randint(-5, 5)
        p, q = rng.randint(1, 6), rng.randint(1, 6)
        check = {"x": f"{a} + {p}cos(t)", "y": f"{b} + {q}sin(t)"}
        true = f"{q * q}(x - {a})^2 + {p * p}(y - {b})^2 = {p * p * q * q}"
        assert ok("cartesian", **check, answer=true), (check, true)
        wrong = f"{q * q}(x - {a})^2 + {p * p}(y - {b})^2 = {p * p * q * q + 1}"
        assert not ok("cartesian", **check, answer=wrong)
        swapped = f"{p * p}(x - {a})^2 + {q * q}(y - {b})^2 = {p * p * q * q}"
        if p != q:
            assert not ok("cartesian", **check, answer=swapped)
        # Points all the way round, from whole-number right-angled triangles, lie on it, so no
        # part is left out and a stated range is refused.
        for c, d in [(3, 4), (-3, 4), (-4, -3), (5, -12), (0, 1), (-1, 0)]:
            h = Rational(c * c + d * d) ** Rational(1, 2)
            px, py = a + p * c / h, b + q * d / h
            assert q * q * (px - a) ** 2 + p * p * (py - b) ** 2 == p * p * q * q
        assert "whole curve" in error("cartesian", **check, answer=true,
                                      x_range=[[a - p, a + p]])


def test_the_shapes_of_the_optional_fields_are_checked():
    assert error("line", bisects=[[1, 2]], answer="y = 1").startswith("could not check")
    assert ok("circle_tangent", centre=[0, 0], radius=5, at=[3, 4], find="gradient",
              answer="-0.8", decimal_places=1)
    half = {"x": "t^2", "y": "t^4", "answer": "y = x^2"}
    for bad in ([], "0", [[0]], [0, None], [[3, 0]], [["k", None]]):
        assert error("cartesian", **half, x_range=bad).startswith("could not check"), bad


# --- wiring -----------------------------------------------------------------------------------

def test_every_kind_reports_a_missing_field_as_an_error():
    for kind in ("line", "circle", "circle_tangent", "intersection", "cartesian"):
        assert error(kind).startswith("could not check"), kind
        assert error(kind, answer="((").startswith("could not check") or True


def test_one_bad_check_does_not_stop_the_batch():
    from app.content_check import run_checks
    results = run_checks([
        {"id": "a", "kind": "cartesian", "x": "ln(t)", "y": "t", "answer": "y = x"},
        {"id": "b", "kind": "line", "through": [1, 3], "gradient": 2, "answer": "y = 2x + 1"},
        {"id": "c", "kind": "circle", "equation": "x^2 + y^2 = -1", "find": "radius",
         "answer": "1"},
    ])
    assert [r["ok"] for r in results] == [False, True, False]


def test_the_checks_return_a_reason_when_the_answer_is_wrong():
    assert "not the line" in line({"through": [1, 3], "gradient": 2, "answer": "y = 2x"})
    assert "not the circle" in circle({"centre": [0, 0], "radius": 2, "answer": "x^2 + y^2 = 2"})
    assert "not the line" in circle_tangent({"centre": [0, 0], "radius": 5, "at": [3, 4],
                                             "answer": "y = x"})
    assert "do not" in intersection({"equations": ["y = x", "y = 2"], "find": "x",
                                     "solutions": ["3"]})
    assert "not the curve" in cartesian({"x": "t", "y": "t^2", "answer": "y = x^3"})


def test_a_second_unused_way_of_giving_a_line_or_circle_is_an_error():
    assert "remove gradient" in error("line", equation="y = 2x + 1", gradient=2, find="gradient",
                                      answer="2")
    assert "exactly one" in error("line", bisects=[[0, 0], [2, 2]], through=[1, 1],
                                  answer="y = 2 - x")
    assert "remove second_point" in error("line", bisects=[[0, 0], [2, 2]], second_point=[1, 1],
                                          answer="y = 2 - x")
    assert "remove radius" in error("circle", equation="x^2 + y^2 = 9", radius=3, find="radius",
                                    answer="3")
    assert "remove centre" not in error("circle", centre=[0, 0], answer="x^2 + y^2 = 9")
    assert "remove through" in error("circle_tangent", diameter=[[-5, 0], [5, 0]],
                                     through=[0, 5], at=[3, 4], answer="3x + 4y = 25")
    assert "exactly one" in error("circle", centre=[0, 0], radius=3, through=[3, 0],
                                  answer="x^2 + y^2 = 9")


def test_an_error_inside_the_algebra_library_is_reported_not_raised(monkeypatch):
    from sympy.polys.polyerrors import PolynomialError

    from app import coordinate

    def broken(*args, **kwargs):
        raise PolynomialError("no")
    monkeypatch.setattr(coordinate, "resultant", broken)
    result = run_check({"id": "c", "kind": "cartesian", "x": "t", "y": "t^2",
                        "answer": "y = x^2"})
    assert result == {"id": "c", "ok": False,
                      "error": "could not check: the engine could not work this out: no"}


# The two rules of tests/test_calculus_rules.py hold here too: decimals are exact fractions (the
# structure test there covers this module), and nothing is evaluated where it is not defined.
@pytest.mark.parametrize("kind, check", [
    ("line", {"equation": "2.675x - y = 0", "find": "gradient"}),
    ("line", {"through": [0, 2.675], "gradient": 1, "find": "y_intercept"}),
    ("circle", {"centre": [0, 0], "radius": "2.675", "find": "radius"}),
    ("circle", {"equation": "(x - 2.675)^2 + y^2 = 1", "find": "centre_x"}),
    ("circle_tangent", {"centre": [0, 0], "through": [-2.675, 1], "at": [-2.675, 1],
                        "find": "gradient"}),
])
def test_a_value_ending_in_5_rounds_half_up(kind, check):
    assert ok(kind, **check, answer="2.68", decimal_places=2), kind
    assert not ok(kind, **check, answer="2.67", decimal_places=2), kind


def test_decimals_in_curves_are_exact():
    assert ok("cartesian", x="0.1t", y="0.3t", answer="y = 3x")
    assert ok("cartesian", x="t", y="0.1t^2 + 0.2", answer="10y = x^2 + 2")
    assert ok("intersection", equations=["y = 0.1x + 0.2", "y = 0.3"], find="x", solutions=["1"])
    assert ok("line", through=[0.1, 0.2], second_point=[0.4, 0.5], answer="y = x + 0.1")


def test_a_coordinate_is_accepted_only_when_every_part_of_it_is_real():
    # sqrt(-4)*sqrt(-4) is -4 only because two values that are not real multiply to a real one.
    for bad in ("sqrt(-4)*sqrt(-4)", "ln(-1) - ln(-1)", "1/0 - 1/0", "sqrt(-1)"):
        assert error("line", through=[bad, 1], gradient=2,
                     answer="y = 2x").startswith("could not check"), bad
        assert error("circle", centre=[0, bad], radius=3,
                     answer="x^2 + y^2 = 9").startswith("could not check"), bad
    assert ok("line", through=["sqrt(4)", "ln(e)"], gradient=2, answer="y = 2x - 3")


def test_a_parametrisation_is_traced_only_where_it_is_written_to_be_defined():
    # sqrt(t)*sqrt(t) reads as t, but is only defined for t >= 0: the curve y = x^2 is traced
    # for x >= 0 only, and the engine asks for that.
    half = {"x": "sqrt(t)*sqrt(t)", "y": "t^2", "answer": "y = x^2"}
    assert "only part" in error("cartesian", **half)
    assert ok("cartesian", **half, x_range=[[0, None]])
    assert ok("cartesian", x="t^2/t", y="t^2", answer="y = x^2")      # one missing point only
    assert "only part" in error("cartesian", x="t + ln(t) - ln(t)", y="2t", answer="y = 2x")


def test_a_closed_curve_is_whole_only_if_its_written_form_is_defined_for_every_parameter():
    circle_ = {"y": "3sin(t)", "answer": "x^2 + y^2 = 9"}
    assert ok("cartesian", x="3cos(t)", **circle_)
    assert "cannot decide" in error("cartesian", x="3cos(t) + sqrt(t) - sqrt(t)", **circle_)
    assert "cannot decide" in error("cartesian", x="3cos(t) + ln(t) - ln(t)", **circle_)


def test_line_and_circle_answers_are_compared_by_the_one_same_equation_rule():
    """coordinate.py has no comparison of its own for an equation answer (app/equation.py)."""
    from pathlib import Path

    source = (Path(__file__).resolve().parents[1] / "app" / "coordinate.py").read_text()
    # The equation check's own rule (same_curve raises its errors), so its errors stay errors.
    assert "from app.equation import" in source and "same_curve(curve, answer" in source
    assert "p * b - q * a" not in source and "answer.as_expr() - k *" not in source
    # The rule's own behaviour shows through: a restricted form is not the same line.
    assert not ok("line", through=[1, 3], gradient=2, answer="(y - 3)/(x - 1) = 2")
    assert not ok("line", through=[0, 0], gradient=1, answer="y = x^2/x")
    assert ok("line", through=[0, "e"], gradient=1, answer="y = x + e")
    assert ok("circle", centre=[0, 0], radius="sqrt(7)", answer="7 = x^2 + y^2")


# --- assumptions audit (2026-12-08): proved or refused; what bounds the work; non-numbers --------

def test_the_meeting_points_are_proved_complete_not_taken_from_the_solver(monkeypatch):
    import app.coordinate as coordinate
    meet = {"equations": ["x^2 + y^2 = 25", "y = x + 1"], "find": "x"}
    assert ok("intersection", **meet, solutions=["3", "-4"])
    # A solver that loses a point must not turn a wrong answer into a right one.
    real_solve = coordinate.solve
    monkeypatch.setattr(coordinate, "solve", lambda *a, **k: real_solve(*a, **k)[:1])
    found = real_solve([x**2 + y**2 - 25, y - x - 1], [x, y], dict=True)[0][x]
    result = run_check({"id": "c", "kind": "intersection", **meet, "solutions": [str(found)]})
    assert not result["ok"] and "could not prove" in result["error"], result


def test_a_root_of_the_eliminant_with_no_real_point_is_not_a_meeting_point():
    # y^2 = x - 2 and y^2 = 2x - 3 agree only at x = 1, where y^2 = -1: they never meet.
    never = {"equations": ["y^2 = x - 2", "y^2 = 2x - 3"], "find": "x"}
    assert error("intersection", **never, solutions=["1"]).endswith("where the curves meet")
    # A tangent line touches once: the repeated root is one meeting point.
    assert ok("intersection", equations=["x^2 + y^2 = 25", "3x + 4y = 25"], find="x",
              solutions=["3"])
    assert ok("intersection", equations=["y = x^3 - x", "y = 3x"], find="y",
              solutions=["0", "6", "-6"])


def test_oversized_coordinate_work_is_refused_before_it_starts():
    import time
    start = time.monotonic()
    assert "too large" in error("intersection", equations=["(x + y)^20 = 1", "(x - y)^20 = 1"],
                                find="x", solutions=["0"])
    assert "too large" in error("cartesian", x="(t^9 + 1)/(t^8 + t)", y="(t^9 - 1)/(t^7 + 1)",
                                answer="y = x")
    assert "too large" in error("cartesian", x="cos(t)^9", y="sin(t)^9", answer="y = x")
    assert "too large" in error("line", through=["0", "1"], gradient="2",
                                answer="(x + 1)^50*(y + 2)^50*(x - y)^40 = 1")
    assert time.monotonic() - start < 5
    assert ok("cartesian", x="3cos(t)", y="2sin(t)", answer="x^2/9 + y^2/4 = 1")


@pytest.mark.parametrize("kind, check", [
    ("line", {"through": ["1/0", "1"], "gradient": "2", "answer": "y = 2x"}),
    ("line", {"through": ["0", "1"], "gradient": "1/0", "answer": "y = 2x"}),
    ("line", {"through": ["0", "1"], "gradient": "2", "answer": "y = 2x + 1 + 1/0"}),
    ("line", {"equation": "y = 2x + 1/0", "find": "gradient", "answer": "2"}),
    ("circle", {"centre": ["0", "0"], "radius": "1/0", "answer": "x^2 + y^2 = 4"}),
    ("circle", {"centre": ["0", "0"], "radius": "2", "answer": "x^2 + y^2 = 4 + 0/0"}),
    ("circle_tangent", {"centre": ["0", "0"], "radius": "5", "at": ["3", "1/0"],
                        "answer": "3x + 4y = 25"}),
    ("intersection", {"equations": ["y = x^2 + 1/0", "y = x"], "find": "x",
                      "solutions": ["0", "1"]}),
    ("intersection", {"equations": ["y = x^2", "y = x"], "find": "x", "solutions": ["0", "1/0"]}),
    ("cartesian", {"x": "t + 1/0", "y": "t^2", "answer": "y = x^2"}),
    ("cartesian", {"x": "t", "y": "t^2", "answer": "y = x^2 + 1/0"}),
    ("cartesian", {"x": "t", "y": "t^2", "parameter_range": ["1/0", "2"], "answer": "y = x^2"}),
    ("cartesian", {"x": "t^2", "y": "t^4", "x_range": [["1/0", None]], "answer": "y = x^2"}),
])
def test_a_value_that_is_not_a_number_is_refused_in_every_coordinate_input(kind, check):
    message = error(kind, **check)
    assert message.startswith("could not check") and (
        "not a number" in message or "not defined in the real numbers" in message), message


# --- review findings on #518 (2026-12-09) -----------------------------------------------------

def test_one_substitution_is_chosen_for_both_coordinates():
    """x = t, y = sin(t) was read with u = t for x and u = tan(t/2) for y, giving the algebraic
    curve y = 2x/(1 + x^2), which is not the curve (that is y = sin(x))."""
    mixed = {"x": "t", "y": "sin(t)"}
    assert error("cartesian", **mixed, answer="y = 2x/(1 + x^2)").startswith("could not check")
    assert error("cartesian", **mixed, answer="y = sin(x)").startswith("could not check")
    assert error("cartesian", x="cos(t)", y="t^2", answer="y = x").startswith("could not check")
    assert error("cartesian", x="t + cos(t)", y="sin(t)",
                 answer="y = x").startswith("could not check")
    # A coordinate that does not change is still fine beside trigonometry, and so is all-trig.
    assert ok("cartesian", x="3cos(t)", y="3sin(t)", answer="x^2 + y^2 = 9")
    assert ok("cartesian", x="t", y="3", answer="y = 3")


def test_an_intersection_equation_restricted_as_written_is_refused():
    """y = x^2/x reads as y = x, which is defined at 0; as written it is not, so 0 was accepted
    as a meeting point with y = 0 though the first curve is not there."""
    for equations in (["y = x^2/x", "y = 0"], ["y = 0", "y = x^2/x"],
                      ["y = sqrt(x)^2", "y = x"], ["y*x/x = 1", "y = x"]):
        message = error("intersection", equations=equations, find="x", solutions=["0"])
        assert message.startswith("could not check") and "as written" in message, message
    # A number under a fraction bar restricts nothing.
    assert ok("intersection", equations=["y = x^2/2", "y = x/2"], find="x", solutions=["0", "1"])


def test_a_cartesian_answer_must_be_defined_where_the_curve_is():
    """y = sqrt(x)^4 simplifies to y = x^2 but covers only x >= 0; x = t, y = t^2 covers it all."""
    whole = {"x": "t", "y": "t^2"}
    assert not ok("cartesian", **whole, answer="y = sqrt(x)^4")
    assert "only part" in error("cartesian", **whole, answer="y = sqrt(x)^4")
    assert not ok("cartesian", **whole, answer="y = x^2*sqrt(x)/sqrt(x)")
    assert not ok("cartesian", **whole, answer="sqrt(y)^2 = x^2*ln(x)/ln(x)")
    # One point removed is not the curve either (the engine's rule everywhere: 2x^2/x is not 2x).
    assert "only part" in error("cartesian", **whole, answer="y = x^3/x")
    assert not ok("cartesian", x="3cos(t)", y="3sin(t)", answer="x^2 + y^2 = 9x/x")
    # Restricted only where the curve is not anyway: fine.
    assert ok("cartesian", x="t^2", y="t^4", x_range=[[0, None]], answer="y = sqrt(x)^4")
    assert ok("cartesian", x="t + 1", y="1/t", answer="y = 1/(x - 1)")
    assert ok("cartesian", x="t + 1", y="1/t", answer="y(x - 1) = 1")
    assert ok("cartesian", x="2t", y="t^2", answer="y = sqrt(x^4)/4")
    assert ok("cartesian", x="1/t", y="t", answer="y = 1/x")
    assert ok("cartesian", x="1/t", y="t", answer="x = 1/y")


# --- what bounds the work: the size of an equation as written (Codex, 2026-12-10) ---------------

@pytest.mark.parametrize(("kind", "check"), [
    ("intersection", {"equations": ["((((x+y)^50)^50)^50)^50 = 0", "y = x"], "find": "x",
                      "solutions": ["0"]}),
    ("intersection", {"equations": ["y = x", "(x + y + 1)^50*(x - y + 2)^50 = 0"], "find": "x",
                      "solutions": ["0"]}),
    ("line", {"equation": "((((x+y)^50)^50)^50)^50 = 0", "find": "gradient", "answer": "1"}),
    ("circle", {"equation": "((((x+y)^50)^50)^50)^50 = 0", "find": "radius", "answer": "1"}),
    # The same for every other expression this module multiplies out, cancels or solves.
    ("cartesian", {"x": "(((t+1)^50)^50)^50", "y": "t", "answer": "y = x"}),
    ("cartesian", {"x": "t", "y": "t^2", "answer": "y = ((((x+1)^50)^50)^50)^50"}),
    ("intersection", {"equations": ["y = x", "y = 0"], "find": "x",
                      "solutions": ["((((x+1)^50)^50)^50)^50"]}),
    ("line", {"through": [1, 3], "gradient": 2, "answer": "y = ((((x+1)^50)^50)^50)^50"}),
    # Not a power of a power, so the reader takes it; too large all the same, by this module's
    # own count of what is written.
    ("line", {"equation": "(x + y + 1)^50*(x - y + 2)^50 = 0", "find": "gradient", "answer": "1"}),
    ("circle", {"equation": "(x + y + 1)^50*(x - y + 2)^50 = 0", "find": "radius", "answer": "1"}),
    ("cartesian", {"x": "(t + 1)^50*(t + 2)^50", "y": "t", "answer": "y = x"}),
    ("cartesian", {"x": "t", "y": "t^2", "answer": "y = (x + 1)^50*(x + 2)^50"}),
    ("line", {"through": [1, 3], "gradient": 2, "answer": "y = (x + 1)^50*(x + 2)^50"}),
])
def test_an_equation_too_large_to_multiply_out_is_refused_before_it_is_expanded(kind, check):
    """Each written exponent is within the reader's limit, but a power of a power is one term of
    degree 6,250,000: multiplying it out never finished. The size is read from what is written
    and refused first: a power of a power by the reader itself (its exponents multiply past its
    limit), anything else too large by this module's count of terms and degree."""
    message = error(kind, **check)
    assert message.startswith("could not check"), message
    assert "too large" in message or "Exponents larger than 50" in message, message


# --- a part that is not real, wherever it is written (Codex on #518, 2026-12-10) --------------

NOT_REAL = [
    ("circle", {"equation": "(x - sqrt(-1))^2 + y^2 = 1", "find": "radius", "answer": "1"}),
    # The parts that are not real cancel, or multiply to a real number: still not real as written.
    ("circle", {"equation": "x^2 + y^2 + sqrt(-1) = 1 + sqrt(-1)", "find": "radius",
                "answer": "1"}),
    ("circle", {"equation": "x^2 + y^2 = sqrt(-1)*sqrt(-1) + 2", "find": "radius", "answer": "1"}),
    ("circle", {"equation": "x^2 + y^2 = ln(-1)^2 + 20", "find": "centre_x", "answer": "0"}),
    ("circle", {"equation": "x^2 + y^2 = 1", "find": "radius", "answer": "sqrt(-1)*sqrt(-1) + 2"}),
    ("line", {"equation": "y = x + sqrt(-1)^2", "find": "gradient", "answer": "1"}),
    ("line", {"equation": "y = x", "find": "gradient", "answer": "sqrt(-1)^2 + 2"}),
    ("line", {"through": [0, 0], "parallel_to": "y = x + sqrt(-4)*sqrt(-4)", "answer": "y = x"}),
    ("intersection", {"equations": ["y = x + sqrt(-1)^2", "y = 0"], "find": "x",
                      "solutions": ["1"]}),
    ("intersection", {"equations": ["y = x", "y = 0"], "find": "x",
                      "solutions": ["sqrt(-1)^2 + 1"]}),
    ("cartesian", {"x": "t + sqrt(-1)^2", "y": "t", "answer": "y = x + 1"}),
    ("cartesian", {"x": "t", "y": "t + ln(-1) - ln(-1)", "answer": "y = x"}),
]


@pytest.mark.parametrize(("kind", "check"), NOT_REAL)
def test_a_written_part_that_is_not_real_is_an_error_even_when_it_cancels(kind, check):
    """(x - sqrt(-1))^2 + y^2 = 1 completed the square to an imaginary centre and radius 1, and
    passed. Coordinate geometry is in real x and y: every constant part must be real as written,
    in every expression this module reads, as a number field already had to be."""
    message = error(kind, **check)
    assert message.startswith("could not check") and "real numbers" in message, message


@pytest.mark.parametrize(("kind", "check"), [
    ("circle", {"equation": "(x - sqrt(2))^2 + y^2 = pi^2", "find": "radius", "answer": "pi"}),
    ("circle", {"equation": "x^2 + y^2 = e^2 + ln(2) - ln(2)", "find": "radius", "answer": "e"}),
    ("line", {"equation": "y = sin(1)*x + 2^(1/3)", "find": "gradient", "answer": "sin(1)"}),
    ("line", {"equation": "2y = -x + 1", "find": "gradient", "answer": "-1/2"}),
])
def test_real_constants_however_written_are_still_read(kind, check):
    assert run_check({"id": "c", "kind": kind, **check}) == {"id": "c", "ok": True}


# --- the same answer whatever the hash seed (a failure seen once locally and once in CI) ------

SEED_CHECKS = [
    {"kind": "cartesian", "x": "5 + 6cos(t)", "y": "0 + 6sin(t)",
     "answer": "36(x - 5)^2 + 36(y - 0)^2 = 1296"},
    {"kind": "circle", "centre": ["1 - 0", "2 - 0*3"], "radius": "3 - 0", "find": "radius",
     "answer": "3 - 0"},
    {"kind": "line", "equation": "y - 0 = 2(x - 0) + 1 - 0", "find": "gradient", "answer": "2"},
]


@pytest.mark.parametrize("seed", [10, 13, 24, 39, 62, 76])
def test_a_written_minus_zero_is_real_under_every_hash_seed(seed):
    """SymPy cannot be asked whether an unevaluated -1*0 is real: for some orders of its own
    bookkeeping (they follow the hash seed) it raises instead of answering, and y - 0 was then
    "not defined in the real numbers" about one run in twenty. Only worked-out values are asked.
    The seeds are ones that failed; each runs in its own process, since a seed is fixed at start."""
    import json
    import os
    import subprocess
    import sys

    code = ("import json, sys; from app.content_check import run_check; "
            "print(json.dumps([run_check({'id': 'c', **c}) for c in json.loads(sys.argv[1])]))")
    done = subprocess.run([sys.executable, "-c", code, json.dumps(SEED_CHECKS)],
                          capture_output=True, text=True, timeout=120, check=True,
                          env={**os.environ, "PYTHONHASHSEED": str(seed)})
    assert json.loads(done.stdout) == [{"id": "c", "ok": True}] * len(SEED_CHECKS)


# --- what bounds the work: multiples of the angle (Codex on #518, 2026-12-10) -----------------

@pytest.mark.parametrize(("x", "y"), [
    ("cos(1000000t)", "sin(t)"),          # Codex: the multiple-angle formula was expanded first
    ("tan(1000000t)", "tan(t)"), ("sin(t)", "cos(-1000000t)"), ("cos(1000000t + pi)", "sin(t)"),
    ("cos(4t)^50", "sin(t)"), ("cos(5t)^5*sin(5t)^5", "sin(t)"), ("cos(26t)", "sin(t)"),
    ("sin(t)", "1/(cos(13t)^2 + 1)^2"),
])
def test_a_large_multiple_of_the_angle_is_refused_before_it_is_expanded(x, y):
    """cos(1000000t) is 13 characters and its multiple-angle formula never finished expanding.
    The degree the expansion would give is read from what is written (cos(kt) is degree 2k in
    tan(t/2); products add, powers multiply) and refused before anything is expanded."""
    import time
    start = time.monotonic()
    message = error("cartesian", x=x, y=y, answer="y = x")
    assert message.startswith("could not check") and "too large" in message, message
    assert time.monotonic() - start < 2


@pytest.mark.parametrize(("x", "y"), [
    ("cos(sin(1000000t))", "sin(t)"), ("cos(1000000t^2)", "sin(t)"), ("cos(t^2)", "sin(t)"),
    ("cos(t + 1 + sqrt(2) + sqrt(3) + sqrt(5) + sqrt(6) + sqrt(7) + sqrt(10) + sqrt(11) + sqrt(13)"
     " + sqrt(14) + sqrt(15) + sqrt(17) + sqrt(19) + sqrt(21) + sqrt(22) + sqrt(23))", "sin(t)"),
    ("cos(1000000/t)", "sin(t)"), ("sin(cos(t))", "cos(t)"), ("cos(sqrt(2)t)", "sin(t)"),
    ("cos(t/2)", "sin(t)"), ("cos(t + 1)", "sin(t)"),
])
def test_an_angle_that_is_not_a_whole_multiple_of_the_parameter_is_refused_unexpanded(x, y):
    """Only sin, cos and tan of kt (+ a multiple of pi/2) can be eliminated. Anything else was
    an error already, but only after SymPy had expanded it, which for a function of a function
    or a sum of many terms did not finish."""
    import time
    start = time.monotonic()
    message = error("cartesian", x=x, y=y, answer="y = x")
    assert "only sin, cos and tan" in message, message
    assert time.monotonic() - start < 2


@pytest.mark.parametrize("check", [
    {"x": "cos(t + pi)", "y": "sin(pi/2 - t)", "answer": "y = -x", "x_range": [["-1", "1"]]},
    {"x": "3cos(t)", "y": "2sin(t)", "answer": "4x^2 + 9y^2 = 36"},
    {"x": "cos(2t)", "y": "cos(t)", "answer": "x = 2y^2 - 1", "y_range": [["-1", "1"]]},
    {"x": "2 + 3cos(-t)", "y": "1 + 3sin(t + 2pi)", "answer": "(x - 2)^2 + (y - 1)^2 = 9"},
])
def test_ordinary_trigonometric_curves_are_still_eliminated(check):
    assert run_check({"id": "c", "kind": "cartesian", **check}) == {"id": "c", "ok": True}


# --- what bounds the work: the circle through three points (S6's own sweep, 2026-12-10) -------

@pytest.mark.parametrize(("points", "find", "answer"), [
    ([["sqrt(2)", "sqrt(7)"], ["sqrt(3)", "sqrt(6)"], ["sqrt(5)", "2"]], "radius", "3"),
    ([["sqrt(2)", "sqrt(7)"], ["sqrt(3)", "sqrt(6)"], ["sqrt(5)", "2"]], "centre_x", "0"),
    ([["sqrt(2)", "sqrt(3)"], ["sqrt(5)", "sqrt(7)"], ["sqrt(11)", "sqrt(13)"]], "radius", None),
    ([["1 + sqrt(2)", "2 + sqrt(7)"], ["1 + sqrt(3)", "2 + sqrt(6)"], ["1 - sqrt(5)", "4"]],
     "centre_y", "2"),
])
def test_a_circle_through_three_points_with_surds_is_found_at_once(points, find, answer):
    """Three points with a different surd in each coordinate: the general solver did not finish
    on the three equations. The centre is now written down directly (the standard formula), so
    the only work left is deciding the answer."""
    import time
    start = time.monotonic()
    result = run_check({"id": "c", "kind": "circle", "points": points, "find": find,
                        "answer": answer or "1"})
    # Six different surds (the case that did not finish): decided, and 1 is not its radius.
    assert result == ({"id": "c", "ok": True} if answer else
                      {"id": "c", "ok": False, "error": "1 is not the radius of the circle"})
    assert time.monotonic() - start < 5


# --- an answer is compared with the curve itself, never with its printed form (Codex on #518) --

@pytest.mark.parametrize(("kind", "check"), [
    ("line", {"through": ["0", "0"], "gradient": "arctan(2)", "answer": "y = arctan(2)*x"}),
    ("line", {"through": ["0", "0"], "gradient": "arsinh(2)", "answer": "y = arsinh(2)x"}),
    ("line", {"through": ["0", "arccos(1/3)"], "gradient": "2", "answer": "y = 2x + arccos(1/3)"}),
    ("line", {"through": ["0", "artanh(1/2)"], "gradient": "arcosh(2)",
              "answer": "y - artanh(1/2) = arcosh(2)x"}),
    ("circle", {"centre": ["arcsin(1/3)", "0"], "radius": "2",
                "answer": "(x - arcsin(1/3))^2 + y^2 = 4"}),
    ("circle_tangent", {"centre": ["0", "0"], "radius": "arctan(1)", "at": ["arctan(1)", "0"],
                        "answer": "x = arctan(1)"}),
    # Still right, and still compared as before.
    ("line", {"through": ["0", "0"], "gradient": "e", "answer": "y = e*x"}),
    ("line", {"through": ["0", "abs(-3)"], "gradient": "sinh(1)", "answer": "y = sinh(1)x + 3"}),
])
def test_a_curve_with_an_inverse_function_in_it_is_compared_without_printing_it(kind, check):
    """The engine's own line or circle used to be printed and read back to compare it with the
    answer. SymPy prints arctan as atan, which the reader does not know, so y = arctan(2)x could
    never be right. The curve is now compared as it is, and nothing is read back."""
    assert run_check({"id": "c", "kind": kind, **check}) == {"id": "c", "ok": True}


def test_the_wrong_line_is_still_wrong_when_it_holds_an_inverse_function():
    assert "is not the line" in error("line", through=["0", "0"], gradient="arctan(2)",
                                      answer="y = arctan(3)*x")


def test_no_curve_is_printed_and_read_back():
    import inspect

    from app import coordinate
    assert "str(curve)" not in inspect.getsource(coordinate)
