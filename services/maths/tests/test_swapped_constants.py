"""A general solution is right with its two arbitrary constants named either way round."""

import pytest
from fastapi.testclient import TestClient

from app.main import app
from app.working import check_working

READING = {"euler": True, "real": True}
GENERAL = [
    ("x", "A*e^(4*t) + B*e^(-t)", "B*e^(4t) + A*e^(-t)"),
    ("y", "(A + B*x)*e^(2*x)", "(A*x + B)e^(2x)"),
    ("y", "e^(-2*x)*(A*cos(3*x) + B*sin(3*x))", "e^(-2x)(A sin(3x) + B cos(3x))"),
    ("y", "A*e^(-2*x) + B*e^(-3*x) + 2", "A*e^(-3x) + B*e^(-2x) + 2"),
]


def _final(line, expression, subject, **more):
    expected = {"expression": expression, "subject": subject, **READING, **more}
    return check_working([line], expected).final_answer_correct


@pytest.mark.parametrize("subject, expression, swapped", GENERAL)
def test_the_constants_can_be_named_either_way_round(subject, expression, swapped):
    for line in (expression, swapped, f"{subject} = {swapped}"):
        assert _final(line, expression, subject, constants=["A", "B"]) is True, line


@pytest.mark.parametrize("subject, expression, swapped", GENERAL)
def test_letters_that_are_not_declared_constants_are_not_swapped(subject, expression, swapped):
    assert _final(swapped, expression, subject) is False


def test_a_wrong_general_solution_is_still_wrong():
    for line in ["A*e^(4t) + A*e^(-t)", "B*e^(4t) + A*e^t", "B*e^(-4t) + A*e^(-t)", "A*e^(4t)",
                 "B*e^(4t) + A*e^(-t) + 1"]:
        assert _final(line, "A*e^(4*t) + B*e^(-t)", "x", constants=["A", "B"]) is False, line


def test_the_route_takes_the_constants_and_refuses_ones_it_cannot_use():
    client = TestClient(app)
    expected = {"expression": "A*e^(4*t) + B*e^(-t)", **READING}

    def post(constants, **more):
        return client.post("/check-working", json={
            "lines": ["B*e^(4t) + A*e^(-t)"], "expected": {**expected, "constants": constants, **more}})

    assert post(["A", "B"]).json()["final_answer_correct"] is True
    for bad in (["A"], ["A", "A"], ["A", "B", "C"], ["A", "2"]):
        assert post(bad).status_code == 422, bad
    assert post(["A", "B"], mode="complex").status_code == 422
