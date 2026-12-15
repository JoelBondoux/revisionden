"""GCSE Physics uniform-acceleration templates (S8): final velocity² − initial velocity² =
2 x acceleration x distance.

Two families: an object that starts from rest, and one that is already moving and speeds up.
Each asks for the acceleration, the distance or the final velocity. The velocities and the
acceleration are drawn and the distance is worked out from them; a draw is allowed only if the
distance is a whole number, so every answer is exact and a square root is never rounded.
"""
import json
import re
from dataclasses import replace
from pathlib import Path

import pytest

from app.templates import build
from app.templates.core import GenerationError, cross_check, draw_params, generate, make_item
from app.templates.gcse_physics import TEMPLATES as TWO_FACTOR
from app.templates.gcse_physics_motion import MOTIONS, TEMPLATES, _template
from app.templates.gcse_physics_products import TEMPLATES as THREE_FACTOR
from app.templates.gcse_physics_squares import TEMPLATES as SQUARED

NOW = "2026-12-15T00:00:00Z"
REPO = Path(__file__).resolve().parents[3]
TREE = json.loads((REPO / "content/topic-trees/gcse-physics-aqa.json").read_text())
RESULTS = {r["id"]: r for r in json.loads(
    (REPO / "content/standard-results/gcse-physics.json").read_text())["results"]}
COURSE = build.COURSES["gcse-physics"]
RESULT = "gcse-physics-result-uniform-acceleration"
EQUATION = "final velocity² − initial velocity² = 2 × acceleration × distance"
WHOLE = r"[1-9]\d*"


def _leaves(nodes):
    for node in nodes:
        yield from _leaves(node["children"]) if "children" in node else [node]


LEAVES = {leaf["id"]: leaf for leaf in _leaves(TREE["topics"])}
ALL = pytest.mark.parametrize("template", TEMPLATES, ids=lambda t: t.id)
REST, MOVING = MOTIONS


def _motion(template):
    return REST if "-from-rest-find-" in template.id else MOVING


def _unknown(template):
    return {"acceleration": "a", "distance": "s", "final-velocity": "v"}[
        template.id.split("-find-")[1]]


def _broken(template, change):
    def write(params):
        return change(template.write(params))
    return replace(template, write=write)


def _all_draws(template):
    return _motion(template).draws(_unknown(template))


def test_the_two_families_built_so_far():
    assert [m.slug for m in MOTIONS] == ["uniform-acceleration-from-rest", "uniform-acceleration"]
    assert not REST.moving and MOVING.moving


def test_each_family_gives_three_templates_with_their_own_ids():
    assert [t.id for t in TEMPLATES] == [
        "gcse-physics-3-4-4-uniform-acceleration-from-rest-find-acceleration",
        "gcse-physics-3-4-4-uniform-acceleration-from-rest-find-distance",
        "gcse-physics-3-4-4-uniform-acceleration-from-rest-find-final-velocity",
        "gcse-physics-3-4-4-uniform-acceleration-find-acceleration",
        "gcse-physics-3-4-4-uniform-acceleration-find-distance",
        "gcse-physics-3-4-4-uniform-acceleration-find-final-velocity",
    ]
    others = list(TWO_FACTOR) + list(THREE_FACTOR) + list(SQUARED)
    assert not {t.id for t in TEMPLATES} & {t.id for t in others}
    # The squared-term templates with no half follow (their own test file checks the whole list).
    full = others + list(TEMPLATES)
    assert list(COURSE.templates)[:len(full)] == full


@ALL
def test_each_template_sits_on_its_leaf_and_quotes_only_the_dfe_content(template):
    leaf = LEAVES[template.topic]
    assert template.topic == "gcse-physics-3-4-4"
    topic, equation = template.citations
    assert topic == {**leaf["citations"][0], "supports": ["question"]}
    assert equation == RESULTS[RESULT]["citations"][0]
    assert all("aqa" not in c["url"] for c in template.citations)
    assert template.source_ref == f"DfE GCSE physics subject content {leaf['spec_ref'][0]}"
    assert not leaf.get("higher_only") and not leaf.get("separate_only")
    assert not leaf.get("learning_points")


@ALL
def test_items_are_drafts_that_rely_on_the_signed_off_result(template):
    item = make_item(template, 1, NOW)
    assert item["type"] == "numeric" and item["topic"] == template.topic
    assert item["relies_on"] == [RESULT]
    assert RESULTS[RESULT]["verification"]["status"] == "verified"
    assert set(item["answer"]) == {"value", "unit"}, "no decimal_places, no tolerance"
    assert re.fullmatch(WHOLE, item["answer"]["value"])
    assert item["verification"]["status"] == "draft"
    unit = {"a": ("m/s²", "acceleration"), "s": ("m", "length"), "v": ("m/s", "velocity")}[
        _unknown(template)]
    assert (item["answer"]["unit"], item["exact"]["quantity"]) == unit
    family = ("speeding-up-from-rest-three-ways" if _motion(template) is REST
              else "speeding-up-three-ways")
    assert item["look_alike"] == template.look_alike == family
    assert len(family) <= 40, "the item schema allows a family name of at most 40 characters"


