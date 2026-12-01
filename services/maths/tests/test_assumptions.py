"""Unstated assumptions, made explicit (Codex review of #493, sixth round, and S6's own audit).

Each test names an assumption a check used to make silently, and shows that the check now proves
it or refuses. The standing rule: a sample can show a failure; it never proves a pass.
"""
import pytest

from app.content_check import run_check


def ok(kind: str, **check) -> bool:
    return run_check({"id": "a", "kind": kind, **check})["ok"]


def error(kind: str, **check) -> str:
    result = run_check({"id": "a", "kind": kind, **check})
    assert not result["ok"] and result["error"].startswith("could not check"), result
    return result["error"]


# --- differentiable everywhere? ----------------------------------------------------------------

def test_a_corner_is_a_change_of_direction_for_the_inverse():
    corner = {"function": "abs(x - 1)", "domain": ["-10", "2"]}
    assert "one to one" in error("inverse", **corner, answer="1 - x")
    assert "one to one" in error("inverse", **corner, at="1", answer="0")
    assert ok("inverse", **corner, domain_point="0", answer="1 - x")
    assert ok("inverse", **corner, domain_point="0", at="3", answer="-2")
    assert not ok("inverse", **corner, domain_point="0", answer="x + 1")
    assert ok("inverse", function="abs(x - 1)", domain_point="5", answer="x + 1")
    assert "domain_point" in error("inverse", **corner, domain_point="1", answer="1 - x")


def test_a_cusp_is_a_change_of_direction_too():
    assert "one to one" in error("inverse", function="sqrt(abs(x))", at="2", answer="4")
    assert ok("inverse", function="sqrt(abs(x))", domain_point="1", at="2", answer="4")
    assert ok("inverse", function="sqrt(abs(x))", domain_point="-1", at="2", answer="-4")


def test_a_gradient_asked_for_at_a_corner_is_an_error():
    assert "not defined" in error("derivative", function="abs(x - 1)", at="1", answer="0")
    assert "not defined" in error("tangent", function="abs(x)", at="0", answer="0")
    assert ok("derivative", function="abs(x - 1)", at="3", answer="1")


def test_stationary_points_do_not_include_corners():
    assert ok("derivative_roots", function="abs(x^2 - 1)", solutions=["0"])
    assert not ok("derivative_roots", function="abs(x^2 - 1)", solutions=["-1", "0", "1"])


# --- a solver whose solution set might be incomplete? ------------------------------------------

def test_stationary_points_of_a_periodic_function_are_proved_complete_on_the_interval():
    wave = {"function": "sin(x)^3 - sin(x)", "interval": ["0", "2pi"]}
    full = run_check({"id": "a", "kind": "derivative_roots", **wave, "solutions": ["pi/2"]})
    # Whatever the solver returns, a partial set is never accepted as the whole set.
    assert not full["ok"]
    assert "interval" in error("derivative_roots", function="x + 2cos(x)", solutions=["pi/6"])
    assert ok("derivative_roots", function="x + 2cos(x)", interval=["0", "pi"],
              solutions=["pi/6", "5pi/6"])
    assert not ok("derivative_roots", function="x + 2cos(x)", interval=["0", "pi"],
                  solutions=["pi/6"])
    # Polynomials, fractions of them and exponential factors are settled by algebra alone.
    assert ok("derivative_roots", function="x e^x", solutions=["-1"])
    assert ok("derivative_roots", function="x^3 - 3x", solutions=["1", "-1"])
    assert ok("derivative_roots", function="x + 1/x", solutions=["1", "-1"])


def test_an_inverse_of_a_periodic_function_is_proved_one_to_one_on_its_domain():
    assert "one to one" in error("inverse", function="sin(x)^3 - sin(x)", domain=["0", "2pi"],
                                 at="0", answer="0")
    assert ok("inverse", function="sin(x)", domain=["-pi/2", "pi/2"], at="1/2", answer="pi/6")


def test_only_real_roots_means_roots_known_to_be_real():
    assert ok("solve", equation="x^3 = 8", solutions=["2"], real=True)
    assert not ok("solve", equation="x^3 = 8", solutions=["2", "-2"], real=True)


# --- a finite sample standing in for a proof? --------------------------------------------------

