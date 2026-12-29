"""A-Level Computer Science templates (OCR H446), strand 2: Boolean algebra, 1.4.3 (a) to (e).

Answers come from the CS engine (app/cs/logic). The tests read each question back with their own
small evaluator (Python's ast module, not app/cs/logic), so a wrong option or a wrong truth table
cannot pass.
"""
import ast
import re
from itertools import product

import pytest

from app.templates import build
from app.templates.alevel_cs import TEMPLATES
from app.templates.core import generate, make_item

NOW = "2026-11-27T00:00:00Z"
BOOLEAN = [t for t in TEMPLATES if t.topic.startswith("alevel-cs-ocr-1-4-3-")]
SLUGS = {
    "a": {"define-a-problem", "define-a-problem-count", "boolean-which-row"},
    "b": {"simplify-expression", "karnaugh-map-three-letters", "karnaugh-map-four-letters",
          "kmap-fewest-groups", "kmap-group-term"},
    "c": {"de-morgan", "name-the-rule", "rule-apply", "rule-wrong-row"},
    "d": {"truth-table", "gate-circuit-output", "gate-find-input"},
    "e": {"full-adder", "d-type-flip-flop", "adder-chain-carries", "flip-flop-timeline"},
}
_OPS = {ast.BitAnd: lambda a, b: a & b, ast.BitOr: lambda a, b: a | b,
        ast.BitXor: lambda a, b: a ^ b}


def _value(text: str, values: dict) -> int:
    """OCR's binding (NOT, AND, XOR, OR) is Python's for ~, &, ^ and |, so ast reads it."""
    python = text.replace("¬", "~").replace("∧", "&").replace("∨", "|").replace("⊕", "^")

    def walk(node):
        if isinstance(node, ast.Expression):
            return walk(node.body)
        if isinstance(node, ast.Name):
            return values[node.id]
        if isinstance(node, ast.Constant) and node.value in (0, 1):
            return node.value
        if isinstance(node, ast.UnaryOp) and isinstance(node.op, ast.Invert):
            return 1 - walk(node.operand)
        if isinstance(node, ast.BinOp) and type(node.op) in _OPS:
            return _OPS[type(node.op)](walk(node.left), walk(node.right))
        raise ValueError(f"unexpected {ast.dump(node)}")
    return walk(ast.parse(python, mode="eval"))


def _table(text: str, letters: str) -> list[int]:
    return [_value(text, dict(zip(letters, bits))) for bits in product((0, 1), repeat=len(letters))]


def _slug(template):
    return template.id[len(template.topic) + 1:]


def test_every_boolean_algebra_point_has_its_templates():
    found = {}
    for t in BOOLEAN:
        found.setdefault(t.topic[-1], set()).add(_slug(t))
    assert found == SLUGS


def test_strand_two_adds_about_sixty_items():
    assert len(BOOLEAN) * build.COURSES["alevel-cs"].count >= 56


@pytest.mark.parametrize("template", BOOLEAN, ids=lambda t: t.id)
def test_items_cite_the_boolean_algebra_section(template):
    item = make_item(template, 1, NOW)
    assert item["source_ref"] == f"OCR H446 specification 1.4.3({template.topic[-1]})"


@pytest.mark.parametrize("template", [t for t in BOOLEAN if t.type == "multiple_choice"],
                         ids=lambda t: t.id)
def test_a_choice_question_has_four_different_options_and_one_right_one(template):
    for item in generate(template, 7, NOW):
        options = item["options"]
        assert len(options) == 4 and len(set(options)) == 4, item["id"]
        assert 0 <= item["answer"]["option"] < 4


def test_the_right_answer_is_not_always_in_the_same_place():
    for template in [t for t in BOOLEAN if t.type == "multiple_choice"]:
        places = {item["answer"]["option"] for item in generate(template, 7, NOW)}
        assert len(places) > 1, template.id


def _target(item):
    """The expression a choice must be equivalent to, read from the question text."""
    m = re.search(r"equivalent to (.+?)\?", item["prompt"])
    return m.group(1) if m else None


@pytest.mark.parametrize("template", [t for t in BOOLEAN if _slug(t) in {
    "simplify-expression", "de-morgan"}], ids=lambda t: t.id)
def test_exactly_one_option_is_equivalent_to_the_expression(template):
    for item in generate(template, 7, NOW):
        target = _table(_target(item), "ABC")
        same = [i for i, o in enumerate(item["options"]) if _table(o, "ABC") == target]
        assert same == [item["answer"]["option"]], item["id"]


