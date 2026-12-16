"""GCSE Physics braking templates (S8): a car that brakes to rest with uniform deceleration.

The DfE equation final velocity² − initial velocity² = 2 x acceleration x distance, with a
final velocity of zero and a negative acceleration, so initial velocity² = 2 x deceleration x
distance. Three ways of asking: the distance travelled while braking, the initial velocity by
an exact square root, and the deceleration. The deceleration is stored as a positive number,
and the same number with a minus sign is also marked right, with a note (owner ruling,
2026-12-15; F53).
"""
import json
import re
from dataclasses import replace
from pathlib import Path

import pytest

from app.templates import build
from app.templates.core import GenerationError, cross_check, draw_params, generate, make_item
from app.templates.gcse_physics import TEMPLATES as TWO_FACTOR
from app.templates.gcse_physics_braking import BRAKING, TEMPLATES, Braking, _template
from app.templates.gcse_physics_motion import TEMPLATES as MOTION
from app.templates.gcse_physics_products import TEMPLATES as THREE_FACTOR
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
ALL = pytest.mark.parametrize("template", TEMPLATES, ids=lambda t: t.id)
FIND_DISTANCE, FIND_VELOCITY, FIND_DECELERATION = TEMPLATES
UNKNOWN = {FIND_DISTANCE.id: "s", FIND_VELOCITY.id: "u", FIND_DECELERATION.id: "d"}
NOTE = "A deceleration is written as a positive number: {d} m/s², not −{d} m/s²."


def _leaves(nodes):
    for node in nodes:
        yield from _leaves(node["children"]) if "children" in node else [node]


LEAVES = {leaf["id"]: leaf for leaf in _leaves(TREE["topics"])}


def _broken(template, change):
    def write(params):
        return change(template.write(params))
    return replace(template, write=write)


def _shown(prompt):
    return re.findall(r"\d+(?:\.\d+)?", prompt.split("Give your")[0].replace("m/s²", ""))


def test_braking_to_rest_is_asked_three_ways():
    assert isinstance(BRAKING, Braking)
    assert [t.id for t in TEMPLATES] == [
        "gcse-physics-3-4-4-braking-to-rest-find-distance",
        "gcse-physics-3-4-4-braking-to-rest-find-initial-velocity",
        "gcse-physics-3-4-4-braking-to-rest-find-deceleration",
    ]


def test_the_braking_templates_come_last_in_the_physics_course_with_their_own_ids():
    before = (list(TWO_FACTOR) + list(THREE_FACTOR) + list(SQUARED) + list(MOTION)
              + list(WHOLE_TEMPLATES))
    # The slowing-down templates follow (their own test file checks the whole list).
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
    assert "large decelerations" in deceleration["quote"]
    assert all("aqa" not in c["url"] for c in template.citations)
    assert template.source_ref == f"DfE GCSE physics subject content {leaf['spec_ref'][0]}"
    assert not leaf.get("higher_only") and not leaf.get("separate_only")
    assert not leaf.get("learning_points")


@ALL
def test_items_are_drafts_that_rely_on_the_equation_and_the_deceleration_definition(template):
    item = make_item(template, 1, NOW)
    assert item["type"] == "numeric"
    assert item["relies_on"] == ["gcse-physics-result-uniform-acceleration",
                                 "gcse-physics-result-deceleration"]
    assert item["verification"]["status"] == "draft"
    extra = {"also_accept"} if template is FIND_DECELERATION else set()
    assert set(item["answer"]) == {"value", "unit"} | extra, "no decimal_places, no tolerance"
    assert re.fullmatch(WHOLE, item["answer"]["value"]), "a positive whole number"
    assert item["look_alike"] == "braking-to-rest" and len(item["look_alike"]) <= 40
    assert item["learning_point"] == "gcse-physics-3-4-4-lp-braking-to-rest-rearrange"


def test_each_question_asks_for_its_own_quantity_in_its_own_unit():
    asked = [(make_item(t, 1, NOW)["answer"]["unit"], make_item(t, 1, NOW)["exact"]["quantity"])
             for t in TEMPLATES]
    assert asked == [("m", "length"), ("m/s", "velocity"), ("m/s²", "acceleration")]
    endings = ("metres (m)", "metres per second (m/s)", "metres per second squared (m/s²)")
    for template, words in zip(TEMPLATES, endings):
        assert make_item(template, 1, NOW)["prompt"].endswith(f" Give your answer in {words}.")


