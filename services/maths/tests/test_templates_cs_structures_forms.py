"""More linked list and hash table forms on OCR H446 1.4.2 (c), toward 10 families (lead: topics
furthest below 10 first).

Four new kinds of question, each its own look-alike family and its own opening: the one wrong
pointer in an alphabetical linked list, the start pointer after a new first item is added, how
many keys linear probing moves away from their hashed place, and which key ends up in a given
place. Every question states its conventions; answers come from the CS engine (app/cs/structures)
and each recheck works the answer out again by its own method. These tests break items the way
each engine-record statement rules out and expect the recheck to catch it.
"""
import re

import pytest

from app.cs import structures
from app.templates.alevel_cs import LOOK_ALIKE, TEMPLATES
from app.templates.alevel_cs_structures import parse_list
from app.templates.core import cross_check, draw_params, generate, make_item

NOW = "2026-12-15T00:00:00Z"
TOPIC = "alevel-cs-ocr-1-4-2-c"
FORMS = {
    "list-wrong-pointer": "cs-list-wrong-pointer",
    "list-new-start": "cs-list-new-start",
    "hash-displaced": "cs-hash-displaced",
    "hash-key-in-place": "cs-hash-key-in-place",
}
RECORDS = {
    "list-wrong-pointer": "exactly one place's pointer differs from the pointer alphabetical "
                          "order needs, that place is the answer, and the order and places the "
                          "explanation gives are right.",
    "list-new-start": "the new item comes before every item, the start pointer is the "
                      "lowest-numbered free place, and the old start pointer the explanation "
                      "gives is right.",
    "hash-displaced": "that many keys are stored away from their hashed place, and each key, "
                      "hashed place and stored place the explanation gives is right.",
    "hash-key-in-place": "that key is stored in that place, and the place the explanation gives "
                         "for every key is right.",
}
FACT_START = {"list": "In a linked list", "hash": "A hash table"}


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


def _hash(prompt):
    m = re.search(r"The keys (.+?) are inserted in that order into a hash table of (\d+) places",
                  prompt)
    return [int(k) for k in re.split(r", | and ", m.group(1))], int(m.group(2))


def test_the_four_forms_exist_each_in_its_own_family():
    assert len(NEW) == len(FORMS)
    for template in NEW:
        assert template.look_alike == FORMS[_slug(template)]
        assert LOOK_ALIKE[FORMS[_slug(template)]] == (_slug(template),)


def test_every_linked_list_and_hash_table_question_kind_opens_differently():
    on_topic = [t for t in TEMPLATES if t.topic == TOPIC]
    families = {}
    for t in on_topic:
        families.setdefault(_opening(make_item(t, 1, NOW)["prompt"]), set()).add(t.look_alike)
    assert len(on_topic) >= 9
    assert all(len(f) == 1 for f in families.values()), families


@pytest.mark.parametrize("slug", FORMS)
def test_every_question_states_its_conventions_and_cites_ocr_and_the_dfe_line(slug):
    for item in generate(_template(slug), 7, NOW):
        prompt = item["prompt"]
        assert "\n" not in prompt and prompt.endswith(("?", "."))
        if slug.startswith("list"):
            assert "A pointer of null marks the end of the list." in prompt
            assert "alphabetical order" in prompt
        else:
            assert "MOD" in prompt and "next free place, wrapping" in prompt
        ocr = item["citations"][0]
        assert ocr["source_type"] == "location" and "1.4.2(c)" in ocr["location"]
        assert len(item["citations"]) == 2


@pytest.mark.parametrize("slug", FORMS)
def test_every_item_declares_how_the_structure_works_and_waits_for_approval(slug):
    for item in generate(_template(slug), 2, NOW):
        assert item["facts"] and item["needs_human_approval"] is True
        assert all(f["statement"].startswith(FACT_START[slug.split("-")[0]])
                   or f["statement"].startswith("To ") for f in item["facts"])
        for fact in item["facts"]:
            assert fact["statement"] not in item["hint"]


