"""GCSE Physics templates (S8): calculations from the DfE Appendix 1 equations.

Each relation y = a x b gives three templates (find y, find a, find b). Answers are exact whole
numbers, checked by the maths engine and recomputed from the question text by a second method.
"""
import json
import re
from collections import Counter
from dataclasses import replace
from fractions import Fraction
from pathlib import Path

import pytest

from app.templates import build
from app.templates.core import GenerationError, cross_check, draw_params, generate, make_item
from app.templates.gcse_physics import RELATIONS, TEMPLATES

NOW = "2026-12-08T00:00:00Z"
REPO = Path(__file__).resolve().parents[3]
TREE = json.loads((REPO / "content/topic-trees/gcse-physics-aqa.json").read_text())
RESULTS = {r["id"]: r for r in json.loads(
    (REPO / "content/standard-results/gcse-physics.json").read_text())["results"]}
COURSE = build.COURSES["gcse-physics"]
# Quantity names the units checker knows (QUANTITY_DIMS in scripts/verify/exact/units.mjs).
QUANTITY_KINDS = {"force", "mass", "acceleration", "momentum", "velocity", "length", "speed",
                  "time", "frequency", "work", "charge", "current", "potential_difference",
                  "resistance", "power", "energy", "density", "volume", "pressure", "area",
                  "spring_constant", "moment", "specific_latent_heat", "weight",
                  "gravitational_field_strength"}


def _leaves(nodes, higher=False):
    for node in nodes:
        if "children" in node:
            yield from _leaves(node["children"], higher)
        else:
            yield node


LEAVES = {leaf["id"]: leaf for leaf in _leaves(TREE["topics"])}
ALL = pytest.mark.parametrize("template", TEMPLATES, ids=lambda t: t.id)
# How a number is shown: digits, then at most two decimal places with no trailing zero.
DECIMAL = r"\d+(\.\d|\.\d[1-9])?"
DECIMALS = {"spring", "pd-decimal", "charge-decimal", "moment", "efficiency"}
# An efficiency is a plain number with no unit: the one answer that carries none.
NO_UNIT = "gcse-physics-1-2-4-efficiency-find-efficiency"


def _relation(template):
    return next(r for r in RELATIONS if template.id.startswith(f"{r.topic}-{r.slug}-find-"))


def test_the_relations_built_so_far():
    # Batch 1: mechanics and waves. Batch 2: work done and the electricity equations.
    assert [r.slug for r in RELATIONS] == [
        "newton2", "momentum", "speed", "wave",
        "work", "charge", "pd", "electrical-power", "energy-power-time",
        "power", "acceleration", "density", "pressure",
        "energy-charge-pd",
        "spring", "pd-decimal", "charge-decimal",
        "moment", "latent-heat", "weight",
        "efficiency"]


QUOTIENTS = {"power", "acceleration", "density", "pressure", "efficiency"}


@ALL
def test_a_quotient_relation_is_written_the_way_the_dfe_writes_it(template):
    """Batch 3: where the DfE line is q = n ÷ d, finding q is the substitution and the
    explanation starts from that line; the other two unknowns are rearrangements."""
    rel = next(r for r in RELATIONS if template.id.startswith(f"{r.topic}-{r.slug}-find-"))
    item = make_item(template, 1, NOW)
    equation = RESULTS[rel.result]["citations"][0]["quote"]
    if rel.slug in QUOTIENTS:
        assert rel.quotient and "÷" in equation
        assert item["explanation"].startswith(
            f"{rel.a.name} = {rel.y.name} ÷ {rel.b.name}".capitalize())
        substitutes = template.id.endswith("find-" + rel.a.name.replace(" ", "-"))
    else:
        assert not rel.quotient and "÷" not in equation
        substitutes = template.id.endswith("find-" + rel.y.name.replace(" ", "-"))
    assert ("substitute" in template.tags) == substitutes
    # A decimal relation is one step harder (see the decimals tests below).
    assert template.difficulty == (1 if substitutes else 2) + (rel.slug in DECIMALS)
    assert (", so " in item["explanation"]) == (not substitutes)


def test_each_relation_gives_three_templates_with_their_own_ids():
    assert len(TEMPLATES) == 3 * len(RELATIONS) >= 12
    assert len({t.id for t in TEMPLATES}) == len(TEMPLATES)