@ALL
def test_the_question_uses_the_agreed_words_and_never_shows_a_zero_or_a_minus(template):
    for seed in range(1, COURSE.count + 1):
        prompt = make_item(template, seed, NOW)["prompt"]
        assert "uniform deceleration" in prompt and "comes to rest" in prompt
        assert ("uniform deceleration of" in prompt) == (template is not FIND_DECELERATION)
        assert "magnitude" not in prompt and "size" not in prompt
        assert "braking distance" not in prompt and "stopping distance" not in prompt
        assert "-" not in prompt and "−" not in prompt
        assert not re.search(r"(?<![\d.])0(?![\d.])", prompt), "the final velocity is in words"
        assert "decimal place" not in prompt and "significant" not in prompt
    assert "Calculate the distance the car travels while braking." in make_item(
        FIND_DISTANCE, 1, NOW)["prompt"]
    assert "Calculate the initial velocity of the car." in make_item(FIND_VELOCITY, 1, NOW)["prompt"]
    assert "Calculate the deceleration of the car." in make_item(
        FIND_DECELERATION, 1, NOW)["prompt"]


@ALL
def test_every_instance_passes_the_engine_and_the_independent_second_check(template):
    items = generate(template, COURSE.count, NOW)
    assert len(items) == COURSE.count
    assert len({item["prompt"] for item in items}) == COURSE.count
    for item in items:
        params = draw_params(template, item["template"]["seed"])
        assert cross_check(template, params, item) == []


@ALL
def test_every_allowed_draw_is_whole_exact_and_of_the_agreed_size(template):
    unknown = UNKNOWN[template.id]
    draws = BRAKING.draws(unknown)
    assert len(draws) >= 20
    for p in draws:
        u, d = p["u"], p["d"]
        assert 4 <= u <= 30 and 1 <= d <= 8, "4 to 30 m/s, 1 to 8 m/s²"
        assert (u * u) % (2 * d) == 0
        s = u * u // (2 * d)
        assert 4 <= s <= 200, "4 to 200 m"
        q = template.write(p)
        wanted = {"s": s, "u": u, "d": d}[unknown]
        assert q["answer"]["value"] == str(wanted), q["prompt"]
        given = sorted(int(n) for n in _shown(q["prompt"]))
        assert given == sorted(v for k, v in {"u": u, "d": d, "s": s}.items() if k != unknown)
        item = {"prompt": q["prompt"], "answer": q["answer"]}
        assert template.recheck(p, item) == [], q["prompt"]


@ALL
def test_no_answer_is_two_or_a_number_given_in_its_question(template):
    """Every hint shows the 2 of the equation, and an answer must not be copied from the
    question (lead, 2026-12-15)."""
    unknown = UNKNOWN[template.id]
    for p in BRAKING.draws(unknown):
        q = template.write(p)
        assert q["answer"]["value"] != "2"
        assert q["answer"]["value"] not in _shown(q["prompt"]), q["prompt"]
    for seed in range(1, 40):
        assert BRAKING.allows(draw_params(template, seed), unknown)


@ALL
def test_the_answers_within_a_template_are_all_different(template):
    assert template.distinct_answers
    answers = [item["answer"]["value"] for item in generate(template, COURSE.count, NOW)]
    assert len(set(answers)) == COURSE.count, answers


def test_no_question_is_another_one_of_the_family_run_backwards():
    """24 m/s and 3 m/s² giving 96 m, then 3 m/s² and 96 m giving 24 m/s, would feel like the
    same question twice (lead, 2026-12-15): the family never uses a pair of numbers twice."""
    used = []
    for template in TEMPLATES:
        assert template.count == COURSE.count == BRAKING.count
        for item in generate(template, COURSE.count, NOW):
            p = draw_params(template, item["template"]["seed"])
            used.append((p["u"], p["d"], BRAKING.distance(p)))
    assert len(used) == len(set(used)) == 3 * COURSE.count, used
    # A later template refuses the earlier ones' draws outright, at any seed.
    for n, template in enumerate(TEMPLATES[1:], start=1):
        taken = {(u, d) for u, d, _ in used[:n * COURSE.count]}
        for seed in range(1, 200):
            p = draw_params(template, seed)
            assert (p["u"], p["d"]) not in taken
        for u, d in taken:
            assert not template.rules[0].holds({"u": u, "d": d})
    for u, d, _ in used[:COURSE.count]:
        assert FIND_DISTANCE.rules[0].holds({"u": u, "d": d})


