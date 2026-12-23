"""GCSE Physics slowing-down templates (S8): a car that slows from one velocity to another.

The DfE equation final velocity² − initial velocity² = 2 x acceleration x distance with a
negative acceleration, so initial velocity² − final velocity² = 2 x deceleration x distance.
The car never comes to rest here (that is the braking family). Three ways of asking: the
distance, the deceleration (its negative is also marked right, with a note) and the final
velocity by an exact square root.
"""
import json
import re
from dataclasses import replace
from pathlib import Path

import pytest

from app.templates import build
from app.templates.core import GenerationError, cross_check, draw_params, generate, make_item
from app.templates.gcse_physics import TEMPLATES as TWO_FACTOR
from app.templates.gcse_physics_braking import TEMPLATES as BRAKING_TEMPLATES
from app.templates.gcse_physics_motion import TEMPLATES as MOTION
from app.templates.gcse_physics_products import TEMPLATES as THREE_FACTOR
from app.templates.gcse_physics_slowing import (
    BRAKING_PAIRS, SLOWING, TEMPLATES, Slowing, _family, _template,
)
from app.templates.gcse_physics_squares import TEMPLATES as SQUARED
from app.templates.gcse_physics_squares import WHOLE_TEMPLATES

NOW = "2026-12-15T00:00:00Z"
REPO = Path(__file__).resolve().parents[3]
TREE = json.loads((REPO / "content/topic-trees/gcse-physics-aqa.json").read_text())
RESULTS = {r["id"]: r for r in json.loads(
    (REPO / "content/standard-results/gcse-physics.json").read_text())["results"]}
COURSE = build.COURSES["gcse-physics"]
WHOLE = r"[1-9]\d*"
EQUATION = "final velocity² − initial velocity² = 2 × acceleration × distance"
NOTE = "A deceleration is written as a positive number: {d} m/s², not −{d} m/s²."
ALL = pytest.mark.parametrize("template", TEMPLATES, ids=lambda t: t.id)
FIND_DISTANCE, FIND_DECELERATION, FIND_VELOCITY = TEMPLATES
UNKNOWN = {FIND_DISTANCE.id: "s", FIND_DECELERATION.id: "d", FIND_VELOCITY.id: "v"}
GIVEN = {"s": ("u", "v", "d"), "d": ("u", "v", "s"), "v": ("u", "d", "s")}
P = {"u": 14, "v": 6, "d": 5}  # 196 − 36 = 160 = 2 × 5 × 16


def _leaves(nodes):
    for node in nodes:
        yield from _leaves(node["children"]) if "children" in node else [node]


LEAVES = {leaf["id"]: leaf for leaf in _leaves(TREE["topics"])}


def _broken(template, change):
    def write(params):
        return change(template.write(params))
    return replace(template, write=write)


def _shown(prompt):
    return re.findall(r"\d+", prompt.split("Give your")[0].replace("m/s²", ""))


def _numbers(p):
    return {**p, "s": SLOWING.distance(p)}


def _items(template):
    return generate(template, COURSE.count, NOW)


def test_slowing_down_is_asked_three_ways_in_its_own_family():
    assert isinstance(SLOWING, Slowing)
    assert [t.id for t in TEMPLATES] == [
        "gcse-physics-3-4-4-slowing-down-find-distance",
        "gcse-physics-3-4-4-slowing-down-find-deceleration",
        "gcse-physics-3-4-4-slowing-down-find-final-velocity",
    ]
    assert {t.look_alike for t in TEMPLATES} == {"slowing-down"}
    assert not {t.look_alike for t in TEMPLATES} & {t.look_alike for t in BRAKING_TEMPLATES}


def test_the_slowing_templates_follow_the_braking_ones_in_the_physics_course_with_their_own_ids():
    before = (list(TWO_FACTOR) + list(THREE_FACTOR) + list(SQUARED) + list(MOTION)
              + list(WHOLE_TEMPLATES) + list(BRAKING_TEMPLATES))
    # Later batches follow (each batch's own test file checks where it sits).
    full = before + list(TEMPLATES)
    assert list(COURSE.templates)[:len(full)] == full
    assert not {t.id for t in TEMPLATES} & {t.id for t in before}