def _map_cells(prompt: str) -> dict:
    """{row label: [cells]} from lines such as "A = 0: 0 1 1 0"."""
    return {m.group(1): m.group(2).split() for m in re.finditer(
        r"(?:A|AB) = ([01]{1,2}): ([01](?: [01])+)", prompt)}


@pytest.mark.parametrize("template", [t for t in BOOLEAN if _slug(t).startswith("karnaugh")],
                         ids=lambda t: t.id)
def test_exactly_one_option_matches_the_karnaugh_map(template):
    four = _slug(template).endswith("four-letters")
    letters, cols = ("ABCD", ["00", "01", "11", "10"]) if four else ("ABC", ["00", "01", "11",
                                                                           "10"])
    for item in generate(template, 7, NOW):
        cells = _map_cells(item["prompt"])
        assert len(cells) == (4 if four else 2), item["id"]
        wanted = {}
        for row, values in cells.items():
            for col, v in zip(cols, values):
                wanted[row + col] = int(v)
        target = [wanted["".join(map(str, bits))] for bits in product((0, 1), repeat=len(letters))]
        same = [i for i, o in enumerate(item["options"]) if _table(o, letters) == target]
        assert same == [item["answer"]["option"]], item["id"]


def test_a_karnaugh_answer_is_in_its_simplest_form():
    from app.cs import logic
    for template in [t for t in BOOLEAN if _slug(t).startswith("karnaugh")]:
        for item in generate(template, 7, NOW):
            right = item["options"][item["answer"]["option"]]
            assert logic.literal_count(right) == logic.literal_count(logic.simplify(right))


def test_a_truth_table_answer_lists_every_row_in_the_stated_order():
    [template] = [t for t in BOOLEAN if _slug(t) == "truth-table"]
    for item in generate(template, 7, NOW):
        expression = re.search(r"Q = (.+?)\. ", item["prompt"]).group(1)
        letters = "".join(sorted(set(re.findall(r"[A-Z]", expression)) - {"Q"}))
        assert f"{letters} = {'0' * len(letters)}" in item["prompt"], item["id"]
        expected = "".join(map(str, _table(expression, letters)))
        assert item["answer"]["accepted"][0] == expected, item["id"]


def test_a_full_adder_answer_is_the_binary_sum_of_its_inputs():
    [template] = [t for t in BOOLEAN if _slug(t) == "full-adder"]
    for item in generate(template, 7, NOW):
        a, b, c = map(int, re.search(r"A = ([01]), B = ([01]) and carry in ([01])",
                                     item["prompt"]).groups())
        output = "carry out" if "carry out?" in item["prompt"] else "sum"
        total = a + b + c
        expected = total // 2 if output == "carry out" else total % 2
        assert item["answer"]["accepted"] == [str(expected)], item["id"]


def test_a_flip_flop_question_states_when_the_output_changes():
    [template] = [t for t in BOOLEAN if _slug(t) == "d-type-flip-flop"]
    for item in generate(template, 7, NOW):
        assert "rising edge" in item["prompt"] and "holds" in item["prompt"], item["id"]


def test_choice_options_reach_the_item():
    template = next(t for t in BOOLEAN if t.type == "multiple_choice")
    assert make_item(template, 1, NOW)["options"]


# Model review, 2026-11-27: "simplest form" is ambiguous (a factored form such as C ∧ (A ∨ ¬B)
# can have fewer letters than the simplest sum of products), so a Karnaugh question names the form.
def test_a_karnaugh_question_asks_for_the_simplest_sum_of_products():
    for template in [t for t in BOOLEAN if _slug(t).startswith("karnaugh")]:
        for item in generate(template, 7, NOW):
            assert "simplest sum of products" in item["prompt"], item["id"]


# Model review, 2026-11-27: what OCR's symbols mean is not in any cited quote, so an item that uses
# them lists the notation as a fact for the fact-check stage (decision 0009).
def test_an_item_that_uses_the_symbols_lists_the_notation_as_a_fact():
    for template in BOOLEAN:
        item = make_item(template, 1, NOW)
        text = item["prompt"] + " ".join(item.get("options", []))
        if re.search(r"[∧∨¬⊕]", text):
            assert any("∧ means AND" in f["statement"] for f in item.get("facts", [])), item["id"]