def test_an_inverse_expression_is_proved_to_land_on_the_branch():
    # g(f(a)) = a at a few sampled points is not a proof: the inverse's values must all lie on
    # the branch, which the engine shows from the range of g over the branch's image.
    assert ok("inverse", function="x^2", domain_point="3", answer="sqrt(x)")
    assert not ok("inverse", function="x^2", domain_point="3", answer="-sqrt(x)")
    assert ok("inverse", function="(x - 2)^2 + 1", domain_point="5", answer="2 + sqrt(x - 1)")
    assert not ok("inverse", function="(x - 2)^2 + 1", domain_point="5",
                  answer="2 - sqrt(x - 1)")
    assert ok("inverse", function="e^x", answer="ln(x)")
    assert ok("inverse", function="1/x", answer="1/x")


def test_dy_dx_on_a_curve_is_compared_by_algebra_not_on_solved_branches():
    circle = {"equation": "x^2 + y^2 = 25"}
    assert ok("implicit_derivative", **circle, answer="-x/y")
    assert ok("implicit_derivative", **circle, answer="-x y/(25 - x^2)")       # equal on the curve
    assert not ok("implicit_derivative", **circle, answer="x/y")
    assert not ok("implicit_derivative", **circle, answer="-x/y + (x^2 + y^2 - 24)")
    assert "could not compare" in error("implicit_derivative", equation="sin(y) + e^y = x",
                             answer="1/(cos(y) + e^y) + (sin(y) + e^y - x)^2")
    assert ok("implicit_derivative", equation="sin(y) + e^y = x", answer="1/(cos(y) + e^y)")


# --- defined at every point used? continuous on the interval? ----------------------------------

def test_an_integral_must_be_defined_wherever_the_function_is_unless_the_item_says_where():
    assert ok("integral", function="1/x", answer="ln(abs(x)) + c")
    assert "domain" in error("integral", function="1/x", answer="ln(x) + c")
    assert ok("integral", function="1/x", answer="ln(x) + c", domain=["0", None])
    assert "domain" in error("integral", function="1/x", answer="ln(x) + c", domain=["-5", None])
    assert ok("integral", function="1/(x - 1)", answer="ln(x - 1) + c", domain=["1", None])
    assert ok("integral", function="1/(x - 1)", answer="ln(1 - x) + c", domain=[None, "1"])
    assert "domain" in error("integral", function="1/(x - 1)", answer="ln(1 - x) + c",
                             domain=["1", None])
    assert ok("integral", function="2x", answer="x^2 + c")
    assert ok("integral", function="1/sqrt(x)", answer="2sqrt(x) + c")


def test_a_definite_integral_needs_the_function_defined_and_unbroken_all_the_way():
    assert "not defined" in error("integral", function="1/(x - 1)^2", lower="0", upper="2",
                                  answer="-2")
    assert "not defined" in error("integral", function="tan(x)", lower="0", upper="2",
                                  answer="0")
    assert ok("integral", function="abs(x)", lower="-1", upper="1", answer="1")


def test_two_stretches_that_share_even_one_value_are_not_one_to_one():
    # x*sqrt(x^2 - 1) sends both -1 and 1 to 0: its two stretches' images meet at one value.
    assert "one to one" in error("inverse", function="x*sqrt(x^2 - 1)", at="2*sqrt(3)", answer="2")
    assert ok("inverse", function="x*sqrt(x^2 - 1)", at="2*sqrt(3)", answer="2", domain_point="3")
    assert ok("inverse", function="1/x", answer="1/x")


# --- the answer AS WRITTEN is defined wherever the right answer is (seventh round) -------------

def wrong(kind: str, **check) -> str:
    result = run_check({"id": "a", "kind": kind, **check})
    assert not result["ok"] and not result["error"].startswith("could not check"), result
    return result["error"]


def test_an_inverse_as_written_is_defined_across_the_whole_image_on_every_path():
    # x/sqrt(x) reads as sqrt(x) but is not defined at 0, and the image of x^2 on x >= 0 has 0.
    assert "not defined" in wrong("inverse", function="x^2", domain_point="1", answer="x/sqrt(x)")
    assert ok("inverse", function="x^2", domain_point="1", answer="sqrt(x)")
    assert "not defined" in wrong("inverse", function="x^3", answer="x^(4/3)/x")
    assert ok("inverse", function="x^3", answer="x^(1/3)")