@ALL
def test_each_template_cites_the_dfe_content_only_and_both_results(template):
    leaf = LEAVES[template.topic]
    assert template.topic == "gcse-physics-3-4-4"
    topic, equation, deceleration = template.citations
    assert topic == {**leaf["citations"][0], "supports": ["question"]}
    assert equation == RESULTS["gcse-physics-result-uniform-acceleration"]["citations"][0]
    assert deceleration == RESULTS["gcse-physics-result-deceleration"]["citations"][0]
    assert all("aqa" not in c["url"] for c in template.citations)
    assert template.source_ref == f"DfE GCSE physics subject content {leaf['spec_ref'][0]}"
    assert not leaf.get("higher_only") and not leaf.get("separate_only")
    assert not leaf.get("learning_points")


@ALL
def test_items_are_drafts_that_rely_on_two_verified_results(template):
    item = make_item(template, 1, NOW)
    assert item["type"] == "numeric"
    assert item["relies_on"] == ["gcse-physics-result-uniform-acceleration",
                                 "gcse-physics-result-deceleration"]
    assert all(RESULTS[r]["verification"]["status"] == "verified" for r in item["relies_on"])
    assert item["verification"]["status"] == "draft"
    extra = {"also_accept"} if template is FIND_DECELERATION else set()
    assert set(item["answer"]) == {"value", "unit"} | extra, "no decimal_places, no tolerance"
    assert re.fullmatch(WHOLE, item["answer"]["value"]), "a positive whole number"
    assert item["look_alike"] == "slowing-down" and len(item["look_alike"]) <= 40
    assert item["learning_point"] == "gcse-physics-3-4-4-lp-slowing-down-rearrange"


def test_each_question_asks_for_its_own_quantity_in_its_own_unit():
    asked = [(make_item(t, 1, NOW)["answer"]["unit"], make_item(t, 1, NOW)["exact"]["quantity"])
             for t in TEMPLATES]
    assert asked == [("m", "length"), ("m/s²", "acceleration"), ("m/s", "velocity")]
    endings = ("metres (m)", "metres per second squared (m/s²)", "metres per second (m/s)")
    for template, words in zip(TEMPLATES, endings):
        assert make_item(template, 1, NOW)["prompt"].endswith(f" Give your answer in {words}.")


def test_the_questions_are_worded_as_agreed():
    assert FIND_DISTANCE.write(P)["prompt"] == (
        "A car travelling along a straight road slows from 14 m/s to 6 m/s with a uniform "
        "deceleration of 5 m/s². Calculate the distance the car travels while it slows down. "
        "Give your answer in metres (m).")
    assert FIND_DECELERATION.write(P)["prompt"] == (
        "A car travelling along a straight road slows from 14 m/s to 6 m/s with uniform "
        "deceleration over a distance of 16 m. Calculate the deceleration of the car. Give "
        "your answer in metres per second squared (m/s²).")
    assert FIND_VELOCITY.write(P)["prompt"] == (
        "A car travelling along a straight road at 14 m/s slows with a uniform deceleration "
        "of 5 m/s² over a distance of 16 m. Calculate the final velocity of the car. Give "
        "your answer in metres per second (m/s).")


@ALL
def test_a_question_never_shows_a_minus_sign_a_zero_or_a_car_at_rest(template):
    for item in _items(template):
        prompt = item["prompt"]
        assert "-" not in prompt and "−" not in prompt
        assert not re.search(r"(?<![\d.])0(?![\d.])", prompt)
        for words in ("rest", "stop", "braking distance", "stopping distance", "magnitude",
                      "size", "decimal place", "significant"):
            assert words not in prompt, words
        assert "slows" in prompt and "uniform deceleration" in prompt


@ALL
def test_every_instance_passes_the_engine_and_the_independent_second_check(template):
    items = _items(template)
    assert len(items) == COURSE.count
    assert len({item["prompt"] for item in items}) == COURSE.count
    for item in items:
        params = draw_params(template, item["template"]["seed"])
        assert cross_check(template, params, item) == []


@ALL
def test_every_allowed_draw_is_whole_exact_and_of_the_agreed_size(template):
    unknown = UNKNOWN[template.id]
    draws = SLOWING.draws(unknown)
    assert len(draws) >= 20
    for p in draws:
        u, v, d = p["u"], p["v"], p["d"]
        assert 6 <= u <= 30 and 2 <= v <= u - 2 and 1 <= d <= 8
        assert v > 0, "the car never comes to rest: that is the braking family"
        assert (u * u - v * v) % (2 * d) == 0
        s = (u * u - v * v) // (2 * d)
        assert 4 <= s <= 200
        q = template.write(p)
        numbers = {"u": u, "v": v, "d": d, "s": s}
        assert q["answer"]["value"] == str(numbers[unknown]), q["prompt"]
        given = [numbers[k] for k in GIVEN[unknown]]
        assert sorted(int(n) for n in _shown(q["prompt"])) == sorted(given), q["prompt"]
        item = {"prompt": q["prompt"], "answer": q["answer"]}
        assert template.recheck(p, item) == [], q["prompt"]


