"""GCSE Physics templates where two products are equal (S8): transformers and gases.

Three DfE equations: transformer power, transformer turns, and pressure x volume for a gas.
Each has four quantities, and each quantity is asked for in its own situation. Every number is
exact; the maths engine checks each answer and a second method works it out again from the
question text.
"""
import json
import re
from dataclasses import replace
from fractions import Fraction
from pathlib import Path

import pytest

from app.templates import build
from app.templates.core import GenerationError, cross_check, draw_params, generate, make_item
from app.templates.gcse_physics_balances import (
    BALANCES, KEYS, TEMPLATES, Range, _template, solve,
)
from app.templates.gcse_physics_slowing import TEMPLATES as SLOWING

NOW = "2026-12-23T00:00:00Z"
REPO = Path(__file__).resolve().parents[3]
TREE = json.loads((REPO / "content/topic-trees/gcse-physics-aqa.json").read_text())
RESULTS = {r["id"]: r for r in json.loads(
    (REPO / "content/standard-results/gcse-physics.json").read_text())["results"]}
COURSE = build.COURSES["gcse-physics"]
PLAIN = r"(?:0|[1-9]\d*)(?:\.[1-9])?"
ALL = pytest.mark.parametrize("template", TEMPLATES, ids=lambda t: t.id)
POWER, TURNS, GAS = BALANCES
COMBINED_PDF = ("https://assets.publishing.service.gov.uk/media/5cd2b8b4ed915d50b6c44ffa/"
                "Combined_science_GCSE_updated_May_2019.pdf")
WAYS = {t.id: (rel, way) for t, (rel, way) in
        zip(TEMPLATES, [(rel, way) for rel in BALANCES for way in rel.ways])}


def _leaves(nodes):
    for node in nodes:
        yield from _leaves(node["children"]) if "children" in node else [node]


LEAVES = {leaf["id"]: leaf for leaf in _leaves(TREE["topics"])}


def _of(rel, unknown):
    return next(t for t in TEMPLATES if WAYS[t.id] == (rel, next(
        w for w in rel.ways if w.unknown == unknown)))


def _items(template):
    return generate(template, COURSE.count, NOW)


def _numbers(template, params):
    """The four quantities of one question, the answer included, as exact values."""
    rel, way = WAYS[template.id]
    given = {k: Fraction(v, 10 ** way.given[k].places) for k, v in params.items()}
    return {**given, way.unknown: solve(way.unknown, given)}


def _broken(template, change):
    return replace(template, write=lambda params: change(template.write(params)))


def test_the_three_equations_are_each_asked_for_all_four_quantities():
    assert [r.slug for r in BALANCES] == ["transformer-power", "transformer-turns",
                                          "gas-pressure-volume"]
    assert all(sorted(w.unknown for w in r.ways) == list(KEYS) for r in BALANCES)
    assert [t.id for t in TEMPLATES] == [
        "gcse-physics-6-4-3-transformer-power-find-secondary-current",
        "gcse-physics-6-4-3-transformer-power-find-primary-current",
        "gcse-physics-6-4-3-transformer-power-find-secondary-potential-difference",
        "gcse-physics-6-4-3-transformer-power-find-primary-potential-difference",
        "gcse-physics-7-5-1-transformer-turns-find-secondary-potential-difference",
        "gcse-physics-7-5-1-transformer-turns-find-primary-potential-difference",
        "gcse-physics-7-5-1-transformer-turns-find-secondary-turns",
        "gcse-physics-7-5-1-transformer-turns-find-primary-turns",
        "gcse-physics-8-3-2-gas-pressure-volume-find-final-pressure",
        "gcse-physics-8-3-2-gas-pressure-volume-find-final-volume",
        "gcse-physics-8-3-2-gas-pressure-volume-find-initial-pressure",
        "gcse-physics-8-3-2-gas-pressure-volume-find-initial-volume",
    ]


def test_they_follow_the_slowing_down_templates_in_the_physics_course():
    templates = list(COURSE.templates)
    start = templates.index(TEMPLATES[0])
    assert templates[start:start + len(TEMPLATES)] == TEMPLATES
    assert start > templates.index(SLOWING[-1])
    assert len({t.id for t in templates}) == len(templates)


