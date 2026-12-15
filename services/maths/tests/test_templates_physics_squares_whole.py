"""GCSE Physics squared-term templates with no half (S8): y = b² x a.

The squared-term template was built for y = 0.5 x a x b² (kinetic and elastic energy). The DfE
line "power = potential difference x current = (current)² x resistance" has the same shape with
no half, so the template takes a switch for it. The first relation is power = current² x
resistance: find the power, the resistance, or the current by an exact square root.
"""
import json
import re
from dataclasses import replace
from fractions import Fraction
from pathlib import Path

import pytest

from app.templates import build
from app.templates.core import GenerationError, cross_check, draw_params, generate, make_item
from app.templates.gcse_physics import TEMPLATES as TWO_FACTOR
from app.templates.gcse_physics_motion import TEMPLATES as MOTION
from app.templates.gcse_physics_products import TEMPLATES as THREE_FACTOR
from app.templates.gcse_physics_squares import (
    SQUARES, TEMPLATES, WHOLE_SQUARES, WHOLE_TEMPLATES, Square, _template,
)

NOW = "2026-12-15T00:00:00Z"
REPO = Path(__file__).resolve().parents[3]
TREE = json.loads((REPO / "content/topic-trees/gcse-physics-aqa.json").read_text())
RESULTS = {r["id"]: r for r in json.loads(
    (REPO / "content/standard-results/gcse-physics.json").read_text())["results"]}
COURSE = build.COURSES["gcse-physics"]
WHOLE = r"[1-9]\d*"
ALL = pytest.mark.parametrize("template", WHOLE_TEMPLATES, ids=lambda t: t.id)
POWER = WHOLE_SQUARES[0]
FIND_POWER, FIND_RESISTANCE, FIND_CURRENT = WHOLE_TEMPLATES
UNKNOWN = {FIND_POWER.id: "y", FIND_RESISTANCE.id: "a", FIND_CURRENT.id: "b"}


def _leaves(nodes):
    for node in nodes:
        yield from _leaves(node["children"]) if "children" in node else [node]


LEAVES = {leaf["id"]: leaf for leaf in _leaves(TREE["topics"])}


def _broken(template, change):
    def write(params):
        return change(template.write(params))
    return replace(template, write=write)


def test_the_relations_with_a_half_are_untouched():
    assert [s.slug for s in SQUARES] == ["kinetic-energy", "elastic-energy"]
    assert all(s.half for s in SQUARES) and len(TEMPLATES) == 6
    for template in TEMPLATES:
        item = make_item(template, 1, NOW)
        assert " = 0.5 × " in item["hint"] and "(1/2)" in item["verify"]["expression"]


def test_power_from_current_and_resistance_is_the_one_relation_with_no_half():
    assert [s.slug for s in WHOLE_SQUARES] == ["power-current-squared"]
    assert isinstance(POWER, Square) and POWER.half is False
    assert POWER.result == "gcse-physics-result-electrical-power"
    assert [t.id for t in WHOLE_TEMPLATES] == [
        "gcse-physics-6-4-1-power-current-squared-find-power",
        "gcse-physics-6-4-1-power-current-squared-find-resistance",
        "gcse-physics-6-4-1-power-current-squared-find-current",
    ]


def test_the_new_templates_come_last_in_the_physics_course_with_their_own_ids():
    before = list(TWO_FACTOR) + list(THREE_FACTOR) + list(TEMPLATES) + list(MOTION)
    # The braking templates follow (their own test file checks the whole list).
    full = before + list(WHOLE_TEMPLATES)
    assert list(COURSE.templates)[:len(full)] == full
    assert not {t.id for t in WHOLE_TEMPLATES} & {t.id for t in before}


@ALL
def test_each_template_sits_on_the_electrical_power_leaf_and_quotes_only_the_dfe_content(template):
    leaf = LEAVES[template.topic]
    assert template.topic == "gcse-physics-6-4-1"
    topic, equation = template.citations
    assert topic == {**leaf["citations"][0], "supports": ["question"]}
    assert equation == RESULTS[POWER.result]["citations"][0]
    assert "(current) 2 x resistance" in equation["quote"]
    assert all("aqa" not in c["url"] for c in template.citations)
    assert not leaf.get("higher_only") and not leaf.get("separate_only")
    assert not leaf.get("learning_points"), "the leaf declares none, so the relation names its own"


