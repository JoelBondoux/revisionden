"""One-decimal-place values in the three-factor physics templates (S8, lead ruling 2026-12-15).

A factor may be given to one decimal place so that questions can use realistic sizes. Values are
exact fractions throughout: at most two of the three factors may be decimals, so the product
always ends within two decimal places and nothing is ever rounded. No answer carries a tolerance.
The relation here is a test-only one; no committed item uses it.
"""
import re
from dataclasses import replace
from fractions import Fraction
from pathlib import Path

import pytest

from app.templates.core import GenerationError, cross_check, draw_params, generate, make_item
from app.templates.gcse_physics import _show
from app.templates.gcse_physics_products import PRODUCTS, Product, _template

NOW = "2026-12-15T00:00:00Z"
REPO = Path(__file__).resolve().parents[3]
# A plain exact decimal: a leading digit, no leading zeros, at most two places, no trailing zero.
PLAIN = r"(?:0|[1-9]\d*)(?:\.\d|\.\d[1-9])?"

GPE = PRODUCTS[0]
TENTHS = dict(low=1, high=29, step=1, places=1)
# mass and field strength to one decimal place, height whole: the product has two places.
DEMO = replace(GPE, slug="demo",
               a=replace(GPE.a, **TENTHS),
               b=replace(GPE.b, low=2, high=12, step=1),
               c=replace(GPE.c, **TENTHS))
TEMPLATES = [_template(DEMO, unknown) for unknown in ("y", "a", "b", "c")]
ALL = pytest.mark.parametrize("template", TEMPLATES, ids=lambda t: t.id)


def _broken(template, change):
    def write(params):
        return change(template.write(params))
    return replace(template, write=write)


def _numbers(q):
    shown = re.findall(r"\d+(?:\.\d+)?", q["prompt"].split("Give your")[0])
    return shown + [q["answer"]["value"]]


@ALL
def test_every_possible_draw_is_exact_and_ends_within_two_decimal_places(template):
    a, b, c = template.params
    for x in a.values():
        for y in b.values():
            for z in c.values():
                q = template.write({"a": x, "b": y, "c": z})
                shown = _numbers(q)
                assert len(shown) == 4, q["prompt"]
                assert all(re.fullmatch(PLAIN, n) for n in shown), q["prompt"]
                assert all(Fraction(1, 100) <= Fraction(n) <= 5000 for n in shown), q["prompt"]
                # The four numbers are the three factors and their exact product, never rounded.
                values = sorted(Fraction(n) for n in shown)
                factors = sorted([Fraction(x, 10), Fraction(y), Fraction(z, 10)])
                product = factors[0] * factors[1] * factors[2]
                assert values == sorted(factors + [product]), q["prompt"]


@ALL
def test_a_decimal_value_is_never_a_whole_number_and_never_ends_in_zero(template):
    for name, param in zip("abc", template.params):
        if getattr(DEMO, name).places:
            assert all(value % 10 for value in param.values()), name


@ALL
def test_every_instance_passes_the_engine_and_the_independent_second_check(template):
    items = generate(template, 5, NOW)
    assert len(items) == 5
    for item in items:
        params = draw_params(template, item["template"]["seed"])
        assert cross_check(template, params, item) == []


@ALL
def test_an_answer_is_exact_and_carries_no_tolerance_or_rounding_instruction(template):
    for seed in range(1, 6):
        item = make_item(template, seed, NOW)
        assert set(item["answer"]) == {"value", "unit"}, "no decimal_places, no tolerance"
        assert re.fullmatch(PLAIN, item["answer"]["value"])
        assert "decimal place" not in item["prompt"] and "significant" not in item["prompt"]


@ALL
def test_the_engine_expression_is_written_in_fractions_not_decimals(template):
    for seed in range(1, 6):
        expression = make_item(template, seed, NOW)["verify"]["expression"]
        assert "." not in expression
        assert re.fullmatch(r"[\d()/ *]+", expression), expression


@ALL
def test_a_decimal_relation_is_one_step_harder_than_a_whole_number_one(template):
    base = 1 if "substitute" in template.tags else 2
    assert template.difficulty == base + 1
    whole = _template(GPE, "y")
    assert whole.difficulty == 1


def test_decimals_show_in_the_question_or_the_answer():
    for template in TEMPLATES:
        item = make_item(template, 1, NOW)
        assert "." in re.sub(r"\. |\.$", " ", item["prompt"] + " " + item["answer"]["value"])