@ALL
def test_a_deceleration_appears_at_most_twice_within_a_template(template):
    """Three questions at 1 m/s² feel samey (lead, 2026-12-15)."""
    used = [draw_params(template, item["template"]["seed"])["d"]
            for item in generate(template, COURSE.count, NOW)]
    assert max(used.count(d) for d in used) <= 2 == BRAKING.most_alike, used


def test_an_initial_velocity_appears_at_most_twice_when_finding_the_deceleration():
    """There every deceleration is different already, so the cap is on the velocity given."""
    used = [draw_params(FIND_DECELERATION, item["template"]["seed"])["u"]
            for item in generate(FIND_DECELERATION, COURSE.count, NOW)]
    assert max(used.count(u) for u in used) <= 2, used


def test_a_family_that_cannot_keep_its_decelerations_apart_is_refused():
    """Standing row (what bounds the work?): settling the draws stops, with an error, when
    every draw has been refused; it cannot loop."""
    from app.templates.gcse_physics_braking import _family
    with pytest.raises((ValueError, GenerationError)):
        _family(replace(BRAKING, slug="bad", top_deceleration=1, most_alike=2, top_distance=450))


def test_the_working_shows_why_the_signs_cancel():
    distance = FIND_DISTANCE.write({"u": 12, "d": 4})
    assert distance["prompt"] == (
        "A car travelling along a straight road at 12 m/s brakes with a uniform deceleration "
        "of 4 m/s² until it comes to rest. Calculate the distance the car travels while "
        "braking. Give your answer in metres (m).")
    assert distance["answer"] == {"value": "18", "unit": "m"}
    assert distance["explanation"] == (
        "Final velocity² − initial velocity² = 2 × acceleration × distance. The car comes to "
        "rest, so final velocity² is 0, and a deceleration of 4 m/s² is an acceleration of "
        "−4 m/s². So initial velocity² = 2 × deceleration × distance, and distance = initial "
        "velocity² ÷ (2 × deceleration) = 12² ÷ (2 × 4) = 18 m.")
    assert distance["verify"]["expression"] == "12**2 / (2 * 4)"
    assert distance["mark_scheme"] == ["M1 for 12² ÷ (2 × 4)", "A1 for 18"]
    velocity = FIND_VELOCITY.write({"u": 12, "d": 4})
    assert velocity["prompt"] == (
        "A car travelling along a straight road brakes with a uniform deceleration of 4 m/s² "
        "and comes to rest after travelling 18 m. Calculate the initial velocity of the car. "
        "Give your answer in metres per second (m/s).")
    assert velocity["answer"] == {"value": "12", "unit": "m/s"}
    assert velocity["explanation"] == (
        "Final velocity² − initial velocity² = 2 × acceleration × distance. The car comes to "
        "rest, so final velocity² is 0, and a deceleration of 4 m/s² is an acceleration of "
        "−4 m/s². So initial velocity² = 2 × deceleration × distance = 2 × 4 × 18 = 144, so "
        "initial velocity = √144 = 12 m/s.")
    assert velocity["verify"]["expression"] == "sqrt(2 * 4 * 18)"
    assert velocity["mark_scheme"] == ["M1 for 2 × 4 × 18", "M1 for √144", "A1 for 12"]


@ALL
def test_the_hint_names_the_equation_and_what_coming_to_rest_means_without_the_answer(template):
    for seed in range(1, COURSE.count + 1):
        item = make_item(template, seed, NOW)
        assert item["hint"].startswith(f"Use the equation {EQUATION}.")
        assert "final velocity is zero" in item["hint"] and "negative" in item["hint"]
        assert re.findall(r"\d+", item["hint"]) == ["2"], "only the 2 of the equation"
    assert "square root" in make_item(FIND_VELOCITY, 1, NOW)["hint"]


def test_the_root_is_the_hardest_question():
    assert [t.difficulty for t in TEMPLATES] == [3, 4, 3]
    assert [t.marks for t in TEMPLATES] == [2, 3, 2]
    assert all("rearrange" in t.tags for t in TEMPLATES)


