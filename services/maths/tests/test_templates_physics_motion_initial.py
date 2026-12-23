"""GCSE Physics uniform acceleration (S8): a fourth way of asking about a car that speeds up.

The family "speeding-up-three-ways" (a car already moving) asked for the acceleration, the
distance and the final velocity. This adds the initial velocity, by an exact square root:
initial velocity² = final velocity² − 2 x acceleration x distance. The family keeps its name
so the fifteen approved items are untouched; the newer rules apply to this template only.
"""
import json
import re
from dataclasses import replace
from pathlib import Path

import pytest

from app.templates import build
from app.templates.core import GenerationError, cross_check, draw_params, generate, make_item
from app.templates.gcse_physics_motion import (
    INITIAL_TEMPLATES, MOTIONS, TEMPLATES, _initial_template,
)
from app.templates.gcse_physics_slowing import TEMPLATES as SLOWING_TEMPLATES

NOW = "2026-12-15T00:00:00Z"
REPO = Path(__file__).resolve().parents[3]
RESULTS = {r["id"]: r for r in json.loads(
    (REPO / "content/standard-results/gcse-physics.json").read_text())["results"]}
COURSE = build.COURSES["gcse-physics"]
WHOLE = r"[1-9]\d*"
EQUATION = "final velocity² − initial velocity² = 2 × acceleration × distance"
MOVING = MOTIONS[1]
[FIND_INITIAL] = INITIAL_TEMPLATES
EARLIER = TEMPLATES[3:]  # the family's three approved ways of asking
P = {"u": 6, "v": 10, "a": 4}  # 100 − 36 = 64 = 2 × 4 × 8


def _broken(change):
    def write(params):
        return change(FIND_INITIAL.write(params))
    return replace(FIND_INITIAL, write=write)


def _shown(prompt):
    return [int(n) for n in re.findall(r"\d+", prompt.split("Give your")[0].replace("m/s²", ""))]


def _items():
    return generate(FIND_INITIAL, COURSE.count, NOW)


def _draws():
    u, v, a = (param.values() for param in FIND_INITIAL.params)
    found = [{"u": x, "v": y, "a": z} for x in u for y in v for z in a]
    return [p for p in found if FIND_INITIAL.rules[0].holds(p)]


def test_the_family_keeps_its_name_and_its_approved_templates():
    assert MOVING.slug == "uniform-acceleration" and MOVING.family == "speeding-up-three-ways"
    assert [t.id for t in TEMPLATES] == [
        "gcse-physics-3-4-4-uniform-acceleration-from-rest-find-acceleration",
        "gcse-physics-3-4-4-uniform-acceleration-from-rest-find-distance",
        "gcse-physics-3-4-4-uniform-acceleration-from-rest-find-final-velocity",
        "gcse-physics-3-4-4-uniform-acceleration-find-acceleration",
        "gcse-physics-3-4-4-uniform-acceleration-find-distance",
        "gcse-physics-3-4-4-uniform-acceleration-find-final-velocity",
    ]
    assert all(t.rules and not t.distinct_answers and t.count is None for t in TEMPLATES)


def test_the_initial_velocity_is_a_fourth_way_in_the_same_family_after_the_slowing_ones():
    assert FIND_INITIAL.id == "gcse-physics-3-4-4-uniform-acceleration-find-initial-velocity"
    assert FIND_INITIAL.look_alike == "speeding-up-three-ways", "the name is historical"
    assert FIND_INITIAL.learning_point == EARLIER[0].learning_point
    assert FIND_INITIAL.topic == "gcse-physics-3-4-4" and FIND_INITIAL.citations == EARLIER[0].citations
    at = list(COURSE.templates).index(FIND_INITIAL)
    assert list(COURSE.templates)[at - len(SLOWING_TEMPLATES):at] == list(SLOWING_TEMPLATES)
    assert len({t.id for t in COURSE.templates}) == len(COURSE.templates)
    assert (FIND_INITIAL.difficulty, FIND_INITIAL.marks) == (4, 3)
    assert "rearrange" in FIND_INITIAL.tags