@ALL
def test_each_template_cites_its_leaf_and_its_equation_from_the_dfe_only(template):
    rel, _ = WAYS[template.id]
    leaf = LEAVES[template.topic]
    topic, equation, *combined = template.citations
    assert topic == {**leaf["citations"][0], "supports": ["question"]}
    assert equation == RESULTS[rel.result]["citations"][0]
    assert all("aqa" not in c["url"] for c in template.citations)
    assert template.source_ref == f"DfE GCSE physics subject content {leaf['spec_ref'][0]}"
    # Transformer power is on the Combined Science list too, so its items also cite that line.
    assert [c["url"] for c in combined] == ([COMBINED_PDF] if rel is POWER else [])
    if rel is POWER:
        assert combined[0]["location"].endswith("list (b) (page 38)")
        assert combined[0]["quote"] == equation["quote"]


def test_tier_and_course_flags_follow_the_owners_classification():
    """Power: Higher, separate and Combined. Turns: Higher, separate only. Gas: separate only."""
    power, turns, gas = (LEAVES[rel.topic] for rel in BALANCES)
    assert "separate_only" not in power and "higher_only" not in power
    for template in TEMPLATES[:4]:
        point = next(p for p in power["learning_points"] if p["id"] == template.learning_point)
        assert point == {"id": "gcse-physics-6-4-3-lp-higher", "tier": "higher"}
    assert turns["higher_only"] is turns["separate_only"] is True
    assert gas["separate_only"] is True and "higher_only" not in gas


def test_moving_the_power_questions_to_another_topic_kept_the_approved_numbers():
    """A template's numbers come from its name, so the moved ones keep the name they had."""
    shown = [[re.findall(r"[\d.]+(?= [VA]\b)", i["prompt"]) + [i["answer"]["value"]]
              for i in _items(t)] for t in TEMPLATES[:4]]
    assert shown == [
        [["210", "0.6", "10", "12.6"], ["230", "0.4", "10", "9.2"]],
        [["240", "6", "4", "0.1"], ["220", "24", "5.5", "0.6"]],
        [["800", "320", "10", "25600"], ["800", "300", "8", "30000"]],
        [["7", "1.2", "0.6", "14"], ["3", "2.6", "0.2", "39"]],
    ]


def test_the_flask_the_gas_spreads_into_is_evacuated():
    """"Empty" could mean full of air, which would change the answer (owner, 2026-12-23)."""
    for item in _items(_of(GAS, "a")):
        assert item["prompt"].startswith(
            "A tap joins a flask of gas to an evacuated flask. When the tap is opened, ")
        assert item["template"]["version"] == 2, "a wording change is a new version"


@ALL
def test_items_are_drafts_that_rely_on_one_signed_off_equation(template):
    rel, way = WAYS[template.id]
    items = _items(template)
    assert len(items) == 2
    for item in items:
        assert item["relies_on"] == [rel.result]
        assert RESULTS[rel.result]["verification"]["status"] == "verified"
        assert item["verification"]["status"] == "draft"
        assert "human-approval" not in [c["name"] for c in item["verification"]["checks"]]
        assert item["look_alike"] == f"{rel.slug}-four-ways" and len(item["look_alike"]) <= 40
        assert item["learning_point"] == (
            "gcse-physics-6-4-3-lp-higher" if rel is POWER
            else f"{rel.topic}-lp-{rel.slug}-rearrange")
        assert set(item["answer"]) == {"value", "unit"}, "exact: no tolerance, no rounding"
        kind = getattr(rel, way.unknown).kind
        # A number of turns is a count, so the units checker has nothing to check.
        assert item.get("exact") == ({"quantity": kind} if kind else None)
        assert (item["answer"]["unit"] == "turns") == (kind == "")


@ALL
def test_every_instance_passes_the_engine_and_the_independent_second_check(template):
    for item in _items(template):
        params = draw_params(template, item["template"]["seed"])
        assert cross_check(template, params, item) == []


