"""Red/green tests for matrices (workstream S7, E3). Opt-in: only the matrix check kinds and
``domain: "matrix"`` read square brackets; the ordinary parser still refuses them."""
import pytest

from app.content_check import run_check
from app.equivalence import parse
from app.matrices import evaluate, matrix_equal
from app.working import check_working

A = "[[1, 2], [3, 4]]"
B = "[[0, 1], [5, -1]]"


# ---- literals and equality -------------------------------------------------------------------

def test_a_matrix_is_written_by_rows_and_compared_entry_by_entry():
    assert matrix_equal("[[1, 2], [3, 4]]", "[[1,2],[3,4]]")
    assert matrix_equal("[[1/2, -1], [-1/2, 2]]", "[[0.5, -1], [-0.5, 2]]")
    assert matrix_equal("[[2x, 0], [0, x + x]]", "[[x + x, 0], [0, 2x]]")
    assert not matrix_equal("[[1, 2], [3, 4]]", "[[1, 3], [2, 4]]")
    assert not matrix_equal("[[1, 2], [3, 4]]", "[[1, 2], [3, 5]]")


def test_matrices_of_different_sizes_are_never_equal():
    assert not matrix_equal("[[1, 2]]", "[[1], [2]]")
    assert not matrix_equal("[[1, 2], [3, 4]]", "[[1, 2, 0], [3, 4, 0]]")
    assert not matrix_equal("[[5]]", "5")


def test_column_vectors_and_3_by_3_matrices_are_read():
    assert matrix_equal(f"{A} * [[5], [6]]", "[[17], [39]]")
    assert matrix_equal("[[1, 0, 0], [0, 1, 0], [0, 0, 1]] * [[2], [3], [4]]", "[[2], [3], [4]]")


@pytest.mark.parametrize("text", ["[[1, 2], [3]]", "[[1, 2], [3, 4]", "[1, 2]", "[[]]", "[[1, 2], [3, 4]]]",
                                  "[[1, 2], [3, __import__('os')]]", "[[1,,2]]", "", "[[1, 2]; [3, 4]]"])
def test_badly_written_matrices_are_refused(text):
    with pytest.raises(ValueError):
        evaluate(text)


def test_the_ordinary_parser_still_refuses_square_brackets():
    with pytest.raises(ValueError):
        parse(A)


# ---- sums, scalar multiples and products -----------------------------------------------------

@pytest.mark.parametrize(
    "expression,answer",
    [
        ("[[2, -1], [4, 3]] + [[5, 0], [-2, 6]]", "[[7, -1], [2, 9]]"),
        ("[[2, -1], [4, 3]] - [[5, 0], [-2, 6]]", "[[-3, -1], [6, -3]]"),
        ("2[[2, -1], [4, 3]] + [[5, 0], [-2, 6]]", "[[9, -2], [6, 12]]"),
        ("3 * [[1, -2], [0, 4]]", "[[3, -6], [0, 12]]"),
        ("-2[[4, 0], [-1, 3]]", "[[-8, 0], [2, -6]]"),
        ("[[4, 2], [6, 8]] / 2", "[[2, 1], [3, 4]]"),
        (f"{A} * {B}", "[[10, -1], [20, -1]]"),
        (f"{A}{B}", "[[10, -1], [20, -1]]"),
        (f"{B} * {A}", "[[3, 4], [2, 6]]"),
        (f"({A} + {B}) * {A}", "[[10, 14], [17, 28]]"),
        ("[[0, -1], [1, 0]]^2", "[[-1, 0], [0, -1]]"),
        ("[[1, 1], [0, 1]]^5", "[[1, 5], [0, 1]]"),
        ("[[2, 5], [1, 3]]^0", "[[1, 0], [0, 1]]"),
        ("[[1, 2], [3, 4]]^T", "[[1, 3], [2, 4]]"),
    ],
)
def test_matrix_arithmetic(expression, answer):
    assert matrix_equal(expression, answer)


def test_matrix_multiplication_keeps_its_order():
    assert not matrix_equal(f"{A} * {B}", f"{B} * {A}")


@pytest.mark.parametrize("text", [f"{A} + [[1, 2, 3]]", "[[1, 2, 3]] * [[1, 2, 3]]", "[[1, 2], [3, 4], [5, 6]]^2",
                                  f"{A} + 1", f"2 / {A}", f"{A} / {B}", f"{A}^x", f"{A}^(1/2)", f"{A}^99"])
def test_sizes_that_do_not_fit_and_unsupported_operations_are_refused(text):
    with pytest.raises(ValueError):
        evaluate(text)


# ---- determinant and inverse -----------------------------------------------------------------

@pytest.mark.parametrize(
    "expression,answer",
    [
        ("det([[3, 2], [1, 4]])", "10"),
        ("det([[-2, 4], [3, -6]])", "0"),
        ("det([[1, 2, 0], [0, 3, 1], [2, 0, 1]])", "7"),
        ("det([[k, 2], [3, 6]])", "6k - 6"),
        (f"det({A} * {B})", "10"),
        ("6 * det([[2, 1], [1, 3]])", "30"),
        ("[[2, 1], [5, 3]]^-1", "[[3, -1], [-5, 2]]"),
        ("inv([[4, 2], [1, 1]])", "[[1/2, -1], [-1/2, 2]]"),
        ("[[1, 2], [3, 4]]^(-1)", "[[-2, 1], [3/2, -1/2]]"),
        ("[[1, 2, 0], [0, 1, 0], [0, 0, 1]]^-1", "[[1, -2, 0], [0, 1, 0], [0, 0, 1]]"),
        ("[[2, 1], [5, 3]] * [[2, 1], [5, 3]]^-1", "[[1, 0], [0, 1]]"),
        ("[[1, 0, -1], [2, 1, 0], [0, -1, 3]] * [[4], [1], [2]]", "[[2], [9], [5]]"),
        ("entry([[1, 2], [3, 4]] * [[0, 1], [5, -1]], 1, 2)", "-1"),
        ("entry([[3, 1], [2, 2]]^-1, 1, 1)", "1/2"),
    ],
)
def test_determinants_inverses_and_entries(expression, answer):
    assert matrix_equal(expression, answer)


