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
    "rule-wrong-row": "the accepted rows are exactly the rows on which the two expressions differ, "
                      "the values the explanation gives on those rows are right, and the rewrite "
                      "the explanation gives has the same truth table as the first expression.",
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


# ---- rule-wrong-row: a row that shows a student's rewrite is wrong ----

WRONG = (r"A student rewrites (.+) as (.+)\. Give values of A, B and C for which the two give "
         r"different results, as three bits in the order A, B, C \(for example 010\)\.")


def test_the_accepted_rows_are_exactly_where_the_two_expressions_differ():
    for item in generate(_template("rule-wrong-row"), 7, NOW):
        first, second = re.fullmatch(WRONG, item["prompt"]).groups()
        differ = [r for r in ROWS if _value(first, r) != _value(second, r)]
        assert 1 <= len(differ) <= 4
        assert sorted(item["answer"]["accepted"]) == differ, item["id"]


def test_the_explanation_gives_a_rewrite_that_is_right():
    for item in generate(_template("rule-wrong-row"), 7, NOW):
        first, _ = re.fullmatch(WRONG, item["prompt"]).groups()
        right = re.search(r"is equivalent to (.+)\.$", item["explanation"]).group(1)
        assert _table(right) == _table(first), item["id"]


@pytest.mark.parametrize("seed", range(1, 6))
def test_a_row_where_they_agree_is_caught(seed):
    def add_agreeing(item):
        first, second = re.fullmatch(WRONG, item["prompt"]).groups()
        agree = next(r for r in ROWS if _value(first, r) == _value(second, r))
        return {**item, "answer": {"accepted": item["answer"]["accepted"] + [agree]}}
    assert _recheck(_template("rule-wrong-row"), seed, add_agreeing)


@pytest.mark.parametrize("seed", range(1, 6))
def test_a_missing_row_is_caught(seed):
    def drop(item):
        return {**item, "answer": {"accepted": item["answer"]["accepted"][1:] or ["000"]}}
    assert _recheck(_template("rule-wrong-row"), seed, drop)


@pytest.mark.parametrize("seed", range(1, 6))
def test_a_wrong_value_or_rewrite_in_the_explanation_is_caught(seed):
    def flip_value(item):
        text = re.sub(r" is ([01])", lambda m: f" is {1 - int(m.group(1))}", item["explanation"],
                      count=1)
        return {**item, "explanation": text}

    def wrong_rewrite(item):
        text = re.sub(r"is equivalent to (.+)\.$", r"is equivalent to ¬(\1).",
                      item["explanation"])
        return {**item, "explanation": text}
    assert _recheck(_template("rule-wrong-row"), seed, flip_value)
    assert _recheck(_template("rule-wrong-row"), seed, wrong_rewrite)