@ALL
def test_items_are_drafts_that_rely_on_the_signed_off_result(template):
    item = make_item(template, 1, NOW)
    assert item["type"] == "numeric"
    assert item["relies_on"] == ["gcse-physics-result-electrical-power"]
    assert RESULTS[item["relies_on"][0]]["verification"]["status"] == "verified"
    assert set(item["answer"]) == {"value", "unit"}, "no decimal_places, no tolerance"
    assert re.fullmatch(WHOLE, item["answer"]["value"])
    assert item["verification"]["status"] == "draft"
    assert item["look_alike"] == "power-current-squared-three-ways"
    assert len(item["look_alike"]) <= 40


def test_each_question_asks_for_its_own_quantity_in_its_own_unit():
    asked = [(make_item(t, 1, NOW)["answer"]["unit"], make_item(t, 1, NOW)["exact"]["quantity"])
             for t in WHOLE_TEMPLATES]
    assert asked == [("W", "power"), ("Ω", "resistance"), ("A", "current")]
    for template, words in zip(WHOLE_TEMPLATES, ("watts (W)", "ohms (Ω)", "amperes (A)")):
        prompt = make_item(template, 1, NOW)["prompt"]
        assert prompt.endswith(f" Give your answer in {words}.")
        assert "resistor" in prompt
        assert "decimal place" not in prompt and "significant" not in prompt


@ALL
def test_every_instance_passes_the_engine_and_the_independent_second_check(template):
    items = generate(template, COURSE.count, NOW)
    assert len(items) == COURSE.count
    assert len({item["prompt"] for item in items}) == COURSE.count
    for item in items:
        params = draw_params(template, item["template"]["seed"])
        assert cross_check(template, params, item) == []


@ALL
def test_every_possible_draw_is_whole_exact_and_of_school_size(template):
    unknown = UNKNOWN[template.id]
    a, b = template.params
    assert (a.low, a.high, b.low, b.high) == (2, 40, 2, 10), "2 to 40 Ω and 2 to 10 A"
    for x in a.values():
        for z in b.values():
            q = template.write({"a": x, "b": z})
            wanted = {"y": z * z * x, "a": x, "b": z}
            assert q["answer"]["value"] == str(wanted[unknown]), q["prompt"]
            shown = re.findall(r"\d+(?:\.\d+)?", q["prompt"].split("Give your")[0])
            assert sorted(shown, key=int) == sorted(
                (str(v) for k, v in wanted.items() if k != unknown), key=int), q["prompt"]
            assert wanted["y"] <= 4000, "a mains heater at most"
            item = {"prompt": q["prompt"], "answer": q["answer"]}
            assert template.recheck({"a": x, "b": z}, item) == [], q["prompt"]


@ALL
def test_the_equation_is_written_with_no_half_the_way_the_dfe_line_orders_it(template):
    equation = "power = current² × resistance"
    for seed in range(1, COURSE.count + 1):
        item = make_item(template, seed, NOW)
        assert item["explanation"].startswith(equation.capitalize())
        assert item["hint"].startswith(f"Use the equation {equation}")
        for text in (item["hint"], item["explanation"], *item["mark_scheme"]):
            assert "0.5" not in text, text
        assert "1/2" not in item["verify"]["expression"]
        assert re.fullmatch(r"(?:sqrt)?[\d()/ *]+", item["verify"]["expression"])


@ALL
def test_no_answer_is_a_number_given_in_its_question(template):
    """A resistor of 7 Ω carrying 7 A would let a student copy a number from the question
    (lead, 2026-12-15), so the current and the resistance never show the same number."""
    assert [r.description for r in template.rules] == [
        "the current and the resistance are different numbers"]
    a, b = template.params
    for x in a.values():
        for z in b.values():
            if not all(rule.holds({"a": x, "b": z}) for rule in template.rules):
                assert x == z
                continue
            q = template.write({"a": x, "b": z})
            shown = re.findall(r"\d+(?:\.\d+)?", q["prompt"].split("Give your")[0])
            assert q["answer"]["value"] not in shown, q["prompt"]
    for item in generate(template, COURSE.count, NOW):
        shown = re.findall(r"\d+(?:\.\d+)?", item["prompt"].split("Give your")[0])
        assert item["answer"]["value"] not in shown, item["prompt"]