@ALL
def test_each_template_sits_on_a_physics_leaf_and_quotes_only_the_dfe_content(template):
    leaf = LEAVES[template.topic]
    topic, equation = template.citations
    # The leaf's own DfE citation, word for word, supporting the question.
    assert topic == {**leaf["citations"][0], "supports": ["question"]}
    # The Appendix 1 equation, exactly as the standard result quotes it, supporting the answer.
    [result_id] = template.write(draw_params(template, 1))["relies_on"]
    assert equation == RESULTS[result_id]["citations"][0]
    assert all("aqa" not in c["url"] for c in template.citations)
    assert template.source_ref == f"DfE GCSE physics subject content {leaf['spec_ref'][0]}"


@ALL
def test_items_have_the_content_item_shape_and_name_the_equation_they_rely_on(template):
    item = make_item(template, 1, NOW)
    assert item["type"] == "numeric"
    assert item["topic"] == template.topic and item["learning_point"] == template.learning_point
    assert item["relies_on"][0] in RESULTS
    if template.id == NO_UNIT:
        assert set(item["answer"]) == {"value"} and "exact" not in item
    else:
        assert set(item["answer"]) == {"value", "unit"}
    assert re.fullmatch(DECIMAL, item["answer"]["value"]), "an exact decimal, no trailing zero"
    assert item["template"] == {"id": template.id, "version": template.version, "seed": 1}
    assert item["verification"]["status"] == "draft"
    assert "facts" not in item
    # The units checker (scripts/verify/exact/units.mjs) confirms the unit measures this quantity.
    if template.id != NO_UNIT:
        assert item["exact"]["quantity"] in QUANTITY_KINDS


@ALL
def test_every_instance_passes_the_independent_cross_check(template):
    items = generate(template, COURSE.count, NOW)
    assert len(items) == COURSE.count
    for item in items:
        params = draw_params(template, item["template"]["seed"])
        assert cross_check(template, params, item) == []


@ALL
def test_every_question_says_which_unit_to_answer_in(template):
    item = make_item(template, 1, NOW)
    if template.id == NO_UNIT:
        assert item["prompt"].endswith(" Give your answer as a decimal.")
        return
    assert f"Give your answer in " in item["prompt"]
    assert item["answer"]["unit"] in item["prompt"].split("Give your answer in ")[1]


def test_each_learning_point_has_at_least_three_items():
    counts = Counter()
    for template in TEMPLATES:
        counts[template.learning_point] += COURSE.count
    assert min(counts.values()) >= 3


def test_the_momentum_templates_sit_on_a_higher_only_leaf_and_the_others_do_not():
    for template in TEMPLATES:
        higher = LEAVES[template.topic].get("higher_only", False)
        assert higher == ("momentum" in template.id), template.id


def _broken(template, change):
    def write(params):
        return change(template.write(params))
    return replace(template, write=write)


@ALL
def test_a_wrong_answer_is_caught(template):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "value": str(Fraction(q["answer"]["value"]) + 1)}}
    with pytest.raises(GenerationError):
        make_item(_broken(template, wrong), 1, NOW)


@ALL
def test_a_wrong_unit_is_caught(template):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "unit": "cm"}}
    with pytest.raises(GenerationError, match="unit"):
        make_item(_broken(template, wrong), 1, NOW)


@ALL
def test_question_text_that_disagrees_with_its_numbers_is_caught(template):
    def wrong(q):
        first = re.search(r"\d+", q["prompt"])
        bumped = str(int(first.group()) + 1)
        return {**q, "prompt": q["prompt"][:first.start()] + bumped + q["prompt"][first.end():]}
    with pytest.raises(GenerationError):
        make_item(_broken(template, wrong), 1, NOW)


# Standing row: what happens with a non-number (1/0, oo, nan) in any input?
@ALL
@pytest.mark.parametrize("bad", ["1/0", "oo", "nan", "zoo", "", "12 N"])
def test_a_non_number_answer_is_refused_not_crashed_on(template, bad):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "value": bad}}
    with pytest.raises(GenerationError):
        make_item(_broken(template, wrong), 1, NOW)


@ALL
def test_no_parameter_can_be_zero_so_no_question_divides_by_zero(template):
    for param in template.params:
        assert param.low >= 1, f"{template.id}: {param.name} could be {param.low}"


