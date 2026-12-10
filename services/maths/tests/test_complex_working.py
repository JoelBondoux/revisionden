"""Red/green tests for lines of working in complex mode (workstream S7, E2b).

An expected answer opts in with ``mode: "complex"``. Without it, working is checked exactly as
before and ``i`` is an ordinary letter.
"""
import pytest
from fastapi.testclient import TestClient

from app.content_check import run_check
from app.main import app
from app.working import check_working

client = TestClient(app)
COMPLEX = {"mode": "complex"}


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
    raise AssertionError("a complex form needs mode: complex")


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
             "expected": {"mode": "complex", "solutions": ["1 + 2i", "1 - 2i"]}}
    assert run_check(check) == {"id": "w", "ok": True}
    check["lines"][1] = "(z - 1)^2 = 4"
    assert run_check(check)["ok"] is False


def test_the_api_marks_a_complex_answer_and_reports_the_form():
    body = {"lines": ["(-5 + 10i)/5"],
            "expected": {"mode": "complex", "expression": "(3 + 4i)/(1 - 2i)", "form": "cartesian"}}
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
    body = {"lines": ["2i - 1"], "expected": {"mode": "complex", "expression": "-1 + 2i"}}
    assert client.post("/check-working", json=body).json() == {
        "first_wrong_line": None, "final_answer_correct": True}


def test_the_api_refuses_a_complex_form_without_the_opt_in_and_any_other_mode():
    bad_form = {"lines": ["-1 + 2i"], "expected": {"expression": "-1 + 2i", "form": "cartesian"}}
    assert client.post("/check-working", json=bad_form).status_code == 422
    bad_domain = {"lines": ["1"], "expected": {"expression": "1", "mode": "quaternion"}}
    assert client.post("/check-working", json=bad_domain).status_code == 422


# ---- assumptions about the input, each pinned (lead, 2026-12-01: the assumptions table) ----------

def test_a_root_set_names_one_unknown_not_a_different_letter_for_each_root():
    wanted = {"mode": "complex", "solutions": ["1", "2"]}
    assert check_working(["z = 1 or z = 2"], wanted).final_answer_correct is True
    assert check_working(["w = 2 or w = 1"], wanted).final_answer_correct is True
    for line in ["z = 1 or w = 2", "z = 1, 2 = w", "a = 1 or b = 2"]:
        assert check_working([line], wanted).final_answer_correct is False, line


@pytest.mark.parametrize("count", [17, 40, 400])
def test_a_line_is_held_to_the_same_length_limit_as_any_expression_before_it_is_split(count):
    """A line of many short alternatives is refused by its length, quickly: no work is done on it."""
    import time

    line = " or ".join(f"z^{50 - k % 9} = {k + 2}" for k in range(count))
    started = time.monotonic()
    with pytest.raises(ValueError, match="longer than 200 characters"):
        check_working([line, "z = 1"], {"mode": "complex", "solutions": ["1"]})
    with pytest.raises(ValueError, match="longer than 200 characters"):
        check_working([", ".join(f"z = {k}" for k in range(3 * count))], {"mode": "complex", "solutions": ["1"]})
    assert time.monotonic() - started < 1


def test_the_longest_line_allowed_is_still_checked_in_reasonable_time():
    import time

    line = " or ".join(f"z^{50 - k} = {k + 2}" for k in range(16))
    assert len(line) <= 200
    started = time.monotonic()
    assert check_working([line, "z = 1"], {"mode": "complex", "solutions": ["1"]}).first_wrong_line == 1
    assert time.monotonic() - started < 10


@pytest.mark.parametrize("line,wanted", [
    ("z = 1/0", {"solutions": ["1"]}), ("z = 1/0", {"solutions": ["1/0"]}), ("1/0", {"expression": "1/0"}),
    ("0/0", {"expression": "0/0"}), ("z = 0/0", {"solutions": ["0/0"]}),
])
def test_a_value_that_is_not_a_number_is_never_a_right_answer_even_against_itself(line, wanted):
    assert check_working([line], {"mode": "complex", **wanted}).final_answer_correct is False


@pytest.mark.parametrize("line", ["z = z", "1 = 1", "z + w = 3", "e^(i pi) = -1", "z - z = 0"])
def test_an_equation_line_without_exactly_one_unknown_never_follows_or_leads_anywhere(line):
    wanted = {"mode": "complex", "solutions": ["1", "2"]}
    assert check_working([line, "z = 1 or z = 2"], wanted).first_wrong_line == 1
    assert check_working(["z^2 - 3z + 2 = 0", line, "z = 1 or z = 2"], wanted).first_wrong_line == 1


@pytest.mark.parametrize("line", ["z = 1 or ", "z = 1, z = 2,", "z = 1 and z = 2", "z = 1; z = 2", "z = 1 = 1",
                                  "z = 1 or 2"])
