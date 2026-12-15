"""GCSE Physics squared-term templates (S8): the DfE equations of the form y = 0.5 x a x b².

Each relation gives three templates: find y (substitute), find a (rearrange) and find b
(rearrange, then take a square root). b is drawn first and y is built from it, so the root is
always exact: nothing is rounded and no answer carries a tolerance.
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
from app.templates.gcse_physics import _show
from app.templates.gcse_physics_products import TEMPLATES as THREE_FACTOR
from app.templates.gcse_physics_squares import SQUARES, TEMPLATES, Square, _template

NOW = "2026-12-15T00:00:00Z"
REPO = Path(__file__).resolve().parents[3]
TREE = json.loads((REPO / "content/topic-trees/gcse-physics-aqa.json").read_text())
RESULTS = {r["id"]: r for r in json.loads(
    (REPO / "content/standard-results/gcse-physics.json").read_text())["results"]}
COURSE = build.COURSES["gcse-physics"]
# A plain exact decimal: a leading digit, no leading zeros, at most two places, no trailing zero.
PLAIN = r"(?:0|[1-9]\d*)(?:\.\d|\.\d[1-9])?"


def _leaves(nodes):
    for node in nodes:
        yield from _leaves(node["children"]) if "children" in node else [node]


LEAVES = {leaf["id"]: leaf for leaf in _leaves(TREE["topics"])}
ALL = pytest.mark.parametrize("template", TEMPLATES, ids=lambda t: t.id)
KE = SQUARES[0]


def _square(template):
    return next(s for s in SQUARES if template.id.startswith(f"{s.topic}-{s.slug}-find-"))


def _unknown(template):
    rel = _square(template)
    wanted = template.id.split("-find-")[1]
    return next(k for k in "yab" if getattr(rel, k).name.replace(" ", "-") == wanted)


def _broken(template, change):
    def write(params):
        return change(template.write(params))
    return replace(template, write=write)


def _numbers(q):
    shown = re.findall(r"\d+(?:\.\d+)?", q["prompt"].split("Give your")[0])
    return shown + [q["answer"]["value"]]


def test_the_squared_term_relations_built_so_far():
    assert [s.slug for s in SQUARES] == ["kinetic-energy", "elastic-energy"]


def test_each_relation_gives_three_templates_with_their_own_ids():
    assert [t.id for t in TEMPLATES] == [
        "gcse-physics-1-1-1-kinetic-energy-find-kinetic-energy",
        "gcse-physics-1-1-1-kinetic-energy-find-mass",
        "gcse-physics-1-1-1-kinetic-energy-find-speed",
        "gcse-physics-1-1-1-elastic-energy-find-energy-transferred-in-stretching",
        "gcse-physics-1-1-1-elastic-energy-find-spring-constant",
        "gcse-physics-1-1-1-elastic-energy-find-extension",
    ]
    assert not {t.id for t in TEMPLATES} & {t.id for t in list(TWO_FACTOR) + list(THREE_FACTOR)}


def test_the_physics_course_builds_all_three_template_lists():
    # The uniform-acceleration templates follow (their own test file checks the whole list).
    three = list(TWO_FACTOR) + list(THREE_FACTOR) + list(TEMPLATES)
    assert list(COURSE.templates)[:len(three)] == three


@ALL
def test_each_template_sits_on_a_physics_leaf_and_quotes_only_the_dfe_content(template):
    leaf = LEAVES[template.topic]
    topic, equation = template.citations
    assert topic == {**leaf["citations"][0], "supports": ["question"]}
    [result_id] = template.write(draw_params(template, 1))["relies_on"]
    assert result_id == _square(template).result
    assert equation == RESULTS[result_id]["citations"][0]
    assert all("aqa" not in c["url"] for c in template.citations)
    assert template.source_ref == f"DfE GCSE physics subject content {leaf['spec_ref'][0]}"
    assert not leaf.get("higher_only") and not leaf.get("separate_only")
    assert not leaf.get("learning_points"), "the leaf declares none, so the relation names its own"


@ALL
def test_items_are_drafts_that_rely_on_a_signed_off_result(template):
    item = make_item(template, 1, NOW)
    assert item["type"] == "numeric"
    assert item["topic"] == template.topic and item["learning_point"] == template.learning_point
    assert item["relies_on"] == [_square(template).result]
    assert RESULTS[item["relies_on"][0]]["verification"]["status"] == "verified"
    assert set(item["answer"]) == {"value", "unit"}, "no decimal_places, no tolerance"
    assert re.fullmatch(PLAIN, item["answer"]["value"])
    assert item["verification"]["status"] == "draft"
    assert item["exact"]["quantity"] in {"energy", "mass", "speed", "spring_constant", "length"}
    assert item["look_alike"] == template.look_alike == f"{_square(template).slug}-three-ways"


@ALL
def test_every_instance_passes_the_engine_and_the_independent_second_check(template):
    items = generate(template, COURSE.count, NOW)
    assert len(items) == COURSE.count
    assert len({item["prompt"] for item in items}) == COURSE.count
    for item in items:
        params = draw_params(template, item["template"]["seed"])
        assert cross_check(template, params, item) == []


@ALL
def test_every_possible_draw_is_exact_never_rounded_and_of_school_size(template):
    rel = _square(template)
    a, b = template.params
    for x in a.values():
        for z in b.values():
            q = template.write({"a": x, "b": z})
            shown = _numbers(q)
            assert len(shown) == 3, q["prompt"]
            assert all(re.fullmatch(PLAIN, n) for n in shown), q["prompt"]
            assert all(Fraction(1, 100) <= Fraction(n) <= 5000 for n in shown), q["prompt"]
            factor_a = Fraction(x, 10 ** rel.a.places)
            factor_b = Fraction(z, 10 ** rel.b.places)
            energy = Fraction(1, 2) * factor_a * factor_b * factor_b
            wanted = {"y": energy, "a": factor_a, "b": factor_b}
            unknown = _unknown(template)
            assert Fraction(q["answer"]["value"]) == wanted[unknown], q["prompt"]
            given = sorted(Fraction(n) for n in shown[:2])
            assert given == sorted(v for k, v in wanted.items() if k != unknown), q["prompt"]


@ALL
def test_every_question_says_which_unit_to_answer_in(template):
    item = make_item(template, 1, NOW)
    assert item["answer"]["unit"] in item["prompt"].split("Give your answer in ")[1]
    assert "decimal place" not in item["prompt"] and "significant" not in item["prompt"]


@ALL
def test_the_equation_is_written_the_way_the_signed_off_result_states_it(template):
    rel = _square(template)
    item = make_item(template, 1, NOW)
    equation = f"{rel.y.name} = 0.5 × {rel.a.name} × {rel.b.name}²"
    assert item["explanation"].startswith(equation.capitalize())
    assert item["hint"].startswith(f"Use the equation {equation}")
    assert "0.5 multiplied by" in RESULTS[rel.result]["statement"]
    assert "squared" in RESULTS[rel.result]["statement"]


def test_finding_the_squared_quantity_takes_a_square_root_and_is_the_hardest():
    energy, mass, speed = TEMPLATES[:3]
    assert (energy.difficulty, mass.difficulty, speed.difficulty) == (2, 3, 4)
    assert "substitute" in energy.tags and "rearrange" in mass.tags and "rearrange" in speed.tags
    for seed in range(1, COURSE.count + 1):
        item = make_item(speed, seed, NOW)
        answer = item["answer"]["value"]
        square = int(answer) * int(answer)
        assert f"speed² = " in item["explanation"]
        assert item["explanation"].endswith(f"= {square}, so speed = √{square} = {answer} m/s.")
        assert item["verify"]["expression"].startswith("sqrt(")
        assert "square root" in item["hint"]
        assert not answer.startswith("-"), "only the positive root: a speed"
    assert "√" not in make_item(mass, 1, NOW)["explanation"]


@ALL
def test_a_decimal_relation_is_one_step_harder_and_a_whole_one_is_not(template):
    rel = _square(template)
    base = {"y": 2, "a": 3, "b": 4}[_unknown(template)]
    # Capped at 4 (lead, 2026-12-15): 5 is kept for questions with several separate steps.
    assert template.difficulty == min(4, base + (1 if rel.slug == "elastic-energy" else 0))
    assert template.difficulty <= 4
    assert rel.decimal == (rel.slug == "elastic-energy")


@ALL
def test_the_engine_expression_never_holds_a_decimal(template):
    for seed in range(1, COURSE.count + 1):
        expression = make_item(template, seed, NOW)["verify"]["expression"]
        assert "." not in expression and "(1/2)" in expression
        assert re.fullmatch(r"(?:sqrt)?[\d()/ *]+", expression), expression


@ALL
def test_a_hint_never_gives_the_answer_away(template):
    for seed in range(1, COURSE.count + 1):
        item = make_item(template, seed, NOW)
        assert not re.search(rf"(?<![\d.]){re.escape(item['answer']['value'])}(?![\d.])", item["hint"])


@ALL
def test_a_wrong_answer_is_caught(template):
    def wrong(q):
        whole, dot, rest = q["answer"]["value"].partition(".")
        return {**q, "answer": {**q["answer"], "value": str(int(whole) + 1) + dot + rest}}
    with pytest.raises(GenerationError):
        make_item(_broken(template, wrong), 1, NOW)


def test_the_square_itself_given_as_the_speed_is_caught():
    """Forgetting the square root is the classic slip."""
    speed = TEMPLATES[2]

    def unrooted(q):
        value = int(q["answer"]["value"])
        return {**q, "answer": {**q["answer"], "value": str(value * value)}}
    with pytest.raises(GenerationError, match="answer"):
        make_item(_broken(speed, unrooted), 1, NOW)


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
@pytest.mark.parametrize("bad", ["1/0", "oo", "nan", "zoo", "", "12 N", "-3", "012", "10.0",
                                 "2.555", "√100", "sqrt(100)", "1e2", ".5", "5."])
def test_an_answer_not_written_as_a_plain_exact_decimal_is_refused(template, bad):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "value": bad}}
    with pytest.raises(GenerationError):
        make_item(_broken(template, wrong), 1, NOW)


def test_a_square_with_no_whole_root_in_range_is_refused_not_rounded():
    """If the question's numbers gave a speed that is not one of the allowed values, the second
    check says so; it never rounds a root."""
    speed = TEMPLATES[2]

    def odd(q):
        number = list(re.finditer(r"\d+", q["prompt"]))[1]  # the energy
        text = str(int(number.group()) + 1)
        return {**q, "prompt": q["prompt"][:number.start()] + text + q["prompt"][number.end():]}
    with pytest.raises(GenerationError):
        make_item(_broken(speed, odd), 1, NOW)


@ALL
def test_no_parameter_can_be_zero_so_no_question_divides_by_zero(template):
    for param in template.params:
        assert param.low >= 1, f"{template.id}: {param.name} could be {param.low}"


# Standing row: what bounds the work?
@ALL
def test_the_work_is_bounded_by_small_finite_parameter_ranges(template):
    assert [p.name for p in template.params] == ["a", "b"]
    a, b = template.params
    size = len(a.values()) * len(b.values())
    assert COURSE.count * 4 <= size <= 5000, f"{template.id}: {size} possible questions"
    # The second check: repeated addition, and a root search no longer than the top value of b.
    assert b.high <= 1000 and a.high * b.high <= 30000


def test_a_relation_that_is_too_large_to_check_at_declaration_is_refused():
    with pytest.raises(ValueError, match="too many"):
        replace(KE, slug="bad", a=replace(KE.a, low=1, high=100000, step=1))


def test_a_relation_whose_answer_could_need_rounding_is_refused():
    """0.5 x 0.3 x 0.3² has three decimal places: it would need a rounding rule, so it is
    refused when it is declared."""
    tenths = dict(low=1, high=9, step=1, places=1)
    with pytest.raises(ValueError, match="two decimal places"):
        replace(KE, slug="bad", a=replace(KE.a, **tenths), b=replace(KE.b, **tenths))


def test_a_relation_with_an_answer_of_one_half_is_refused():
    """Every hint shows the equation, which contains 0.5. Content validation refuses a hint
    that shows the answer, so a relation that could have 0.5 as an answer is refused when it
    is declared (an extension of 0.5 m; a spring constant of 100 N/m with 0.1 m gives 0.5 J)."""
    spring = SQUARES[1]
    with pytest.raises(ValueError, match="one half"):
        replace(spring, slug="bad", b=replace(spring.b, high=5))
    with pytest.raises(ValueError, match="one half"):
        replace(spring, slug="bad", a=replace(spring.a, low=20, high=400, step=20))


ELASTIC = [t for t in TEMPLATES if "-elastic-energy-find-" in t.id]


def test_elastic_energy_uses_sizes_a_school_spring_could_have():
    spring = SQUARES[1]
    assert spring.result == "gcse-physics-result-elastic-energy"
    assert (spring.b.places, spring.a.places) == (1, 0)
    assert ELASTIC[0].params[1].values() == [1, 2, 3, 4], "tenths of a metre"
    assert all(v % 40 == 0 and 40 <= v <= 400 for v in ELASTIC[0].params[0].values())
    for template in ELASTIC:
        for seed in range(1, COURSE.count + 1):
            item = make_item(template, seed, NOW)
            assert "spring" in item["prompt"]
            assert Fraction(item["answer"]["value"]) != Fraction(1, 2)
    units = [(make_item(t, 1, NOW)["answer"]["unit"], make_item(t, 1, NOW)["exact"]["quantity"])
             for t in ELASTIC]
    assert units == [("J", "energy"), ("N/m", "spring_constant"), ("m", "length")]


def test_an_extension_is_found_by_an_exact_root_of_a_decimal():
    """The second check scales every quantity to whole numbers of its smallest step (tenths of
    a metre, hundredths of a joule), so a decimal extension still has an exact root."""
    extension = ELASTIC[2]
    a, b = extension.params
    for x in a.values():
        for z in b.values():
            q = extension.write({"a": x, "b": z})
            item = {"prompt": q["prompt"], "answer": q["answer"]}
            assert extension.recheck({"a": x, "b": z}, item) == [], q["prompt"]
            shown = _show(Fraction(z, 10) ** 2)
            assert q["answer"]["value"] == f"0.{z}"
            assert f"√{shown} = 0.{z} m" in q["explanation"], q["explanation"]
            assert q["verify"]["expression"].startswith("sqrt(") and "." not in q["verify"]["expression"]


def test_a_relation_cannot_set_decimal_places_on_the_result():
    with pytest.raises(ValueError, match="result"):
        replace(KE, slug="bad", y=replace(KE.y, places=1))


def test_a_decimal_squared_quantity_keeps_an_exact_root():
    """A test-only relation with b in tenths (as the elastic energy will need): the root is
    still exact and the relation is one step harder."""
    demo = replace(KE, slug="demo", a=replace(KE.a, low=40, high=400, step=40),
                   b=replace(KE.b, low=1, high=4, step=1, places=1))
    assert isinstance(demo, Square)
    for unknown, base in (("y", 2), ("a", 3), ("b", 4)):
        template = _template(demo, unknown)
        assert template.difficulty == min(4, base + 1)
        for seed in range(1, 6):
            item = make_item(template, seed, NOW)
            assert re.fullmatch(PLAIN, item["answer"]["value"])
            assert "." not in item["verify"]["expression"]
    root = make_item(_template(demo, "b"), 1, NOW)
    assert re.fullmatch(r"0\.[1-9]", root["answer"]["value"])


def test_the_template_code_uses_no_floats():
    source = (REPO / "services/maths/app/templates/gcse_physics_squares.py").read_text()
    assert "float" not in source and "round(" not in source
    assert not re.search(r"(?<![\w.])\d+\.\d+(?![\w.])", source), "no decimal literals in the code"


def test_committed_physics_items_match_a_fresh_generation():
    assert build.check(REPO / COURSE.out_dir, course=COURSE) == []