# Codex on #470: the group-size rule must hold for every map it is attached to. On a map with n
# letters a group can be any power of two up to 2**n cells, so a four-letter map allows 16.
def test_the_karnaugh_group_fact_allows_every_group_size_the_map_can_hold():
    for template in [t for t in BOOLEAN if _slug(t).startswith("karnaugh")]:
        letters = 4 if "four" in _slug(template) else 3
        for item in generate(template, 2, NOW):
            [fact] = [f["statement"] for f in item["facts"] if "Karnaugh" in f["statement"]]
            sizes = {int(n) for n in re.findall(r"\b\d+\b", fact)}
            assert {2 ** k for k in range(letters + 1)} <= sizes, (item["id"], fact)


# Lead ruling 2026-12-01: the reviewer is shown each item's engine record word for word, so the
# record must state exactly what the template's recheck establishes, and each statement is tied to
# the check that backs it: break the item the way the statement rules out and the recheck fails.
ONLY_ONE = {"define-a-problem", "simplify-expression", "karnaugh-map-three-letters",
            "karnaugh-map-four-letters", "de-morgan"}
ESTABLISHED = {
    "define-a-problem": "the marked option, and no other option, is 1 for exactly the inputs the "
                        "sentence describes.",
    "simplify-expression": "the marked option, and no other option, has the same truth table as "
                           "the given expression.",
    "karnaugh-map-three-letters": "the marked option, and no other option, is 1 in exactly the "
                                  "cells of the map that hold 1, and no sum of products for the "
                                  "map has fewer letters.",
    "karnaugh-map-four-letters": "the marked option, and no other option, is 1 in exactly the "
                                 "cells of the map that hold 1, and no sum of products for the "
                                 "map has fewer letters.",
    "de-morgan": "the marked option, and no other option, has the same truth table as the given "
                 "expression.",
    "name-the-rule": "the two expressions have the same truth table, and the step from one to the "
                     "other has the shape of the marked rule.",
    "truth-table": "each bit of the answer is the expression's value on that row, with the rows "
                   "in the stated order.",
    "full-adder": "the answer is that output of the three input bits, by binary arithmetic.",
    "d-type-flip-flop": "the answer follows from simulating Q at each rising edge.",
    "define-a-problem-count": "the answer is the number of input rows for which the sentence makes "
                              "Q 1, and the expression and the rows the explanation gives are "
                              "right.",
    "gate-circuit-output": "the answer is the circuit's output for those inputs, and each gate's "
                           "output the explanation gives is right.",
    "boolean-which-row": "the marked row, and no other option, makes Q 1 by the sentence's rule.",
    "gate-find-input": "Q is 1 for the answer's value of C and 0 for the other, and each gate "
                       "output the explanation gives is right.",
    "rule-apply": "the marked option, and no other option, has the same truth table as the given "
                  "expression.",
    "rule-wrong-row": "exactly one combination of the other two letters makes the two "
                      "expressions differ, it is the answer, the values the explanation gives for "
                      "every combination are right, and the rewrite the explanation gives has the "
                      "same truth table as the first expression.",
    "kmap-fewest-groups": "no fewer valid groups cover every 1 in the map, and the groups the "
                          "explanation gives are valid, hold only 1s and cover every 1.",
    "kmap-group-term": "the named cells form one valid group of 1s (a rectangle of 2 or 4 cells, "
                       "wrapping round the edges allowed) that no larger group of 1s contains, the "
                       "marked option, and no other option, is 1 on exactly those cells, and the "
                       "number of 1s the explanation gives is right.",
    "adder-chain-carries": "the answer is the number of adders whose carry out is 1, and each "
                           "adder's bits, carry in, sum and carry out the explanation gives are "
                           "right.",
    "flip-flop-timeline": "each bit of the answer is D at that rising edge, D holds no pulse that "
                          "starts and ends between two rising edges unless the explanation names "
                          "it, and every value of Q and D the explanation gives is right.",
}


def _engine_check(item):
    [check] = [c for c in item["verification"]["checks"] if c["name"] == "maths-engine"]
    return check


@pytest.mark.parametrize("template", BOOLEAN, ids=lambda t: t.id)
def test_each_engine_record_says_exactly_what_its_recheck_established(template):
    for item in generate(template, 7, NOW):
        notes = _engine_check(item)["notes"]
        assert notes.endswith("The recheck established that " + ESTABLISHED[_slug(template)])
        assert "CS engine" in notes and "second method" in notes