@pytest.mark.parametrize("kind, check, written, removable", [
    ("derivative", {"function": "x^2"}, "2x", "2x^2/x"),
    ("derivative", {"function": "sin(x)"}, "cos(x)", "x*cos(x)/x"),
    ("tangent", {"function": "x^2", "at": "1"}, "2x - 1", "(2x^2 - x)/x"),
    ("compose", {"functions": {"f": "x + 1", "g": "x^2"}, "composite": "fg"}, "x^2 + 1",
     "(x^3 + x)/x"),
    ("parametric_derivative", {"x": "2t", "y": "t^2 + t^3"}, "t + 3t^2/2", "(t^2 + 3t^3/2)/t"),
    ("partial_fractions", {"expression": "1/((x - 1)(x + 2))"},
     "1/(3(x - 1)) - 1/(3(x + 2))", "x/(3x(x - 1)) - 1/(3(x + 2))"),
])
def test_an_answer_with_a_point_removed_is_not_the_answer(kind, check, written, removable):
    assert ok(kind, **check, answer=written)
    assert "not defined" in wrong(kind, **check, answer=removable)


def test_answers_that_are_undefined_only_where_the_right_answer_is_still_pass():
    assert ok("derivative", function="ln(x)", answer="1/x")
    assert ok("derivative", function="tan(x)", answer="1/cos(x)^2")
    assert ok("derivative", function="sqrt(x)", answer="1/(2sqrt(x))")
    assert ok("derivative", function="abs(x)", answer="abs(x)/x")
    assert ok("compose", functions={"f": "1/x", "g": "1/x"}, composite="fg", answer="x")
    assert ok("parametric_derivative", x="t^2", y="t^3", answer="3t/2")


# --- live marking reads an item the way content checking does (seventh round) ------------------

def test_working_reads_e_and_real_letters_when_the_item_says_so():
    from app.working import check_working
    assert check_working(["exp(x)"], {"expression": "e^x", "euler": True}).final_answer_correct
    assert not check_working(["exp(x)"], {"expression": "e^x"}).final_answer_correct
    assert check_working(["abs(x)"], {"expression": "sqrt(x^2)", "real": True}).final_answer_correct
    assert not check_working(["abs(x)"], {"expression": "sqrt(x^2)"}).final_answer_correct
    assert check_working(["ln(e^2) = x", "x = 2"], {"solutions": ["2"], "euler": True}
                         ).final_answer_correct


def test_a_live_check_tries_another_way_of_writing_the_answer_and_a_near_miss():
    # "live" says how content checking read the item; "expected" is what live marking is sent.
    a_level = {"euler": True, "real": True}
    live = {"id": "a", "kind": "working", "live": a_level, "lines": ["2e^(3x)"]}
    assert run_check({**live, "expected": {"expression": "2e^(3x)", **a_level}})["ok"]
    # Sent without the item's reading, the same answer written as exp() would be marked wrong.
    result = run_check({**live, "expected": {"expression": "2e^(3x)"}})
    assert not result["ok"] and "written another way" in result["error"]
    assert run_check({"id": "a", "kind": "working", "live": {}, "lines": ["x^2 + c"],
                      "expected": {"expression": "x^2 + c"}})["ok"]
    # An answer held to a form is checked against the near miss only.
    assert run_check({"id": "a", "kind": "working", "live": {}, "lines": ["(x + 1)(x + 2)"],
                      "expected": {"expression": "(x + 1)(x + 2)", "form": "factorised"}})["ok"]


# --- a restricted part that becomes a constant is still checked (eighth round) -----------------

def test_a_composite_that_is_defined_nowhere_is_an_error_not_a_pass():
    # f(g(x)) = sqrt(-1)^2: reads as -1, but sqrt(-1) is not real, so fg has no values at all.
    nowhere = {"functions": {"f": "sqrt(x)^2", "g": "-1"}, "composite": "fg"}
    assert "not defined in the real numbers" in error("compose", **nowhere, answer="-1")
    assert "could not check" in error("compose", **nowhere, at="2", answer="-1")
    assert ok("compose", functions={"f": "sqrt(x)^2", "g": "4"}, composite="fg", answer="4")


@pytest.mark.parametrize("kind, check", [
    ("derivative", {"function": "x + sqrt(-1)^2", "answer": "1"}),
    ("derivative", {"function": "x^2", "answer": "2x + ln(-1) - ln(-1)"}),
    ("integral", {"function": "2x", "answer": "x^2 + sqrt(-4)^2 + c"}),
    ("inverse", {"function": "x^3", "answer": "x^(1/3) + sqrt(-1)^2 + 1"}),
    ("tangent", {"function": "x^2", "at": "1", "answer": "2x - 2 - sqrt(-1)^2"}),
    ("parametric_derivative", {"x": "2t", "y": "t^2", "answer": "t + 1 + sqrt(-1)^2"}),
])
def test_a_constant_part_that_is_not_real_is_never_dropped(kind, check):
    assert "not defined in the real numbers" in error(kind, **check)


