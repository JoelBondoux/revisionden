"""More compression forms on OCR H446 1.3.1 (b), toward 10 families (lead: topics furthest below
10 first).

Four new kinds of question, each its own look-alike family and its own opening: spot the wrong pair
in a student's run length encoding, pick the one text that run length encoding makes smaller,
build a dictionary from a text and encode with it, and count the bytes dictionary coding saves.
Every question states the convention it uses; answers come from the CS engine
(app/cs/compression) and each recheck works the answer out again by its own method. These tests
break items the way each engine-record statement rules out and expect the recheck to catch it.
"""
import re

import pytest

from app.cs import compression
from app.templates.alevel_cs import LOOK_ALIKE, TEMPLATES
from app.templates.core import cross_check, draw_params, generate, make_item

NOW = "2026-12-15T00:00:00Z"
TOPIC = "alevel-cs-ocr-1-3-1-b"
FORMS = {
    "rle-wrong-pair": "cs-rle-wrong-pair",
    "rle-which-shorter": "cs-rle-which-shorter",
    "dict-build": "cs-dict-build",
    "dict-saving": "cs-dict-saving",
}
RECORDS = {
    "rle-wrong-pair": "exactly one pair of the student's encoding differs from the right "
                      "encoding, that pair is the answer, and the right encoding the explanation "
                      "gives is right.",
    "rle-which-shorter": "exactly one of the texts takes fewer bytes once encoded, it is the "
                         "marked option, and each size the explanation gives is right.",
    "dict-build": "the dictionary the explanation gives numbers the text's words in the order "
                  "they first appear, and the numbers are right and in order.",
    "dict-saving": "that many bytes are saved, and the letter and word counts the explanation "
                   "gives are right.",
}
RLE_CONVENTION = "followed by the character, so XXX becomes 3X"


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


def test_the_four_forms_exist_each_in_its_own_family():
    assert len(NEW) == len(FORMS)
    for template in NEW:
        assert template.look_alike == FORMS[_slug(template)]
        assert LOOK_ALIKE[FORMS[_slug(template)]] == (_slug(template),)


def test_every_compression_question_kind_opens_differently():
    on_topic = [t for t in TEMPLATES if t.topic == TOPIC]
    families = {}
    for t in on_topic:
        families.setdefault(_opening(make_item(t, 1, NOW)["prompt"]), set()).add(t.look_alike)
    assert len(on_topic) >= 9
    assert all(len(f) == 1 for f in families.values()), families


@pytest.mark.parametrize("slug", FORMS)
def test_every_question_states_its_convention_and_cites_the_ocr_location(slug):
    template = _template(slug)
    for item in generate(template, 7, NOW):
        prompt = item["prompt"]
        assert "\n" not in prompt and prompt.endswith(("?", "."))
        if slug.startswith("rle"):
            assert RLE_CONVENTION in prompt
        else:
            assert "counting from 1" in prompt or "from 1" in prompt
        if slug in ("rle-which-shorter", "dict-saving"):
            assert "one byte" in prompt
        [ocr] = item["citations"]
        assert ocr["source_type"] == "location" and "1.3.1(b)" in ocr["location"]


@pytest.mark.parametrize("slug", FORMS)
def test_every_item_declares_how_the_method_works_and_waits_for_approval(slug):
    for item in generate(_template(slug), 2, NOW):
        assert item["facts"] and item["needs_human_approval"] is True
        word = "Run length" if slug.startswith("rle") else "Dictionary coding"
        assert all(f["statement"].startswith(word) for f in item["facts"])
        for fact in item["facts"]:
            assert fact["statement"] not in item["hint"]


@pytest.mark.parametrize("slug", FORMS)
def test_each_engine_record_says_exactly_what_its_recheck_established(slug):
    for item in generate(_template(slug), 3, NOW):
        [engine] = [c for c in item["verification"]["checks"] if c["name"] == "maths-engine"]
        assert engine["tool"] == "revisionden-cs-engine"
        assert "services/maths/app/cs/compression" in engine["notes"]
        assert engine["notes"].endswith("The recheck established that " + RECORDS[slug])


def _pairs(encoded):
    return [encoded[i:i + 2] for i in range(0, len(encoded), 2)]


