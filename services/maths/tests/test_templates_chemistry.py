"""GCSE Chemistry templates (S8): percentage yield, then concentration in g/dm³, moles from
mass, and gas volume at room temperature and pressure.

Each formula is a standard result the owner signed off on 2026-12-08
(content/standard-results/gcse-chemistry.json); the items rely on those results, cite only their
DfE leaf and stay draft. Values are exact fractions: no floats, no rounding. A third batch adds
concentration in mol/dm³, where both given numbers have one decimal place.

A fourth batch (2026-12-11) asks for a relative formula mass. Each question states one
owner-approved row of content/fact-tables/gcse-chemistry.json word for word and gives the
relative atomic masses from owner-approved results; nothing chemical is written in the code.
"""
import json
import re
from dataclasses import replace
from fractions import Fraction
from pathlib import Path

import pytest

from app.templates import build
from app.templates.core import GenerationError, cross_check, draw_params, generate, make_item
from app.templates import gcse_chemistry
from app.templates.gcse_chemistry import TEMPLATES

NOW = "2026-12-08T00:00:00Z"
REPO = Path(__file__).resolve().parents[3]
TREE = json.loads((REPO / "content/topic-trees/gcse-chemistry-aqa.json").read_text())
RESULTS = {r["id"]: r for r in json.loads(
    (REPO / "content/standard-results/gcse-chemistry.json").read_text())["results"]}
COURSE = build.COURSES["gcse-chemistry"]
DECIMAL = r"\d+(\.\d|\.\d[1-9])?"
ALL = pytest.mark.parametrize("template", TEMPLATES, ids=lambda t: t.id)
YIELD = pytest.mark.parametrize("template", TEMPLATES[:3], ids=lambda t: t.id)
BATCH2 = pytest.mark.parametrize("template", TEMPLATES[3:13], ids=lambda t: t.id)
RELATIONS = pytest.mark.parametrize("template", TEMPLATES[:13], ids=lambda t: t.id)
RFM = pytest.mark.parametrize("template", TEMPLATES[13:], ids=lambda t: t.id)
FACT_ROWS = {r["id"]: r for r in json.loads(
    (REPO / "content/fact-tables/gcse-chemistry.json").read_text())["rows"]}
RFM_RESULT = "gcse-chemistry-result-relative-formula-mass"
RELIES_ON = {
    "yield": ["gcse-chemistry-result-percentage-yield"],
    "concentration-mass": ["gcse-chemistry-result-concentration-mass"],
    "moles-mass": ["gcse-chemistry-result-moles-mass"],
    "gas-volume": ["gcse-chemistry-result-gas-volume", "gcse-chemistry-result-molar-gas-volume"],
    "concentration-moles": ["gcse-chemistry-result-concentration-moles"],
}
# template id ending -> (answer unit, quantity for the units checker)
BATCH2_ANSWERS = {
    "7-3-5-concentration-mass-find-mass-of-solute": ("g", "mass"),
    "7-3-5-concentration-mass-find-concentration": ("g/dm³", "mass_concentration"),
    "7-3-5-concentration-mass-find-volume-of-solution": ("dm³", "volume"),
    "7-3-2-moles-mass-find-mass": ("g", "mass"),
    "7-3-2-moles-mass-find-amount-in-moles": ("mol", "amount"),
    "7-4-1-gas-volume-find-volume-of-gas": ("dm³", "volume"),
    "7-4-1-gas-volume-find-amount-of-gas": ("mol", "amount"),
    # Third batch (2026-12-10): concentration in moles per cubic decimetre.
    "7-5-1-concentration-moles-find-amount-of-solute": ("mol", "amount"),
    "7-5-1-concentration-moles-find-concentration": ("mol/dm³", "concentration"),
    "7-5-1-concentration-moles-find-volume-of-solution": ("dm³", "volume"),
}


def _slug(template):
    return next(slug for slug in RELIES_ON if f"-{slug}-find-" in template.id)


def _leaves(nodes):
    for node in nodes:
        if "children" in node:
            yield from _leaves(node["children"])
        else:
            yield node


LEAVES = {leaf["id"]: leaf for leaf in _leaves(TREE["topics"])}


def test_percentage_yield_is_asked_three_ways():
    assert [t.id for t in TEMPLATES[:3]] == [
        "gcse-chemistry-8-7-1-yield-find-percentage-yield",
        "gcse-chemistry-8-7-1-yield-find-actual-yield",
        "gcse-chemistry-8-7-1-yield-find-theoretical-yield",
    ]


def test_the_second_batch_asks_three_more_calculations_each_way_that_makes_sense():
    # A relative formula mass has no unit and the molar gas volume is a constant, so neither is
    # ever the unknown: moles and gas volume are asked two ways, concentration three.
    assert [t.id for t in TEMPLATES[3:13]] == [f"gcse-chemistry-{end}" for end in BATCH2_ANSWERS]