@ALL
def test_no_answer_is_two_or_a_given_number_and_no_number_is_given_twice(template):
    unknown = UNKNOWN[template.id]
    for p in SLOWING.draws(unknown):
        numbers = _numbers(p)
        given = [numbers[k] for k in GIVEN[unknown]]
        assert numbers[unknown] != 2 and numbers[unknown] not in given
        assert len(set(given)) == 3, f"a number is given twice: {given}"
    for seed in range(1, 60):
        assert SLOWING.allows(draw_params(template, seed), unknown)


@ALL
def test_no_question_repeats_the_numbers_of_a_braking_question(template):
    """Lead, 2026-12-15: no (initial velocity, deceleration) pair may repeat a braking
    item's pair, so nothing here feels like a braking question again."""
    assert (12, 8) in BRAKING_PAIRS and (24, 3) in BRAKING_PAIRS and len(BRAKING_PAIRS) == 15
    used = set()
    for t in BRAKING_TEMPLATES:
        for item in generate(t, COURSE.count, NOW):
            p = draw_params(t, item["template"]["seed"])
            used.add((p["u"], p["d"]))
    assert used == set(BRAKING_PAIRS)
    for p in SLOWING.draws(UNKNOWN[template.id]):
        assert (p["u"], p["d"]) not in BRAKING_PAIRS
    assert not SLOWING.allows({"u": 12, "v": 4, "d": 8}, "s"), "12 m/s and 8 m/s² is a braking pair"
    assert SLOWING.distance({"u": 12, "v": 4, "d": 8}) == 8, "and would otherwise be a whole 8 m"


def test_no_question_is_another_one_of_the_family_run_backwards():
    used = []
    for template in TEMPLATES:
        assert template.count == COURSE.count == SLOWING.count
        for item in _items(template):
            p = draw_params(template, item["template"]["seed"])
            used.append((p["u"], p["v"], p["d"]))
    assert len(used) == len(set(used)) == 3 * COURSE.count, used
    for n, template in enumerate(TEMPLATES[1:], start=1):
        for u, v, d in used[:n * COURSE.count]:
            assert not template.rules[0].holds({"u": u, "v": v, "d": d})
        for seed in range(1, 200):
            p = draw_params(template, seed)
            assert (p["u"], p["v"], p["d"]) not in used[:n * COURSE.count]


@ALL
def test_the_answers_differ_and_a_given_number_appears_at_most_twice(template):
    assert template.distinct_answers and SLOWING.most_alike == 2
    unknown = UNKNOWN[template.id]
    items = _items(template)
    answers = [item["answer"]["value"] for item in items]
    assert len(set(answers)) == COURSE.count, answers
    draws = [_numbers(draw_params(template, item["template"]["seed"])) for item in items]
    for key in GIVEN[unknown]:
        shown = [n[key] for n in draws]
        assert max(shown.count(x) for x in shown) <= 2, (key, shown)


def test_the_working_shows_each_step():
    distance = FIND_DISTANCE.write(P)
    assert distance["answer"] == {"value": "16", "unit": "m"}
    assert distance["explanation"] == (
        "Final velocity² − initial velocity² = 2 × acceleration × distance. The car is "
        "slowing down, so its acceleration is negative: a deceleration of 5 m/s² is an "
        "acceleration of −5 m/s². So initial velocity² − final velocity² = 2 × deceleration "
        "× distance, and distance = (initial velocity² − final velocity²) ÷ (2 × "
        "deceleration) = (14² − 6²) ÷ (2 × 5) = 16 m.")
    assert distance["verify"]["expression"] == "(14**2 - 6**2) / (2 * 5)"
    assert distance["mark_scheme"] == ["M1 for (14² − 6²) ÷ (2 × 5)", "A1 for 16"]
    deceleration = FIND_DECELERATION.write(P)
    assert deceleration["answer"] == {
        "value": "5", "unit": "m/s²",
        "also_accept": [{"value": "-5", "note": NOTE.format(d=5)}],
    }
    assert deceleration["explanation"] == (
        "Final velocity² − initial velocity² = 2 × acceleration × distance. The car is "
        "slowing down, so its acceleration is negative: the deceleration is its size. So "
        "initial velocity² − final velocity² = 2 × deceleration × distance, and deceleration "
        "= (initial velocity² − final velocity²) ÷ (2 × distance) = (14² − 6²) ÷ (2 × 16) = "
        "5 m/s².")
    assert deceleration["verify"]["expression"] == "(14**2 - 6**2) / (2 * 16)"
    velocity = FIND_VELOCITY.write(P)
    assert velocity["answer"] == {"value": "6", "unit": "m/s"}
    assert velocity["explanation"] == (
        "Final velocity² − initial velocity² = 2 × acceleration × distance. The car is "
        "slowing down, so its acceleration is negative: a deceleration of 5 m/s² is an "
        "acceleration of −5 m/s². So initial velocity² − final velocity² = 2 × deceleration "
        "× distance, so final velocity² = initial velocity² − 2 × deceleration × distance = "
        "14² − 2 × 5 × 16 = 36, so final velocity = √36 = 6 m/s.")
    assert velocity["verify"]["expression"] == "sqrt(14**2 - 2 * 5 * 16)"
    assert velocity["mark_scheme"] == ["M1 for 14² − 2 × 5 × 16", "M1 for √36", "A1 for 6"]


