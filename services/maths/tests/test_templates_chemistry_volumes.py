"""GCSE Chemistry (S8): concentration by mass with the volume given in cm³.

Two steps: convert the volume to dm³ (1 dm³ = 1000 cm³), then use concentration = mass of
solute ÷ volume of solution. Three ways of asking: the concentration in g/dm³, the mass of
solute, and the volume in cm³ (worked out in dm³, then changed to cm³). Nothing is rounded: a
concentration and a volume are whole numbers and a mass has at most one decimal place.
"""
import json
import re
from dataclasses import replace
from fractions import Fraction
from pathlib import Path

import pytest

from app.templates import build
from app.templates.core import GenerationError, cross_check, draw_params, generate, make_item
from app.templates.gcse_chemistry import TEMPLATES as EARLIER
from app.templates.gcse_chemistry_volumes import TEMPLATES, VOLUMES, Volumes, _family, _template

NOW = "2026-12-16T00:00:00Z"
REPO = Path(__file__).resolve().parents[3]
TREE = json.loads((REPO / "content/topic-trees/gcse-chemistry-aqa.json").read_text())
RESULTS = {r["id"]: r for r in json.loads(
    (REPO / "content/standard-results/gcse-chemistry.json").read_text())["results"]}
COURSE = build.COURSES["gcse-chemistry"]
ALL = pytest.mark.parametrize("template", TEMPLATES, ids=lambda t: t.id)
FIND_CONCENTRATION, FIND_MASS, FIND_VOLUME = TEMPLATES
UNKNOWN = {FIND_CONCENTRATION.id: "c", FIND_MASS.id: "m", FIND_VOLUME.id: "v"}
ONE_PLACE = r"(?:0|[1-9]\d*)(?:\.[1-9])?"
P = {"c": 20, "v": 250}  # 20 g/dm³ × 0.25 dm³ = 5 g


def _leaves(nodes):
    for node in nodes:
        yield from _leaves(node["children"]) if "children" in node else [node]


LEAVES = {n["id"]: n for n in _leaves(TREE["topics"])}
LEAF = LEAVES["gcse-chemistry-7-3-5"]


def _broken(template, change):
    def write(params):
        return change(template.write(params))
    return replace(template, write=write)


def _shown(prompt):
    text = prompt.split("Give your")[0].replace("dm³", "").replace("cm³", "")
    return [Fraction(n) for n in re.findall(r"\d+(?:\.\d+)?", text)]


def _items(template):
    return generate(template, COURSE.count, NOW)


def test_the_three_templates_sit_on_the_concentration_leaf_in_their_own_family():
    assert isinstance(VOLUMES, Volumes)
    assert [t.id for t in TEMPLATES] == [
        "gcse-chemistry-7-3-5-concentration-mass-cm3-find-concentration",
        "gcse-chemistry-7-7-3-concentration-mass-cm3-find-mass-of-solute",
        "gcse-chemistry-7-3-5-concentration-mass-cm3-find-volume-of-solution",
    ]
    assert {t.look_alike for t in TEMPLATES} == {"concentration-volume-in-cm3"}
    assert all(len(t.look_alike) <= 40 for t in TEMPLATES)
    assert LEAF.get("higher_only") is True and not LEAF.get("separate_only")
    assert not LEAF.get("learning_points"), "the leaf declares none, so the family names its own"
    # Finding the mass sits on the topic both tiers share (its own test file checks that).
    assert [t.learning_point for t in TEMPLATES] == [
        f"gcse-chemistry-{leaf}-lp-concentration-mass-cm3-convert"
        for leaf in ("7-3-5", "7-7-3", "7-3-5")]


def test_they_come_last_in_the_chemistry_course_and_change_nothing_before_them():
    # The mol/dm³ family follows (its own test file checks the whole list).
    full = list(EARLIER) + list(TEMPLATES)
    assert list(COURSE.templates)[:len(full)] == full
    assert not {t.id for t in TEMPLATES} & {t.id for t in EARLIER}


@ALL
def test_each_template_cites_only_its_dfe_leaf(template):
    leaf = LEAVES[template.topic]
    assert template.citations == ({**leaf["citations"][0], "supports": ["question"]},)
    assert all("aqa" not in c["url"] for c in template.citations)
    assert template.source_ref == f"DfE GCSE chemistry subject content {leaf['spec_ref'][0]}"
    assert (template.difficulty, template.marks) == (3, 2), "one step more than with dm³"


