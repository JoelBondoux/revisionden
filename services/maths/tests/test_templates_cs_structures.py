"""A-Level Computer Science templates (OCR H446), strand 6b: linked lists and hash tables, 1.4.2 (c).

Every question states its conventions: a linked list's table of places, each used place's data and
pointer, the start pointer, null ends the list, items kept in alphabetical order, a new item in the
lowest-numbered free place; a hash table's size, key MOD size, and linear probing that wraps from
the last place to place 0. Answers come from the CS engine (app/cs/structures); each recheck reads
the table back from the question and works it out by its own second method. These tests break
items the way each engine-record statement rules out and expect the recheck to catch it.
"""
import re

import pytest

from app.cs import structures
from app.templates import build
from app.templates.alevel_cs import TEMPLATES
from app.templates.alevel_cs_structures import parse_hash, parse_list
from app.templates.core import cross_check, draw_params, generate, make_item

NOW = "2026-12-10T00:00:00Z"
TOPIC = "alevel-cs-ocr-1-4-2-c"
DFE_QUOTE = "the concept of data type, including primitive data types and complex data structures"
RECORDS = {
    "list-traverse": "the items are in list order, and the places the explanation follows are the "
                     "ones the pointers give.",
    "list-insert": "the pointer is right, and the neighbours, the free place and the old pointer "
                   "the explanation gives are right.",
    "list-delete": "the pointer is right, and the item before and the pointer it takes over that "
                   "the explanation gives are right.",
    "hash-place": "the key is in that place, and every place the explanation says it tried and "
                  "found taken is right.",
    "hash-search": "the search examines that many places, and the places the explanation lists "
                   "are the ones it examines, in order.",
}
# The strand 6b forms; the later forms have their own tests (test_templates_cs_structures_forms).
STRUCTURES = [t for t in TEMPLATES if t.topic == TOPIC and t.id[len(TOPIC) + 1:] in RECORDS]
LISTS = ("list-traverse", "list-insert", "list-delete")


def _slug(template):
    return template.id[len(template.topic) + 1:]


def _recheck(template, seed, change):
    return cross_check(template, draw_params(template, seed), change(make_item(template, seed, NOW)))


def test_structures_has_its_five_templates_and_about_thirty_five_items():
    assert {_slug(t) for t in STRUCTURES} == set(RECORDS)
    assert len(STRUCTURES) * build.COURSES["alevel-cs"].count >= 35


@pytest.mark.parametrize("template", STRUCTURES, ids=lambda t: t.id)
def test_every_question_states_its_conventions(template):
    for item in generate(template, 7, NOW):
        prompt = item["prompt"]
        assert "\n" not in prompt and prompt.endswith(("?", "."))
        if _slug(template) in LISTS:
            assert "A pointer of null marks the end of the list." in prompt
            assert re.search(r"The start pointer is \d\.", prompt)
            if _slug(template) != "list-traverse":
                assert "alphabetical order" in prompt
            if _slug(template) == "list-insert":
                assert "lowest-numbered free place" in prompt
        else:
            assert re.search(r"hash table of (7|11) places", prompt)
            assert "MOD" in prompt and "next free place" in prompt and "wrapping" in prompt


@pytest.mark.parametrize("template", STRUCTURES, ids=lambda t: t.id)
def test_citations_are_the_ocr_location_and_the_dfe_data_structures_line(template):
    for item in generate(template, 2, NOW):
        ocr, dfe = item["citations"]
        assert "ocr.org.uk" in ocr["url"] and ocr["source_type"] == "location"
        assert "1.4.2(c)" in ocr["location"] and "quote" not in ocr
        assert dfe["source_type"] == "dfe_subject_content" and dfe["quote"] == DFE_QUOTE


@pytest.mark.parametrize("template", STRUCTURES, ids=lambda t: t.id)
def test_every_item_declares_how_the_structure_works_and_waits_for_approval(template):
    for item in generate(template, 2, NOW):
        assert item["facts"] and item["needs_human_approval"] is True
        for fact in item["facts"]:
            assert fact["statement"] not in item["hint"]


@pytest.mark.parametrize("template", STRUCTURES, ids=lambda t: t.id)
def test_each_engine_record_says_exactly_what_its_recheck_established(template):
    for item in generate(template, 3, NOW):
        [engine] = [c for c in item["verification"]["checks"] if c["name"] == "maths-engine"]
        assert engine["tool"] == "revisionden-cs-engine"
        assert "services/maths/app/cs/structures" in engine["notes"]
        assert engine["notes"].endswith("The recheck established that " + RECORDS[_slug(template)])


