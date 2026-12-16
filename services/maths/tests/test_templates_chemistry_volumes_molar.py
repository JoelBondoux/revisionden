"""GCSE Chemistry (S8): concentration in mol/dm³ with the volume given in cm³.

The same two-step questions as the g/dm³ family, from the same template: change the volume to
dm³ (1 dm³ = 1000 cm³), then use concentration = amount of solute ÷ volume of solution. Three
ways of asking. A concentration has one decimal place at most, a volume is a whole number of
cm³, and an amount of solute may have two decimal places (lead, 2026-12-16). Nothing is rounded.
"""
import json
import re
from dataclasses import replace
from fractions import Fraction
from pathlib import Path

import pytest

from app.templates import build
from app.templates.core import (
    GenerationError,
    cross_check,
    draw_params,
    generate,
    make_item,
)
from app.templates.gcse_chemistry import TEMPLATES as EARLIER
from app.templates.gcse_chemistry_volumes import (
    MOLAR,
    MOLAR_TEMPLATES,
    VOLUMES,
    Volumes,
)
from app.templates.gcse_chemistry_volumes import (
    TEMPLATES as BY_MASS,
)

NOW = "2026-12-16T00:00:00Z"
REPO = Path(__file__).resolve().parents[3]
TREE = json.loads((REPO / "content/topic-trees/gcse-chemistry-aqa.json").read_text())
RESULTS = {r["id"]: r for r in json.loads(
    (REPO / "content/standard-results/gcse-chemistry.json").read_text())["results"]}
COURSE = build.COURSES["gcse-chemistry"]
ITEMS = REPO / COURSE.out_dir
ALL = pytest.mark.parametrize("template", MOLAR_TEMPLATES, ids=lambda t: t.id)
FIND_CONCENTRATION, FIND_AMOUNT, FIND_VOLUME = MOLAR_TEMPLATES
UNKNOWN = {FIND_CONCENTRATION.id: "c", FIND_AMOUNT.id: "m", FIND_VOLUME.id: "v"}
WRITTEN = {"c": r"(?:0|[1-9]\d*)(?:\.[1-9])?", "m": r"(?:0|[1-9]\d*)(?:\.\d|\.\d[1-9])?",
           "v": r"[1-9]\d*"}
P = {"c": 6, "v": 250}  # 0.6 mol/dm³ × 0.25 dm³ = 0.15 mol


def _leaves(nodes):
    for node in nodes:
        yield from _leaves(node["children"]) if "children" in node else [node]


LEAF = next(n for n in _leaves(TREE["topics"]) if n["id"] == "gcse-chemistry-7-5-1")


def _broken(template, change):
    def write(params):
        return change(template.write(params))
    return replace(template, write=write)


def _shown(prompt):
    text = prompt.split("Give your")[0].replace("dm³", "").replace("cm³", "")
    return [Fraction(n) for n in re.findall(r"\d+(?:\.\d+)?", text)]


def _items(template):
    return generate(template, COURSE.count, NOW)


def test_the_fifteen_grams_items_are_byte_identical_after_the_template_was_generalised():
    """The owner is reviewing them: sharing the template must not change one character."""
    assert isinstance(VOLUMES, Volumes) and len(BY_MASS) == 3
    wrong = [m for m in build.check(ITEMS, course=COURSE) if "-7-3-5-concentration-mass-cm3-" in m]
    assert wrong == []
    total = 0
    for template in BY_MASS:
        stored = json.loads((ITEMS / f"{template.id}.json").read_text())
        fresh = _items(template)
        assert len(stored) == len(fresh) == COURSE.count
        for old, new in zip(stored, fresh):
            for key in ("id", "prompt", "answer", "verify", "mark_scheme", "hint", "explanation",
                        "exact", "relies_on", "difficulty", "marks", "learning_point",
                        "look_alike", "template", "citations", "source_ref", "tags"):
                assert old.get(key) == new.get(key), (template.id, key)
            total += 1
    assert total == 15


def test_the_three_templates_sit_on_the_molar_concentration_leaf_in_their_own_family():
    assert [t.id for t in MOLAR_TEMPLATES] == [
        "gcse-chemistry-7-5-1-concentration-moles-cm3-find-concentration",
        "gcse-chemistry-7-5-1-concentration-moles-cm3-find-amount-of-solute",
        "gcse-chemistry-7-5-1-concentration-moles-cm3-find-volume-of-solution",
    ]
    assert {t.look_alike for t in MOLAR_TEMPLATES} == {"molar-concentration-volume-in-cm3"}
    assert all(len(t.look_alike) <= 40 for t in MOLAR_TEMPLATES)
    assert not {t.look_alike for t in MOLAR_TEMPLATES} & {t.look_alike for t in BY_MASS}
    assert LEAF.get("higher_only") is True and LEAF.get("separate_only") is True
    assert not LEAF.get("learning_points")
    assert all((t.difficulty, t.marks) == (3, 2) for t in MOLAR_TEMPLATES)


