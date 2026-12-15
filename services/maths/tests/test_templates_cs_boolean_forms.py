"""More Boolean rules forms on OCR H446 1.4.3 (c), toward 10 families (lead: topics furthest
below 10 first).

Two new kinds of question, each its own look-alike family and its own opening: which option a
named rule turns an expression into, and a row of the truth table that shows a student's rewrite
is wrong. Answers come from the CS engine (app/cs/logic); each recheck works the answer out again
with its own evaluator. These tests read every question back with a third, independent evaluator
and break items the way each engine-record statement rules out, expecting the recheck to catch it.
"""
import ast
import re
from itertools import product

import pytest

from app.templates.alevel_cs import LOOK_ALIKE, TEMPLATES
from app.templates.core import cross_check, draw_params, generate, make_item

NOW = "2026-12-15T00:00:00Z"
TOPIC = "alevel-cs-ocr-1-4-3-c"
FORMS = {"rule-apply": "cs-rule-apply", "rule-wrong-row": "cs-rule-wrong-row"}
RECORDS = {
    "rule-apply": "the marked option, and no other option, has the same truth table as the given "
                  "expression.",
    "rule-wrong-row": "exactly one combination of the other two letters makes the two "
                      "expressions differ, it is the answer, the values the explanation gives for "
                      "every combination are right, and the rewrite the explanation gives has the "
                      "same truth table as the first expression.",
}
ROWS = ["".join(map(str, r)) for r in product((0, 1), repeat=3)]
_OPS = {ast.BitAnd: lambda a, b: a & b, ast.BitOr: lambda a, b: a | b}


def _value(text, row):
    values = dict(zip("ABC", map(int, row)))

    def walk(node):
        if isinstance(node, ast.Name):
            return values[node.id]
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.Invert):
            return 1 - walk(node.operand)
        if isinstance(node, ast.BinOp) and type(node.op) in _OPS:
            return _OPS[type(node.op)](walk(node.left), walk(node.right))
        raise ValueError(ast.dump(node))
    return walk(ast.parse(text.replace("¬", "~").replace("∧", "&").replace("∨", "|"),
                          mode="eval").body)


def _table(text):
    return [_value(text, r) for r in ROWS]


def _template(slug):
    return next((t for t in TEMPLATES if t.id == f"{TOPIC}-{slug}"), None)


def _slug(template):
    return template.id[len(TOPIC) + 1:]


NEW = [t for t in (_template(s) for s in FORMS) if t is not None]


def _recheck(template, seed, change):
    return cross_check(template, draw_params(template, seed), change(make_item(template, seed, NOW)))


def _opening(prompt):
    masked = re.sub(r"\b[01]{4,}\b", "#", prompt)
    masked = re.sub(r"\b[0-9A-F]{2,}\b", "#", masked)
    masked = re.sub(r"\d+", "#", masked).lower()
    return " ".join(masked.split()[:6])


def test_the_two_forms_exist_each_in_its_own_family():
    assert len(NEW) == len(FORMS)
    for template in NEW:
        assert template.look_alike == FORMS[_slug(template)]
        assert LOOK_ALIKE[FORMS[_slug(template)]] == (_slug(template),)


def test_every_boolean_rules_question_kind_opens_differently():
    on_topic = [t for t in TEMPLATES if t.topic == TOPIC]
    openings = {_opening(make_item(t, 1, NOW)["prompt"]) for t in on_topic}
    assert len(on_topic) == 4 and len(openings) == 4, openings


@pytest.mark.parametrize("slug", FORMS)
def test_every_item_cites_ocr_and_the_dfe_line_declares_the_rules_and_waits_for_approval(slug):
    for item in generate(_template(slug), 7, NOW):
        assert "\n" not in item["prompt"]
        ocr = item["citations"][0]
        assert ocr["source_type"] == "location" and "1.4.3(c)" in ocr["location"]
        assert len(item["citations"]) == 2
        statements = [f["statement"] for f in item["facts"]]
        assert any(s.startswith("In OCR's Boolean notation") for s in statements)
        assert any(s.startswith("Commutation:") for s in statements)
        assert any(s.startswith("De Morgan's laws:") for s in statements)
        assert item["needs_human_approval"] is True