@pytest.mark.parametrize("slug", FORMS)
def test_each_engine_record_says_exactly_what_its_recheck_established(slug):
    for item in generate(_template(slug), 3, NOW):
        [engine] = [c for c in item["verification"]["checks"] if c["name"] == "maths-engine"]
        assert engine["tool"] == "revisionden-cs-engine"
        assert "services/maths/app/cs/structures" in engine["notes"]
        assert engine["notes"].endswith("The recheck established that " + RECORDS[slug])


def test_the_wrong_pointer_is_the_one_place_that_breaks_alphabetical_order():
    for item in generate(_template("list-wrong-pointer"), 7, NOW):
        ll = parse_list(item["prompt"])
        order = sorted(d for d, _ in ll.nodes.values())
        place = {d: i for i, (d, _) in ll.nodes.items()}
        assert ll.start == place[order[0]]
        should = {place[d]: (place[order[k + 1]] if k + 1 < len(order) else None)
                  for k, d in enumerate(order)}
        wrong = [i for i, (_, n) in ll.nodes.items() if n != should[i]]
        assert wrong == [int(item["answer"]["accepted"][0])]
        assert ll.traverse() != order  # following the pointers misses or repeats an item


def test_the_new_first_item_takes_the_lowest_free_place_and_the_start_pointer():
    for item in generate(_template("list-new-start"), 7, NOW):
        ll = parse_list(item["prompt"])
        new = re.search(r"after (\w+) is added", item["prompt"]).group(1)
        assert new < min(d for d, _ in ll.nodes.values())
        old_start = ll.start
        place = ll.insert_in_order(new)
        assert ll.start == place == int(item["answer"]["accepted"][0])
        assert ll.nodes[place][1] == old_start


def test_the_displaced_count_matches_the_engines_table():
    for item in generate(_template("hash-displaced"), 7, NOW):
        keys, size = _hash(item["prompt"])
        table = structures.hash_insert(keys, size)
        away = [k for k in keys if table.index(k) != k % size]
        assert 1 <= len(away) < len(keys)
        assert item["answer"]["accepted"][0] == str(len(away))


def test_the_key_in_the_place_matches_the_engines_table_and_was_moved_there():
    for item in generate(_template("hash-key-in-place"), 7, NOW):
        keys, size = _hash(item["prompt"])
        at = int(re.search(r"stored in place (\d+)", item["prompt"]).group(1))
        table = structures.hash_insert(keys, size)
        assert item["answer"]["accepted"][0] == str(table[at])
        assert table[at] % size != at


def _wrong_answer(item):
    item = dict(item)
    first = item["answer"]["accepted"][0]
    item["answer"] = {"accepted": [str(int(first) + 1)]}
    return item


@pytest.mark.parametrize("slug", FORMS)
def test_the_answer_is_backed_by_the_recheck(slug):
    for seed in range(1, 8):
        assert _recheck(_template(slug), seed, _wrong_answer), seed


def _wrong_working(item):
    """Change the first number the explanation's working gives, before its final clause."""
    item = dict(item)
    head, sep, tail = item["explanation"].rpartition(", so ")
    m = re.search(r"\d+", head)
    head = head[:m.start()] + str(int(m.group()) + 1) + head[m.end():]
    item["explanation"] = head + sep + tail
    return item


@pytest.mark.parametrize("slug", FORMS)
def test_the_working_the_explanation_gives_is_backed_by_the_recheck(slug):
    for seed in range(1, 8):
        assert _recheck(_template(slug), seed, _wrong_working), seed


def _changed_question(item):
    """Change the table the question gives (a pointer or a key), keeping the answer."""
    item = dict(item)
    prompt = item["prompt"]
    m = re.search(r"with pointer (\d)", prompt) or re.search(r"The keys (\d+)", prompt)
    item["prompt"] = prompt[:m.start(1)] + str(int(m.group(1)) + 1) + prompt[m.end(1):]
    return item


@pytest.mark.parametrize("slug", FORMS)
def test_a_question_that_disagrees_with_its_answer_is_caught(slug):
    for seed in range(1, 8):
        assert _recheck(_template(slug), seed, _changed_question), seed


@pytest.mark.parametrize("slug", FORMS)
def test_a_hint_never_contains_the_answer(slug):
    for item in generate(_template(slug), 7, NOW):
        assert item["answer"]["accepted"][0] not in item["hint"]
