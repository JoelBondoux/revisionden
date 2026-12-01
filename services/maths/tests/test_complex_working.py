"""Red/green tests for lines of working in complex mode (workstream S7, E2b).

An expected answer opts in with ``domain: "complex"``. Without it, working is checked exactly as
before and ``i`` is an ordinary letter.
"""
from fastapi.testclient import TestClient

from app.content_check import run_check
from app.main import app
from app.working import check_working

client = TestClient(app)
COMPLEX = {"domain": "complex"}


# ---- one-line answers (how a student's typed answer arrives) ---------------------------------

def test_a_one_line_complex_answer_is_right_however_it_is_written():
    expected = {**COMPLEX, "expression": "(3 + 4i)/(1 - 2i)"}
    for line in ["-1 + 2i", "2i - 1", "-1+2i", "(-5 + 10i)/5"]:
        result = check_working([line], expected)
        assert result.first_wrong_line is None and result.final_answer_correct, line
        assert result.final_answer_form_ok is None  # no form was asked for
    assert check_working(["-1 - 2i"], expected).final_answer_correct is False


def test_a_right_value_in_the_wrong_form_is_reported_separately():
    expected = {**COMPLEX, "expression": "(3 + 4i)/(1 - 2i)", "form": "cartesian"}
    right = check_working(["-1 + 2i"], expected)
    assert (right.final_answer_correct, right.final_answer_form_ok) == (True, True)
    unfinished = check_working(["(-5 + 10i)/5"], expected)
    assert (unfinished.final_answer_correct, unfinished.final_answer_form_ok) == (False, False)
    wrong = check_working(["1 + 2i"], expected)
    assert (wrong.final_answer_correct, wrong.final_answer_form_ok) == (False, None)


def test_modulus_argument_and_exponential_answers_need_the_principal_argument():
    expected = {**COMPLEX, "expression": "-3i", "form": "modulus_argument"}
    assert check_working(["3(cos(-pi/2) + i sin(-pi/2))"], expected).final_answer_correct
    other = check_working(["3(cos(3pi/2) + i sin(3pi/2))"], expected)
    assert (other.final_answer_correct, other.final_answer_form_ok) == (False, False)
    expected = {**COMPLEX, "expression": "1 + i", "form": "exponential"}
    assert check_working(["sqrt(2)e^(i pi/4)"], expected).final_answer_correct


def test_a_one_line_root_set_is_right_in_any_order():
    expected = {**COMPLEX, "solutions": ["-2 + 3i", "-2 - 3i"]}
    assert check_working(["z = -2 - 3i or z = -2 + 3i"], expected).final_answer_correct
    assert check_working(["z = -2 + 3i, z = -2 - 3i"], expected).final_answer_correct
    assert check_working(["z = -2 + 3i"], expected).final_answer_correct is False
    assert check_working(["z = -2 + 3i or z = -2 - 3i or z = 0"], expected).final_answer_correct is False
    assert check_working(["z = 2 + 3i or z = 2 - 3i"], expected).final_answer_correct is False
    assert check_working(["-2 + 3i"], expected).final_answer_correct is False  # not stated as z = ...


def test_each_root_must_be_in_the_asked_form():
    expected = {**COMPLEX, "solutions": ["1 + i", "-1 - i"], "form": "cartesian"}
    good = check_working(["z = 1 + i or z = -1 - i"], expected)
    assert (good.final_answer_correct, good.final_answer_form_ok) == (True, True)
    other = check_working(["z = 1 + i or z = sqrt(2)e^(-3i pi/4)"], expected)
    assert (other.final_answer_correct, other.final_answer_form_ok) == (False, False)


# ---- lines of working ------------------------------------------------------------------------

def test_expression_lines_follow_when_they_are_the_same_complex_number():
    lines = ["(3 + 4i)/(1 - 2i)", "(3 + 4i)(1 + 2i)/5", "(-5 + 10i)/5", "-1 + 2i"]
    result = check_working(lines, {**COMPLEX, "expression": "(3 + 4i)/(1 - 2i)", "form": "cartesian"})
    assert result.first_wrong_line is None and result.final_answer_correct


def test_the_first_wrong_expression_line_is_found():
    lines = ["(2 + 3i)(1 - 4i)", "2 - 8i + 3i - 12i^2", "2 - 5i - 12", "-10 - 5i"]
    result = check_working(lines, {**COMPLEX, "expression": "(2 + 3i)(1 - 4i)"})
    assert result.first_wrong_line == 2
    assert result.final_answer_correct is False


def test_equation_lines_follow_when_they_have_the_same_complex_roots():
    lines = ["z^2 + 4z + 13 = 0", "(z + 2)^2 = -9", "z + 2 = 3i or z + 2 = -3i", "z = -2 + 3i or z = -2 - 3i"]
    result = check_working(lines, {**COMPLEX, "solutions": ["-2 + 3i", "-2 - 3i"]})
    assert result.first_wrong_line is None and result.final_answer_correct


