"""Vectors in matrix mode (workstream S6, in S7's matrix reader by the lead's ruling 2026-12-11).

Four gaps reported from the Further Maths vectors items:

1. no magnitude, square root, modulus or inverse cosine on the numbers a matrix expression gives,
   so an angle or a distance could not be worked from the vectors themselves;
2. ``matrix_value`` could not name the matrices of a question (``matrix_choice`` could);
3. no check for a typed equation of a line; 4. nor of a plane.
"""
import pytest

from app.content_check import run_check
from app.matrices import NotDefined, evaluate, matrix_equal
from app.working import check_working

U, V = "[[1], [2], [2]]", "[[2], [-1], [2]]"


def refused(result: dict) -> bool:
    return not result["ok"] and result["error"].startswith("could not check")


def wrong(result: dict) -> bool:
    return not result["ok"] and not result["error"].startswith("could not check")


def value(**fields) -> dict:
    return run_check({"id": "v", "kind": "matrix_value", **fields})


# --- 1. numbers worked from vectors -------------------------------------------------------------

@pytest.mark.parametrize("expression, same_as", [
    ("norm([[3], [4]])", "5"),
    ("norm([[1, 2, 2]])", "3"),                       # a row vector too
    ("norm([[1], [1]])", "sqrt(2)"),
    ("norm([[1/2], [-1/2]])", "sqrt(2)/2"),
    ("norm(2*[[3], [4]])", "10"),
    ("norm([[3], [4]] - [[0], [8]])", "5"),            # a distance
    ("sqrt(16)", "4"),
    ("sqrt(det([[2, 0], [0, 8]]))", "4"),
    ("sqrt(entry([[9, 1], [1, 1]], 1, 1))", "3"),
    ("sqrt(2)*sqrt(8)", "4"),
    ("abs(-3)", "3"),
    ("abs(det([[1, 2], [3, 4]]))", "2"),
    ("arccos(1/2)", "pi/3"),
    ("arccos(0)", "pi/2"),
    ("arccos(-1)", "pi"),
    ("180*arccos(1/2)/pi", "60"),
    ("2*pi", "pi + pi"),
])
def test_numbers_are_worked_from_vectors(expression, same_as):
    assert matrix_equal(expression, same_as)


def test_the_angle_between_two_vectors_is_worked_from_the_vectors():
    cosine = "entry(u^T*v, 1, 1)/(norm(u)*norm(v))"
    names = {"u": evaluate(U), "v": evaluate(V)}
    assert evaluate(cosine, names) == evaluate("4/9")
    assert value(where={"u": U, "v": V}, expression=f"180*arccos({cosine})/pi", answer="63.6",
                 decimal_places=1)["ok"]
    assert wrong(value(where={"u": U, "v": V}, expression=f"180*arccos({cosine})/pi",
                       answer="63.7", decimal_places=1))


@pytest.mark.parametrize("expression", [
    "norm([[1, 2], [3, 4]])",          # not a vector
    "norm(5)", "norm()", "norm([[1], [2]], [[3], [4]])",
    "sqrt([[4]])", "abs([[1], [-2]])", "arccos([[1]])",
    "sqrt()", "sqrt(4, 9)", "arccos(1, 2)",
    "norm([[x], [3]])",                # a letter: its square root is not settled
    "sqrt(x)", "arccos(x)",
    "norm", "sqrt",
])
def test_what_these_functions_cannot_take_is_an_error(expression):
    with pytest.raises(ValueError):
        evaluate(expression)


@pytest.mark.parametrize("expression", ["sqrt(-4)", "sqrt(det([[0, 1], [1, 0]]))", "arccos(2)",
                                        "arccos(-3/2)", "arccos(1/0)", "sqrt(1/0)"])
def test_a_number_outside_what_the_function_takes_has_no_value(expression):
    with pytest.raises(NotDefined):
        evaluate(expression)


def test_a_modulus_of_a_letter_is_still_an_expression():
    assert matrix_equal("abs(x)*abs(x)", "abs(x)^2")
    assert not matrix_equal("abs(x)", "x")