# Standing row: what bounds the work?
@ALL
def test_the_work_is_bounded_by_small_finite_parameter_ranges(template):
    assert len(template.params) == 2
    size = 1
    for param in template.params:
        size *= len(param.values())
    assert COURSE.count * 4 <= size <= 5000, f"{template.id}: {size} possible questions"


@ALL
def test_every_possible_draw_gives_an_exact_answer_within_school_sizes(template):
    a, b = template.params
    for x in a.values():
        for y in b.values():
            q = template.write({a.name: x, b.name: y})
            shown = re.findall(r"\d+(?:\.\d+)?", q["prompt"].split("Give your")[0])
            shown.append(q["answer"]["value"])
            assert all(re.fullmatch(DECIMAL, n) for n in shown), q["prompt"]
            assert all(Fraction(1, 10) <= Fraction(n) <= 5000 for n in shown), q["prompt"]


def test_committed_physics_items_match_a_fresh_generation():
    assert build.check(REPO / COURSE.out_dir, course=COURSE) == []


def test_the_owner_preview_writes_the_unit_after_the_number():
    text = build.preview(REPO / COURSE.out_dir, COURSE)
    answers = re.findall(r"^- \*\*Answer:\*\* (.+)$", text, flags=re.M)
    assert len(answers) == sum(t.count or COURSE.count for t in COURSE.templates)
    # An efficiency is the one answer with no unit: five plain decimals below one.
    plain = [a for a in answers if re.fullmatch(r"0\.[1-9]", a)]
    assert len(plain) == COURSE.count
    united = [a for a in answers if a not in plain]
    assert all(re.fullmatch(DECIMAL + r" [^\d ].*", a) for a in united), united[:3]


def test_the_owner_preview_still_writes_a_currency_sign_before_the_number():
    assert build._answer({"answer": {"value": "126", "unit": "£"}}) == "£126"
    assert build._answer({"answer": {"value": "126"}}) == "126"


# Decimals (S8, lead ruling 2026-12-08): one-decimal-place values held as exact fractions; answers
# exact and ending within two decimal places, never rounded; no floats anywhere.
def test_the_template_code_uses_no_floats():
    source = (REPO / "services/maths/app/templates/gcse_physics.py").read_text()
    assert "float" not in source and "round(" not in source
    assert not re.search(r"(?<![\w.])\d+\.\d+(?![\w.])", source), "no decimal literals in the code"


@ALL
def test_only_the_decimal_relations_show_decimals_and_they_are_one_step_harder(template):
    rel = _relation(template)
    decimal = rel.slug in DECIMALS
    assert decimal == any(q.places for q in (rel.y, rel.a, rel.b))
    seen = False
    for seed in range(1, 6):
        item = make_item(template, seed, NOW)
        text = item["prompt"] + " " + item["answer"]["value"]
        seen = seen or "." in re.sub(r"\. |\.$", " ", text)
    assert seen == decimal
    base = 1 if "substitute" in template.tags else 2
    assert template.difficulty == base + (1 if decimal else 0)


@ALL
def test_a_decimal_value_is_never_a_whole_number_and_never_ends_in_zero(template):
    rel = _relation(template)
    a, b = template.params
    for name, param in (("a", a), ("b", b)):
        if getattr(rel, name).places:
            assert all(v % 10 for v in param.values()), f"{template.id}: {name} could be whole"
    for x in a.values():
        for y in b.values():
            q = template.write({"a": x, "b": y})
            for n in re.findall(r"\d+\.\d+", q["prompt"] + " " + q["answer"]["value"]):
                assert not n.endswith("0") and not n.startswith("."), q["prompt"]
            assert not q["answer"]["value"].startswith("."), "a leading zero is written: 0.5"


@ALL
@pytest.mark.parametrize("bad", ["0.30", "1.250", ".5", "5.", "1e2", "0.333"])
def test_an_answer_not_written_as_a_plain_exact_decimal_is_refused(template, bad):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "value": bad}}
    with pytest.raises(GenerationError):
        make_item(_broken(template, wrong), 1, NOW)


def test_the_engine_expression_is_written_in_fractions_not_decimals():
    for template in TEMPLATES:
        expression = make_item(template, 1, NOW)["verify"]["expression"]
        assert "." not in expression, f"{template.id}: {expression}"


# Sixth batch (2026-12-11): the moment of a force and specific latent heat.