@pytest.mark.parametrize("slug", FORMS)
def test_each_engine_record_says_exactly_what_its_recheck_established(slug):
    for item in generate(_template(slug), 3, NOW):
        [engine] = [c for c in item["verification"]["checks"] if c["name"] == "maths-engine"]
        assert engine["tool"] == "revisionden-cs-engine"
        assert "services/maths/app/cs/logic" in engine["notes"]
        assert engine["notes"].endswith("The recheck established that " + RECORDS[slug])


def _shape(expr):
    """The expression with its letters renamed in order of first use, so A ∨ (B ∧ C) and
    A ∨ (C ∧ B) have the same shape."""
    names = {}
    return re.sub(r"[ABC]", lambda m: names.setdefault(m.group(0), "xyz"[len(names)]), expr)


def _first_expression(item):
    m = re.match(r"(?:Applying .+? to (.+) gives which|A student rewrites (.+?) as )", item["prompt"])
    return m.group(1) or m.group(2)


@pytest.mark.parametrize("slug", FORMS)
def test_no_two_items_in_a_family_share_an_expression_with_letters_reordered(slug):
    # Lead 2026-12-15: no identically feeling question twice.
    shapes = [_shape(_first_expression(i)) for i in generate(_template(slug), 7, NOW)]
    assert len(set(shapes)) == len(shapes), shapes


# ---- rule-apply: which option the named rule turns the expression into ----

APPLY = r"Applying (.+?) to (.+) gives which of these\?"


def test_exactly_one_option_has_the_same_truth_table_and_it_is_marked():
    rules = set()
    for item in generate(_template("rule-apply"), 7, NOW):
        rule, expr = re.fullmatch(APPLY, item["prompt"]).groups()
        rules.add(rule)
        same = [i for i, o in enumerate(item["options"]) if _table(o) == _table(expr)]
        assert same == [item["answer"]["option"]], item["id"]
        assert len(set(item["options"])) == 4
    assert len(rules) >= 2, rules


def test_no_option_stands_out_by_its_length():
    # Lead 2026-12-15: the right option must not be findable by pattern, so every option of an
    # item is written with the same letters, brackets and operations count.
    for item in generate(_template("rule-apply"), 7, NOW):
        assert len({len(o) for o in item["options"]}) == 1, item["options"]


def _operators(option):
    return sorted(ch for ch in option if ch in "¬∧∨")


def test_another_option_uses_the_same_operators_as_the_right_one():
    # Lead 2026-12-15: the right option must not be the only one with its operators (an all-AND
    # right answer among options with OR in them gives it away).
    for item in generate(_template("rule-apply"), 7, NOW):
        right = item["options"][item["answer"]["option"]]
        others = [o for i, o in enumerate(item["options"]) if i != item["answer"]["option"]]
        assert any(_operators(o) == _operators(right) for o in others), item["options"]


def test_the_right_option_is_not_always_in_the_same_place():
    places = {item["answer"]["option"] for item in generate(_template("rule-apply"), 7, NOW)}
    assert len(places) >= 3, places


@pytest.mark.parametrize("seed", range(1, 6))
def test_a_wrong_marked_option_is_caught(seed):
    def move(item):
        return {**item, "answer": {"option": (item["answer"]["option"] + 1) % 4}}
    assert _recheck(_template("rule-apply"), seed, move)


@pytest.mark.parametrize("seed", range(1, 6))
def test_a_second_equivalent_option_is_caught(seed):
    def copy_right(item):
        options = list(item["options"])
        right = options[item["answer"]["option"]]
        other = (item["answer"]["option"] + 1) % 4
        options[other] = f"({right}) ∧ ({right})"
        return {**item, "options": options}
    assert _recheck(_template("rule-apply"), seed, copy_right)


# ---- rule-wrong-row: the values that show a student's rewrite is wrong ----