@ALL
def test_a_wrong_answer_is_caught(template):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "value": str(int(q["answer"]["value"]) + 1)}}
    with pytest.raises(GenerationError, match="recheck: answer"):
        make_item(_broken(template, wrong), 1, NOW)


def test_a_negative_distance_or_velocity_is_caught():
    """The slip of carrying the minus sign through to the answer."""
    for template in TEMPLATES:  # the deceleration too: its stored value is always positive
        p = {"u": 12, "d": 4}
        q = template.write(p)
        item = {"prompt": q["prompt"],
                "answer": {**q["answer"], "value": "-" + q["answer"]["value"]}}
        assert template.recheck(p, item) != []


def test_the_velocity_squared_given_as_the_velocity_is_caught():
    p = {"u": 12, "d": 4}
    q = FIND_VELOCITY.write(p)
    item = {"prompt": q["prompt"], "answer": {**q["answer"], "value": "144"}}
    assert FIND_VELOCITY.recheck(p, item) != []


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
        return {**q, "prompt": q["prompt"].replace("comes to rest", "stops")}
    with pytest.raises(GenerationError, match="expected words"):
        make_item(_broken(template, wrong), 1, NOW)


# Standing row: what happens with a non-number (1/0, oo, nan) in any input?
@ALL
@pytest.mark.parametrize("bad", ["1/0", "oo", "nan", "zoo", "inf", "", "12 m", "-3", "012",
                                 "10.0", "√144", "sqrt(144)", "1e2"])
def test_an_answer_that_is_not_a_plain_whole_number_is_refused(template, bad):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "value": bad}}
    with pytest.raises(GenerationError):
        make_item(_broken(template, wrong), 1, NOW)


def test_a_distance_with_no_whole_root_in_range_is_refused_not_rounded():
    p = {"u": 12, "d": 4}
    q = FIND_VELOCITY.write(p)
    prompt = q["prompt"].replace("18 m.", "19 m.")
    assert prompt != q["prompt"]
    errors = FIND_VELOCITY.recheck(p, {"prompt": prompt, "answer": q["answer"]})
    assert any("never rounded" in e for e in errors)


# Standing row: what bounds the work?
@ALL
def test_the_work_is_bounded_and_no_parameter_can_be_zero(template):
    u, d = template.params
    assert (u.name, u.low, u.high, d.name, d.low, d.high) == ("u", 4, 30, "d", 1, 8)
    assert len(u.values()) * len(d.values()) <= 5000
    assert len(BRAKING.draws(UNKNOWN[template.id])) >= COURSE.count * 4


def test_a_family_with_too_many_or_too_few_questions_is_refused():
    with pytest.raises(ValueError, match="too many"):
        replace(BRAKING, slug="bad", top_velocity=5000)
    with pytest.raises(ValueError, match="too few"):
        replace(BRAKING, slug="bad", top_velocity=6)


def test_a_draw_whose_distance_is_not_whole_or_out_of_range_is_not_allowed():
    assert BRAKING.distance({"u": 5, "d": 2}) is None, "6.25 m would need rounding"
    assert BRAKING.distance({"u": 12, "d": 4}) == 18
    assert not BRAKING.allows({"u": 5, "d": 2}, "s")
    assert not BRAKING.allows({"u": 30, "d": 1}, "s"), "450 m is past 200 m"
    assert not BRAKING.allows({"u": 4, "d": 4}, "s"), "2 m is under 4 m, and an answer of 2"
    assert not BRAKING.allows({"u": 8, "d": 4}, "s"), "the distance 8 m would repeat the 8 m/s"
    assert not BRAKING.allows({"u": 8, "d": 8}, "u"), "the answer 8 would repeat the 8 m/s²"
    assert BRAKING.allows({"u": 12, "d": 4}, "s") and BRAKING.allows({"u": 12, "d": 4}, "u")


def test_the_template_code_uses_no_floats():
    source = (REPO / "services/maths/app/templates/gcse_physics_braking.py").read_text()
    assert "float" not in source and "round(" not in source
    assert not re.search(r"(?<![\w.])\d+\.\d+(?![\w.])", source), "no decimal literals in the code"


