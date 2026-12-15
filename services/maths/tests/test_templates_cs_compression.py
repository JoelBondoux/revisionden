"""A-Level Computer Science templates (OCR H446), strand 6a: compression, 1.3.1 (b).

Run length encoding and dictionary coding. Every question states the convention it uses (a run is
written as its length then its character, so XXX is 3X; one byte for each count and character;
dictionary numbers count from 1). Answers come from the CS engine (app/cs/compression); each
recheck reads the text back from the question and works it out by its own regular expressions or
lookup. These tests break items the way each engine-record statement rules out and expect the
recheck to catch it.
"""
import re

import pytest

from app.cs import compression
from app.templates import build
from app.templates.alevel_cs import TEMPLATES
from app.templates.alevel_cs_compression import parse_dictionary
from app.templates.core import cross_check, draw_params, generate, make_item

NOW = "2026-12-10T00:00:00Z"
TOPIC = "alevel-cs-ocr-1-3-1-b"
RECORDS = {
    "rle-encode": "the encoded form is right, and the runs the explanation lists are the text's "
                  "runs in order.",
    "rle-decode": "the decoded text is right, and each pair the explanation expands is expanded "
                  "correctly.",
    "rle-saving": "that many bytes are saved, and the run count and both sizes the explanation "
                  "gives are right.",
    "dict-encode": "the numbers are right and in order, and each word's number the explanation "
                   "gives matches the dictionary.",
    "dict-decode": "the decoded text is right, and each number's word the explanation gives "
                   "matches the dictionary.",
}
# The strand 6a forms; the later forms have their own tests (test_templates_cs_compression_forms).
COMPRESSION = [t for t in TEMPLATES if t.topic == TOPIC and t.id[len(TOPIC) + 1:] in RECORDS]
RLE = ("rle-encode", "rle-decode", "rle-saving")
CONVENTION = "followed by the character, so XXX becomes 3X"


def _slug(template):
    return template.id[len(template.topic) + 1:]


def _recheck(template, seed, change):
    return cross_check(template, draw_params(template, seed), change(make_item(template, seed, NOW)))


def test_compression_has_its_five_templates_and_about_thirty_five_items():
    assert {_slug(t) for t in COMPRESSION} == set(RECORDS)
    assert len(COMPRESSION) * build.COURSES["alevel-cs"].count >= 35


@pytest.mark.parametrize("template", COMPRESSION, ids=lambda t: t.id)
def test_every_question_states_its_convention(template):
    for item in generate(template, 7, NOW):
        prompt = item["prompt"]
        assert "\n" not in prompt and prompt.endswith(("?", "."))
        if _slug(template) in RLE:
            assert CONVENTION in prompt
            assert "X" not in re.sub(r"XXX becomes 3X", "", prompt)
        else:
            assert re.search(r"The dictionary is 1 \w+, 2 \w+, ", prompt)
        if _slug(template) == "rle-saving":
            assert "one byte" in prompt
        if " " in item["answer"]["accepted"][0] and _slug(template) == "dict-encode":
            assert "separated by spaces" in prompt


@pytest.mark.parametrize("template", COMPRESSION, ids=lambda t: t.id)
def test_citations_are_the_ocr_location_only(template):
    for item in generate(template, 2, NOW):
        [ocr] = item["citations"]
        assert "ocr.org.uk" in ocr["url"] and ocr["source_type"] == "location"
        assert "quote" not in ocr and "1.3.1(b)" in ocr["location"]


@pytest.mark.parametrize("template", COMPRESSION, ids=lambda t: t.id)
def test_every_item_declares_how_the_method_works_and_waits_for_approval(template):
    for item in generate(template, 2, NOW):
        assert item["facts"] and item["needs_human_approval"] is True
        for fact in item["facts"]:
            assert fact["statement"] not in item["hint"]


@pytest.mark.parametrize("template", COMPRESSION, ids=lambda t: t.id)
def test_each_engine_record_says_exactly_what_its_recheck_established(template):
    for item in generate(template, 3, NOW):
        [engine] = [c for c in item["verification"]["checks"] if c["name"] == "maths-engine"]
        assert engine["tool"] == "revisionden-cs-engine"
        assert "services/maths/app/cs/compression" in engine["notes"]
        assert engine["notes"].endswith("The recheck established that " + RECORDS[_slug(template)])


def _text(prompt):
    return re.search(r"(?:Encode|Decode|by encoding) ([A-E0-9]+)\b", prompt).group(1)