@ALL
def test_items_are_drafts_that_rely_on_two_verified_results(template):
    item = make_item(template, 1, NOW)
    assert item["type"] == "numeric" and item["verification"]["status"] == "draft"
    assert item["relies_on"] == ["gcse-chemistry-result-concentration-mass",
                                 "gcse-chemistry-result-dm3-cm3"]
    assert all(RESULTS[r]["verification"]["status"] == "verified" for r in item["relies_on"])
    assert set(item["answer"]) == {"value", "unit"}, "no decimal_places, no tolerance"
    assert "relies_on_facts" not in item, "no substance is named"


def test_the_questions_and_the_working_are_worded_as_agreed():
    c = FIND_CONCENTRATION.write(P)
    assert c["prompt"] == (
        "5 g of a solute is dissolved to make 250 cm³ of solution. Calculate the concentration "
        "of the solution. Give your answer in grams per cubic decimetre (g/dm³).")
    assert c["answer"] == {"value": "20", "unit": "g/dm³"}
    assert c["explanation"] == (
        "1 dm³ = 1000 cm³, so 250 cm³ = 250 ÷ 1000 = 0.25 dm³. Concentration = mass of solute "
        "÷ volume of solution = 5 ÷ 0.25 = 20 g/dm³.")
    assert c["verify"]["expression"] == "5 / (250/1000)"
    assert c["mark_scheme"] == ["M1 for 5 ÷ 0.25", "A1 for 20"]
    assert c["exact"] == {"quantity": "mass_concentration"}
    m = FIND_MASS.write(P)
    assert m["prompt"] == (
        "A solution has a concentration of 20 g/dm³. Calculate the mass of solute in 250 cm³ "
        "of the solution. Give your answer in grams (g).")
    assert m["answer"] == {"value": "5", "unit": "g"}
    assert m["explanation"] == (
        "1 dm³ = 1000 cm³, so 250 cm³ = 250 ÷ 1000 = 0.25 dm³. Concentration = mass of solute "
        "÷ volume of solution, so mass of solute = concentration × volume of solution = "
        "20 × 0.25 = 5 g.")
    assert m["verify"]["expression"] == "20 * (250/1000)"
    assert m["exact"] == {"quantity": "mass"}
    for q in (c, m):
        assert q["hint"].startswith("First change the volume to dm³ (1 dm³ = 1000 cm³). Then use")
        assert "concentration = mass of solute ÷ volume of solution" in q["hint"]
    v = FIND_VOLUME.write(P)
    assert v["prompt"] == (
        "A solution has a concentration of 20 g/dm³ and contains 5 g of solute. Calculate the "
        "volume of the solution. Give your answer in cubic centimetres (cm³).")
    assert v["answer"] == {"value": "250", "unit": "cm³"}
    assert v["explanation"] == (
        "Concentration = mass of solute ÷ volume of solution, so volume of solution = mass of "
        "solute ÷ concentration = 5 ÷ 20 = 0.25 dm³. 1 dm³ = 1000 cm³, so 0.25 dm³ = "
        "0.25 × 1000 = 250 cm³.")
    assert v["verify"]["expression"] == "5 / 20 * 1000"
    assert v["mark_scheme"] == ["M1 for 5 ÷ 20 = 0.25", "A1 for 250"]
    assert v["exact"] == {"quantity": "volume"}
    assert v["hint"] == (
        "Use concentration = mass of solute ÷ volume of solution, rearranged to make volume "
        "of solution the subject. That gives the volume in dm³: then change it to cm³ "
        "(1 dm³ = 1000 cm³).")


@ALL
def test_every_instance_passes_the_engine_and_the_independent_second_check(template):
    items = _items(template)
    assert len(items) == COURSE.count == template.count
    assert len({item["prompt"] for item in items}) == COURSE.count
    for item in items:
        params = draw_params(template, item["template"]["seed"])
        assert cross_check(template, params, item) == []
        assert "cm³" in item["prompt"] and "decimal place" not in item["prompt"]
        assert ("in cm³" in item["prompt"]) is False, "the unit wanted is in the ending only"
        assert "significant" not in item["prompt"]