def test_the_wrong_pair_is_the_one_pair_that_differs_from_the_engines_encoding():
    for item in generate(_template("rle-wrong-pair"), 7, NOW):
        text, student = re.search(r"encoded ([A-E]+) as ([1-9A-E]+)", item["prompt"]).groups()
        right = compression.rle_encode(text)
        wrong = [s for s, r in zip(_pairs(student), _pairs(right)) if s != r]
        assert len(_pairs(student)) == len(_pairs(right)) and len(wrong) == 1
        assert item["answer"]["accepted"][0] == wrong[0]
        assert _pairs(student).count(wrong[0]) == 1
        assert wrong[0][1] in text and wrong[0][0] in "123456789"


def test_exactly_one_text_is_made_smaller_and_it_is_the_marked_option():
    for item in generate(_template("rle-which-shorter"), 7, NOW):
        assert item["type"] == "multiple_choice" and len(set(item["options"])) == 3
        assert item["prompt"].endswith(f"{item['options'][0]}, {item['options'][1]} or "
                                       f"{item['options'][2]}?")
        smaller = [i for i, t in enumerate(item["options"]) if compression.rle_bytes(t) < len(t)]
        assert smaller == [item["answer"]["option"]]


def test_the_built_dictionary_encodes_the_text_in_first_seen_order():
    for item in generate(_template("dict-build"), 7, NOW):
        text = re.search(r"from the text \"([a-z ]+)\"", item["prompt"]).group(1)
        words = compression.dict_build(text)
        assert item["answer"]["accepted"][0] == " ".join(
            map(str, compression.dict_encode(text, words)))
        assert 3 <= len(words) <= 5 and len(words) < len(text.split())


def test_dictionary_saving_is_letters_less_words():
    for item in generate(_template("dict-saving"), 7, NOW):
        text = re.search(r"the text \"([a-z ]+)\"", item["prompt"]).group(1)
        saved = len(text.replace(" ", "")) - len(text.split())
        assert saved > 0 and item["answer"]["accepted"][0] == str(saved)


def _wrong_answer(item):
    item = dict(item)
    if "option" in item["answer"]:
        item["answer"] = {"option": (item["answer"]["option"] + 1) % len(item["options"])}
        return item
    first = item["answer"]["accepted"][0]
    if first.isdigit():
        wrong = str(int(first) + 1)
    elif " " in first:
        parts = first.split()
        wrong = " ".join(parts[1:] + parts[:1]) if len(set(parts)) > 1 else first + " 1"
    else:  # a pair such as 4B: change its count
        wrong = str(int(first[0]) % 9 + 1) + first[1:]
    item["answer"] = {"accepted": [wrong]}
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
    head = head[:m.start()] + str(int(m.group()) % 9 + 1) + head[m.end():]
    item["explanation"] = head + sep + tail
    return item


@pytest.mark.parametrize("slug", FORMS)
def test_the_working_the_explanation_gives_is_backed_by_the_recheck(slug):
    for seed in range(1, 8):
        assert _recheck(_template(slug), seed, _wrong_working), seed


def _changed_question(item):
    """Change the text the question gives, keeping the answer."""
    item = dict(item)
    if "options" in item:
        options = list(item["options"])
        marked = item["answer"]["option"]
        options[marked] = options[marked][0] + options[marked]  # one more character, first run
        item["options"] = options
        item["prompt"] = item["prompt"].replace(item["options"][marked][1:],
                                                item["options"][marked], 1)
        return item
    prompt = item["prompt"]
    m = re.search(r"encoded ([A-E]+) as", prompt)
    if m:
        text = m.group(1)
        item["prompt"] = prompt[:m.start(1)] + text[0] + prompt[m.start(1):]
        return item
    m = re.search(r"the text \"([a-z]+) ", prompt)
    item["prompt"] = prompt[:m.start(1)] + "box" + prompt[m.end(1):] if m.group(1) != "box" else (
        prompt[:m.start(1)] + "cup" + prompt[m.end(1):])
    return item


@pytest.mark.parametrize("slug", FORMS)
def test_a_question_that_disagrees_with_its_answer_is_caught(slug):
    for seed in range(1, 8):
        assert _recheck(_template(slug), seed, _changed_question), seed


@pytest.mark.parametrize("slug", FORMS)
def test_a_hint_never_contains_the_answer(slug):
    for item in generate(_template(slug), 7, NOW):
        if "accepted" in item["answer"]:
            assert item["answer"]["accepted"][0] not in item["hint"]
        else:
            assert item["options"][item["answer"]["option"]] not in item["hint"]