def test_what_the_reader_read_before_is_read_the_same():
    assert matrix_equal("[[1, 2], [3, 4]]^-1", "[[-2, 1], [3/2, -1/2]]")
    assert matrix_equal("p*[[1], [2]]", "[[p], [2p]]")          # p and i are still letters
    assert matrix_equal("i*[[1], [2]]", "[[i], [2i]]")
    with pytest.raises(ValueError):
        evaluate("pq")                                           # as before: not a name


# --- 2. matrix_value names the matrices of a question -------------------------------------------

def test_a_value_check_names_its_matrices():
    assert value(where={"u": U}, expression="norm(u)", answer="3")["ok"]
    assert value(where={"A": "[[1, 2], [3, 4]]", "B": "A^2"}, expression="det(B)", answer="4")["ok"]
    assert wrong(value(where={"u": U}, expression="norm(u)", answer="4"))
    assert value(where={"u": U, "v": V}, expression="u + v", answer="[[3], [1], [4]]")["ok"]


def test_the_names_belong_to_the_question_not_to_the_answer():
    # A typed answer that only repeats the question is not its value.
    assert not value(where={"u": U}, expression="norm(u)", answer="norm(u)")["ok"]
    assert not value(where={"u": U, "v": V}, expression="u + v", answer="u + v")["ok"]


@pytest.mark.parametrize("where", [
    {"uv": U}, {"1": U}, {"u": 3}, ["u"], "u", {"u": "[[1], [2]"}, {"u": "v + 1"},
    {name: "[[1]]" for name in "abcdefghijk"},        # more than ten
    {"u": "[[1, 2], [3, x]]^-1"},                     # an inverse that depends on a letter
])
def test_a_bad_where_is_refused(where):
    assert refused(value(where=where, expression="norm(u)", answer="3"))


def test_working_in_matrix_mode_reads_the_named_matrices_in_the_expected_expression():
    result = check_working(["[[3], [1], [4]]"], {"mode": "matrix", "expression": "u + v",
                                                  "where": {"u": U, "v": V}})
    assert result.final_answer_correct is True
    result = check_working(["[[3], [1], [5]]"], {"mode": "matrix", "expression": "u + v",
                                                  "where": {"u": U, "v": V}})
    assert result.final_answer_correct is False


# --- 3. a typed equation of a line ---------------------------------------------------------------

LINE = "[[1], [2], [3]] + t*[[2], [0], [-1]]"


def line(answer: str, **fields) -> dict:
    return run_check({"id": "l", "kind": "line_equation", "line": LINE, "answer": answer, **fields})


@pytest.mark.parametrize("answer", [
    "[[1], [2], [3]] + t*[[2], [0], [-1]]",
    "r = [[1], [2], [3]] + t*[[2], [0], [-1]]",
    "r = [[1], [2], [3]] + s*[[2], [0], [-1]]",            # any letter for the parameter
    "[[3], [2], [2]] + t*[[2], [0], [-1]]",                # any point on the line
    "[[-1], [2], [4]] + t*[[2], [0], [-1]]",
    "[[1], [2], [3]] + t*[[-4], [0], [2]]",                # any multiple of the direction but 0
    "[[1], [2], [3]] + t*[[1], [0], [-1/2]]",
    "[[1 + 2t], [2], [3 - t]]",                            # written as one vector
    "[[2], [0], [-1]]*k + [[5], [2], [1]]",
    "[[1], [2], [3]] - t*[[2], [0], [-1]]",
    "[[1], [2], [3]] + (2t + 1)*[[2], [0], [-1]]",
])
def test_any_point_on_the_line_and_any_multiple_of_the_direction_is_the_same_line(answer):
    assert line(answer)["ok"]


@pytest.mark.parametrize("answer", [
    "[[1], [2], [3]] + t*[[2], [0], [1]]",                 # another direction
    "[[1], [2], [4]] + t*[[2], [0], [-1]]",                # a parallel line through another point
    "[[1], [2], [3]] + t*[[0], [0], [0]]",                 # no direction at all
    "[[1], [2], [3]]",                                     # a point, not a line
    "[[1], [2], [3]] + t^2*[[2], [0], [-1]]",              # half the line
    "[[1], [2], [3]] + t^3*[[2], [0], [-1]]",              # not a point plus a multiple of a direction
    "[[1], [2], [3]] + s*[[2], [0], [-1]] + t*[[0], [1], [0]]",    # a plane
    "[[1], [2]] + t*[[2], [0]]",                           # the wrong size
    "[[1, 2, 3]] + t*[[2, 0, -1]]",                        # a row where the line is a column
    "5", "t",
])
def test_what_is_not_that_line_is_wrong(answer):
    assert wrong(line(answer))