def test_a_step_that_loses_a_complex_root_is_caught():
    lines = ["z^2 + 4z + 13 = 0", "(z + 2)^2 = -9", "z + 2 = 3i", "z = -2 + 3i"]
    result = check_working(lines, {**COMPLEX, "solutions": ["-2 + 3i", "-2 - 3i"]})
    assert result.first_wrong_line == 2
    assert result.final_answer_correct is False


def test_switching_between_an_expression_and_an_equation_does_not_follow():
    assert check_working(["z^2 + 1 = 0", "i"], COMPLEX | {"solutions": ["i", "-i"]}).first_wrong_line == 1


def test_working_without_an_expected_answer_can_still_be_followed_in_complex_mode():
    result = check_working(["i^2", "-1"], COMPLEX)
    assert result.first_wrong_line is None and result.final_answer_correct is None


# ---- nothing changes without the opt-in ------------------------------------------------------

def test_without_the_opt_in_i_is_still_a_letter_in_working():
    assert check_working(["i^2", "-1"]).first_wrong_line == 1
    real = check_working(["2i + 6 = 0", "i = -3"], {"solutions": ["-3"]})
    assert real.first_wrong_line is None and real.final_answer_correct
    assert real.final_answer_form_ok is None
    assert check_working(["x^2 + 5x + 6", "(x + 2)(x + 3)"], {"expression": "x^2 + 5x + 6", "form": "factorised"}).final_answer_correct


def test_a_complex_form_without_the_opt_in_is_refused():
    try:
        check_working(["-1 + 2i"], {"expression": "-1 + 2i", "form": "cartesian"})
    except ValueError:
        return
    raise AssertionError("a complex form needs domain: complex")


def test_bad_input_in_complex_mode_is_an_error_not_a_pass():
    for lines, expected in [
        (["z = 1 = 2"], COMPLEX | {"solutions": ["1"]}),
        (["foo(2)"], COMPLEX | {"expression": "2"}),
        (["-1 + 2i"], COMPLEX | {"expression": "-1 + 2i", "form": "polar"}),
        ([], COMPLEX | {"expression": "1"}),
    ]:
        try:
            check_working(lines, expected)
        except ValueError:
            continue
        raise AssertionError(f"{lines} should be refused")


# ---- through the content checker and the API -------------------------------------------------

def test_the_content_checker_validates_a_complex_model_solution():
    check = {"id": "w", "kind": "working",
             "lines": ["z^2 - 2z + 5 = 0", "(z - 1)^2 = -4", "z = 1 + 2i or z = 1 - 2i"],
             "expected": {"domain": "complex", "solutions": ["1 + 2i", "1 - 2i"]}}
    assert run_check(check) == {"id": "w", "ok": True}
    check["lines"][1] = "(z - 1)^2 = 4"
    assert run_check(check)["ok"] is False


def test_the_api_marks_a_complex_answer_and_reports_the_form():
    body = {"lines": ["(-5 + 10i)/5"],
            "expected": {"domain": "complex", "expression": "(3 + 4i)/(1 - 2i)", "form": "cartesian"}}
    response = client.post("/check-working", json=body)
    assert response.status_code == 200
    assert response.json() == {"first_wrong_line": None, "final_answer_correct": False,
                               "final_answer_form_ok": False}
    body["lines"] = ["2i - 1"]
    assert client.post("/check-working", json=body).json() == {
        "first_wrong_line": None, "final_answer_correct": True, "final_answer_form_ok": True}


def test_the_api_reply_for_real_working_is_exactly_as_before():
    # The form flag is sent only when there is something to say, so real-mode replies are unchanged.
    body = {"lines": ["2x + 3 = 7", "x = 2"], "expected": {"solutions": ["2"]}}
    assert client.post("/check-working", json=body).json() == {
        "first_wrong_line": None, "final_answer_correct": True}
    body = {"lines": ["2i - 1"], "expected": {"domain": "complex", "expression": "-1 + 2i"}}
    assert client.post("/check-working", json=body).json() == {
        "first_wrong_line": None, "final_answer_correct": True}


def test_the_api_refuses_a_complex_form_without_the_opt_in_and_any_other_domain():
    bad_form = {"lines": ["-1 + 2i"], "expected": {"expression": "-1 + 2i", "form": "cartesian"}}
    assert client.post("/check-working", json=bad_form).status_code == 422
    bad_domain = {"lines": ["1"], "expected": {"expression": "1", "domain": "quaternion"}}
    assert client.post("/check-working", json=bad_domain).status_code == 422
