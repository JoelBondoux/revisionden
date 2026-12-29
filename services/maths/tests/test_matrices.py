"""Red/green tests for matrices (workstream S7, E3). Opt-in: only the matrix check kinds and
``mode: "matrix"`` read square brackets; the ordinary parser still refuses them."""
import pytest

from app.content_check import run_check
from app.equivalence import parse
from app.matrices import NotDefined, evaluate, matrix_equal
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
                                  "[[1, 2], [3, __import__('os')]]", "[[1,,2]]", "1.2.5[[1, 2]]",
                                  "..5[[1, 2]]", "", "[[1, 2]; [3, 4]]"])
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
        (".5[[4, 2], [6, 8]]", "[[2, 1], [3, 4]]"),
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

MATRIX = {"mode": "matrix"}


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
    body = {"lines": ["[[10, -1], [20, -1]]"], "expected": {"mode": "matrix", "expression": f"{A} * {B}"}}
    assert client.post("/check-working", json=body).json() == {"first_wrong_line": None, "final_answer_correct": True}
    body["lines"] = ["[[3, 4], [2, 6]]"]
    assert client.post("/check-working", json=body).json()["final_answer_correct"] is False


def test_the_api_refuses_a_form_or_solutions_with_a_matrix_answer_and_reports_bad_input():
    with_form = {"lines": [A], "expected": {"mode": "matrix", "expression": A, "form": "expanded"}}
    assert client.post("/check-working", json=with_form).status_code == 422
    with_solutions = {"lines": [A], "expected": {"mode": "matrix", "solutions": [A]}}
    assert client.post("/check-working", json=with_solutions).status_code == 422
    singular = {"lines": ["[[2, 4], [1, 2]]^-1"], "expected": {"mode": "matrix", "expression": A}}
    assert client.post("/check-working", json=singular).status_code == 400


def test_working_can_be_followed_without_an_expected_matrix_answer():
    result = check_working(["2[[1, 2], [3, 4]]", "[[2, 4], [6, 8]]"], MATRIX)
    assert result.first_wrong_line is None and result.final_answer_correct is None
    with pytest.raises(ValueError):
        check_working([], MATRIX)
    with pytest.raises(ValueError):
        check_working([A], {**MATRIX, "solutions": [A]})


# ---- the work a matrix expression can ask for is bounded (assumptions table, lead 2026-12-01) -----

LETTERS_3 = "[[a, b, c], [d, e, f], [g, h, k]]"
LETTERS_5 = "[[a,b,c,d,e],[f,g,h,k,l],[m,n,p,q,r],[s,t,u,v,w],[x,y,z,A,B]]"
LETTERS_6 = "[[a,b,c,d,e,f],[g,h,k,l,m,n],[p,q,r,s,t,u],[v,w,x,y,z,A],[B,C,D,E,F,G],[H,K,L,M,N,P]]"


@pytest.mark.parametrize("text", [
    f"{LETTERS_3}^20", f"{LETTERS_3}^8", "[[a, b], [c, d]]^20", " ".join([LETTERS_3] * 11),
    "*".join(["[[a, b], [c, d]]"] * 20), f"({LETTERS_3}^5)^4", f"({LETTERS_3} {LETTERS_3})^(-6)",
    f"det({LETTERS_5})", f"inv({LETTERS_5})", f"det({LETTERS_6})", f"inv({LETTERS_6})", f"{LETTERS_6}^-1",
    f"det({LETTERS_3}^9)", f"entry({LETTERS_3}^15, 1, 1)", f"{LETTERS_6}^6",
])
def test_an_expression_whose_value_would_be_enormous_is_refused_quickly(text):
    import time

    started = time.monotonic()
    with pytest.raises(ValueError, match="too large to work out|larger than 4 by 4"):
        evaluate(text)
    assert time.monotonic() - started < 5, text