@ALL
def test_every_allowed_draw_is_exact_with_at_most_one_decimal_place(template):
    unknown = UNKNOWN[template.id]
    draws = VOLUMES.draws(unknown)
    assert len(draws) >= 20
    for p in draws:
        c, v = p["c"], p["v"]
        assert 2 <= c <= 80 and c % 2 == 0
        assert 100 <= v <= 500 and v % 50 == 0, "a school flask or beaker"
        mass = Fraction(c * v, 1000)
        assert (mass * 10).denominator == 1 and 1 < mass <= 40
        q = template.write(p)
        value = q["answer"]["value"]
        assert re.fullmatch(ONE_PLACE, value), f"{value}: whole, or one decimal place"
        assert Fraction(value) == {"c": Fraction(c), "m": mass, "v": Fraction(v)}[unknown]
        given = sorted(_shown(q["prompt"]))
        assert given == sorted({"c": [mass, Fraction(v)], "m": [Fraction(c), Fraction(v)],
                                "v": [Fraction(c), mass]}[unknown])
        assert template.recheck(p, {"prompt": q["prompt"], "answer": q["answer"]}) == []


@ALL
def test_no_answer_is_in_the_hint_or_the_question_and_no_number_is_given_twice(template):
    unknown = UNKNOWN[template.id]
    for p in VOLUMES.draws(unknown):
        q = template.write(p)
        answer = Fraction(q["answer"]["value"])
        given = _shown(q["prompt"])
        assert answer not in given and len(set(given)) == 2, q["prompt"]
        assert answer not in (1, 1000), "the hint shows 1 dm³ = 1000 cm³"
        if unknown != "v":
            assert answer != Fraction(p["v"], 1000), "nor the volume in dm³, which the working shows"
    for seed in range(1, 60):
        assert VOLUMES.allows(draw_params(template, seed), unknown)


@ALL
def test_the_answers_differ_and_a_given_number_appears_at_most_twice(template):
    assert template.distinct_answers and VOLUMES.most_alike == 2
    items = _items(template)
    assert len({item["answer"]["value"] for item in items}) == COURSE.count
    for column in zip(*(_shown(item["prompt"]) for item in items)):
        assert max(column.count(x) for x in column) <= 2, column


def test_neither_template_reuses_the_numbers_of_the_other_or_of_the_dm3_items():
    used = []
    for template in TEMPLATES:
        for item in _items(template):
            p = draw_params(template, item["template"]["seed"])
            used.append((p["c"], p["v"]))
    assert len(used) == len(set(used)) == 3 * COURSE.count
    for c, v in used[:COURSE.count]:
        assert not FIND_MASS.rules[0].holds({"c": c, "v": v})
    for c, v in used[:2 * COURSE.count]:
        assert not FIND_VOLUME.rules[0].holds({"c": c, "v": v})
    # The existing items give volumes in dm³ from 0.1 to 2.9; here a volume is 0.1 to 0.5 dm³
    # written in cm³. None may be the same question in other units.
    for other in EARLIER:
        if "-concentration-mass-find-" not in other.id:
            continue
        for item in generate(other, COURSE.count, NOW):
            p = draw_params(other, item["template"]["seed"])
            assert (p["a"], p["b"] * 100) not in used, item["prompt"]


@ALL
def test_a_wrong_answer_and_the_common_slips_are_caught(template):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "value": str(int(Fraction(q["answer"]["value"])) + 1)}}
    with pytest.raises(GenerationError, match="recheck: answer"):
        make_item(_broken(template, wrong), 1, NOW)
    q = template.write(P)
    slips = {"c": ("0.02", "20000", "0.2", "1250"), "m": ("5000", "0.005", "80", "0.08"),
             "v": ("0.25", "4000", "4", "100")}
    for slip in slips[UNKNOWN[template.id]]:  # not converting, converting the wrong way, ÷ for ×
        item = {"prompt": q["prompt"], "answer": {**q["answer"], "value": slip}}
        assert template.recheck(P, item) != [], slip