def test_they_come_last_in_the_chemistry_course():
    assert list(COURSE.templates) == list(EARLIER) + list(BY_MASS) + list(MOLAR_TEMPLATES)
    assert len({t.id for t in COURSE.templates}) == len(COURSE.templates)


@ALL
def test_items_are_drafts_that_cite_only_their_leaf_and_rely_on_two_verified_results(template):
    assert template.citations == ({**LEAF["citations"][0], "supports": ["question"]},)
    assert template.source_ref == f"DfE GCSE chemistry subject content {LEAF['spec_ref'][0]}"
    item = make_item(template, 1, NOW)
    assert item["type"] == "numeric" and item["verification"]["status"] == "draft"
    assert item["relies_on"] == ["gcse-chemistry-result-concentration-moles",
                                 "gcse-chemistry-result-dm3-cm3"]
    assert all(RESULTS[r]["verification"]["status"] == "verified" for r in item["relies_on"])
    assert set(item["answer"]) == {"value", "unit"}, "no decimal_places, no tolerance"
    assert "relies_on_facts" not in item, "no substance is named"


def test_the_questions_and_the_working_are_worded_like_the_grams_family():
    c = FIND_CONCENTRATION.write(P)
    assert c["prompt"] == (
        "0.15 mol of a solute is dissolved to make 250 cm³ of solution. Calculate the "
        "concentration of the solution. Give your answer in moles per cubic decimetre (mol/dm³).")
    assert c["answer"] == {"value": "0.6", "unit": "mol/dm³"}
    assert c["explanation"] == (
        "1 dm³ = 1000 cm³, so 250 cm³ = 250 ÷ 1000 = 0.25 dm³. Concentration = amount of "
        "solute ÷ volume of solution = 0.15 ÷ 0.25 = 0.6 mol/dm³.")
    assert c["verify"]["expression"] == "(15/100) / (250/1000)"
    assert c["exact"] == {"quantity": "concentration"}
    m = FIND_AMOUNT.write(P)
    assert m["prompt"] == (
        "A solution has a concentration of 0.6 mol/dm³. Calculate the amount of solute in "
        "250 cm³ of the solution. Give your answer in moles (mol).")
    assert m["answer"] == {"value": "0.15", "unit": "mol"}
    assert m["explanation"] == (
        "1 dm³ = 1000 cm³, so 250 cm³ = 250 ÷ 1000 = 0.25 dm³. Concentration = amount of "
        "solute ÷ volume of solution, so amount of solute = concentration × volume of solution "
        "= 0.6 × 0.25 = 0.15 mol.")
    assert m["verify"]["expression"] == "(6/10) * (250/1000)"
    assert m["exact"] == {"quantity": "amount"}
    assert m["hint"] == (
        "First change the volume to dm³ (1 dm³ = 1000 cm³). Then use concentration = amount "
        "of solute ÷ volume of solution, rearranged to make amount of solute the subject.")
    v = FIND_VOLUME.write(P)
    assert v["prompt"] == (
        "A solution has a concentration of 0.6 mol/dm³ and contains 0.15 mol of solute. "
        "Calculate the volume of the solution. Give your answer in cubic centimetres (cm³).")
    assert v["answer"] == {"value": "250", "unit": "cm³"}
    assert v["explanation"] == (
        "Concentration = amount of solute ÷ volume of solution, so volume of solution = amount "
        "of solute ÷ concentration = 0.15 ÷ 0.6 = 0.25 dm³. 1 dm³ = 1000 cm³, so 0.25 dm³ = "
        "0.25 × 1000 = 250 cm³.")
    assert v["verify"]["expression"] == "(15/100) / (6/10) * 1000"
    assert v["mark_scheme"] == ["M1 for 0.15 ÷ 0.6 = 0.25", "A1 for 250"]


@ALL
def test_every_instance_passes_the_engine_and_the_independent_second_check(template):
    items = _items(template)
    assert len(items) == COURSE.count == template.count
    assert len({item["prompt"] for item in items}) == COURSE.count
    for item in items:
        params = draw_params(template, item["template"]["seed"])
        assert cross_check(template, params, item) == []
        assert "decimal place" not in item["prompt"] and "significant" not in item["prompt"]
        assert "in cm³" not in item["prompt"], "the unit wanted is in the ending only"