@ALL
def test_every_allowed_draw_is_exact_and_a_fair_question(template):
    rel, way = WAYS[template.id]
    draws = way.draws()
    assert len(draws) >= 20
    for params in draws:
        n = _numbers(template, params)
        assert n["a"] * n["b"] == n["c"] * n["d"], "the two products are equal"
        q = template.write(params)
        shown = re.findall(r"\d+(?:\.\d+)?", q["prompt"].replace("100% efficient", "")
                           .replace("cm³", ""))
        given = [n[k] for k in KEYS if k != way.unknown]
        assert sorted(Fraction(x) for x in shown) == sorted(given), q["prompt"]
        assert all(re.fullmatch(PLAIN, x) for x in shown + [q["answer"]["value"]])
        assert Fraction(q["answer"]["value"]) == n[way.unknown]
        assert n[way.unknown] not in given, "the answer cannot be copied from the question"
        assert len(set(given)) == 3, "no number is given twice"
        assert template.recheck(params, q) == []


@ALL
def test_the_change_goes_the_way_the_question_says(template):
    """'Lowers', 'raises', 'pushed in' and 'expands' must fit the numbers."""
    rel, way = WAYS[template.id]
    for params in way.draws():
        n = _numbers(template, params)
        if rel is GAS:
            squeezed = way.unknown in ("c", "b")  # find the final pressure or initial volume
            assert (n["d"] < n["b"]) == squeezed and (n["c"] > n["a"]) == squeezed
        else:
            lowers = {("transformer-power", "d"), ("transformer-power", "b"),
                      ("transformer-power", "a"), ("transformer-turns", "c"),
                      ("transformer-turns", "a"), ("transformer-turns", "b")}
            assert (n["c"] < n["a"]) == ((rel.slug, way.unknown) in lowers)


def test_transformer_power_questions_say_the_transformer_is_100_per_cent_efficient():
    """The equation holds only when no power is wasted, so the question must say so."""
    for template in TEMPLATES[:4]:
        assert all("100% efficient" in i["prompt"] for i in _items(template))
    for template in TEMPLATES[4:]:
        assert all("efficient" not in i["prompt"] for i in _items(template))


def test_gas_questions_say_that_no_gas_escapes_and_the_temperature_is_constant():
    for template in TEMPLATES[8:]:
        for item in _items(template):
            assert re.search(r"No (?:air|gas) (?:escapes|gets in or out)", item["prompt"])
            assert "temperature" in item["prompt"]
            assert "stays the same" in item["prompt"] or "constant temperature" in item["prompt"]


def test_no_question_repeats_the_numbers_of_another():
    seen = []
    for template in TEMPLATES:
        for item in _items(template):
            n = _numbers(template, draw_params(template, item["template"]["seed"]))
            seen.append(frozenset(n.values()))
    assert len(seen) == len(set(seen)) == 24


@ALL
def test_the_two_questions_of_a_template_share_no_answer(template):
    assert template.distinct_answers
    answers = [i["answer"]["value"] for i in _items(template)]
    assert len(set(answers)) == len(answers)


def test_each_way_of_asking_has_its_own_situation():
    openings = {i["prompt"][:40] for t in TEMPLATES for i in _items(t)}
    assert len(openings) >= 12


def test_the_working_is_shown_step_by_step():
    power = _of(POWER, "d").write({"a": 240, "b": 5, "c": 12})
    assert power["answer"] == {"value": "10", "unit": "A"}
    assert power["verify"]["expression"] == "240 * (1/2) / 12"
    assert power["mark_scheme"] == ["M1 for 240 × 0.5 ÷ 12", "A1 for 10"]
    assert power["explanation"] == (
        "Potential difference across primary coil × current in primary coil = potential "
        "difference across secondary coil × current in secondary coil, so current in secondary "
        "coil = potential difference across primary coil × current in primary coil ÷ potential "
        "difference across secondary coil = 240 × 0.5 ÷ 12 = 10 A.")
    turns = _of(TURNS, "b").write({"a": 240, "c": 12, "d": 800})
    assert turns["answer"] == {"value": "40", "unit": "turns"}
    assert turns["explanation"] == (
        "Potential difference across primary coil ÷ potential difference across secondary coil "
        "= number of turns in primary coil ÷ number of turns in secondary coil, so number of "
        "turns in secondary coil = potential difference across secondary coil × number of turns "
        "in primary coil ÷ potential difference across primary coil = 12 × 800 ÷ 240 = 40 turns.")
    gas = _of(GAS, "c").write({"a": 100, "b": 60, "d": 40})
    assert gas["answer"] == {"value": "150", "unit": "kPa"}
    assert gas["explanation"] == (
        "Pressure × volume is constant, so initial pressure × initial volume = final pressure × "
        "final volume, so final pressure = initial pressure × initial volume ÷ final volume = "
        "100 × 60 ÷ 40 = 150 kPa.")