def test_items_are_drafts_that_rely_on_the_verified_equation():
    item = make_item(FIND_INITIAL, 1, NOW)
    assert item["type"] == "numeric"
    assert item["relies_on"] == ["gcse-physics-result-uniform-acceleration"]
    assert RESULTS[item["relies_on"][0]]["verification"]["status"] == "verified"
    assert item["verification"]["status"] == "draft"
    assert set(item["answer"]) == {"value", "unit"}, "no tolerance, no second accepted value"
    assert item["answer"]["unit"] == "m/s" and item["exact"]["quantity"] == "velocity"
    assert re.fullmatch(WHOLE, item["answer"]["value"])


def test_the_question_and_the_working_are_worded_as_agreed():
    q = FIND_INITIAL.write(P)
    assert q["prompt"] == (
        "A car travelling along a straight road speeds up with a uniform acceleration of "
        "4 m/s² over a distance of 8 m and reaches 10 m/s. Calculate the initial velocity of "
        "the car. Give your answer in metres per second (m/s).")
    assert q["answer"] == {"value": "6", "unit": "m/s"}
    assert q["explanation"] == (
        "Final velocity² − initial velocity² = 2 × acceleration × distance, so initial "
        "velocity² = final velocity² − 2 × acceleration × distance = 10² − 2 × 4 × 8 = 36, "
        "so initial velocity = √36 = 6 m/s.")
    assert q["verify"]["expression"] == "sqrt(10**2 - 2 * 4 * 8)"
    assert q["mark_scheme"] == ["M1 for 10² − 2 × 4 × 8", "M1 for √36", "A1 for 6"]
    assert q["hint"] == (f"Use the equation {EQUATION}, rearrange it to find initial "
                         "velocity², then take the square root.")


def test_every_instance_passes_the_engine_and_the_independent_second_check():
    items = _items()
    assert len(items) == COURSE.count == FIND_INITIAL.count
    assert len({item["prompt"] for item in items}) == COURSE.count
    for item in items:
        params = draw_params(FIND_INITIAL, item["template"]["seed"])
        assert cross_check(FIND_INITIAL, params, item) == []
        assert "-" not in item["prompt"] and "−" not in item["prompt"]
        assert re.findall(r"\d+", item["hint"]) == ["2"], "only the 2 of the equation"


def test_every_allowed_draw_is_whole_exact_and_follows_the_newer_rules():
    draws = _draws()
    assert len(draws) >= 20
    for p in draws:
        u, v, a = p["u"], p["v"], p["a"]
        assert 3 <= u <= 10 and u + 2 <= v <= 20 and 1 <= a <= 5
        assert (v * v - u * u) % (2 * a) == 0
        s = (v * v - u * u) // (2 * a)
        assert 4 <= s <= 200
        assert u != 2 and u not in (v, a, s), "no answer of 2 or of a given number"
        assert len({v, a, s}) == 3, "no number given twice"
        q = FIND_INITIAL.write(p)
        assert q["answer"]["value"] == str(u)
        assert sorted(_shown(q["prompt"])) == sorted([v, a, s]), q["prompt"]
        assert FIND_INITIAL.recheck(p, {"prompt": q["prompt"], "answer": q["answer"]}) == []


def test_the_answers_differ_and_a_given_number_appears_at_most_twice():
    assert FIND_INITIAL.distinct_answers
    items = _items()
    assert len({item["answer"]["value"] for item in items}) == COURSE.count
    shown = [_shown(item["prompt"]) for item in items]
    for column in zip(*shown):  # acceleration, distance, final velocity, in sentence order
        assert max(column.count(x) for x in column) <= 2, column


def test_no_question_is_one_of_the_family_run_backwards():
    used = set()
    for template in EARLIER:
        for item in generate(template, COURSE.count, NOW):
            p = draw_params(template, item["template"]["seed"])
            used.add((p["u"], p["v"], p["a"]))
    # Fourteen, not fifteen: two of the approved items share their numbers (they predate this
    # rule, and are left as approved).
    assert len(used) == 3 * COURSE.count - 1
    for u, v, a in used:
        assert not FIND_INITIAL.rules[0].holds({"u": u, "v": v, "a": a})
    for item in _items():
        p = draw_params(FIND_INITIAL, item["template"]["seed"])
        assert (p["u"], p["v"], p["a"]) not in used
    for seed in range(1, 200):
        p = draw_params(FIND_INITIAL, seed)
        assert (p["u"], p["v"], p["a"]) not in used