@ALL
def test_every_allowed_draw_is_exact_within_the_agreed_decimal_places(template):
    unknown = UNKNOWN[template.id]
    draws = MOLAR.draws(unknown)
    assert len(draws) >= 20
    for p in draws:
        c, v = Fraction(p["c"], 10), p["v"]
        assert Fraction(1, 5) <= c <= 2 and p["c"] % 2 == 0, "0.2 to 2 mol/dm³, in even tenths"
        assert 100 <= v <= 500 and v % 50 == 0
        amount = c * v / 1000
        assert (amount * 100).denominator == 1 and Fraction(1, 100) < amount <= 1
        q = template.write(p)
        value = q["answer"]["value"]
        assert re.fullmatch(WRITTEN[unknown], value), value
        numbers = {"c": c, "m": amount, "v": Fraction(v)}
        assert Fraction(value) == numbers[unknown]
        given = sorted(_shown(q["prompt"]))
        assert given == sorted(numbers[k] for k in "cmv" if k != unknown), q["prompt"]
        assert template.recheck(p, {"prompt": q["prompt"], "answer": q["answer"]}) == []


@ALL
def test_no_answer_is_in_the_hint_the_working_or_the_question(template):
    unknown = UNKNOWN[template.id]
    for p in MOLAR.draws(unknown):
        q = template.write(p)
        answer = Fraction(q["answer"]["value"])
        given = _shown(q["prompt"])
        assert answer not in given and len(set(given)) == 2, q["prompt"]
        assert answer not in (1, 1000), "the hint shows 1 dm³ = 1000 cm³"
        if unknown != "v":
            assert answer != Fraction(p["v"], 1000), "the working shows the volume in dm³"
    assert not MOLAR.allows({"c": 10, "v": 250}, "m"), "0.25 mol would repeat 0.25 dm³"
    assert not MOLAR.allows({"c": 10, "v": 250}, "c"), "an answer of 1 mol/dm³ is in the hint"
    for seed in range(1, 60):
        assert MOLAR.allows(draw_params(template, seed), unknown)


@ALL
def test_the_answers_differ_and_a_given_number_appears_at_most_twice(template):
    assert template.distinct_answers and MOLAR.most_alike == 2
    items = _items(template)
    assert len({item["answer"]["value"] for item in items}) == COURSE.count
    for column in zip(*(_shown(item["prompt"]) for item in items)):
        assert max(column.count(x) for x in column) <= 2, column


def test_no_template_reuses_the_numbers_of_another_or_of_the_dm3_items():
    used = []
    for template in MOLAR_TEMPLATES:
        for item in _items(template):
            p = draw_params(template, item["template"]["seed"])
            used.append((p["c"], p["v"]))
    assert len(used) == len(set(used)) == 3 * COURSE.count
    for n, template in enumerate(MOLAR_TEMPLATES[1:], start=1):
        for c, v in used[:n * COURSE.count]:
            assert not template.rules[0].holds({"c": c, "v": v})
    # The existing mol/dm³ items give volumes of 0.5 to 2.9 dm³, in tenths; 0.5 dm³ is 500 cm³.
    old = set()
    for other in EARLIER:
        if "-7-5-1-concentration-moles-find-" in other.id:
            for item in generate(other, COURSE.count, NOW):
                p = draw_params(other, item["template"]["seed"])
                old.add((p["a"], p["b"] * 100))
    assert len(old) == 3 * COURSE.count and old == set(MOLAR.avoid)
    assert not old & set(used)
    for c, v in old:
        assert not MOLAR.allows({"c": c, "v": v}, "c")


@ALL
def test_a_wrong_answer_and_the_common_slips_are_caught(template):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "value": str(int(Fraction(q["answer"]["value"])) + 1)}}
    with pytest.raises(GenerationError, match="recheck: answer"):
        make_item(_broken(template, wrong), 1, NOW)
    q = template.write(P)
    slips = {"c": ("0.0006", "600", "0.04", "1.67"), "m": ("150", "0.00015", "2.4", "0.42"),
             "v": ("0.25", "4000", "4", "90")}
    for slip in slips[UNKNOWN[template.id]]:  # not converting, the wrong way, ÷ for ×
        item = {"prompt": q["prompt"], "answer": {**q["answer"], "value": slip}}
        assert template.recheck(P, item) != [], slip