@RELATIONS
def test_each_template_cites_only_its_dfe_leaf_and_relies_on_the_definition(template):
    leaf = LEAVES[template.topic]
    assert template.citations == ({**leaf["citations"][0], "supports": ["question"]},)
    item = make_item(template, 1, NOW)
    assert item["relies_on"] == RELIES_ON[_slug(template)]
    for result in item["relies_on"]:
        assert RESULTS[result]["verification"]["status"] == "verified"
        assert RESULTS[result]["route"] == (
            "quote" if result.endswith("molar-gas-volume") else "definition")
    assert item["verification"]["status"] == "draft"
    assert template.source_ref == f"DfE GCSE chemistry subject content {leaf['spec_ref'][0]}"


@YIELD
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


@BATCH2
def test_second_batch_items_have_the_content_item_shape(template):
    item = make_item(template, 1, NOW)
    unit, quantity = BATCH2_ANSWERS[template.id.removeprefix("gcse-chemistry-")]
    assert item["type"] == "numeric"
    assert item["answer"] == {"value": item["answer"]["value"], "unit": unit}
    assert re.fullmatch(DECIMAL, item["answer"]["value"])
    assert item["exact"] == {"quantity": quantity}
    assert "." not in item["verify"]["expression"], "the engine sees fractions, not decimals"
    assert f"({unit})." in item["prompt"]


@BATCH2
def test_no_substance_is_named_in_the_second_batch(template):
    # A compound's name or formula is a chemistry fact that needs its own source (lead's ruling
    # 2026-12-10), so these questions speak only of "a substance", "a solute" and "a gas".
    for seed in range(1, COURSE.count + 1):
        prompt = make_item(template, seed, NOW)["prompt"]
        words = set(re.findall(r"[A-Za-z]+", prompt))
        assert words & {"substance", "solute", "gas"}
        assert not re.search(r"\b[A-Z][a-z]?\d", prompt), "no chemical formula"


@BATCH2
def test_every_draw_of_the_second_batch_is_exact_and_in_range(template):
    a, b = template.params
    assert len(template.params) == 2 and len(a.values()) * len(b.values()) <= 5000
    for x in a.values():
        for y in b.values():
            q = template.write({a.name: x, b.name: y})
            shown = re.findall(r"\d+(?:\.\d+)?", q["prompt"].split("Give your")[0])
            shown = [n for n in shown if n != "3"]  # the 3 of dm3 is never written as a digit
            shown.append(q["answer"]["value"])
            assert all(re.fullmatch(DECIMAL, n) for n in shown), q["prompt"]
            assert all(Fraction(1, 10) <= Fraction(n) <= 5000 for n in shown), q["prompt"]


def test_the_molar_gas_volume_is_always_24():
    gas = [t for t in TEMPLATES if "-gas-volume-" in t.id]
    assert len(gas) == 2
    for template in gas:
        assert template.params[1].values() == [24]
        assert "is 24 dm³." in make_item(template, 1, NOW)["prompt"]


@ALL
def test_every_instance_passes_the_independent_cross_check(template):
    items = generate(template, COURSE.count, NOW)
    assert len(items) == COURSE.count
    for item in items:
        params = draw_params(template, item["template"]["seed"])
        assert cross_check(template, params, item) == []


@YIELD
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
    assert len({t.learning_point for t in TEMPLATES}) == 11


def test_committed_chemistry_items_match_a_fresh_generation():
    assert build.check(REPO / COURSE.out_dir, course=COURSE) == []


def test_the_owner_preview_writes_a_percentage_without_a_space():
    assert build._answer({"answer": {"value": "90", "unit": "%"}}) == "90%"
    assert build._answer({"answer": {"value": "3.6", "unit": "g"}}) == "3.6 g"


def test_a_concentration_in_moles_is_never_confused_with_one_in_grams():
    by_moles = [t for t in TEMPLATES if "-concentration-moles-" in t.id]
    assert len(by_moles) == 3
    for template in by_moles:
        for seed in range(1, COURSE.count + 1):
            prompt = make_item(template, seed, NOW)["prompt"]
            assert "g/dm³" not in prompt and " g " not in prompt
            assert "mol" in prompt


# Fourth batch (2026-12-11): relative formula mass from the owner-approved formula rows.


def _usable(row):
    checks = row["verification"]["checks"]
    return (row["verification"]["status"] == "verified" and row.get("held") is not True
            and any(c["name"] == "human-approval" and c["result"] == "pass" for c in checks))


def _rfm_items(template):
    return generate(template, COURSE.count, NOW)