WRONG = (r"A student rewrites (.+) as (.+)\. When ([ABC]) = ([01]), what values of ([ABC]) and "
         r"([ABC]) make the two give different results\? Give \5 then \6 as two bits \(for "
         r"example 01\)\.")


def _full_row(fixed, value, first, second, bits):
    row = {fixed: value, first: bits[0], second: bits[1]}
    return "".join(row[k] for k in "ABC")


def test_exactly_one_combination_shows_the_difference_and_it_is_the_answer():
    asked = set()
    for item in generate(_template("rule-wrong-row"), 7, NOW):
        x, y, fixed, value, first, second = re.fullmatch(WRONG, item["prompt"]).groups()
        assert sorted({fixed, first, second}) == ["A", "B", "C"] and first < second
        asked.add(fixed)
        differ = [b for b in ("00", "01", "10", "11")
                  if _value(x, _full_row(fixed, value, first, second, b))
                  != _value(y, _full_row(fixed, value, first, second, b))]
        assert differ == item["answer"]["accepted"], item["id"]
    assert len(asked) >= 2, asked


def test_the_explanation_gives_a_rewrite_that_is_right():
    for item in generate(_template("rule-wrong-row"), 7, NOW):
        first = re.fullmatch(WRONG, item["prompt"]).group(1)
        right = re.search(r"is equivalent to (.+)\.$", item["explanation"]).group(1)
        assert _table(right) == _table(first), item["id"]


@pytest.mark.parametrize("seed", range(1, 6))
def test_a_wrong_answer_is_caught(seed):
    def other(item):
        given = item["answer"]["accepted"][0]
        return {**item, "answer": {"accepted": [next(b for b in ("00", "01", "10", "11")
                                                     if b != given)]}}
    assert _recheck(_template("rule-wrong-row"), seed, other)


@pytest.mark.parametrize("seed", range(1, 6))
def test_a_question_with_more_than_one_answer_is_caught(seed):
    # a rewrite that is wrong on every row: all four combinations would be right answers
    def everywhere(item):
        x, y = re.fullmatch(WRONG, item["prompt"]).groups()[:2]
        return {**item, "prompt": item["prompt"].replace(f" as {y}.", f" as ¬({x}).")}
    assert _recheck(_template("rule-wrong-row"), seed, everywhere)


@pytest.mark.parametrize("seed", range(1, 6))
def test_a_wrong_value_or_rewrite_in_the_explanation_is_caught(seed):
    def flip_value(item):
        text = re.sub(r" gives ([01])", lambda m: f" gives {1 - int(m.group(1))}",
                      item["explanation"], count=1)
        return {**item, "explanation": text}

    def wrong_rewrite(item):
        text = re.sub(r"is equivalent to (.+)\.$", r"is equivalent to ¬(\1).",
                      item["explanation"])
        return {**item, "explanation": text}
    assert _recheck(_template("rule-wrong-row"), seed, flip_value)
    assert _recheck(_template("rule-wrong-row"), seed, wrong_rewrite)


def test_no_answer_slot_holds_more_than_two_of_the_seven():
    # Lead 2026-12-15: an answer slot used three or more times out of seven can be learnt.
    places = [i["answer"]["option"] for i in generate(_template("rule-apply"), 7, NOW)]
    assert max(places.count(k) for k in range(4)) <= 2, places


def test_the_wrong_row_answer_comes_from_the_cs_engine_and_the_recheck_does_not(monkeypatch):
    # Codex review on #984: the writer and the recheck must not share an evaluator, or a shared
    # mistake would pass. Break the engine's evaluator: every item must then fail, either while
    # writing (no letter gives one difference) or at its recheck.
    from app.cs import logic
    from app.templates.core import GenerationError

    real = logic.evaluate
    monkeypatch.setattr(logic, "evaluate", lambda tree, values: 1 - real(tree, values))
    template = _template("rule-wrong-row")
    for seed in range(1, 8):
        with pytest.raises((GenerationError, ValueError)):
            make_item(template, seed, NOW)