@pytest.mark.parametrize("answer", ["", "r =", "[[1], [2], [3]] + t*", "x = y = z",
                                    "rr = [[1], [2], [3]] + t*[[2], [0], [-1]]",
                                    "[[1], [2], [3]] + t*[[2], [0], [-1]]/0"])
def test_an_answer_that_cannot_be_read_is_refused(answer):
    assert refused(line(answer))


def test_the_expected_line_may_use_named_vectors_and_its_own_parameter():
    named = {"line": "a + s*(b - a)", "parameter": "s",
             "where": {"a": "[[1], [2], [3]]", "b": "[[3], [2], [2]]"}}
    assert run_check({"id": "l", "kind": "line_equation", **named,
                      "answer": "r = [[3], [2], [2]] + t*[[4], [0], [-2]]"})["ok"]
    assert wrong(run_check({"id": "l", "kind": "line_equation", **named,
                            "answer": "r = [[3], [2], [2]] + t*[[4], [0], [2]]"}))
    # The names are the question's: an answer that repeats them is not an equation of the line.
    assert not run_check({"id": "l", "kind": "line_equation", **named,
                          "answer": "a + t*(b - a)"})["ok"]


@pytest.mark.parametrize("fields", [
    {"line": "[[1], [2], [3]]"},                                   # no parameter in it
    {"line": "[[1], [2], [3]] + t*[[0], [0], [0]]"},               # no direction
    {"line": "[[1], [2], [3]] + t^2*[[2], [0], [-1]]"},
    {"line": "[[1], [2], [3]] + t*[[k], [0], [-1]]"},              # another letter
    {"line": "[[1, 2], [3, 4]] + t*[[1, 0], [0, 1]]"},             # not a vector
    {"line": LINE, "parameter": "tt"}, {"line": LINE, "parameter": 3},
    {"line": LINE, "parameter": "s"},                              # not the letter the line uses
    {"line": "5"}, {},
])
def test_a_badly_stated_line_is_refused(fields):
    assert refused(run_check({"id": "l", "kind": "line_equation",
                              "answer": "[[1], [2], [3]] + t*[[2], [0], [-1]]", **fields}))


def test_a_line_in_the_plane_is_checked_the_same_way():
    plane_line = {"id": "l", "kind": "line_equation", "line": "[[0], [1]] + t*[[1], [2]]"}
    assert run_check({**plane_line, "answer": "r = [[1], [3]] + s*[[-2], [-4]]"})["ok"]
    assert wrong(run_check({**plane_line, "answer": "r = [[1], [3]] + s*[[2], [1]]"}))


# --- 4. a typed equation of a plane --------------------------------------------------------------

def plane(answer: str, **fields) -> dict:
    return run_check({"id": "p", "kind": "plane_equation", "plane": "2x + 3y - z = 5",
                      "answer": answer, **fields})


@pytest.mark.parametrize("answer", [
    "2x + 3y - z = 5", "4x + 6y - 2z = 10", "-2x - 3y + z = -5", "x + 3y/2 - z/2 = 5/2",
    "2x + 3y = z + 5", "z = 2x + 3y - 5", "2x + 3y - z - 5 = 0", "5 = 2x + 3y - z",
    "2(x - 1) + 3(y - 1) - (z - 0) = 0",                       # through a point, not multiplied out
])
def test_a_plane_is_the_same_plane_times_any_number_but_zero(answer):
    assert plane(answer)["ok"]


@pytest.mark.parametrize("answer", [
    "2x + 3y - z = 6",              # parallel
    "2x + 3y + z = 5", "2x + 3y = 5", "x + y + z = 5", "2x + 3y - z = -5",
    "0 = 0", "5 = 5", "x = x",      # every point, or none
    "2x + 3y - z",                  # not an equation
    "2x + 3y - z = 5 + k",          # another letter
    "2x^2 + 3y - z = 5", "x*y + z = 5", "2x + 3y - z = 5/x",
])
def test_what_is_not_that_plane_is_wrong(answer):
    assert not plane(answer)["ok"]


