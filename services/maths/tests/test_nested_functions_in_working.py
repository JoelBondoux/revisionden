"""How a number nested three functions deep shows to a pupil in typed working.

The reader refuses a letter-free number written as more than two real functions inside one
another (S6, #724). Hyperbolic working is where a pupil is most likely to type one, so this pins
what they are told: the line is named and the message says what is not supported. It is never
marked as a wrong step.
"""
from fastapi.testclient import TestClient

from app.main import app

client = TestClient(app)


def test_two_functions_deep_is_followed_as_working():
    res = client.post(
        "/check-working",
        json={"lines": ["cosh(arsinh(4/3))", "5/3"], "expected": {"expression": "5/3"}},
    )
    assert res.status_code == 200
    assert res.json() == {"first_wrong_line": None, "final_answer_correct": True}


def test_three_functions_deep_names_the_line_and_says_not_supported_rather_than_wrong():
    res = client.post(
        "/check-working",
        json={
            "lines": ["cosh(arsinh(4/3))", "cosh(arsinh(sinh(ln(3))))", "5/3"],
            "expected": {"expression": "5/3"},
        },
    )
    assert res.status_code == 400
    body = res.json()
    assert body["unreadable_line"] == 1
    assert "nested more than 2 deep" in body["detail"]
    assert "not supported" in body["detail"]
    # Not a verdict on the pupil's maths: no line is called wrong.
    assert "first_wrong_line" not in body