@ALL
def test_the_hint_names_the_equation_and_the_sign_without_the_answer(template):
    for item in _items(template):
        assert item["hint"].startswith(f"Use the equation {EQUATION}.")
        assert "slowing down, so its acceleration is negative" in item["hint"]
        assert re.findall(r"\d+", item["hint"]) == ["2"], "only the 2 of the equation"
    assert "square root" in make_item(FIND_VELOCITY, 1, NOW)["hint"]


def test_the_root_is_the_hardest_question():
    assert [t.difficulty for t in TEMPLATES] == [3, 3, 4]
    assert [t.marks for t in TEMPLATES] == [2, 2, 3]
    assert all("rearrange" in t.tags for t in TEMPLATES)


def test_only_the_deceleration_accepts_its_negative_with_the_agreed_note():
    for item in _items(FIND_DECELERATION):
        d = item["answer"]["value"]
        assert item["answer"]["also_accept"] == [{"value": f"-{d}", "note": NOTE.format(d=d)}]
    for template in (FIND_DISTANCE, FIND_VELOCITY):
        for item in _items(template):
            assert "also_accept" not in item["answer"]
        q = template.write(P)
        extra = [{"value": "-" + q["answer"]["value"], "note": NOTE.format(d=5)}]
        item = {"prompt": q["prompt"], "answer": {**q["answer"], "also_accept": extra}}
        assert template.recheck(P, item) != []


@pytest.mark.parametrize("also", [
    None, [],
    [{"value": "5", "note": NOTE.format(d=5)}],
    [{"value": "-6", "note": NOTE.format(d=5)}],
    [{"value": "-5", "note": "Close enough."}],
    [{"value": "-5", "note": NOTE.format(d=5)}, {"value": "50", "note": NOTE.format(d=5)}],
    [{"value": "nan", "note": NOTE.format(d=5)}],
    [{"value": "1/0", "note": NOTE.format(d=5)}],
])
def test_any_other_also_accepted_value_or_note_is_caught(also):
    q = FIND_DECELERATION.write(P)
    answer = {k: v for k, v in q["answer"].items() if k != "also_accept"}
    if also is not None:
        answer["also_accept"] = also
    assert FIND_DECELERATION.recheck(P, {"prompt": q["prompt"], "answer": answer}) != []
    assert FIND_DECELERATION.recheck(P, {"prompt": q["prompt"], "answer": q["answer"]}) == []


@ALL
def test_a_wrong_answer_is_caught(template):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "value": str(int(q["answer"]["value"]) + 1)}}
    with pytest.raises(GenerationError, match="recheck: answer"):
        make_item(_broken(template, wrong), 1, NOW)


@ALL
def test_a_negative_stored_answer_is_caught(template):
    q = template.write(P)
    item = {"prompt": q["prompt"], "answer": {**q["answer"], "value": "-" + q["answer"]["value"]}}
    assert template.recheck(P, item) != []


def test_the_velocity_squared_or_the_initial_velocity_given_as_the_answer_is_caught():
    q = FIND_VELOCITY.write(P)
    for slip in ("36", "14"):
        item = {"prompt": q["prompt"], "answer": {**q["answer"], "value": slip}}
        assert FIND_VELOCITY.recheck(P, item) != []


@ALL
def test_a_wrong_unit_is_caught(template):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "unit": "kg"}}
    with pytest.raises(GenerationError, match="unit"):
        make_item(_broken(template, wrong), 1, NOW)