@ALL
def test_a_wrong_unit_other_words_or_other_numbers_are_caught(template):
    q = template.write(P)
    assert template.recheck(P, {"prompt": q["prompt"],
                                "answer": {**q["answer"], "unit": "g/cm³"}}) != []
    assert template.recheck(P, {"prompt": q["prompt"].replace("cm³", "dm³"),
                                "answer": q["answer"]}) == [
        "the question is not in the expected words"]
    bumped = q["prompt"].replace("250 cm³", "300 cm³").replace("5 g of solute", "6 g of solute")
    assert bumped != q["prompt"]
    assert template.recheck(P, {"prompt": bumped, "answer": q["answer"]}) != []
    extra = {**q["answer"], "also_accept": [{"value": "-5", "note": "x"}]}
    assert template.recheck(P, {"prompt": q["prompt"], "answer": extra}) != []


# Standing row: what happens with a non-number (1/0, oo, nan) in any input?
@ALL
@pytest.mark.parametrize("bad", ["1/0", "oo", "nan", "zoo", "inf", "", "5 g", "-5", "05",
                                 "5.0", "5.25", "1e1", ".5", "5."])
def test_an_answer_that_is_not_a_plain_exact_number_is_refused(template, bad):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "value": bad}}
    with pytest.raises(GenerationError):
        make_item(_broken(template, wrong), 1, NOW)


# Standing row: what bounds the work?
@ALL
def test_the_work_is_bounded_and_nothing_divides_by_zero(template):
    c, v = template.params
    assert (c.name, c.low, c.high, c.step, v.name, v.low, v.high, v.step) == (
        "c", 2, 80, 2, "v", 100, 500, 50)
    assert len(c.values()) * len(v.values()) <= 5000
    assert len(VOLUMES.draws(UNKNOWN[template.id])) >= COURSE.count * 4


def test_a_family_that_cannot_be_settled_or_is_too_large_is_refused():
    with pytest.raises((ValueError, GenerationError)):
        _family(replace(VOLUMES, slug="bad", most_alike=0))
    with pytest.raises(ValueError, match="too many"):
        replace(VOLUMES, slug="bad", top_concentration=2_000_000)
    with pytest.raises(ValueError, match="too few"):
        replace(VOLUMES, slug="bad", top_concentration=4)


def test_what_makes_a_draw_allowed():
    assert VOLUMES.mass(P) == 5 and VOLUMES.allows(P, "c") and VOLUMES.allows(P, "m")
    assert VOLUMES.mass({"c": 6, "v": 150}) == Fraction(9, 10)
    assert not VOLUMES.allows({"c": 6, "v": 150}, "m"), "0.9 g is too little to weigh out"
    assert not VOLUMES.allows({"c": 10, "v": 100}, "m"), "an answer of 1 g is in the hint"
    assert not VOLUMES.allows({"c": 4, "v": 250}, "c"), "a mass of exactly 1 g is left out too"
    assert VOLUMES.mass({"c": 80, "v": 500}) == 40 and VOLUMES.allows({"c": 80, "v": 500}, "m")
    assert not replace(VOLUMES, slug="demo", top_solute=Fraction(39)).allows(
        {"c": 80, "v": 500}, "m")
    assert VOLUMES.mass({"c": 2, "v": 550}) == Fraction(11, 10), "exact for any allowed draw"


def test_the_template_code_uses_no_floats():
    source = (REPO / "services/maths/app/templates/gcse_chemistry_volumes.py").read_text()
    assert "float" not in source and "round(" not in source
    assert not re.search(r"(?<![\w.])\d+\.\d+(?![\w.])", source), "no decimal literals in the code"


def test_the_first_two_templates_are_as_they_were_before_the_third_was_added():
    """The volume template comes last, so the first two draw exactly as before."""
    two = _family(replace(VOLUMES, slug=VOLUMES.slug,
                          ask={k: VOLUMES.ask[k] for k in ("c", "m")}))
    for before, now in zip(two, TEMPLATES):
        assert before.id == (now.drawn_as or now.id)
        assert [i["prompt"] for i in _items(before)] == [i["prompt"] for i in _items(now)]


def test_a_template_for_anything_else_does_not_exist():
    with pytest.raises(KeyError):
        _template(VOLUMES, "t")


def test_committed_chemistry_items_match_a_fresh_generation():
    assert build.check(REPO / COURSE.out_dir, course=COURSE) == []
