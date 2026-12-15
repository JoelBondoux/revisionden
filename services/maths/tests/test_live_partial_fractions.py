"""The live working route can hold a final answer to partial-fraction form (workstream S6, for
the app's marking of A-Level items: F48). ``POST /check-working`` with
``expected.form: "partial_fractions"``: the final line must equal ``expected.expression`` and be
written as partial fractions, by the same rule as the content check (app/partial_fractions.py).
"""
import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.working import check_working

client = TestClient(app)
FRACTION = "(2x + 1)/((x - 1)(x + 2))"                 # = 1/(x - 1) + 1/(x + 2)


def mark(line: str, **expected) -> dict:
    body = {"lines": [line], "expected": {"expression": FRACTION, "form": "partial_fractions",
                                          **expected}}
    res = client.post("/check-working", json=body)
    assert res.status_code == 200, res.text
    return res.json()


@pytest.mark.parametrize("answer", [
    "1/(x - 1) + 1/(x + 2)",
    "1/(x + 2) + 1/(x - 1)",
    "(x - 1)^-1 + (x + 2)^-1",
])
def test_the_split_answer_is_right(answer):
    assert mark(answer)["final_answer_correct"] is True


@pytest.mark.parametrize("answer", [
    FRACTION,                                           # the question, copied
    "(2x + 1)/(x^2 + x - 2)",
    "(1(x + 2) + 1(x - 1))/((x - 1)(x + 2))",           # one fraction still
    "1/(x - 1) + 2/(x + 2)",                            # a wrong split
    "2/(x - 1) + 1/(x + 2)",
    "1/(x - 1) + 1/(2(x + 2)) + 1/(2(x + 2))",          # two terms over one factor
])
def test_the_unsplit_fraction_and_a_wrong_split_are_not_right(answer):
    assert mark(answer)["final_answer_correct"] is False


def test_the_variable_may_be_another_letter_and_a_subject_is_read_past():
    body = {"lines": ["f(t) = 1/(t - 1) + 1/(t + 2)"],
            "expected": {"expression": "(2t + 1)/((t - 1)(t + 2))", "form": "partial_fractions",
                         "variable": "t", "subject": "f(t)", "real": True, "euler": True}}
    assert client.post("/check-working", json=body).json()["final_answer_correct"] is True
    body["lines"] = ["f(t) = (2t + 1)/((t - 1)(t + 2))"]
    assert client.post("/check-working", json=body).json()["final_answer_correct"] is False


def test_without_the_form_the_unsplit_fraction_is_still_just_an_equal_expression():
    body = {"lines": [FRACTION], "expected": {"expression": FRACTION}}
    assert client.post("/check-working", json=body).json()["final_answer_correct"] is True


def test_lines_before_the_last_need_not_be_in_the_form():
    body = {"lines": [FRACTION, "1/(x - 1) + 1/(x + 2)"],
            "expected": {"expression": FRACTION, "form": "partial_fractions"}}
    assert client.post("/check-working", json=body).json() == {
        "first_wrong_line": None, "final_answer_correct": True}


@pytest.mark.parametrize("expected", [
    {"expression": FRACTION, "form": "partial_fractions", "variable": "xy"},       # not one letter
    {"expression": FRACTION, "form": "partial_fractions", "variable": "2"},
    {"expression": FRACTION, "variable": "x"},                                     # nothing to use it
    {"expression": FRACTION, "form": "factorised", "variable": "x"},
    {"expression": FRACTION, "form": "partial_fractions", "mode": "complex"},
    {"expression": "[[1]]", "form": "partial_fractions", "mode": "matrix"},
    {"solutions": ["1"], "form": "partial_fractions"},
])
def test_a_request_that_misuses_the_form_or_the_variable_is_refused(expected):
    assert client.post("/check-working", json={"lines": ["1"], "expected": expected}).status_code == 422


def test_the_engine_function_gives_the_same_answers_as_the_route():
    expected = {"expression": FRACTION, "form": "partial_fractions"}
    assert check_working(["1/(x - 1) + 1/(x + 2)"], expected).final_answer_correct is True
    assert check_working([FRACTION], expected).final_answer_correct is False


@pytest.mark.parametrize("answer", [
    "1/(x - 1) + 1/(x + 2) + 0/x",                      # says nothing at 0, where the fraction is defined
    "1/(x - 1) + 1/(x + 2) + 0/(x - 5)",
])
def test_an_answer_not_defined_wherever_the_fraction_is_is_not_right_as_in_content_checking(answer):
    from app.content_check import run_check
    content = run_check({"id": "c", "kind": "partial_fractions", "expression": FRACTION,
                         "answer": answer})
    assert content["ok"] is False
    assert mark(answer)["final_answer_correct"] is False


@pytest.mark.parametrize("answer", [
    "1/(x - 1) + 1/(x + 2)", FRACTION, "1/(x - 1) + 2/(x + 2)", "(x - 1)^-1 + (x + 2)^-1",
    "1/(x - 1) + (x + 2)/(x + 2)^2", "1/(x-1)+1/(x+2)+x-x",
])
def test_live_marking_and_content_checking_agree(answer):
    from app.content_check import run_check
    content = run_check({"id": "c", "kind": "partial_fractions", "expression": FRACTION,
                         "answer": answer})
    assert mark(answer, real=True, euler=True)["final_answer_correct"] is content["ok"]
