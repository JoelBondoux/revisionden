"""An expected answer that is an equation, marked through check_working (live marking).

Only the final line is marked, with the "same equation" rule of app/equation.py.
"""
import pytest

from app.working import UnreadableLine, check_working


def final(lines, equation):
    return check_working(lines, {"equation": equation}).final_answer_correct


def test_the_final_line_is_marked_as_the_same_equation_in_any_form():
    assert final(["x + 2y = 12"], "y = -x/2 + 6") is True
    assert final(["y = -1/2*x + 6"], "y = -x/2 + 6") is True
    assert final(["y = 0.5x + 6"], "y = x/2 + 6") is True
    assert final(["x^2 + y^2 - 4x + 6y - 12 = 0"], "(x - 2)^2 + (y + 3)^2 = 25") is True
    assert final(["y = -x/2 + 7"], "y = -x/2 + 6") is False
    assert final(["2y = -x + 6"], "y = -x/2 + 6") is False


def test_an_equation_with_more_solutions_is_not_the_same_equation():
    assert final(["x^2 = 16"], "x = 4") is False
    assert final(["x = 4"], "x^2 = 16") is False
    assert final(["x y = 1"], "y = 1/x") is False


def test_only_the_final_line_is_marked_for_this_kind():
    result = check_working(["y - 3 = 2(x - 1)", "y = 2x + 5", "y = 2x + 1"],
                           {"equation": "y = 2x + 1"})
    assert result.final_answer_correct is True
    assert result.first_wrong_line is None        # the lines in between are not judged


def test_a_final_line_that_is_not_one_equation_is_wrong_not_an_error():
    assert final(["2x + 1"], "y = 2x + 1") is False


def test_a_line_with_two_equals_signs_is_unreadable_as_for_every_other_kind():
    # The standing rule (F27): the student is asked to retype it, never marked wrong.
    with pytest.raises(UnreadableLine):
        check_working(["y = 2x + 1 = 3"], {"equation": "y = 2x + 1"})


def test_an_unreadable_line_is_still_reported_as_unreadable():
    with pytest.raises(UnreadableLine):
        check_working(["y = 2x +"], {"equation": "y = 2x + 1"})


def test_the_other_expected_kinds_are_unchanged():
    assert check_working(["2x = 8", "x = 4"], {"solutions": ["4"]}).final_answer_correct is True
    assert check_working(["2x + 2x"], {"expression": "4x"}).final_answer_correct is True


def test_a_live_check_on_an_equation_tries_it_doubled_and_a_near_miss():
    from app.content_check import run_check
    live = {"id": "a", "kind": "working", "live": {"euler": True, "real": True},
            "lines": ["y = 2x - 1"], "expected": {"equation": "y = 2x - 1", "euler": True}}
    assert run_check(live)["ok"]


def test_an_equation_answer_reads_e_as_the_item_does():
    from app.working import check_working
    line = ["y = exp(1)*x"]
    assert check_working(line, {"equation": "y = e*x", "euler": True}).final_answer_correct
    assert not check_working(line, {"equation": "y = e*x"}).final_answer_correct
