"""GCSE Physics three-factor templates (S8): the DfE equations of the form y = a x b x c.

Each relation gives four templates (find y, find a, find b, find c). Every number is a whole
number, so every answer is exact; the maths engine checks it and a second method recomputes it
from the question text.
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
from app.templates.gcse_physics_products import PRODUCTS, TEMPLATES

NOW = "2026-12-15T00:00:00Z"
REPO = Path(__file__).resolve().parents[3]
TREE = json.loads((REPO / "content/topic-trees/gcse-physics-aqa.json").read_text())
RESULTS = {r["id"]: r for r in json.loads(
    (REPO / "content/standard-results/gcse-physics.json").read_text())["results"]}
COURSE = build.COURSES["gcse-physics"]
QUANTITY_KINDS = {"energy", "mass", "length", "gravitational_field_strength",
                  "specific_heat_capacity", "temperature",
                  "force", "magnetic_flux_density", "current",
                  "pressure", "density"}
# The largest number a question of each relation may show.
LARGEST = {"gpe": 5000, "heat-capacity": 300000, "conductor": 10, "liquid-pressure": 400000}
WHOLE = r"[1-9]\d*"
# A plain exact decimal: a leading digit, no leading zeros, at most two places, no trailing zero.
PLAIN = r"(?:0|[1-9]\d*)(?:\.\d|\.\d[1-9])?"
# Relations with a factor given to one decimal place (realistic sizes, lead ruling 2026-12-15).
DECIMALS = {"conductor"}


def _leaves(nodes):
    for node in nodes:
        yield from _leaves(node["children"]) if "children" in node else [node]


LEAVES = {leaf["id"]: leaf for leaf in _leaves(TREE["topics"])}
ALL = pytest.mark.parametrize("template", TEMPLATES, ids=lambda t: t.id)


def _product(template):
    return next(p for p in PRODUCTS if template.id.startswith(f"{p.topic}-{p.slug}-find-"))


def _broken(template, change):
    def write(params):
        return change(template.write(params))
    return replace(template, write=write)


def test_the_three_factor_relations_built_so_far():
    assert [p.slug for p in PRODUCTS] == ["gpe", "heat-capacity", "conductor", "liquid-pressure"]


def test_each_relation_gives_four_templates_with_their_own_ids():
    assert [t.id for t in TEMPLATES] == [
        "gcse-physics-1-1-1-gpe-find-gravitational-potential-energy",
        "gcse-physics-1-1-1-gpe-find-mass",
        "gcse-physics-1-1-1-gpe-find-height",
        "gcse-physics-1-1-1-gpe-find-gravitational-field-strength",
        "gcse-physics-8-4-2-heat-capacity-find-change-in-thermal-energy",
        "gcse-physics-8-4-2-heat-capacity-find-mass",
        "gcse-physics-8-4-2-heat-capacity-find-specific-heat-capacity",
        "gcse-physics-8-4-2-heat-capacity-find-change-in-temperature",
        "gcse-physics-7-2-4-conductor-find-force",
        "gcse-physics-7-2-4-conductor-find-magnetic-flux-density",
        "gcse-physics-7-2-4-conductor-find-current",
        "gcse-physics-7-2-4-conductor-find-length",
        "gcse-physics-2-5-3-liquid-pressure-find-pressure",
        "gcse-physics-2-5-3-liquid-pressure-find-height",
        "gcse-physics-2-5-3-liquid-pressure-find-density",
        "gcse-physics-2-5-3-liquid-pressure-find-gravitational-field-strength",
    ]
    assert not {t.id for t in TEMPLATES} & {t.id for t in TWO_FACTOR}


def test_the_physics_course_builds_the_two_factor_and_three_factor_templates():
    # The squared-term templates follow (their own test file checks the whole list).
    both = list(TWO_FACTOR) + list(TEMPLATES)
    assert list(COURSE.templates)[:len(both)] == both


@ALL
def test_each_template_sits_on_a_physics_leaf_and_quotes_only_the_dfe_content(template):
    leaf = LEAVES[template.topic]
    topic, equation = template.citations
    assert topic == {**leaf["citations"][0], "supports": ["question"]}
    [result_id] = template.write(draw_params(template, 1))["relies_on"]
    assert result_id == _product(template).result
    assert equation == RESULTS[result_id]["citations"][0]
    assert all("aqa" not in c["url"] for c in template.citations)
    assert template.source_ref == f"DfE GCSE physics subject content {leaf['spec_ref'][0]}"
    # The tier and the separate-science flag come from the leaf: the force on a conductor is
    # Higher; the pressure in a liquid is Higher and separate-science only.
    liquid = "-liquid-pressure-find-" in template.id
    assert bool(leaf.get("higher_only")) == ("-conductor-find-" in template.id or liquid)
    assert bool(leaf.get("separate_only")) == liquid


@ALL
def test_items_are_drafts_that_rely_on_a_signed_off_result(template):
    item = make_item(template, 1, NOW)
    assert item["type"] == "numeric"
    assert item["topic"] == template.topic and item["learning_point"] == template.learning_point
    assert item["relies_on"] == [_product(template).result]
    assert RESULTS[item["relies_on"][0]]["verification"]["status"] == "verified"
    assert set(item["answer"]) == {"value", "unit"}
    written = PLAIN if _product(template).slug in DECIMALS else WHOLE
    assert re.fullmatch(written, item["answer"]["value"])
    assert item["verification"]["status"] == "draft"
    assert "facts" not in item
    assert item["exact"]["quantity"] in QUANTITY_KINDS


@ALL
def test_every_instance_passes_the_independent_cross_check(template):
    items = generate(template, COURSE.count, NOW)
    assert len(items) == COURSE.count
    assert len({item["prompt"] for item in items}) == COURSE.count
    for item in items:
        params = draw_params(template, item["template"]["seed"])
        assert cross_check(template, params, item) == []


@ALL
def test_every_question_says_which_unit_to_answer_in(template):
    item = make_item(template, 1, NOW)
    assert item["answer"]["unit"] in item["prompt"].split("Give your answer in ")[1]


@ALL
def test_finding_the_product_is_a_substitution_and_the_rest_are_rearrangements(template):
    product = _product(template)
    item = make_item(template, 1, NOW)
    names = [q.name for q in (product.y, product.a, product.b, product.c)]
    equation = f"{names[0]} = {names[1]} × {names[2]} × {names[3]}"
    substitutes = template.id.endswith("find-" + names[0].replace(" ", "-"))
    assert ("substitute" in template.tags) == substitutes
    assert ("rearrange" in template.tags) == (not substitutes)
    # A decimal relation is one step harder.
    assert template.difficulty == (1 if substitutes else 2) + (product.slug in DECIMALS)
    assert item["explanation"].startswith(equation.capitalize())
    assert (", so " in item["explanation"]) == (not substitutes)
    assert ("÷ (" in item["explanation"]) == (not substitutes)
    assert item["hint"].startswith(f"Use the equation {equation}")


@ALL
def test_a_hint_never_gives_the_answer_away(template):
    for seed in range(1, COURSE.count + 1):
        item = make_item(template, seed, NOW)
        assert not re.search(rf"(?<!\d){item['answer']['value']}(?!\d)", item["hint"])


def test_the_four_ways_of_asking_one_relation_share_a_look_alike_family():
    families = {}
    for template in TEMPLATES:
        families.setdefault(template.look_alike, []).append(template.id)
        assert make_item(template, 1, NOW)["look_alike"] == template.look_alike
    assert sorted(families) == ["conductor-four-ways", "gpe-four-ways", "heat-capacity-four-ways",
                                "liquid-pressure-four-ways"]
    assert all(len(ids) == 4 for ids in families.values())


GPE = pytest.mark.parametrize("template", [t for t in TEMPLATES if "-gpe-find-" in t.id],
                              ids=lambda t: t.id)
HEAT = pytest.mark.parametrize("template", [t for t in TEMPLATES if "-heat-capacity-" in t.id],
                               ids=lambda t: t.id)


@HEAT
def test_a_heat_capacity_question_names_no_material_and_uses_the_school_units(template):
    """A named material's specific heat capacity is a fact that would need its own source."""
    asks_for_c = template.id.endswith("find-specific-heat-capacity")
    for seed in range(1, COURSE.count + 1):
        item = make_item(template, seed, NOW)
        question = item["prompt"].split("Give your answer")[0]
        assert ("J/kg °C" in question) == (not asks_for_c)
        assert "block" in question and "temperature" in item["prompt"]
        for name in ("water", "copper", "iron", "aluminium", "oil", "steel", "lead", "glass"):
            assert name not in item["prompt"].lower()
    unit = {"change-in-thermal-energy": ("J", "energy"), "mass": ("kg", "mass"),
            "specific-heat-capacity": ("J/kg °C", "specific_heat_capacity"),
            "change-in-temperature": ("°C", "temperature")}[template.id.split("-find-")[1]]
    item = make_item(template, 1, NOW)
    assert (item["answer"]["unit"], item["exact"]["quantity"]) == unit