@pytest.mark.parametrize("template", STRUCTURES, ids=lambda t: t.id)
def test_the_answer_matches_the_engine(template):
    for item in generate(template, 7, NOW):
        slug, first, prompt = _slug(template), item["answer"]["accepted"][0], item["prompt"]
        if slug == "list-traverse":
            assert first == ", ".join(parse_list(prompt).traverse())
        elif slug == "list-insert":
            ll = parse_list(prompt)
            new, before = re.search(r"(\w+) is added .+ place holding (\w+)", prompt).groups()
            ll.insert_in_order(new)
            index = next(i for i, (d, _) in ll.nodes.items() if d == before)
            assert first == str(ll.nodes[index][1])
        elif slug == "list-delete":
            ll = parse_list(prompt)
            gone, before = re.search(r"(\w+) is deleted .+ place holding (\w+)", prompt).groups()
            ll.delete(gone)
            index = next(i for i, (d, _) in ll.nodes.items() if d == before)
            nxt = ll.nodes[index][1]
            assert first == ("null" if nxt is None else str(nxt))
        else:
            keys, size, target = parse_hash(prompt)
            table = structures.hash_insert(keys, size)
            if slug == "hash-place":
                assert first == str(table.index(target))
            else:
                assert first == str(structures.probes(table, target))


def test_traversal_order_is_neither_alphabetical_nor_place_order():
    for template in STRUCTURES:
        if _slug(template) != "list-traverse":
            continue
        for item in generate(template, 7, NOW):
            ll = parse_list(item["prompt"])
            order = ll.traverse()
            assert order != sorted(order)
            assert order != [ll.nodes[i][0] for i in sorted(ll.nodes)]


def test_hash_questions_need_at_least_one_collision_on_the_way():
    for template in STRUCTURES:
        if _slug(template) in LISTS:
            continue
        for item in generate(template, 7, NOW):
            keys, size, target = parse_hash(item["prompt"])
            assert structures.probes(structures.hash_insert(keys, size), target) >= 2


def _wrong_answer(item):
    item = dict(item)
    first = item["answer"]["accepted"][0]
    if first == "null":
        wrong = ["0"]
    elif first.isdigit():
        wrong = [str(int(first) + 1)]
    else:
        parts = first.split(", ")
        rotated = parts[1:] + parts[:1]
        wrong = [", ".join(rotated), ",".join(rotated)]
    item["answer"] = {"accepted": wrong}
    return item


@pytest.mark.parametrize("template", STRUCTURES, ids=lambda t: t.id)
def test_the_answer_is_backed_by_the_recheck(template):
    for seed in range(1, 8):
        assert _recheck(template, seed, _wrong_answer), seed


def _wrong_working(item):
    """Change the first number the explanation's working gives, before its final clause."""
    item = dict(item)
    head, sep, tail = item["explanation"].rpartition(", so ")
    m = re.search(r"\d+", head)
    head = head[:m.start()] + str((int(m.group()) + 1) % 7) + head[m.end():]
    item["explanation"] = head + sep + tail
    return item


@pytest.mark.parametrize("template", STRUCTURES, ids=lambda t: t.id)
def test_the_working_the_explanation_gives_is_backed_by_the_recheck(template):
    for seed in range(1, 8):
        assert _recheck(template, seed, _wrong_working), seed


def _changed_question(item):
    """Change the first number in the question (a pointer, the start or a key)."""
    item = dict(item)
    prompt = item["prompt"]
    m = re.search(r"(?:pointer |start pointer is |keys )(\d+)", prompt)
    item["prompt"] = prompt[:m.start(1)] + str(int(m.group(1)) + 1) + prompt[m.end(1):]
    return item


@pytest.mark.parametrize("template", STRUCTURES, ids=lambda t: t.id)
def test_a_question_that_disagrees_with_its_answer_is_caught(template):
    for seed in range(1, 8):
        assert _recheck(template, seed, _changed_question), seed


def test_a_hint_never_contains_the_answer():
    for template in STRUCTURES:
        for item in generate(template, 7, NOW):
            answer = item["answer"]["accepted"][0]
            assert not re.search(rf"\b{re.escape(answer)}\b", item["hint"]), (template.id, answer)