@ALL
def test_the_answers_within_a_template_are_all_different(template):
    answers = [item["answer"]["value"] for item in generate(template, COURSE.count, NOW)]
    assert len(set(answers)) == COURSE.count, answers


def test_a_seed_whose_answer_repeats_an_earlier_one_is_skipped_only_where_asked():
    """Standing rows: the skipping is bounded by the generator's seed limit, and an answer is
    compared as stored text and unit, never worked with."""
    assert all(t.distinct_answers for t in WHOLE_TEMPLATES)
    loose = replace(FIND_CURRENT, distinct_answers=False)
    repeated = [item["answer"]["value"] for item in generate(loose, COURSE.count, NOW)]
    assert len(set(repeated)) < COURSE.count, "without the switch these seeds repeat an answer"
    items = generate(FIND_CURRENT, COURSE.count, NOW)
    seeds = [item["template"]["seed"] for item in items]
    assert seeds == sorted(seeds) and seeds[-1] > COURSE.count, "later seeds fill the gaps"
    for item in items:
        assert make_item(FIND_CURRENT, item["template"]["seed"], NOW)["prompt"] == item["prompt"]
    # Only nine currents exist, so ten different answers cannot be made: it stops, bounded.
    with pytest.raises(GenerationError, match="fewer than 10"):
        generate(FIND_CURRENT, 10, NOW)


def test_the_relations_with_a_half_have_no_such_rule_so_their_items_do_not_change():
    assert all(t.rules == () and not t.distinct_answers for t in TEMPLATES)


def test_the_working_shows_each_step():
    power = FIND_POWER.write({"a": 5, "b": 3})
    assert power["prompt"].startswith("A current of 3 A flows through a resistor of resistance 5 Ω.")
    assert power["explanation"] == "Power = current² × resistance = 3² × 5 = 45 W."
    assert power["verify"]["expression"] == "3**2 * 5"
    assert power["mark_scheme"] == ["M1 for 3² × 5", "A1 for 45"]
    resistance = FIND_RESISTANCE.write({"a": 5, "b": 3})
    assert resistance["explanation"] == (
        "Power = current² × resistance, so resistance = power ÷ current² = 45 ÷ 3² = 5 Ω.")
    assert resistance["verify"]["expression"] == "45 / 3**2"
    current = FIND_CURRENT.write({"a": 5, "b": 3})
    assert current["explanation"] == (
        "Power = current² × resistance, so current² = power ÷ resistance = 45 ÷ 5 = 9, "
        "so current = √9 = 3 A.")
    assert current["verify"]["expression"] == "sqrt(45 / 5)"
    assert current["mark_scheme"] == ["M1 for 45 ÷ 5", "M1 for √9", "A1 for 3"]
    assert "square root" in current["hint"]


def test_the_root_is_the_hardest_and_nothing_is_harder_than_four():
    assert [t.difficulty for t in WHOLE_TEMPLATES] == [2, 3, 4]
    assert [t.marks for t in WHOLE_TEMPLATES] == [2, 2, 3]
    assert [t.learning_point for t in WHOLE_TEMPLATES] == [
        "gcse-physics-6-4-1-lp-power-current-squared-substitute",
        "gcse-physics-6-4-1-lp-power-current-squared-rearrange",
        "gcse-physics-6-4-1-lp-power-current-squared-rearrange",
    ]


@ALL
def test_a_hint_never_gives_the_answer_away(template):
    for seed in range(1, COURSE.count + 1):
        item = make_item(template, seed, NOW)
        assert not re.search(rf"(?<![\d.]){re.escape(item['answer']['value'])}(?![\d.])",
                             item["hint"])
        assert not re.search(r"\d", item["hint"]), "the hint holds no number at all"