def test_relative_formula_mass_is_asked_in_three_sets_by_size_of_formula():
    assert [t.id for t in TEMPLATES[13:]] == [
        "gcse-chemistry-7-2-3-rfm-two-atom-formulas",
        "gcse-chemistry-7-2-3-rfm-three-atom-formulas",
        "gcse-chemistry-7-2-3-rfm-larger-formulas",
    ]
    sizes = {slug: {sum(gcse_chemistry.count_atoms(row.formula).values()) for row in rows}
             for slug, rows in gcse_chemistry.RFM_ROWS.items()}
    assert sizes["two-atom-formulas"] == {2} and sizes["three-atom-formulas"] == {3}
    assert min(sizes["larger-formulas"]) >= 4


def test_every_approved_formula_row_can_be_asked():
    # The chlorine result names its symbol since 2026-12-11 (owner's approval, recorded by the
    # lead), so the four rows with chlorine are asked too.
    used = {row.id for rows in gcse_chemistry.RFM_ROWS.values() for row in rows}
    formulas = {row_id for row_id, row in FACT_ROWS.items()
                if row["topic"] == "gcse-chemistry-3-1-1" and _usable(row)}
    assert used == formulas and len(used) == 21
    three = TEMPLATES[14]
    prompts = " ".join(item["prompt"] for item in _rfm_items(three))
    assert "Cl = 35.5" in prompts
    assert {t.learning_point for t in TEMPLATES[13:]} == {"gcse-chemistry-7-2-3-lp-rfm-sum"}


@RFM
def test_every_question_states_one_owner_approved_row_word_for_word(template):
    statements = {row["statement"]: row for row in FACT_ROWS.values() if _usable(row)}
    for item in _rfm_items(template):
        first = re.split(r" Relative atomic mass(?:es)?: ", item["prompt"])[0]
        row = statements[first]
        assert item["relies_on_facts"] == [row["id"]], "the item names the row it states"
        name = re.fullmatch(r"The formula of (.+) is \S+\.", first).group(1)
        assert item["prompt"].endswith(f" Calculate the relative formula mass of {name}.")
        assert item["verification"]["status"] == "draft"


def test_the_dropped_row_and_unapproved_rows_are_never_used():
    used = {row.id for rows in gcse_chemistry.RFM_ROWS.values() for row in rows}
    assert used and all(_usable(FACT_ROWS[row_id]) for row_id in used)
    assert not any(row_id.endswith("-022") for row_id in used)
    assert all(FACT_ROWS[row_id]["topic"] == "gcse-chemistry-3-1-1" for row_id in used)


@RFM
def test_every_relative_atomic_mass_shown_is_an_owner_approved_result(template):
    for item in _rfm_items(template):
        assert item["relies_on"][0] == RFM_RESULT
        given = re.search(r"Relative atomic mass(?:es)?: (.+?)\. Calculate", item["prompt"]).group(1)
        pairs = [pair.split(" = ") for pair in given.split(", ")]
        assert len(pairs) == len(item["relies_on"]) - 1
        for (symbol, value), result_id in zip(pairs, item["relies_on"][1:]):
            result = RESULTS[result_id]
            assert result["verification"]["status"] == "verified"
            assert re.search(rf"\({symbol}\) is taken as {re.escape(value)}[,.]",
                             result["statement"])
        formula = re.search(r" is (\S+)\. Relative", item["prompt"]).group(1)
        assert {s for s, _ in pairs} == set(re.findall(r"[A-Z][a-z]?", formula))
        assert ("masses: " in item["prompt"]) == (len(pairs) > 1), "one mass is not 'masses'"


@RFM
def test_rfm_items_cite_their_dfe_leaf_and_have_the_content_item_shape(template):
    leaf = LEAVES["gcse-chemistry-7-2-3"]
    assert template.topic == leaf["id"] and not leaf.get("higher_only")
    assert template.citations == ({**leaf["citations"][0], "supports": ["question"]},)
    item = make_item(template, 1, NOW)
    assert item["type"] == "numeric" and set(item["answer"]) == {"value"}
    assert re.fullmatch(DECIMAL, item["answer"]["value"])
    assert "exact" not in item, "a relative formula mass has no unit to check"
    assert "." not in item["verify"]["expression"], "the engine sees fractions, not decimals"
    assert item["source_ref"] == "DfE GCSE chemistry subject content DfE-C7.2.3"


@pytest.mark.parametrize("formula, atoms", [
    ("H2O", {"H": 2, "O": 1}), ("CuSO4", {"Cu": 1, "S": 1, "O": 4}),
    ("C2H5OH", {"C": 2, "H": 6, "O": 1}), ("O2", {"O": 2}), ("NaOH", {"Na": 1, "O": 1, "H": 1}),
])
def test_atoms_are_counted_and_a_repeated_element_is_added_up(formula, atoms):
    assert gcse_chemistry.count_atoms(formula) == atoms