def test_a_singular_matrix_has_no_inverse_and_a_determinant_needs_a_square_matrix():
    for text in ["[[2, 4], [1, 2]]^-1", "inv([[2, 4], [1, 2]])", "det([[1, 2, 3], [4, 5, 6]])",
                 "entry([[1, 2], [3, 4]], 3, 1)", "entry([[1, 2], [3, 4]], 0, 1)", "det(5)"]:
        with pytest.raises(ValueError):
            evaluate(text)


# ---- the content checker ---------------------------------------------------------------------

def test_matrix_value_confirms_a_matrix_answer_and_rejects_a_wrong_one():
    check = {"id": "m1", "kind": "matrix_value", "expression": f"{A} * {B}", "answer": "[[10, -1], [20, -1]]"}
    assert run_check(check) == {"id": "m1", "ok": True}
    assert run_check({**check, "id": "m2", "answer": "[[3, 4], [2, 6]]"})["ok"] is False
    assert run_check({**check, "id": "m3", "answer": "[[10, -1, 0], [20, -1, 0]]"})["ok"] is False


def test_matrix_value_checks_a_number_answer_with_rounding():
    check = {"id": "d1", "kind": "matrix_value", "expression": "det([[3, 2], [1, 4]])", "answer": "10"}
    assert run_check(check) == {"id": "d1", "ok": True}
    rounded = {"id": "d2", "kind": "matrix_value", "expression": "entry([[3, 1], [2, 2]]^-1, 1, 1)", "answer": "0.5",
               "decimal_places": 1}
    assert run_check(rounded) == {"id": "d2", "ok": True}
    assert run_check({**rounded, "id": "d3", "answer": "0.6"})["ok"] is False
    not_a_number = {"id": "d4", "kind": "matrix_value", "expression": A, "answer": A, "decimal_places": 1}
    assert run_check(not_a_number)["ok"] is False


def test_bad_input_is_reported_as_a_failed_check_not_a_crash():
    result = run_check({"id": "e", "kind": "matrix_value", "expression": "[[2, 4], [1, 2]]^-1", "answer": A})
    assert result["ok"] is False and "could not check" in result["error"]


# ---- lines of working and a typed final answer -----------------------------------------------

MATRIX = {"domain": "matrix"}


def test_a_one_line_matrix_answer_is_marked():
    expected = {**MATRIX, "expression": f"{A} * {B}"}
    assert check_working(["[[10, -1], [20, -1]]"], expected).final_answer_correct
    assert check_working(["[[10,-1],[20,-1]]"], expected).final_answer_correct
    assert check_working(["[[3, 4], [2, 6]]"], expected).final_answer_correct is False


def test_matrix_working_is_followed_line_by_line():
    lines = ["[[2, 1], [5, 3]]^-1", "(1/1)[[3, -1], [-5, 2]]", "[[3, -1], [-5, 2]]"]
    result = check_working(lines, {**MATRIX, "expression": "[[2, 1], [5, 3]]^-1"})
    assert result.first_wrong_line is None and result.final_answer_correct
    wrong = check_working(["[[2, 1], [5, 3]]^-1", "[[3, 1], [5, 2]]", "[[3, -1], [-5, 2]]"],
                          {**MATRIX, "expression": "[[2, 1], [5, 3]]^-1"})
    assert wrong.first_wrong_line == 1


def test_working_without_the_opt_in_still_refuses_square_brackets():
    with pytest.raises(ValueError):
        check_working([A], {"expression": A})


# ---- the API ---------------------------------------------------------------------------------

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402

client = TestClient(app)


def test_the_api_marks_a_typed_matrix_answer():
    body = {"lines": ["[[10, -1], [20, -1]]"], "expected": {"domain": "matrix", "expression": f"{A} * {B}"}}
    assert client.post("/check-working", json=body).json() == {"first_wrong_line": None, "final_answer_correct": True}
    body["lines"] = ["[[3, 4], [2, 6]]"]
    assert client.post("/check-working", json=body).json()["final_answer_correct"] is False


def test_the_api_refuses_a_form_or_solutions_with_a_matrix_answer_and_reports_bad_input():
    with_form = {"lines": [A], "expected": {"domain": "matrix", "expression": A, "form": "expanded"}}
    assert client.post("/check-working", json=with_form).status_code == 422
    with_solutions = {"lines": [A], "expected": {"domain": "matrix", "solutions": [A]}}
    assert client.post("/check-working", json=with_solutions).status_code == 422
    singular = {"lines": ["[[2, 4], [1, 2]]^-1"], "expected": {"domain": "matrix", "expression": A}}
    assert client.post("/check-working", json=singular).status_code == 400


def test_working_can_be_followed_without_an_expected_matrix_answer():
    result = check_working(["2[[1, 2], [3, 4]]", "[[2, 4], [6, 8]]"], MATRIX)
    assert result.first_wrong_line is None and result.final_answer_correct is None
    with pytest.raises(ValueError):
        check_working([], MATRIX)
    with pytest.raises(ValueError):
        check_working([A], {**MATRIX, "solutions": [A]})