@ALL
def test_a_hint_names_the_equation_and_shows_no_number(template):
    for item in _items(template):
        assert not re.search(r"\d", item["hint"])
        assert "make" in item["hint"] and "the subject" in item["hint"]


@ALL
def test_a_wrong_answer_is_caught(template):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "value": str(int(Fraction(q["answer"]["value"])) + 1)}}
    with pytest.raises(GenerationError, match="recheck: answer"):
        make_item(_broken(template, wrong), 1, NOW)


@ALL
def test_a_wrong_unit_other_words_or_other_numbers_are_caught(template):
    def unit(q):
        return {**q, "answer": {**q["answer"], "unit": "kg"}}

    def words(q):
        return {**q, "prompt": "Work it out. " + q["prompt"]}

    def number(q):
        prompt = re.sub(r"(\d+)(?= (?:V|kPa|cm³))", lambda m: str(int(m[1]) + 1), q["prompt"], count=1)
        assert prompt != q["prompt"]
        return {**q, "prompt": prompt}
    for change, message in ((unit, "unit"), (words, "expected words"), (number, "recheck")):
        with pytest.raises(GenerationError, match=message):
            make_item(_broken(template, change), 1, NOW)


# Standing row: what happens with a non-number (1/0, oo, nan) in any input?
@ALL
@pytest.mark.parametrize("bad", ["1/0", "oo", "nan", "zoo", "", "12 V", "-3", "012", "2.50"])
def test_an_answer_that_is_not_a_plain_number_is_refused_not_crashed_on(template, bad):
    q = template.write(draw_params(template, 1))
    item = {"prompt": q["prompt"], "answer": {**q["answer"], "value": bad}}
    assert any("answer" in e for e in template.recheck(draw_params(template, 1), item))


# Standing row: what bounds the work?
@ALL
def test_the_work_is_bounded_and_nothing_can_be_zero(template):
    size = 1
    for param in template.params:
        assert param.low >= 1
        size *= len(param.values())
    assert size <= 100_000, f"{template.id}: {size} raw draws"


def test_a_way_with_too_many_or_too_few_questions_is_refused():
    way = POWER.ways[0]
    with pytest.raises(ValueError, match="too many"):
        replace(way, given={k: replace(q, low=1, high=900, step=1) for k, q in way.given.items()})
    with pytest.raises(ValueError, match="too few"):
        replace(way, given={"a": Range(240, 240), "b": Range(5, 5, places=1), "c": Range(12, 12)})


def test_a_result_that_would_need_rounding_is_never_drawn():
    way = POWER.ways[0]
    assert not way.allows({"a": 200, "b": 1, "c": 7}), "20 ÷ 7 does not end"
    assert way.allows({"a": 240, "b": 5, "c": 12})


def test_a_template_for_anything_else_does_not_exist():
    with pytest.raises(StopIteration):
        _template(POWER, "y")


def test_the_template_code_uses_no_floats():
    source = (REPO / "services/maths/app/templates/gcse_physics_balances.py").read_text()
    assert "float" not in source and "round(" not in source
    assert not re.search(r"(?<![\w.])\d+\.\d+(?![\w.])", source), "no decimal literals in the code"


def test_committed_items_match_a_fresh_generation():
    problems = build.check(REPO / COURSE.out_dir, course=replace(COURSE, templates=tuple(TEMPLATES)))
    assert [p for p in problems if "not made by any template" not in p] == []