def test_a_plane_may_be_stated_by_a_normal_and_a_point_on_it():
    stated = {"id": "p", "kind": "plane_equation", "normal": "n", "point": "a",
              "where": {"n": "[[2], [3], [-1]]", "a": "[[1], [1], [0]]"}}
    assert run_check({**stated, "answer": "2x + 3y - z = 5"})["ok"]
    assert run_check({**stated, "answer": "-4x - 6y + 2z = -10"})["ok"]
    assert wrong(run_check({**stated, "answer": "2x + 3y - z = 4"}))


@pytest.mark.parametrize("fields", [
    {"plane": "0 = 0"}, {"plane": "2x + 3y - z"}, {"plane": "x^2 + y = 1"}, {"plane": "x + k = 1"},
    {"plane": "5 = 6"}, {},
    {"normal": "[[0], [0], [0]]", "point": "[[1], [1], [0]]"},
    {"normal": "[[2], [3]]", "point": "[[1], [1], [0]]"},
    {"normal": "[[2], [3], [-1]]"},                              # no point
    {"normal": "[[2], [3], [k]]", "point": "[[1], [1], [0]]"},
    {"plane": "x = 1", "normal": "[[1], [0], [0]]", "point": "[[1], [0], [0]]"},   # both
])
def test_a_badly_stated_plane_is_refused(fields):
    assert refused(run_check({"id": "p", "kind": "plane_equation", "answer": "2x + 3y - z = 5",
                              **fields}))


@pytest.mark.parametrize("answer", [
    "2x + 3y - z = 5 + 0/0",            # not a number
    "2x + 3y - z + 1/(x - x) = 5",
    "(2x + 3y - z)*x/x = 5",            # x/x is not 1: the equation says nothing where x = 0
    "2x + 3y - z + y/y = 6",
    "2x + 3y - z = 5 + sqrt(-1) - sqrt(-1)",
])
def test_a_plane_answer_that_is_not_a_number_everywhere_is_refused_not_marked(answer):
    assert refused(plane(answer))


@pytest.mark.parametrize("answer", ["x + 3y/2 - z/2 = 5/2", "(2x + 3y - z)/5 = 1", "0.2x + 0.3y - 0.1z = 0.5"])
def test_a_plane_answer_may_divide_by_a_number(answer):
    assert plane(answer)["ok"]


@pytest.mark.parametrize("stated", ["2x + 3y - z = 5 + 0/0", "(2x + 3y - z)*x/x = 5"])
def test_a_stated_plane_that_is_not_a_number_everywhere_is_refused(stated):
    assert refused(run_check({"id": "p", "kind": "plane_equation", "plane": stated,
                              "answer": "2x + 3y - z = 5"}))


@pytest.mark.parametrize("answer", [
    "(x+y+z+1)^50*(x+2y+z+2)^50*(x+y+3z+3)^50 = 1",      # multiplying this out does not finish
    "(x+y+z)^20*(x+y+z)^20 = 1",
])
def test_a_plane_answer_too_large_to_multiply_out_is_refused_before_any_work(answer):
    assert refused(plane(answer))


@pytest.mark.parametrize("expression, answer", [
    ("cos(0)", "1"), ("ln(1)", "0"), ("arcsin(1/2)*6", "pi"), ("sec(0)", "1"),
    ("arctan(entry([[1, 1]]*[[1], [0]], 1, 1))*4", "pi"),
])
def test_any_function_the_ordinary_reader_knows_takes_a_number_worked_from_matrices(expression, answer):
    """One list of names (equivalence.is_name): the matrix reader keeps none of its own."""
    assert value(expression=expression, answer=answer)["ok"]


@pytest.mark.parametrize("expression", ["ln(0)", "ln(-1)", "arcsin(2)", "tan(pi/2)", "sin(x)", "cos([[1]])"])
def test_such_a_function_has_no_value_outside_the_real_numbers_and_takes_no_letter_or_matrix(expression):
    assert refused(value(expression=expression, answer="1"))