def test_a_line_that_is_not_equations_joined_by_or_or_commas_is_an_error(line):
    with pytest.raises(ValueError):
        check_working([line], {"mode": "complex", "solutions": ["1", "2"]})


def test_a_root_set_must_state_values_and_state_each_once():
    wanted = {"mode": "complex", "solutions": ["1", "2"]}
    for line in ["z - 1 = 0 or z = 2", "z = 1 or z = 1 or z = 2", "z = 1", "z = 1 or z = 2 or z = 3", "z = w or z = 2"]:
        assert check_working([line], wanted).final_answer_correct is False, line


def test_too_many_lines_or_too_large_a_power_is_refused_before_any_work_is_done():
    import time

    started = time.monotonic()
    with pytest.raises(ValueError, match="at most 50 lines"):
        check_working(["z = 1"] * 51, {"mode": "complex", "solutions": ["1"]})
    for line in ["z^51 = 1", "z^999 = 1", "(1 + i)^(10^6)", "z^(2^9) = 1"]:
        with pytest.raises(ValueError, match="[Ee]xponents"):
            check_working([line, "z = 1"], {"mode": "complex", "solutions": ["1"]})
    assert check_working(["z = 1"] * 50, {"mode": "complex", "solutions": ["1"]}).final_answer_correct is True
    assert time.monotonic() - started < 5


def test_the_old_spelling_of_the_opt_in_is_refused_not_read_as_real_working():
    """``domain`` used to switch the mode. Left in, it must not be silently ignored: the line would
    be read with i as a letter and marked as real working."""
    for expected in [{"domain": "complex", "expression": "-1 + 2i"}, {"domain": "matrix", "expression": "1"}]:
        with pytest.raises(ValueError, match="mode"):
            check_working(["2i - 1"], expected)
        assert client.post("/check-working", json={"lines": ["2i - 1"], "expected": expected}).status_code == 422
        assert run_check({"id": "w", "kind": "working", "lines": ["2i - 1"], "expected": expected})["ok"] is False


@pytest.mark.parametrize("model,expression", [
    ("conj(1 + i)", "conj(1 + i)"), ("1 - i", "conj(1 + i)"), ("sqrt(-1)", "i"), ("i", "sqrt(-1)"),
    ("re(3 + 4i) + im(3 + 4i) i", "3 + 4i"), ("|3 + 4i|", "5"), ("e^(i pi)", "-1"), ("2i - 1", "-1 + 2i"),
    ("arg(i)", "pi/2"),
])
def test_the_live_answer_check_reads_a_complex_model_answer_in_complex_mode(model, expression):
    """Content checking and live marking must agree (Codex on #502): the model answer is marked as
    a learner's would be, in complex mode, whatever complex names it uses; a near miss is refused."""
    assert check_working([model], {"mode": "complex", "expression": expression}).final_answer_correct
    live = {"id": "c#live", "kind": "working", "lines": [model], "live": {"mode": "complex"},
            "expected": {"expression": model, "mode": "complex"}}
    assert run_check(live) == {"id": "c#live", "ok": True}
    wrong = {**live, "lines": [f"({model}) + 1"]}
    assert run_check(wrong)["ok"] is False


def test_the_live_answer_check_in_complex_mode_still_refuses_a_wrong_model_answer_and_keeps_the_form():
    formed = {"id": "f#live", "kind": "working", "lines": ["-1 + 2i"], "live": {"mode": "complex"},
              "expected": {"expression": "-1 + 2i", "mode": "complex", "form": "cartesian"}}
    assert run_check(formed) == {"id": "f#live", "ok": True}
    assert run_check({**formed, "lines": ["(-5 + 10i)/5"]})["ok"] is False        # right value, wrong form
    assert run_check({**formed, "lines": ["-1 - 2i"]})["ok"] is False


@pytest.mark.parametrize("line", [
    "z^2/z = 0", "0 = z^2/z", "z*z/z = 0", "z + z - z = 0", "1*z = 0", "z = 0*z", "z = z - z", "z = 0 + (z - z)",
])
def test_a_final_root_is_read_from_the_line_as_written_not_after_it_is_simplified(line):
    # Each of these reads as "z = 0" only once something is cancelled; z^2/z = 0 has no root at all.
    # The unknown side must be the bare letter as written, and the value side must name no letter.
    result = check_working([line], {"mode": "complex", "solutions": ["0"]})
    assert result.final_answer_correct is False


@pytest.mark.parametrize("line", ["z = 0", "0 = z", "(z) = 0", "z = 2 - 2", "z = 0i"])
def test_a_final_root_written_as_a_letter_and_a_value_is_still_accepted(line):
    assert check_working([line], {"mode": "complex", "solutions": ["0"]}).final_answer_correct is True