@ALL
def test_a_wrong_answer_is_caught(template):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "value": str(int(q["answer"]["value"]) + 1)}}
    with pytest.raises(GenerationError, match="recheck: answer"):
        make_item(_broken(template, wrong), 1, NOW)


def test_an_answer_worked_out_with_a_half_is_caught():
    """The mistake this switch could make: halving, as the energy equations do."""
    params = {"a": 6, "b": 4}
    q = FIND_POWER.write(params)
    assert q["answer"]["value"] == "96"
    halved = {"prompt": q["prompt"], "answer": {**q["answer"], "value": "48"}}
    assert FIND_POWER.recheck(params, halved) != []
    q = FIND_RESISTANCE.write(params)
    doubled = {"prompt": q["prompt"], "answer": {**q["answer"], "value": "12"}}
    assert FIND_RESISTANCE.recheck(params, doubled) != []


def test_the_current_squared_given_as_the_current_is_caught():
    params = {"a": 5, "b": 3}
    q = FIND_CURRENT.write(params)
    item = {"prompt": q["prompt"], "answer": {**q["answer"], "value": "9"}}
    assert FIND_CURRENT.recheck(params, item) != []


@ALL
def test_a_wrong_unit_is_caught(template):
    params = draw_params(template, 1)
    item = make_item(template, 1, NOW)
    item = {**item, "answer": {**item["answer"], "unit": "J"}}
    assert template.recheck(params, item) != []


@ALL
def test_a_question_in_other_words_is_refused(template):
    params = draw_params(template, 1)
    item = make_item(template, 1, NOW)
    item = {**item, "prompt": item["prompt"].replace("resistor", "wire")}
    assert template.recheck(params, item) == ["the question is not in the expected words"]


@ALL
@pytest.mark.parametrize("bad", ["1/0", "oo", "nan", "inf", "-3", "3.0", "03", "3e1", ""])
def test_an_answer_that_is_not_a_plain_whole_number_is_refused(template, bad):
    params = draw_params(template, 1)
    item = make_item(template, 1, NOW)
    item = {**item, "answer": {**item["answer"], "value": bad}}
    assert template.recheck(params, item) != []


def test_a_power_with_no_whole_root_in_range_is_refused_not_rounded():
    params = {"a": 5, "b": 3}
    q = FIND_CURRENT.write(params)
    prompt = q["prompt"].replace("45 W", "50 W")
    assert prompt != q["prompt"]
    errors = FIND_CURRENT.recheck(params, {"prompt": prompt, "answer": q["answer"]})
    assert any("never rounded" in e for e in errors)


@ALL
def test_the_work_is_bounded_and_no_parameter_can_be_zero(template):
    a, b = template.params
    assert a.low >= 1 and b.low >= 1, "so no question divides by zero"
    size = len(a.values()) * len(b.values())
    assert COURSE.count * 4 <= size <= 5000, f"{template.id}: {size} possible questions"
    assert b.high <= 1000 and a.high * b.high <= 30000


def test_a_relation_with_no_half_still_refuses_what_would_need_rounding():
    tenths = dict(low=1, high=9, step=1, places=1)
    with pytest.raises(ValueError, match="two decimal places"):
        replace(POWER, slug="bad", a=replace(POWER.a, **tenths), b=replace(POWER.b, **tenths))
    with pytest.raises(ValueError, match="too many"):
        replace(POWER, slug="bad", a=replace(POWER.a, low=1, high=100000, step=1))


def test_a_relation_with_no_half_may_have_an_answer_of_one_half():
    """Its hint shows no 0.5, so the one-half guard is only for the relations with a half."""
    demo = replace(POWER, slug="demo", b=replace(POWER.b, low=1, high=5, step=1, places=1))
    q = _template(demo, "b").write({"a": 4, "b": 5})
    assert q["answer"]["value"] == "0.5" and "0.5" not in q["hint"]
    with pytest.raises(ValueError, match="one half"):
        replace(demo, slug="bad", half=True)


def test_committed_physics_items_match_a_fresh_generation():
    assert build.check(REPO / COURSE.out_dir, course=COURSE) == []