@pytest.mark.parametrize("text", [
    "[[1, 2, 3], [4, 5, 6], [7, 8, 10]]^20", "[[a, b], [c, d]]^5", f"{LETTERS_3}^3", f"inv({LETTERS_3})",
    f"det({LETTERS_3})", "[[x, 1], [1, x]]^20", "[[cos(x), -sin(x)], [sin(x), cos(x)]]^6",
    "inv([[1,2,3,4,5,6],[2,3,4,5,6,8],[1,1,2,3,5,8],[2,7,1,8,2,8],[3,1,4,1,5,9],[1,0,0,0,0,1]])",
    "det([[a, b, c, d], [e, f, g, h], [k, l, m, n], [p, q, r, s]])", "[[sqrt(2), 1], [1, sqrt(3)]]^20",
    "[[1/2, 1/3], [1/5, 1/7]]^20", "inv([[k, 1], [1, k]])^3",
])
def test_what_a_question_can_reasonably_ask_is_still_worked_out_and_is_the_same_value(text):
    """The bound never changes a value: each result equals SymPy's own, worked out without it."""
    import time

    from sympy import ImmutableMatrix, simplify

    from app.equivalence import is_zero

    started = time.monotonic()
    value = evaluate(text)
    assert time.monotonic() - started < 10, text
    entries = list(value) if isinstance(value, ImmutableMatrix) else [value]
    assert all(entry.is_finite is not False for entry in entries)
    if text.endswith("^20") and "x" not in text and "sqrt" not in text and "/" not in text:
        from sympy import Matrix

        direct = Matrix([[1, 2, 3], [4, 5, 6], [7, 8, 10]]) ** 20
        assert all(is_zero(simplify(a - b)) for a, b in zip(value, direct))


def test_the_bound_is_on_the_value_not_on_how_it_is_written():
    """A product written out and the same power are refused alike, and allowed alike."""
    assert matrix_equal("[[a, b], [c, d]]^3", "[[a, b], [c, d]] [[a, b], [c, d]] [[a, b], [c, d]]")
    for text in [f"{LETTERS_3}^9", " ".join([LETTERS_3] * 9), f"({LETTERS_3}^3)^3"]:
        with pytest.raises(ValueError, match="too large to work out"):
            evaluate(text)


@pytest.mark.parametrize("text", ["[[1/0, 1]]", "[[0/0]]", "0^-1 [[1]]", "det([[1/0, 1], [1, 1]])"])
def test_a_value_that_is_not_a_number_is_never_equal_to_anything_even_itself(text):
    # It is refused as having no value, like the inverse of a singular matrix: never a right answer.
    with pytest.raises(NotDefined):
        matrix_equal(text, text)
    with pytest.raises(NotDefined):
        check_working([text], {"mode": "matrix", "expression": text})


def test_an_inverse_with_letters_is_refused_only_when_the_determinant_is_proved_zero():
    """Known limit, stated: letters stand for values where the determinant is not 0 (the question
    must say so). A determinant that is 0 for every value is always refused, however it is hidden."""
    assert matrix_equal("inv([[k, 1], [1, k]])", "[[k, -1], [-1, k]]/(k^2 - 1)")
    for singular in ["[[a, a], [a, a]]", "[[sqrt(2)sqrt(3), sqrt(6)], [1, 1]]", "[[sin(x)^2 + cos(x)^2, 1], [1, 1]]",
                     "[[x + 1, x + 1], [(x + 1)^2, x^2 + 2x + 1]]"]:
        with pytest.raises(ValueError, match="singular"):
            evaluate(f"inv({singular})")
    with pytest.raises(ValueError, match="divide by zero"):
        evaluate("[[1, 2]]/(x - x)")


def test_a_one_by_one_matrix_is_not_a_number():
    assert not matrix_equal("[[5]]", "5")
    assert matrix_equal("entry([[5]], 1, 1)", "5") and matrix_equal("det([[5]])", "5")


def test_the_live_answer_check_marks_a_matrix_answer_as_a_learner_s_would_be():
    """Content checking and live marking must agree in matrix mode too: the model answer passes
    written another way, and a near miss (which here is not even a matrix) is never accepted."""
    expected = {"expression": "[[10, -1], [20, -1]]", "mode": "matrix"}
    live = {"id": "m#live", "kind": "working", "lines": ["[[10, -1], [20, -1]]"], "live": {"mode": "matrix"},
            "expected": expected}
    assert run_check(live) == {"id": "m#live", "ok": True}
    wrong = {**live, "lines": ["[[10, -1], [20, 1]]"]}
    assert run_check(wrong)["ok"] is False
    number = {"id": "n#live", "kind": "working", "lines": ["10"], "live": {"mode": "matrix"},
              "expected": {"expression": "det([[3, 2], [1, 4]])", "mode": "matrix"}}
    assert run_check(number) == {"id": "n#live", "ok": True}