def test_the_deceleration_is_stored_positive_and_its_negative_is_also_right_with_a_note():
    """Owner ruling (2026-12-15): "the deceleration" asked for, 4 m/s² is right and −4 m/s² is
    also right, with a note. A positive answer is required only where a question asks for the
    magnitude or size, which these never do."""
    q = FIND_DECELERATION.write({"u": 12, "d": 8})
    assert q["prompt"] == (
        "A car travelling along a straight road at 12 m/s brakes with uniform deceleration "
        "and comes to rest after travelling 9 m. Calculate the deceleration of the car. Give "
        "your answer in metres per second squared (m/s²).")
    assert q["answer"] == {
        "value": "8", "unit": "m/s²",
        "also_accept": [{"value": "-8", "note": NOTE.format(d=8)}],
    }
    assert q["explanation"] == (
        "Final velocity² − initial velocity² = 2 × acceleration × distance. The car comes to "
        "rest, so final velocity² is 0, and it is slowing down, so its acceleration is "
        "negative: the deceleration is its size. So initial velocity² = 2 × deceleration × "
        "distance, and deceleration = initial velocity² ÷ (2 × distance) = 12² ÷ (2 × 9) = "
        "8 m/s².")
    assert q["verify"]["expression"] == "12**2 / (2 * 9)"
    assert q["mark_scheme"] == ["M1 for 12² ÷ (2 × 9)", "A1 for 8"]
    for item in generate(FIND_DECELERATION, COURSE.count, NOW):
        d = item["answer"]["value"]
        assert re.fullmatch(WHOLE, d) and d != "2"
        assert item["answer"]["also_accept"] == [{"value": f"-{d}", "note": NOTE.format(d=d)}]
        assert "−" not in item["prompt"] and "-" not in item["prompt"]


def test_a_deceleration_question_never_gives_the_same_number_twice():
    """"At 10 m/s ... after travelling 10 m" reads like a slip."""
    assert not BRAKING.allows({"u": 10, "d": 5}, "d"), "10 m/s and 10 m"
    assert BRAKING.allows({"u": 12, "d": 3}, "d")
    for p in BRAKING.draws("d"):
        assert p["u"] != BRAKING.distance(p)


def test_only_the_deceleration_accepts_a_second_value():
    for template in (FIND_DISTANCE, FIND_VELOCITY):
        for seed in range(1, COURSE.count + 1):
            assert "also_accept" not in make_item(template, seed, NOW)["answer"]


@pytest.mark.parametrize("also", [
    None, [],
    [{"value": "8", "note": NOTE.format(d=8)}],
    [{"value": "-9", "note": NOTE.format(d=8)}],
    [{"value": "-8", "note": "Close enough."}],
    [{"value": "-8", "note": NOTE.format(d=8)}, {"value": "80", "note": NOTE.format(d=8)}],
    [{"value": "nan", "note": NOTE.format(d=8)}],
    [{"value": "1/0", "note": NOTE.format(d=8)}],
])
def test_any_other_also_accepted_value_or_note_is_caught(also):
    """The second check allows exactly one extra value, the stored answer with a minus sign,
    with exactly the agreed note. It compares text; it never works anything out from it."""
    p = {"u": 12, "d": 8}
    q = FIND_DECELERATION.write(p)
    answer = {k: v for k, v in q["answer"].items() if k != "also_accept"}
    if also is not None:
        answer["also_accept"] = also
    assert FIND_DECELERATION.recheck(p, {"prompt": q["prompt"], "answer": answer}) != []
    assert FIND_DECELERATION.recheck(p, {"prompt": q["prompt"], "answer": q["answer"]}) == []


def test_a_distance_or_velocity_item_that_accepts_a_second_value_is_caught():
    p = {"u": 12, "d": 4}
    for template in (FIND_DISTANCE, FIND_VELOCITY):
        q = template.write(p)
        extra = [{"value": "-" + q["answer"]["value"], "note": NOTE.format(d=4)}]
        item = {"prompt": q["prompt"], "answer": {**q["answer"], "also_accept": extra}}
        assert template.recheck(p, item) != []


def test_a_template_for_anything_else_does_not_exist():
    with pytest.raises(KeyError):
        _template(BRAKING, "t")


def test_committed_physics_items_match_a_fresh_generation():
    assert build.check(REPO / COURSE.out_dir, course=COURSE) == []