@pytest.mark.parametrize("answer", [
    "x + ln(y) - ln(y) = 1",            # says nothing where y is not positive
    "x + tan(z) - tan(z) = 1",
    "x + sqrt(y) - sqrt(y) = 1",
    "x + 0*|y| = 1",
])
def test_a_plane_answer_with_a_function_of_a_coordinate_is_refused_even_where_it_cancels(answer):
    assert refused(run_check({"id": "p", "kind": "plane_equation", "plane": "x = 1", "answer": answer}))


def test_a_plane_answer_may_hold_a_function_of_a_number():
    assert run_check({"id": "p", "kind": "plane_equation", "plane": "x = 1",
                      "answer": "sqrt(4)*x + ln(1)*y = 2"})["ok"]


@pytest.mark.parametrize("expression", ["norm([[sqrt(-1)], [1]])", "norm([[1], [ln(-1)]])"])
def test_the_magnitude_of_a_vector_with_an_entry_that_is_not_real_has_no_value(expression):
    assert refused(value(expression=expression, answer="0"))


@pytest.mark.parametrize("answer", [
    "[[1], [2], [3]] + s*sqrt(-1)*[[2], [0], [-1]]",              # not a real direction
    "[[1 + 2sqrt(-1)], [2], [3 - sqrt(-1)]] + s*[[2], [0], [-1]]",  # not a real point
])
def test_a_line_answer_with_numbers_that_are_not_real_is_not_the_line(answer):
    assert not run_check({"id": "l", "kind": "line_equation",
                          "line": "[[1], [2], [3]] + t*[[2], [0], [-1]]", "answer": answer})["ok"]


@pytest.mark.parametrize("fields", [
    {"normal": "[[1], [0], [0]]", "point": "[[1], [sqrt(-1)], [0]]"},      # vanishes in the dot product
    {"normal": "[[1], [sqrt(-1)], [0]]", "point": "[[1], [0], [0]]"},
    {"normal": "n", "point": "a", "where": {"n": "[[1], [0], [0]]", "a": "[[1], [ln(-1)], [0]]"}},
])
def test_a_plane_stated_with_a_normal_or_point_that_is_not_real_is_refused(fields):
    assert refused(run_check({"id": "p", "kind": "plane_equation", "answer": "x = 1", **fields}))


def test_a_line_stated_with_numbers_that_are_not_real_is_refused():
    assert refused(run_check({"id": "l", "kind": "line_equation",
                              "line": "[[1], [sqrt(-1)], [3]] + t*[[2], [0], [-1]]",
                              "answer": "[[1], [2], [3]] + s*[[2], [0], [-1]]"}))


# --- the live route takes the names too (POST /check-working) --------------------------------------

def _post_working(lines, expected):
    from fastapi.testclient import TestClient

    from app.main import app
    return TestClient(app).post("/check-working", json={"lines": lines, "expected": expected})


def test_the_live_route_reads_the_named_matrices_of_the_expected_expression():
    named = {"mode": "matrix", "expression": "u + v", "where": {"u": U, "v": V}}
    right = _post_working(["[[3], [1], [4]]"], named)
    assert right.status_code == 200 and right.json()["final_answer_correct"] is True
    wrong_answer = _post_working(["[[3], [1], [5]]"], named)
    assert wrong_answer.status_code == 200 and wrong_answer.json()["final_answer_correct"] is False
    # The names are the question's: a learner's line is read without them.
    assert _post_working(["u + v"], named).json()["final_answer_correct"] is not True


@pytest.mark.parametrize("expected", [
    {"expression": "u + v", "where": {"u": "1", "v": "2"}},                       # no mode
    {"mode": "complex", "expression": "u + v", "where": {"u": "1", "v": "2"}},
    {"mode": "roots", "expression": "u + v", "where": {"u": "1", "v": "2"}},
    {"solutions": ["3"], "where": {"u": "1"}},
    {"mode": "matrix", "expression": "u + v", "where": "u = [[1]]"},              # not names
    {"mode": "matrix", "expression": "u + v", "where": {"u": 1}},
])
def test_the_live_route_refuses_names_outside_matrix_mode_or_not_written_as_names(expected):
    assert _post_working(["3"], expected).status_code == 422


def test_the_live_route_refuses_a_bad_name_as_the_engine_does():
    bad = _post_working(["[[1]]"], {"mode": "matrix", "expression": "uv", "where": {"uv": "[[1]]"}})
    assert bad.status_code == 400