def _recheck(template, seed, change):
    from app.templates.core import cross_check, draw_params
    params = draw_params(template, seed)
    item = change(make_item(template, seed, NOW))
    return cross_check(template, params, item)


@pytest.mark.parametrize("template", [t for t in BOOLEAN if _slug(t) in ONLY_ONE],
                         ids=lambda t: t.id)
def test_no_other_option_is_backed_by_the_recheck(template):
    def equivalent_wrong_option(item):
        item = dict(item)
        right = item["options"][item["answer"]["option"]]
        wrong = next(i for i in range(len(item["options"])) if i != item["answer"]["option"])
        item["options"] = list(item["options"])
        item["options"][wrong] = f"¬¬({right})"
        return item
    for seed in range(1, 8):
        assert _recheck(template, seed, equivalent_wrong_option), seed


@pytest.mark.parametrize("template", [t for t in BOOLEAN if t.type == "multiple_choice"],
                         ids=lambda t: t.id)
def test_the_marked_option_is_backed_by_the_recheck(template):
    def other_option(item):
        item = dict(item)
        item["answer"] = {"option": (item["answer"]["option"] + 1) % len(item["options"])}
        return item
    for seed in range(1, 8):
        assert _recheck(template, seed, other_option), seed


def test_name_the_rule_needs_the_same_truth_table():
    template = next(t for t in BOOLEAN if _slug(t) == "name-the-rule")

    def not_equivalent(item):
        item = dict(item)
        item["prompt"] = re.sub(r" into (.+)\?$", lambda m: f" into ¬({m.group(1)})?",
                                item["prompt"])
        return item
    for seed in range(1, 8):
        assert _recheck(template, seed, not_equivalent), seed


@pytest.mark.parametrize("template", [t for t in BOOLEAN if t.type == "short_answer"],
                         ids=lambda t: t.id)
def test_a_short_answer_is_backed_by_the_recheck(template):
    def wrong(item):
        item = dict(item)
        first = item["answer"]["accepted"][0]
        item["answer"] = {"accepted": [first[:-1] + ("1" if first[-1] == "0" else "0")]
                          if first[-1] in "01" else [str(int(first) + 1)]}
        return item
    for seed in range(1, 8):
        assert _recheck(template, seed, wrong), seed


# Lead, 2026-12-01: "simplest sum of products" is proved by an exhaustive search in the recheck.
def test_the_fewest_letters_search_finds_the_known_minimum():
    from app.templates.alevel_cs_boolean import _fewest_letters
    # A ∨ (B ∧ C) over ABC: 3 letters; XOR needs 4; all-ones is 0.
    assert _fewest_letters(_table("A ∨ (B ∧ C)", "ABC"), "ABC") == 3
    assert _fewest_letters(_table("A ⊕ B", "AB"), "AB") == 4
    assert _fewest_letters([1, 1, 1, 1], "AB") == 0
    # The classic consensus case: (A ∧ B) ∨ (¬A ∧ C) needs 4 letters, not 6.
    assert _fewest_letters(_table("(A ∧ B) ∨ (¬A ∧ C) ∨ (B ∧ C)", "ABC"), "ABC") == 4


@pytest.mark.parametrize("template", [t for t in BOOLEAN if "karnaugh" in t.id],
                         ids=lambda t: t.id)
def test_a_longer_but_equivalent_marked_option_is_caught(template):
    def longer(item):
        item = dict(item)
        right = item["options"][item["answer"]["option"]]
        first = right.split(" ∨ ")[0].strip("()")
        letter = "A" if "A" not in first else ("B" if "B" not in first else "C")
        # absorption: right ∨ (first ∧ letter) is the same function with more letters
        item["options"] = list(item["options"])
        item["options"][item["answer"]["option"]] = f"{right} ∨ ({first} ∧ {letter})"
        return item
    for seed in range(1, 8):
        assert _recheck(template, seed, longer), seed


def test_a_de_morgan_explanation_mentions_cancelling_nots_only_when_there_are_some():
    template = next(t for t in BOOLEAN if _slug(t) == "de-morgan")
    for item in generate(template, 7, NOW):
        inner = re.search(r"equivalent to ¬\((.+)\)\?", item["prompt"]).group(1)
        assert ("two NOTs cancel" in item["explanation"]) == ("¬" in inner), item["id"]