@pytest.mark.parametrize("template", COMPRESSION, ids=lambda t: t.id)
def test_the_answer_matches_the_engine(template):
    for item in generate(template, 7, NOW):
        slug, first = _slug(template), item["answer"]["accepted"][0]
        if slug == "rle-encode":
            assert first == compression.rle_encode(_text(item["prompt"]))
        elif slug == "rle-decode":
            assert first == compression.rle_decode(_text(item["prompt"]))
        elif slug == "rle-saving":
            text = _text(item["prompt"])
            assert first == str(len(text) - compression.rle_bytes(text))
        else:
            dictionary = parse_dictionary(item["prompt"])
            given = re.search(r"(?:Encode the text|Decode) \"([^\"]+)\"", item["prompt"]).group(1)
            if slug == "dict-encode":
                assert first == " ".join(map(str, compression.dict_encode(given, dictionary)))
            else:
                assert first == compression.dict_decode([int(n) for n in given.split()],
                                                        dictionary)


def test_rle_texts_have_three_to_five_runs_and_saving_is_positive():
    for template in COMPRESSION:
        if _slug(template) not in RLE:
            continue
        for item in generate(template, 7, NOW):
            text = _text(item["prompt"])
            if _slug(template) == "rle-decode":
                text = compression.rle_decode(text)
            assert 3 <= len(compression.runs(text)) <= 5
            if _slug(template) == "rle-saving":
                assert int(item["answer"]["accepted"][0]) > 0


def _wrong_answer(item):
    item = dict(item)
    first = item["answer"]["accepted"][0]
    if first.isdigit():
        wrong = str(int(first) + 1)
    elif " " in first and first.replace(" ", "").isdigit():
        parts = first.split()
        wrong = " ".join(parts[1:] + parts[:1]) if len(set(parts)) > 1 else first + " 1"
    elif " " in first:
        words = first.split()
        wrong = " ".join(words[1:] + words[:1]) if len(set(words)) > 1 else first + " " + first
    else:
        wrong = first[1:] + first[0] if len(set(first)) > 1 else first + first[0]
    item["answer"] = {"accepted": [wrong]}
    return item


@pytest.mark.parametrize("template", COMPRESSION, ids=lambda t: t.id)
def test_the_answer_is_backed_by_the_recheck(template):
    for seed in range(1, 8):
        assert _recheck(template, seed, _wrong_answer), seed


def _wrong_working(item):
    """Change the first number the explanation's working gives (a run length, a pair's count, a
    size or a dictionary number) before its final clause."""
    item = dict(item)
    text = item["explanation"]
    head, sep, tail = text.rpartition(", so ")
    m = re.search(r"\d+", head)
    if m:
        head = head[:m.start()] + str(int(m.group()) % 9 + 1) + head[m.end():]
    else:  # rle-encode lists runs: lengthen the first run by one character
        head = re.sub(r"\b([A-E])(\1*)\b", lambda x: x.group(0) + x.group(1), head, count=1)
    item["explanation"] = head + sep + tail
    return item


@pytest.mark.parametrize("template", COMPRESSION, ids=lambda t: t.id)
def test_the_working_the_explanation_gives_is_backed_by_the_recheck(template):
    for seed in range(1, 8):
        assert _recheck(template, seed, _wrong_working), seed


def _changed_question(item):
    """Change the text, code or numbers the question gives, keeping the answer."""
    item = dict(item)
    prompt = item["prompt"]
    m = re.search(r"(Encode|Decode|by encoding) ([A-E0-9]+)\b", prompt)
    if m:
        old = m.group(2)
        new = old[:-1] + ("B" if old[-1] != "B" else "C") if not old[-1].isdigit() else old
        if old[0].isdigit():  # an encoded form: change the first count
            new = str(int(old[0]) % 9 + 1) + old[1:]
        item["prompt"] = prompt[:m.start(2)] + new + prompt[m.end(2):]
    else:
        item["prompt"] = re.sub(r"The dictionary is 1 (\w+), 2 (\w+),", r"The dictionary is 1 \2, 2 \1,",
                                prompt)
    return item


@pytest.mark.parametrize("template", COMPRESSION, ids=lambda t: t.id)
def test_a_question_that_disagrees_with_its_answer_is_caught(template):
    for seed in range(1, 8):
        assert _recheck(template, seed, _changed_question), seed


def test_a_hint_never_contains_the_answer():
    for template in COMPRESSION:
        for item in generate(template, 7, NOW):
            answer = item["answer"]["accepted"][0]
            assert answer not in item["hint"], (template.id, answer)


def test_dictionaries_hold_five_different_everyday_words():
    for template in COMPRESSION:
        if _slug(template) in RLE:
            continue
        for item in generate(template, 7, NOW):
            words = parse_dictionary(item["prompt"])
            assert len(words) == 5 and len(set(words)) == 5