def test_difficulty_and_marks_follow_the_ruling():
    """From rest: 2, 2, 3. Already moving: 3, 3, 4. Three marks where a root is taken."""
    assert [t.difficulty for t in TEMPLATES] == [2, 2, 3, 3, 3, 4]
    assert [t.marks for t in TEMPLATES] == [2, 2, 3, 2, 2, 3]
    assert all(t.difficulty <= 4 for t in TEMPLATES)


@ALL
def test_every_instance_passes_the_engine_and_the_independent_second_check(template):
    items = generate(template, COURSE.count, NOW)
    assert len(items) == COURSE.count
    assert len({item["prompt"] for item in items}) == COURSE.count
    for item in items:
        params = draw_params(template, item["template"]["seed"])
        assert cross_check(template, params, item) == []


@ALL
def test_every_allowed_draw_is_exact_whole_and_of_road_size(template):
    rel, unknown = _motion(template), _unknown(template)
    draws = _all_draws(template)
    assert COURSE.count * 4 <= len(draws) <= 5000, f"{template.id}: {len(draws)} questions"
    for p in draws:
        u, v, a = p.get("u", 0), p["v"], p["a"]
        assert (v * v - u * u) % (2 * a) == 0, p
        s = (v * v - u * u) // (2 * a)
        assert 4 <= s <= 200 and 1 <= a <= 5, p
        assert v <= (20 if rel.moving else 30), p   # from rest: up to a motorway speed
        if rel.moving:
            assert 2 <= u <= 10 and v - u >= 2, p   # lead: the change must be obvious
        q = template.write(p)
        shown = re.findall(r"\d+(?:\.\d+)?", q["prompt"].split("Give your")[0])
        assert all(re.fullmatch(WHOLE, n) for n in shown), q["prompt"]
        assert len(shown) == (3 if rel.moving else 2), q["prompt"]
        assert int(q["answer"]["value"]) == {"a": a, "s": s, "v": v}[unknown], q["prompt"]
        assert template.recheck(p, {"prompt": q["prompt"], "answer": q["answer"]}) == []


@ALL
def test_every_seed_draws_an_allowed_set_of_numbers(template):
    draws = _all_draws(template)
    for seed in range(1, 41):
        assert draw_params(template, seed) in draws


@ALL
def test_a_hint_never_shows_the_answer(template):
    """Every hint shows the equation, and so its 2. Content validation refuses a hint that
    shows the answer, so no allowed draw has 2 as its answer."""
    for p in _all_draws(template):
        q = template.write(p)
        assert q["answer"]["value"] != "2", p
        assert not re.search(rf"(?<![\d.]){q['answer']['value']}(?![\d.])", q["hint"]), q["hint"]


@ALL
def test_the_equation_is_written_the_way_the_signed_off_result_states_it(template):
    item = make_item(template, 1, NOW)
    assert item["hint"].startswith(f"Use the equation {EQUATION}")
    assert item["explanation"].startswith(EQUATION.capitalize())
    statement = RESULTS[RESULT]["statement"]
    assert statement.startswith("Final velocity squared minus initial velocity squared equals 2")


@ALL
def test_a_from_rest_question_says_so_and_never_shows_a_zero(template):
    for seed in range(1, COURSE.count + 1):
        item = make_item(template, seed, NOW)
        question = item["prompt"]
        assert "straight road" in question and "uniform acceleration" in question
        if _motion(template) is REST:
            assert "starts from rest" in question
            assert not re.search(r"(?<!\d)0(?!\d)", question), question
            # The explanation names the question's own object (lead, 2026-12-15).
            assert "The car starts from rest, so initial velocity² is 0" in item["explanation"]
            assert "object" not in item["explanation"]
        else:
            assert "rest" not in question
        assert "speeds up" in question or "reaches" in question
        assert "slow" not in question and "brak" not in question, "braking is a later PR"


def test_finding_the_final_velocity_takes_an_exact_square_root():
    for template in (TEMPLATES[2], TEMPLATES[5]):
        for seed in range(1, COURSE.count + 1):
            item = make_item(template, seed, NOW)
            answer = int(item["answer"]["value"])
            assert item["explanation"].endswith(
                f"= {answer * answer}, so final velocity = √{answer * answer} = {answer} m/s.")
            assert item["verify"]["expression"].startswith("sqrt(")
            assert "square root" in item["hint"]
            assert len(item["mark_scheme"]) == 3
    for template in (TEMPLATES[0], TEMPLATES[1], TEMPLATES[3], TEMPLATES[4]):
        item = make_item(template, 1, NOW)
        assert "√" not in item["explanation"] and len(item["mark_scheme"]) == 2