WIRE = pytest.mark.parametrize("template", [t for t in TEMPLATES if "-conductor-find-" in t.id],
                               ids=lambda t: t.id)


@WIRE
def test_a_conductor_question_says_the_wire_is_at_right_angles_to_the_field(template):
    """The DfE equation holds only for a conductor at right angles to the field."""
    unit = {"force": ("N", "force"), "magnetic-flux-density": ("T", "magnetic_flux_density"),
            "current": ("A", "current"), "length": ("m", "length")}[template.id.split("-find-")[1]]
    for seed in range(1, COURSE.count + 1):
        item = make_item(template, seed, NOW)
        assert "at right angles to a magnetic field" in item["prompt"]
        # Sizes a school experiment could have: under a tesla, under a metre, a few amperes.
        params = draw_params(template, seed)
        assert 1 <= params["a"] <= 9 and 1 <= params["c"] <= 9 and 2 <= params["b"] <= 10
        assert PRODUCTS[2].a.places == 1 and PRODUCTS[2].c.places == 1 and not PRODUCTS[2].b.places
        assert (item["answer"]["unit"], item["exact"]["quantity"]) == unit


LIQUID = pytest.mark.parametrize(
    "template", [t for t in TEMPLATES if "-liquid-pressure-find-" in t.id], ids=lambda t: t.id)