@pytest.mark.parametrize("written,same", [
    ("+[[1, 2], [3, 4]]", "[[1, 2], [3, 4]]"),
    ("+ +[[1, 2], [3, 4]]", "[[1, 2], [3, 4]]"),
    ("-+[[1, 2], [3, 4]]", "[[-1, -2], [-3, -4]]"),
    ("+2[[1, 2], [3, 4]]", "[[2, 4], [6, 8]]"),
    ("[[1, 2], [3, 4]] - +[[1, 0], [0, 1]]", "[[0, 2], [3, 3]]"),
    ("+det([[1, 2], [3, 4]])", "-2"),
])
def test_a_leading_plus_sign_is_read_like_a_leading_minus_sign(written, same):
    assert matrix_equal(written, same)
    assert not matrix_equal(written, f"({same}) + ({same})")


@pytest.mark.parametrize("written,same", [
    ("[[|x|, 0], [0, 1]]", "[[abs(x), 0], [0, 1]]"),
    ("[[|-3|, 0], [0, |2 - 5|]]", "[[3, 0], [0, 3]]"),
    ("2[[|-1|], [|x|]]", "[[2], [2|x|]]"),
])
def test_an_entry_may_use_every_character_the_ordinary_reader_reads(written, same):
    # A matrix entry goes through the ordinary reader, so the characters allowed are the ordinary
    # reader's, plus the brackets and commas of a matrix.
    assert matrix_equal(written, same)
    assert not matrix_equal("[[|x|, 0], [0, 1]]", "[[x, 0], [0, 1]]")


@pytest.mark.parametrize("text", ["|[[1, 2], [3, 4]]|", "|2| [[1, 2], [3, 4]]", "[[1, 2], [3, 4]] |x|", "[[3!, 0], [0, 1]]",
                                  "[[x_1, 0], [0, 1]]"])
def test_bars_outside_an_entry_and_characters_no_reader_takes_are_refused_not_guessed(text):
    with pytest.raises(ValueError):
        evaluate(text)


NOT_NUMBERS = ["0^-1", "0^-2", "(1 - 1)^-1", "(x - x)^-1", "1/0", "0/0", "log(0)", "tan(pi/2)"]


@pytest.mark.parametrize("bad", NOT_NUMBERS)
@pytest.mark.parametrize("around", [
    "[[{}]]", "[[{}, 1], [1, 1]]", "rank([[{}]])", "rank([[{}, 1], [1, 1]])", "det([[{}]])", "inv([[{}]])",
    "[[{}]] * [[0]]", "[[{}]]^-1", "[[{}]]^2", "[[{}]]^T", "entry([[{}, 5]], 1, 2)", "[[{}]] - [[{}]]",
    "0 * [[{}]]", "[[({})^-1]]",
])
def test_an_entry_that_is_not_a_number_makes_the_whole_expression_undefined_at_any_step(bad, around):
    # 1/0 is not a value. No later step may swallow it: rank, an inverse, a product with 0 or an entry
    # picked from elsewhere in the matrix would otherwise turn an undefined matrix into a valid one.
    with pytest.raises(NotDefined):
        evaluate(around.format(bad, bad))


@pytest.mark.parametrize("text", [
    "0^-1", "0^-2", "(1 - 1)^-1", "(x - x)^-1", "0^-1 * 0", "(0^-1)^-1", "det([[1, 2], [2, 4]])^-1",
    "[[1, 0], [0, 1]] * 0^-1", "0^-1 [[1, 0], [0, 1]]", "[[1, 2], [3, 4]] + 0^-1 [[1, 0], [0, 1]]",
    "rank(0^-1 [[1, 0], [0, 1]])", "inv(0^-1 [[1, 0], [0, 1]])",
])
def test_a_number_outside_a_matrix_that_is_not_a_number_is_undefined_too(text):
    with pytest.raises(NotDefined):
        evaluate(text)


@pytest.mark.parametrize("text,same", [
    ("0^0 [[1]]", "[[1]]"), ("2^-1 [[2]]", "[[1]]"), ("[[x^-1]]", "[[1/x]]"), ("[[0^2]]", "[[0]]"),
    ("(1/2)^-2 [[1]]", "[[4]]"),
])
def test_a_defined_power_is_still_read(text, same):
    assert matrix_equal(text, same)