@pytest.mark.parametrize("places", [(1, 1, 1), (2, 0, 0), (0, 2, 0), (0, 0, 2)])
def test_a_relation_whose_product_could_need_rounding_is_refused(places):
    """Three one-place factors could give three decimal places; two places in one factor is
    not supported. Either would need a rounding rule, so the relation is refused outright."""
    a, b, c = (replace(q, low=1, high=9, step=1, places=p)
               for q, p in zip((GPE.a, GPE.b, GPE.c), places))
    with pytest.raises(ValueError, match="two decimal places"):
        replace(GPE, slug="bad", a=a, b=b, c=c)


def test_the_product_itself_cannot_be_given_decimal_places():
    with pytest.raises(ValueError, match="product"):
        replace(GPE, slug="bad", y=replace(GPE.y, places=1))


@ALL
def test_a_wrong_answer_is_caught(template):
    def wrong(q):
        value = Fraction(q["answer"]["value"]) + Fraction(1, 10)
        return {**q, "answer": {**q["answer"], "value": _show(value)}}
    with pytest.raises(GenerationError):
        make_item(_broken(template, wrong), 1, NOW)


def test_a_rounded_answer_is_caught():
    """An answer cut to one decimal place is wrong, not close enough."""
    template = TEMPLATES[0]
    seed = next(s for s in range(1, 200)
                if re.fullmatch(r"\d+\.\d[1-9]", template.write(draw_params(template, s))["answer"]["value"]))

    def cut(q):
        return {**q, "answer": {**q["answer"], "value": q["answer"]["value"][:-1]}}
    with pytest.raises(GenerationError, match="answer"):
        make_item(_broken(template, cut), seed, NOW)


# Standing row: what happens with a non-number (1/0, oo, nan) in any input?
@ALL
@pytest.mark.parametrize("bad", ["1/0", "oo", "nan", "zoo", "", "12 N", "-0.5", "012", "0.30",
                                 "1.250", ".5", "5.", "1e2", "0.333", "1,5"])
def test_an_answer_not_written_as_a_plain_exact_decimal_is_refused(template, bad):
    def wrong(q):
        return {**q, "answer": {**q["answer"], "value": bad}}
    with pytest.raises(GenerationError):
        make_item(_broken(template, wrong), 1, NOW)


@ALL
@pytest.mark.parametrize("which", [0, 1, 2])
def test_question_text_that_disagrees_with_its_numbers_is_caught(template, which):
    def wrong(q):
        number = list(re.finditer(r"\d+(?:\.\d+)?", q["prompt"]))[which]
        bumped = str(Fraction(number.group()) + 1)
        if "/" in bumped:
            bumped = f"{int(Fraction(number.group())) + 1}.{number.group().split('.')[1]}"
        return {**q, "prompt": q["prompt"][:number.start()] + bumped + q["prompt"][number.end():]}
    with pytest.raises(GenerationError):
        make_item(_broken(template, wrong), 1, NOW)


@ALL
@pytest.mark.parametrize("text", ["3.0", "03.5", "2.50", "2.555"])
def test_a_question_number_not_written_plainly_is_refused(template, text):
    def wrong(q):
        number = re.search(r"\d+(?:\.\d+)?", q["prompt"])
        return {**q, "prompt": q["prompt"][:number.start()] + text + q["prompt"][number.end():]}
    with pytest.raises(GenerationError):
        make_item(_broken(template, wrong), 1, NOW)


# Standing row: what bounds the work? The second check works in whole tenths and hundredths
# and multiplies by repeated addition.
@ALL
def test_the_work_is_bounded(template):
    size = 1
    for param in template.params:
        size *= len(param.values())
    assert 20 <= size <= 10000, f"{template.id}: {size} possible questions"
    high = sorted(p.high for p in template.params)
    assert high[1] * high[2] <= 30000, "steps of the longest repeated addition"


def test_a_product_with_decimals_must_keep_its_largest_number_showable():
    """A product over 5 000 000 hundredths would not be bounded for the second check."""
    huge = replace(GPE.b, low=2, high=100000, step=1)
    with pytest.raises(ValueError, match="too large"):
        replace(DEMO, slug="bad", b=huge)


def test_whole_number_relations_are_written_exactly_as_before():
    template = _template(GPE, "a")
    q = template.write({"a": 10, "b": 10, "c": 10})
    assert q["answer"] == {"value": "10", "unit": "kg"}
    assert q["verify"] == {"expression": "1000 / (10 * 10)"}
    assert "1000 ÷ (10 × 10) = 10 kg" in q["explanation"]
    assert isinstance(GPE, Product)


def test_the_template_code_uses_no_floats():
    source = (REPO / "services/maths/app/templates/gcse_physics_products.py").read_text()
    assert "float" not in source and "round(" not in source
    assert not re.search(r"(?<![\w.])\d+\.\d+(?![\w.])", source), "no decimal literals in the code"