NEW = [t for t in TEMPLATES if "-moment-find-" in t.id or "-latent-heat-find-" in t.id]


def test_the_moment_and_latent_heat_templates_rely_on_their_signed_off_results():
    assert [t.id for t in NEW] == [
        "gcse-physics-2-4-1-moment-find-moment",
        "gcse-physics-2-4-1-moment-find-force",
        "gcse-physics-2-4-1-moment-find-distance",
        "gcse-physics-8-4-2-latent-heat-find-thermal-energy",
        "gcse-physics-8-4-2-latent-heat-find-mass",
        "gcse-physics-8-4-2-latent-heat-find-specific-latent-heat",
    ]
    for template in NEW:
        item = make_item(template, 1, NOW)
        expected = ("gcse-physics-result-moment" if "moment" in template.id
                    else "gcse-physics-result-specific-latent-heat")
        assert item["relies_on"] == [expected]
        assert RESULTS[expected]["verification"]["status"] == "verified"
        assert item["verification"]["status"] == "draft"


def test_each_new_relation_asked_three_ways_is_its_own_look_alike_family():
    families = {}
    for template in NEW:
        families.setdefault(template.look_alike, []).append(template.id)
        assert make_item(template, 1, NOW)["look_alike"] == template.look_alike
    assert sorted(families) == ["latent-heat-three-ways", "moment-three-ways"]
    assert all(len(ids) == 3 for ids in families.values())
    older = [t for t in TEMPLATES if t not in NEW and "-weight-find-" not in t.id
             and "-efficiency-find-" not in t.id]
    assert all(t.look_alike is None for t in older), "the earlier items are not changed"


def test_a_moment_is_in_newton_metres_and_the_force_acts_at_right_angles():
    for template in NEW[:3]:
        for seed in range(1, COURSE.count + 1):
            item = make_item(template, seed, NOW)
            assert "at right angles" in item["prompt"] and "pivot" in item["prompt"]
            metres = re.findall(r"(\d+(?:\.\d+)?) m\b", item["prompt"])
            metres += [item["answer"]["value"]] if item["answer"]["unit"] == "m" else []
            assert metres and all(Fraction(m) < 1 for m in metres), "a spanner is under a metre"
            if template.id.endswith("find-moment"):
                assert item["answer"]["unit"] == "N m" and item["exact"] == {"quantity": "moment"}
                assert item["prompt"].endswith("Give your answer in newton metres (N m).")


def test_latent_heat_questions_name_no_substance_and_say_the_temperature_does_not_change():
    # A named material's specific latent heat is a fact with no approved source.
    for template in NEW[3:]:
        for seed in range(1, COURSE.count + 1):
            item = make_item(template, seed, NOW)
            prompt = item["prompt"]
            assert "substance" in prompt and "no change in temperature" in prompt
            assert not re.search(r"\b(water|ice|steam|lead|copper|aluminium|wax)\b", prompt)
            assert "kJ" in prompt and " J " not in prompt and "J/kg" in prompt
            if template.id.endswith("find-specific-latent-heat"):
                assert item["answer"]["unit"] == "kJ/kg"
                assert item["exact"] == {"quantity": "specific_latent_heat"}


# Seventh batch (2026-12-15): weight = mass x gravitational field strength.

WEIGHT = [t for t in TEMPLATES if "-weight-find-" in t.id]


def test_the_weight_templates_rely_on_their_signed_off_result_and_share_a_family():
    assert [t.id for t in WEIGHT] == [
        "gcse-physics-2-1-2-weight-find-weight",
        "gcse-physics-2-1-2-weight-find-mass",
        "gcse-physics-2-1-2-weight-find-gravitational-field-strength",
    ]
    for template in WEIGHT:
        item = make_item(template, 1, NOW)
        assert item["relies_on"] == ["gcse-physics-result-gravity-force"]
        assert RESULTS["gcse-physics-result-gravity-force"]["verification"]["status"] == "verified"
        assert item["verification"]["status"] == "draft"
        assert template.look_alike == "weight-three-ways" == item["look_alike"]
        assert not LEAVES[template.topic].get("higher_only")