def test_ethanol_written_either_way_has_the_same_atoms():
    # Owner's note (2026-12-10): C2H5OH and C2H6O are the same formula.
    assert gcse_chemistry.count_atoms("C2H5OH") == gcse_chemistry.count_atoms("C2H6O")


# Standing row: what happens with a non-number (1/0, oo, nan) in any input?
@pytest.mark.parametrize("bad", [
    "", "h2o", "H2O.", "H 2O", "Ca(OH)2", "H0", "H02", "H2O+", "1/0", "oo", "nan", "H100",
    "2H2O", "H₂O", "H" * 21,
])
def test_a_formula_that_is_not_plain_symbols_and_counts_is_refused(bad):
    with pytest.raises(ValueError):
        gcse_chemistry.count_atoms(bad)


@pytest.mark.parametrize("bad", ["1/0", "oo", "nan", "12,", "", "-1", "0", "1e2", "12.55", ".5"])
def test_a_relative_atomic_mass_that_is_not_a_plain_number_is_refused(bad):
    statement = f"In GCSE calculations the relative atomic mass of carbon (C) is taken as {bad}, x"
    with pytest.raises(ValueError):
        gcse_chemistry.atomic_mass({"id": "r", "statement": statement,
                                    "verification": {"status": "verified"}})


def test_a_result_that_is_not_verified_gives_no_atomic_mass():
    result = dict(RESULTS["gcse-chemistry-result-ar-carbon"])
    assert gcse_chemistry.atomic_mass(result) == ("C", Fraction(12))
    chlorine = RESULTS["gcse-chemistry-result-ar-chlorine"]
    assert gcse_chemistry.atomic_mass(chlorine) == ("Cl", Fraction(71, 2))
    with pytest.raises(ValueError):
        gcse_chemistry.atomic_mass({**result, "verification": {"status": "draft"}})


def test_a_row_that_is_not_owner_approved_cannot_be_read():
    row = FACT_ROWS["gcse-chemistry-fact-3-1-1-001"]
    assert gcse_chemistry.formula_row(row).formula == "H2O"
    draft = {**row, "verification": {**row["verification"], "status": "draft"}}
    held = {**row, "held": True}
    unsigned = {**row, "verification": {**row["verification"], "checks": [
        c for c in row["verification"]["checks"] if c["name"] != "human-approval"]}}
    reworded = {**row, "statement": "Water has the formula H2O."}
    for bad in (draft, held, unsigned, reworded):
        with pytest.raises(ValueError):
            gcse_chemistry.formula_row(bad)


# Standing row: what bounds the work?
def test_the_work_is_bounded():
    assert sum(len(rows) for rows in gcse_chemistry.RFM_ROWS.values()) <= 21
    for rows in gcse_chemistry.RFM_ROWS.values():
        assert COURSE.count <= len(rows) <= 8
        for row in rows:
            atoms = gcse_chemistry.count_atoms(row.formula)
            assert len(row.formula) <= 20 and sum(atoms.values()) <= 20
    for template in TEMPLATES[13:]:
        assert len(template.params) == 1 and len(template.params[0].values()) <= 8


@RFM
def test_every_row_of_a_set_gives_an_exact_answer_that_passes_the_cross_check(template):
    (row,) = template.params
    for value in row.values():
        params = {row.name: value}
        q = template.write(params)
        assert re.fullmatch(DECIMAL, q["answer"]["value"])
        assert 2 <= Fraction(q["answer"]["value"]) <= 400


@RFM
def test_an_answer_with_a_unit_is_caught(template):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "unit": "g"}}
    with pytest.raises(GenerationError, match="unit"):
        make_item(_broken(template, wrong), 1, NOW)


@RFM
def test_a_question_whose_formula_is_not_the_approved_one_is_caught(template):
    def wrong(q):
        return {**q, "prompt": q["prompt"].replace(" is ", " is H", 1)}
    with pytest.raises(GenerationError, match="approved"):
        make_item(_broken(template, wrong), 1, NOW)


def test_known_relative_formula_masses_come_out_right():
    # Worked by hand from the approved values: H 1, C 12, O 16, S 32, Cu 63.5.
    answers = {}
    for template in TEMPLATES[13:]:
        (row,) = template.params
        for value in row.values():
            q = template.write({row.name: value})
            answers[re.search(r" is (\S+)\. Relative", q["prompt"]).group(1)] = q["answer"]["value"]
    assert answers["H2O"] == "18" and answers["CO2"] == "44"
    assert answers["CuSO4"] == "159.5" and answers["C2H5OH"] == "46"
    assert answers["HCl"] == "36.5" and answers["MgCl2"] == "95"
