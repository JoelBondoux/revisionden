"""GCSE Chemistry templates (S8): percentage yield, the first chemistry calculation.

Percentage yield = actual yield ÷ theoretical yield × 100 is a definition awaiting the owner's
sign-off (content/standard-results/gcse-chemistry.json); the items rely on it and stay draft.
Values are exact fractions: no floats, no rounding.
"""
import json
import re
from dataclasses import replace
from fractions import Fraction
from pathlib import Path

import pytest

from app.templates import build
from app.templates.core import GenerationError, cross_check, draw_params, generate, make_item
from app.templates.gcse_chemistry import TEMPLATES

NOW = "2026-12-08T00:00:00Z"
REPO = Path(__file__).resolve().parents[3]
TREE = json.loads((REPO / "content/topic-trees/gcse-chemistry-aqa.json").read_text())
RESULTS = {r["id"]: r for r in json.loads(
    (REPO / "content/standard-results/gcse-chemistry.json").read_text())["results"]}
COURSE = build.COURSES["gcse-chemistry"]
DECIMAL = r"\d+(\.\d|\.\d[1-9])?"
ALL = pytest.mark.parametrize("template", TEMPLATES, ids=lambda t: t.id)


def _leaves(nodes):
    for node in nodes:
        if "children" in node:
            yield from _leaves(node["children"])
        else:
            yield node


LEAVES = {leaf["id"]: leaf for leaf in _leaves(TREE["topics"])}


def test_percentage_yield_is_asked_three_ways():
    assert [t.id for t in TEMPLATES] == [
        "gcse-chemistry-8-7-1-yield-find-percentage-yield",
        "gcse-chemistry-8-7-1-yield-find-actual-yield",
        "gcse-chemistry-8-7-1-yield-find-theoretical-yield",
    ]


@ALL
def test_each_template_cites_only_its_dfe_leaf_and_relies_on_the_definition(template):
    leaf = LEAVES[template.topic]
    assert template.citations == ({**leaf["citations"][0], "supports": ["question"]},)
    item = make_item(template, 1, NOW)
    assert item["relies_on"] == ["gcse-chemistry-result-percentage-yield"]
    assert RESULTS[item["relies_on"][0]]["route"] == "definition"
    assert item["verification"]["status"] == "draft"
    assert template.source_ref == f"DfE GCSE chemistry subject content {leaf['spec_ref'][0]}"


@ALL
def test_items_have_the_content_item_shape(template):
    item = make_item(template, 1, NOW)
    assert item["type"] == "numeric"
    assert set(item["answer"]) == {"value", "unit"}
    assert re.fullmatch(DECIMAL, item["answer"]["value"])
    percentage = template.id.endswith("percentage-yield")
    assert item["answer"]["unit"] == ("%" if percentage else "g")
    assert item["exact"] == {"quantity": "ratio" if percentage else "mass"}
    assert "." not in item["verify"]["expression"], "the engine sees fractions, not decimals"
    assert f"Give your answer " in item["prompt"]


@ALL
def test_every_instance_passes_the_independent_cross_check(template):
    items = generate(template, COURSE.count, NOW)
    assert len(items) == COURSE.count
    for item in items:
        params = draw_params(template, item["template"]["seed"])
        assert cross_check(template, params, item) == []


@ALL
def test_every_draw_is_exact_and_a_yield_is_never_above_100_percent(template):
    p, t = template.params
    assert len(template.params) == 2 and len(p.values()) * len(t.values()) <= 5000
    for percent in p.values():
        assert 1 <= percent < 100
        for theoretical in t.values():
            q = template.write({p.name: percent, t.name: theoretical})
            shown = re.findall(r"\d+(?:\.\d+)?", q["prompt"].split("Give your")[0])
            shown.append(q["answer"]["value"])
            assert all(re.fullmatch(DECIMAL, n) for n in shown), q["prompt"]
            assert all(Fraction(1, 10) <= Fraction(n) <= 5000 for n in shown), q["prompt"]
            actual = Fraction(percent * theoretical, 100)
            assert actual < theoretical, "the actual yield is less than the theoretical yield"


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
        return {**q, "answer": {**q["answer"], "unit": "kg"}}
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
@pytest.mark.parametrize("bad", ["1/0", "oo", "nan", "zoo", "", "75 %", "0.30", ".5", "1e2"])
def test_a_non_number_or_badly_written_answer_is_refused(template, bad):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "value": bad}}
    with pytest.raises(GenerationError):
        make_item(_broken(template, wrong), 1, NOW)


@ALL
def test_no_parameter_can_be_zero(template):
    assert all(param.low >= 1 for param in template.params)


def test_the_chemistry_template_code_uses_no_floats():
    source = (REPO / "services/maths/app/templates/gcse_chemistry.py").read_text()
    assert "float" not in source and "round(" not in source
    assert not re.search(r"(?<![\w.])\d+\.\d+(?![\w.])", source)


def test_each_learning_point_has_at_least_three_items():
    assert all(COURSE.count >= 3 for _ in TEMPLATES)
    assert len({t.learning_point for t in TEMPLATES}) == 2


def test_committed_chemistry_items_match_a_fresh_generation():
    assert build.check(REPO / COURSE.out_dir, course=COURSE) == []


def test_the_owner_preview_writes_a_percentage_without_a_space():
    assert build._answer({"answer": {"value": "90", "unit": "%"}}) == "90%"
    assert build._answer({"answer": {"value": "3.6", "unit": "g"}}) == "3.6 g"