@LIQUID
def test_a_liquid_pressure_question_names_no_liquid_and_no_real_planet(template):
    """A named liquid's density and a named planet's field strength are facts that would each
    need their own source, so both are given as numbers."""
    wanted = template.id.split("-find-")[1]
    unit = {"pressure": ("Pa", "pressure"), "height": ("m", "length"),
            "density": ("kg/m³", "density"),
            "gravitational-field-strength": ("N/kg", "gravitational_field_strength")}[wanted]
    for seed in range(1, COURSE.count + 1):
        item = make_item(template, seed, NOW)
        question = item["prompt"].split("Give your answer")[0]
        assert "On a planet, " in question and "column of liquid" in question
        assert ("kg/m³" in question) == (wanted != "density")
        assert ("N/kg" in question) == (wanted != "gravitational-field-strength")
        for name in ("water", "oil", "mercury", "sea", "Earth", "Moon", "Mars", "Venus"):
            assert name not in item["prompt"]
        assert (item["answer"]["unit"], item["exact"]["quantity"]) == unit


# Standing row: what bounds the work? The second check multiplies by repeated addition.
@ALL
def test_the_repeated_addition_of_the_second_check_is_bounded(template):
    high = sorted(p.high for p in template.params)
    assert high[1] * high[2] <= 30000, "steps of the longest repeated addition"


@GPE
def test_the_field_strength_is_given_in_the_question_and_no_real_planet_is_named(template):
    for seed in range(1, COURSE.count + 1):
        prompt = make_item(template, seed, NOW)["prompt"]
        assert "planet" in prompt
        asks_for_g = template.id.endswith("find-gravitational-field-strength")
        assert ("N/kg." in prompt.split("Give your answer")[0]) == (not asks_for_g)
        for name in ("Earth", "Moon", "Mars", "Venus", "Jupiter", "Mercury", "Saturn"):
            assert name not in prompt


@ALL
def test_a_wrong_answer_is_caught(template):
    def wrong(q):
        whole, dot, rest = q["answer"]["value"].partition(".")
        return {**q, "answer": {**q["answer"], "value": str(int(whole) + 1) + dot + rest}}
    with pytest.raises(GenerationError):
        make_item(_broken(template, wrong), 1, NOW)


@ALL
def test_a_wrong_unit_is_caught(template):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "unit": "cm"}}
    with pytest.raises(GenerationError, match="unit"):
        make_item(_broken(template, wrong), 1, NOW)


@ALL
@pytest.mark.parametrize("which", [0, 1, 2])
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
@pytest.mark.parametrize("bad", ["1/0", "oo", "nan", "zoo", "", "12 N", "-3", "012", "2.555"])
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
    assert [p.name for p in template.params] == ["a", "b", "c"]
    size = 1
    for param in template.params:
        size *= len(param.values())
    assert COURSE.count * 4 <= size <= 5000, f"{template.id}: {size} possible questions"


@ALL
def test_every_possible_draw_gives_whole_numbers_within_school_sizes(template):
    a, b, c = template.params
    for x in a.values():
        for y in b.values():
            for z in c.values():
                q = template.write({"a": x, "b": y, "c": z})
                shown = re.findall(r"\d+(?:\.\d+)?", q["prompt"].split("Give your")[0])
                shown.append(q["answer"]["value"])
                assert len(shown) == 4, q["prompt"]
                slug = _product(template).slug
                if slug in DECIMALS:
                    assert all(re.fullmatch(PLAIN, n) for n in shown), q["prompt"]
                    assert all(Fraction(1, 100) <= Fraction(n) <= LARGEST[slug] for n in shown)
                else:
                    assert all(re.fullmatch(WHOLE, n) for n in shown), q["prompt"]
                    assert all(2 <= int(n) <= LARGEST[slug] for n in shown), q["prompt"]


def test_the_engine_expression_is_whole_numbers_or_fractions_never_decimals():
    for template in TEMPLATES:
        expression = make_item(template, 1, NOW)["verify"]["expression"]
        if _product(template).slug in DECIMALS:
            assert re.fullmatch(r"[\d()/ *]+", expression), expression
        else:
            assert re.fullmatch(r"\d+ \* \d+ \* \d+|\d+ / \(\d+ \* \d+\)", expression), expression


def test_the_template_code_uses_no_floats():
    source = (REPO / "services/maths/app/templates/gcse_physics_products.py").read_text()
    assert "float" not in source and "round(" not in source
    assert not re.search(r"(?<![\w.])\d+\.\d+(?![\w.])", source), "no decimal literals in the code"


def test_committed_physics_items_match_a_fresh_generation():
    assert build.check(REPO / COURSE.out_dir, course=COURSE) == []