@ALL
def test_question_text_that_disagrees_with_its_numbers_is_caught(template):
    def wrong(q):
        number = re.search(r"\d+", q["prompt"])
        bumped = str(int(number.group()) + 1)
        return {**q, "prompt": q["prompt"][:number.start()] + bumped + q["prompt"][number.end():]}
    with pytest.raises(GenerationError):
        make_item(_broken(template, wrong), 1, NOW)


@ALL
def test_a_question_in_other_words_is_refused(template):
    def wrong(q):
        return {**q, "prompt": q["prompt"].replace("slows", "brakes")}
    with pytest.raises(GenerationError, match="expected words"):
        make_item(_broken(template, wrong), 1, NOW)


# Standing row: what happens with a non-number (1/0, oo, nan) in any input?
@ALL
@pytest.mark.parametrize("bad", ["1/0", "oo", "nan", "zoo", "inf", "", "12 m", "-3", "012",
                                 "10.0", "√36", "sqrt(36)", "1e2"])
def test_an_answer_that_is_not_a_plain_whole_number_is_refused(template, bad):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "value": bad}}
    with pytest.raises(GenerationError):
        make_item(_broken(template, wrong), 1, NOW)


def test_a_distance_with_no_whole_root_or_a_car_that_would_stop_is_refused_not_rounded():
    q = FIND_VELOCITY.write(P)
    for distance in ("17 m.", "20 m."):  # 196 − 170 = 26 has no whole root; 196 − 200 < 0
        prompt = q["prompt"].replace("16 m.", distance)
        assert prompt != q["prompt"]
        errors = FIND_VELOCITY.recheck(P, {"prompt": prompt, "answer": q["answer"]})
        assert any("never rounded" in e for e in errors), distance


# Standing row: what bounds the work?
@ALL
def test_the_work_is_bounded_and_no_parameter_can_be_zero(template):
    u, v, d = template.params
    assert (u.name, u.low, u.high) == ("u", 6, 30)
    assert (v.name, v.low, v.high) == ("v", 2, 28)
    assert (d.name, d.low, d.high) == ("d", 1, 8)
    assert len(u.values()) * len(v.values()) * len(d.values()) <= 6000
    assert len(SLOWING.draws(UNKNOWN[template.id])) >= COURSE.count * 4


def test_a_family_with_too_many_or_too_few_questions_is_refused():
    with pytest.raises(ValueError, match="too many"):
        replace(SLOWING, slug="bad", top_velocity=300)
    with pytest.raises(ValueError, match="too few"):
        replace(SLOWING, slug="bad", top_velocity=7)


def test_a_family_whose_draws_cannot_be_settled_stops_with_an_error():
    with pytest.raises((ValueError, GenerationError)):
        _family(replace(SLOWING, slug="bad", most_alike=0))


def test_what_makes_a_draw_allowed():
    assert SLOWING.distance(P) == 16
    assert SLOWING.distance({"u": 14, "v": 6, "d": 3}) is None, "26.67 m would need rounding"
    assert SLOWING.distance({"u": 6, "v": 8, "d": 1}) is None, "the car would be speeding up"
    assert all(SLOWING.allows(P, k) for k in "sdv")
    assert not SLOWING.allows({"u": 14, "v": 13, "d": 1}, "s"), "slows by under 2 m/s"
    assert not SLOWING.allows({"u": 30, "v": 2, "d": 1}, "s"), "448 m is past 200 m"
    assert SLOWING.distance({"u": 12, "v": 10, "d": 1}) == 22
    assert not SLOWING.allows({"u": 22, "v": 20, "d": 2}, "d"), "an answer of 2"
    assert SLOWING.distance({"u": 12, "v": 8, "d": 5}) == 8
    assert not SLOWING.allows({"u": 12, "v": 8, "d": 5}, "s"), "the answer 8 m repeats 8 m/s"
    assert SLOWING.allows({"u": 12, "v": 8, "d": 5}, "v") is False, "8 m/s would repeat 8 m"
    assert not SLOWING.allows({"u": 16, "v": 4, "d": 4}, "s"), "4 m/s and 4 m/s²: twice"


def test_the_template_code_uses_no_floats():
    source = (REPO / "services/maths/app/templates/gcse_physics_slowing.py").read_text()
    assert "float" not in source and "round(" not in source
    assert not re.search(r"(?<![\w.])\d+\.\d+(?![\w.])", source), "no decimal literals in the code"


def test_a_template_for_anything_else_does_not_exist():
    with pytest.raises(KeyError):
        _template(SLOWING, "u")


def test_committed_physics_items_match_a_fresh_generation():
    assert build.check(REPO / COURSE.out_dir, course=COURSE) == []
