"""Finding the mass of solute is for both tiers (owner, 2026-12-30); the other ways of asking
about concentration in g/dm³ stay Higher."""

import json
from pathlib import Path

import pytest

from app.templates import build
from app.templates.core import generate

REPO = Path(__file__).resolve().parents[3]
COURSE = build.COURSES["gcse-chemistry"]
NOW = "2026-12-30T00:00:00Z"
TREE = json.loads((REPO / "content/topic-trees/gcse-chemistry-aqa.json").read_text())
SHARED = "gcse-chemistry-7-7-3"
HIGHER = "gcse-chemistry-7-3-5"


def _leaves(nodes):
    for node in nodes:
        yield from _leaves(node["children"]) if "children" in node else [node]


LEAVES = {n["id"]: n for n in _leaves(TREE["topics"])}
BY_MASS = [t for t in COURSE.templates if "-concentration-mass-" in t.id]
FIND_MASS = [t for t in BY_MASS if t.id.endswith("-find-mass-of-solute")]
NUMBERS = {
    f"{SHARED}-concentration-mass-find-mass-of-solute": [
        ("30 g/dm³", "1.1 dm³", "33"), ("74 g/dm³", "2.2 dm³", "162.8"),
        ("8 g/dm³", "2.5 dm³", "20"), ("71 g/dm³", "0.7 dm³", "49.7"),
        ("67 g/dm³", "0.1 dm³", "6.7")],
    f"{SHARED}-concentration-mass-cm3-find-mass-of-solute": [
        ("56 g/dm³", "150 cm³", "8.4"), ("76 g/dm³", "150 cm³", "11.4"),
        ("8 g/dm³", "300 cm³", "2.4"), ("70 g/dm³", "450 cm³", "31.5"),
        ("8 g/dm³", "400 cm³", "3.2")],
}


def test_only_finding_the_mass_of_solute_is_on_a_topic_both_tiers_share():
    assert len(BY_MASS) == 6 and len(FIND_MASS) == 2
    assert {t.topic for t in FIND_MASS} == {SHARED}
    assert {t.topic for t in BY_MASS if t not in FIND_MASS} == {HIGHER}
    assert not {"higher_only", "separate_only"} & set(LEAVES[SHARED])
    assert LEAVES[HIGHER]["higher_only"] is True


@pytest.mark.parametrize("template", FIND_MASS, ids=lambda t: t.id)
def test_the_moved_questions_keep_their_numbers_words_and_answers(template):
    """A template's numbers come from its name, so the moved ones draw under their old name."""
    assert template.drawn_as == template.id.replace(SHARED, HIGHER)
    items = generate(template, COURSE.count, NOW)
    assert [(i["prompt"], i["answer"]) for i in items] == [
        (f"A solution has a concentration of {strength}. Calculate the mass of solute in "
         f"{volume} of the solution. Give your answer in grams (g).",
         {"value": mass, "unit": "g"})
        for strength, volume, mass in NUMBERS[template.id]]
    for item in items:
        assert item["id"].startswith(f"{SHARED}-t-")
        assert item["learning_point"].startswith(f"{SHARED}-lp-")
        assert item["citations"] == [{**LEAVES[SHARED]["citations"][0], "supports": ["question"]}]
        assert item["source_ref"].endswith("DfE-C7.7.3")


def test_the_owners_approval_stays_on_the_five_questions_it_was_given_for():
    folder = REPO / COURSE.out_dir
    for template in FIND_MASS:
        for item in json.loads((folder / f"{template.id}.json").read_text()):
            approved = any(c["name"] == "human-approval" for c in item["verification"]["checks"])
            assert approved == ("-cm3-" in template.id), item["id"]