@ALL
def test_the_engine_expression_is_whole_numbers_only(template):
    for seed in range(1, COURSE.count + 1):
        expression = make_item(template, seed, NOW)["verify"]["expression"]
        assert re.fullmatch(r"(?:sqrt)?[\d()/ *+\-]+", expression), expression
        assert "." not in expression


@ALL
def test_a_wrong_answer_is_caught(template):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "value": str(int(q["answer"]["value"]) + 1)}}
    with pytest.raises(GenerationError):
        make_item(_broken(template, wrong), 1, NOW)


def test_the_square_given_as_the_final_velocity_is_caught():
    def unrooted(q):
        value = int(q["answer"]["value"])
        return {**q, "answer": {**q["answer"], "value": str(value * value)}}
    for template in (TEMPLATES[2], TEMPLATES[5]):
        with pytest.raises(GenerationError, match="answer"):
            make_item(_broken(template, unrooted), 1, NOW)


@ALL
def test_a_wrong_unit_is_caught(template):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "unit": "cm"}}
    with pytest.raises(GenerationError, match="unit"):
        make_item(_broken(template, wrong), 1, NOW)


@ALL
@pytest.mark.parametrize("which", [0, 1])
def test_question_text_that_disagrees_with_its_numbers_is_caught(template, which):
    def wrong(q):
        number = list(re.finditer(r"\d+", q["prompt"]))[which]
        bumped = str(int(number.group()) + 1)
        return {**q, "prompt": q["prompt"][:number.start()] + bumped + q["prompt"][number.end():]}
    with pytest.raises(GenerationError):
        make_item(_broken(template, wrong), 1, NOW)


@ALL
def test_a_question_in_other_words_is_refused(template):
    def wrong(q):
        return {**q, "prompt": "Work it out. " + q["prompt"]}
    with pytest.raises(GenerationError, match="expected words"):
        make_item(_broken(template, wrong), 1, NOW)


# Standing row: what happens with a non-number (1/0, oo, nan) in any input?
@ALL
@pytest.mark.parametrize("bad", ["1/0", "oo", "nan", "zoo", "", "12 m", "-3", "012", "10.0",
                                 "2.5", "√144", "sqrt(144)", "1e2"])
def test_an_answer_not_written_as_a_plain_whole_number_is_refused(template, bad):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "value": bad}}
    with pytest.raises(GenerationError):
        make_item(_broken(template, wrong), 1, NOW)


def test_a_square_with_no_whole_root_in_range_is_refused_not_rounded():
    for template in (TEMPLATES[2], TEMPLATES[5]):
        def odd(q):
            number = list(re.finditer(r"\d+", q["prompt"]))[-1]  # the distance
            text = str(int(number.group()) + 1)
            return {**q, "prompt": q["prompt"][:number.start()] + text + q["prompt"][number.end():]}
        with pytest.raises(GenerationError):
            make_item(_broken(template, odd), 1, NOW)


@ALL
def test_no_parameter_can_be_zero_so_no_question_divides_by_zero(template):
    for param in template.params:
        assert param.low >= 1, f"{template.id}: {param.name} could be {param.low}"


# Standing row: what bounds the work?
@ALL
def test_the_work_is_bounded_by_small_finite_parameter_ranges(template):
    size = 1
    for param in template.params:
        size *= len(param.values())
    assert size <= 5000, f"{template.id}: {size} raw draws"
    assert max(p.high for p in template.params) <= 200
    # Enough of the raw draws are allowed that drawing one never runs out of tries.
    assert len(_all_draws(template)) * 50 >= size


def test_a_family_with_too_few_allowed_questions_is_refused():
    with pytest.raises(ValueError, match="too few"):
        replace(MOVING, slug="bad", top_distance=4)


def test_a_family_with_too_many_raw_draws_is_refused():
    with pytest.raises(ValueError, match="too many"):
        replace(MOVING, slug="bad", top_velocity=100000)


def test_only_the_three_ruled_unknowns_are_offered():
    with pytest.raises(KeyError):
        _template(MOVING, "u")   # finding the initial velocity is a later PR


def test_the_template_code_uses_no_floats():
    source = (REPO / "services/maths/app/templates/gcse_physics_motion.py").read_text()
    assert "float" not in source and "round(" not in source
    assert not re.search(r"(?<![\w.])\d+\.\d+(?![\w.])", source), "no decimal literals in the code"


def test_committed_physics_items_match_a_fresh_generation():
    assert build.check(REPO / COURSE.out_dir, course=COURSE) == []