def test_weight_questions_give_the_field_strength_and_name_no_real_planet():
    # The value of g on a named planet is a fact with no approved source, so the question
    # gives a number for "a planet" and never names one.
    for template in WEIGHT:
        for seed in range(1, COURSE.count + 1):
            item = make_item(template, seed, NOW)
            prompt = item["prompt"]
            assert "planet's surface" in prompt and "N/kg" in prompt
            assert not re.search(r"\b(Earth|Moon|Mars|Jupiter|Venus|Mercury|Saturn)\b", prompt)
            if template.id.endswith("find-weight"):
                assert item["answer"]["unit"] == "N" and item["exact"] == {"quantity": "weight"}
            if template.id.endswith("find-gravitational-field-strength"):
                assert item["answer"]["unit"] == "N/kg"
                assert item["exact"] == {"quantity": "gravitational_field_strength"}


# Efficiency (2026-12-15, lead's go-ahead): efficiency = output energy transfer ÷ input energy
# transfer, with the efficiency as a decimal from 0.1 to 0.9 and no unit.

EFFICIENCY = [t for t in TEMPLATES if "-efficiency-find-" in t.id]


def test_the_efficiency_templates_rely_on_their_signed_off_result_and_share_a_family():
    assert [t.id for t in EFFICIENCY] == [
        "gcse-physics-1-2-4-efficiency-find-output-energy-transfer",
        "gcse-physics-1-2-4-efficiency-find-efficiency",
        "gcse-physics-1-2-4-efficiency-find-input-energy-transfer",
    ]
    for template in EFFICIENCY:
        item = make_item(template, 1, NOW)
        assert item["relies_on"] == ["gcse-physics-result-efficiency"]
        assert RESULTS["gcse-physics-result-efficiency"]["verification"]["status"] == "verified"
        assert item["verification"]["status"] == "draft"
        assert template.look_alike == "efficiency-three-ways" == item["look_alike"]
        leaf = LEAVES[template.topic]
        assert not leaf.get("higher_only") and not leaf.get("separate_only")
        # The DfE gives the division, so finding the efficiency is the substitution.
        assert ("substitute" in template.tags) == (template.id == NO_UNIT)


def test_an_efficiency_is_a_decimal_below_one_with_no_unit():
    template = next(t for t in EFFICIENCY if t.id == NO_UNIT)
    for seed in range(1, COURSE.count + 1):
        item = make_item(template, seed, NOW)
        assert item["answer"] == {"value": item["answer"]["value"]}
        assert re.fullmatch(r"0\.[1-9]", item["answer"]["value"])
        assert item["explanation"].endswith(f" = {item['answer']['value']}.")
        assert "exact" not in item, "no unit, so nothing for the units checker"
        assert "%" not in item["prompt"] and "per cent" not in item["prompt"]


def test_an_efficiency_question_never_has_more_energy_out_than_in():
    for template in EFFICIENCY:
        a, b = template.params
        for x in a.values():
            for y in b.values():
                q = template.write({"a": x, "b": y})
                assert Fraction(x, 10) < 1
                assert Fraction(x, 10) * y < y
                energies = [q["answer"]] if q["answer"].get("unit") == "J" else []
                assert all(re.fullmatch(r"[1-9]\d*", e["value"]) for e in energies), q["prompt"]


def test_a_unit_added_to_an_efficiency_is_caught():
    template = next(t for t in EFFICIENCY if t.id == NO_UNIT)

    def wrong(q):
        return {**q, "answer": {**q["answer"], "unit": "%"}}
    with pytest.raises(GenerationError, match="unit"):
        make_item(_broken(template, wrong), 1, NOW)


def test_the_two_energy_answers_are_in_joules():
    for template in EFFICIENCY:
        if template.id != NO_UNIT:
            item = make_item(template, 1, NOW)
            assert item["answer"]["unit"] == "J" and item["exact"] == {"quantity": "energy"}
            assert item["prompt"].endswith(" Give your answer in joules (J).")


def test_efficiency_items_use_the_learning_point_their_leaf_declares():
    """This leaf declares its learning points in the topic tree, so an item must name one of
    them (content validation refuses any other). The calculation is core tier."""
    declared = [lp["id"] for lp in LEAVES["gcse-physics-1-2-4"]["learning_points"]]
    for template in EFFICIENCY:
        assert template.learning_point == "gcse-physics-1-2-4-lp-core"
        assert template.learning_point in declared
    for template in TEMPLATES:
        points = LEAVES[template.topic].get("learning_points")
        if points:
            assert template.learning_point in [lp["id"] for lp in points], template.id