# --- a non-number in any input is refused everywhere (standing rule, 2026-12-01) ----------------

Z = "1/0"


@pytest.mark.parametrize("kind, check", [
    ("derivative", {"function": "x^2 + 1/0", "answer": "2x"}),
    ("derivative", {"function": "x^2", "answer": "2x + 1/0"}),
    ("derivative", {"function": "x^2", "at": Z, "answer": "1"}),
    ("derivative", {"function": "x^2", "at": "1", "answer": Z}),
    ("derivative", {"function": "x^2", "at": "0/0", "answer": "0"}),
    ("integral", {"function": "x", "lower": Z, "upper": "1", "answer": "1"}),
    ("integral", {"function": "x", "lower": "0", "upper": Z, "answer": "1"}),
    ("integral", {"function": "2x", "answer": "x^2 + c", "domain": [Z, None]}),
    ("integral", {"function": "2x", "answer": "x^2 + c + 0/0"}),
    ("compose", {"functions": {"f": "x + 1", "g": Z}, "composite": "fg", "answer": "1"}),
    ("compose", {"functions": {"f": "x + 1", "g": "x"}, "composite": "fg", "at": Z, "answer": "1"}),
    ("inverse", {"function": "x^3", "answer": "x^(1/3)", "domain": [Z, "2"]}),
    ("inverse", {"function": "x^3", "answer": "x^(1/3)", "domain_point": Z}),
    ("inverse", {"function": "x^3", "at": Z, "answer": "1"}),
    ("partial_fractions", {"expression": "1/((x - 1)(x + 2)) + 1/0", "answer": "1/(x - 1)"}),
    ("derivative_roots", {"function": "x^2", "solutions": [Z]}),
    ("derivative_roots", {"function": "x^2", "solutions": ["0"], "interval": [Z, "1"]}),
    ("tangent", {"function": "x^2", "at": Z, "answer": "2x - 1"}),
    ("implicit_derivative", {"equation": "x^2 + y^2 = 25", "point": [Z, "4"], "answer": "1"}),
    ("implicit_derivative", {"equation": "x^2 + y^2 = 25 + 1/0", "answer": "-x/y"}),
    ("parametric_derivative", {"x": "t^2", "y": "t^3", "at": Z, "answer": "0"}),
    ("parametric_derivative", {"x": "t^2 + 1/0", "y": "t^3", "answer": "3t/2"}),
])
def test_a_value_that_is_not_a_number_is_refused_in_every_input(kind, check):
    assert "not a number" in error(kind, **check)


def test_infinity_and_nan_cannot_be_typed_at_all():
    assert "Unknown name" in error("derivative", function="x^2", at="oo", answer="1")
    assert "Unknown name" in error("derivative", function="x^2", at="nan", answer="1")


# --- what bounds the work? (standing rule, 2026-12-01) ------------------------------------------

def test_oversized_input_is_refused_before_any_work_is_done():
    import time
    start = time.monotonic()
    assert "longer than" in error("derivative", function=" + ".join(["x^2"] * 60), answer="1")
    assert "Exponents larger" in error("derivative", function="(x + 1)^999", answer="1")
    assert "order must be" in error("derivative", function="x^2", order=11, answer="0")
    # Functions put inside each other multiply their powers: refused from the powers alone.
    assert "too large" in error("compose", functions={"f": "x^9 + 1"}, composite="fff",
                                answer="x")
    assert "too large" in error("compose", functions={"f": "x^2 + x + 1/x"},
                                composite="ffffff", answer="x")
    assert "at most" in error("compose", functions={"f": "x + 1"}, composite="fffffff",
                              answer="x + 7")
    # An integral by parts fifty times over is not attempted.
    assert "too large" in error("integral", function="x^50*sin(x)", lower="0", upper="1",
                                answer="1")
    assert time.monotonic() - start < 5
    assert ok("compose", functions={"f": "x^3", "g": "x^2 + 1"}, composite="fg",
              answer="(x^2 + 1)^3")
    assert ok("integral", function="x^2*sin(x)", lower="0", upper="pi", answer="pi^2 - 4")