def test_no_question_mirrors_a_slowing_down_question():
    """A car slowing from 16 m/s to 8 m/s at 3 m/s² over 32 m, then one speeding up from 8 m/s
    to 16 m/s at 3 m/s² over 32 m, would be the same numbers again."""
    mirrored = set()
    for template in SLOWING_TEMPLATES:
        for item in generate(template, COURSE.count, NOW):
            p = draw_params(template, item["template"]["seed"])
            mirrored.add((p["v"], p["u"], p["d"]))  # their final velocity is our initial one
    assert (8, 16, 3) in mirrored and len(mirrored) == 3 * COURSE.count
    for u, v, a in mirrored:
        assert not FIND_INITIAL.rules[0].holds({"u": u, "v": v, "a": a})
    for item in _items():
        p = draw_params(FIND_INITIAL, item["template"]["seed"])
        assert (p["u"], p["v"], p["a"]) not in mirrored


def test_a_wrong_answer_and_the_common_slips_are_caught():
    def wrong(q):
        return {**q, "answer": {**q["answer"], "value": str(int(q["answer"]["value"]) + 1)}}
    with pytest.raises(GenerationError, match="recheck: answer"):
        make_item(_broken(wrong), 1, NOW)
    q = FIND_INITIAL.write(P)
    for slip in ("36", "10", "-6", "14"):  # the square, the final velocity, a minus, v² + 2as
        item = {"prompt": q["prompt"], "answer": {**q["answer"], "value": slip}}
        assert FIND_INITIAL.recheck(P, item) != [], slip


def test_a_wrong_unit_other_words_or_other_numbers_are_caught():
    q = FIND_INITIAL.write(P)
    assert FIND_INITIAL.recheck(P, {"prompt": q["prompt"],
                                    "answer": {**q["answer"], "unit": "m"}}) != []
    assert FIND_INITIAL.recheck(P, {"prompt": q["prompt"].replace("speeds up", "moves"),
                                    "answer": q["answer"]}) == [
        "the question is not in the expected words"]
    bumped = q["prompt"].replace("8 m ", "9 m ")
    assert bumped != q["prompt"]
    assert FIND_INITIAL.recheck(P, {"prompt": bumped, "answer": q["answer"]}) != []
    extra = {**q["answer"], "also_accept": [{"value": "-6", "note": "x"}]}
    assert FIND_INITIAL.recheck(P, {"prompt": q["prompt"], "answer": extra}) != []


# Standing row: what happens with a non-number (1/0, oo, nan) in any input?
@pytest.mark.parametrize("bad", ["1/0", "oo", "nan", "zoo", "inf", "", "6 m/s", "-3", "06",
                                 "6.0", "√36", "sqrt(36)", "1e1"])
def test_an_answer_that_is_not_a_plain_whole_number_is_refused(bad):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "value": bad}}
    with pytest.raises(GenerationError):
        make_item(_broken(wrong), 1, NOW)


def test_a_distance_with_no_whole_root_or_past_a_standing_start_is_refused_not_rounded():
    q = FIND_INITIAL.write(P)
    for distance in ("9 m ", "13 m "):  # 100 − 72 = 28 has no whole root; 100 − 104 < 0
        prompt = q["prompt"].replace("8 m ", distance)
        assert prompt != q["prompt"]
        errors = FIND_INITIAL.recheck(P, {"prompt": prompt, "answer": q["answer"]})
        assert any("never rounded" in e for e in errors), distance


# Standing row: what bounds the work?
def test_the_work_is_bounded():
    u, v, a = FIND_INITIAL.params
    assert (u.low, u.high, v.low, v.high, a.low, a.high) == (2, 10, 3, 20, 1, 5)
    assert len(u.values()) * len(v.values()) * len(a.values()) <= 5000
    assert len(_draws()) >= COURSE.count * 4
    with pytest.raises((ValueError, GenerationError)):
        _initial_template(MOVING, EARLIER, frozenset(), most_alike=0)


def test_committed_physics_items_match_a_fresh_generation():
    assert build.check(REPO / COURSE.out_dir, course=COURSE) == []