@ALL
def test_a_wrong_unit_other_words_or_other_numbers_are_caught(template):
    q = template.write(P)
    assert template.recheck(P, {"prompt": q["prompt"],
                                "answer": {**q["answer"], "unit": "g"}}) != []
    assert template.recheck(P, {"prompt": q["prompt"].replace("cm³", "dm³"),
                                "answer": q["answer"]}) == [
        "the question is not in the expected words"]
    bumped = q["prompt"].replace("250 cm³", "300 cm³").replace("0.15 mol of", "0.16 mol of")
    assert bumped != q["prompt"]
    assert template.recheck(P, {"prompt": bumped, "answer": q["answer"]}) != []
    extra = {**q["answer"], "also_accept": [{"value": "-1", "note": "x"}]}
    assert template.recheck(P, {"prompt": q["prompt"], "answer": extra}) != []


# Standing row: what happens with a non-number (1/0, oo, nan) in any input?
@ALL
@pytest.mark.parametrize("bad", ["1/0", "oo", "nan", "zoo", "inf", "", "0.6 mol", "-1", "00.6",
                                 "0.60", "0.125", "1e1", ".6", "6."])
def test_an_answer_that_is_not_a_plain_exact_number_is_refused(template, bad):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "value": bad}}
    with pytest.raises(GenerationError):
        make_item(_broken(template, wrong), 1, NOW)


def test_an_amount_may_have_two_decimal_places_but_a_concentration_only_one():
    amounts = [item["answer"]["value"] for item in _items(FIND_AMOUNT)]
    assert all(re.fullmatch(WRITTEN["m"], a) for a in amounts)
    assert any(re.fullmatch(r"0\.\d[1-9]", a) for a in amounts), amounts
    q = FIND_CONCENTRATION.write(P)
    two = {"prompt": q["prompt"], "answer": {**q["answer"], "value": "0.61"}}
    assert any("plain exact number" in e for e in FIND_CONCENTRATION.recheck(P, two))


# Standing row: what bounds the work?
@ALL
def test_the_work_is_bounded_and_nothing_divides_by_zero(template):
    c, v = template.params
    assert (c.name, c.low, c.high, c.step, v.name, v.low, v.high, v.step) == (
        "c", 2, 20, 2, "v", 100, 500, 50)
    assert len(c.values()) * len(v.values()) <= 5000
    assert len(MOLAR.draws(UNKNOWN[template.id])) >= COURSE.count * 4


def test_a_family_whose_solute_could_need_a_third_decimal_place_allows_no_such_draw():
    odd = replace(MOLAR, slug="demo", step=1, low_concentration=1, avoid=frozenset())
    assert odd.mass({"c": 5, "v": 250}) == Fraction(1, 8), "0.125 mol"
    assert not odd.allows({"c": 5, "v": 250}, "m")
    assert all((odd.mass(p) * 100).denominator == 1 for p in odd.draws("m"))


def test_committed_chemistry_items_match_a_fresh_generation():
    assert build.check(ITEMS, course=COURSE) == []


def _scaled(one, other):
    """Two questions feel the same when one given number is shared and the other is a whole
    multiple, so the answer is the same multiple (lead, 2026-12-16)."""
    for same, differs in ((0, 1), (1, 0)):
        big, small = max(one[differs], other[differs]), min(one[differs], other[differs])
        if one[same] == other[same] and (big / small).denominator == 1:
            return True
    return False


@ALL
def test_no_item_is_another_of_its_template_scaled_up(template):
    assert MOLAR.no_scaled and not VOLUMES.no_scaled, "the g/dm³ items stay as sent to the owner"
    givens = [_shown(item["prompt"]) for item in _items(template)]
    for n, one in enumerate(givens):
        for other in givens[:n]:
            assert not _scaled(one, other), (one, other)


def test_the_same_volume_at_double_the_concentration_is_not_asked_in_one_template():
    assert _scaled([Fraction(6, 10), Fraction(350)], [Fraction(12, 10), Fraction(350)])
    assert not _scaled([Fraction(6, 10), Fraction(350)], [Fraction(6, 10), Fraction(300)])
    assert not _scaled([Fraction(6, 10), Fraction(350)], [Fraction(14, 10), Fraction(500)])
    used = [draw_params(FIND_AMOUNT, item["template"]["seed"]) for item in _items(FIND_AMOUNT)]
    assert (6, 350) in [(p["c"], p["v"]) for p in used]
    assert (12, 350) not in [(p["c"], p["v"]) for p in used]
