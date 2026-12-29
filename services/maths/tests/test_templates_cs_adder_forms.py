"""More D type flip-flop and adder forms on OCR H446 1.4.3 (e), toward 10 families (lead: topics
furthest below 10 first).

Two new kinds of question, each its own look-alike family and its own opening: how many full
adders in a 4-bit chain give a carry out, and Q after each rising edge when D is given as a
timeline. Answers come from the CS engine or a timeline walk; each recheck works the answer out
again another way. These tests check every question themselves and break items the way each
engine-record statement rules out, expecting the recheck to catch it.
"""
import re
from collections import Counter

import pytest

from app.templates.alevel_cs import LOOK_ALIKE, TEMPLATES
from app.templates.core import cross_check, draw_params, generate, make_item

NOW = "2026-12-15T00:00:00Z"
TOPIC = "alevel-cs-ocr-1-4-3-e"
FORMS = {"adder-chain-carries": "cs-adder-chain-carries",
         "flip-flop-timeline": "cs-flip-flop-timeline"}
RECORDS = {
    "adder-chain-carries": "the answer is the number of adders whose carry out is 1, and each "
                           "adder's bits, carry in, sum and carry out the explanation gives are "
                           "right.",
    "flip-flop-timeline": "each bit of the answer is D at that rising edge, D holds no pulse that "
                          "starts and ends between two rising edges unless the explanation names "
                          "it, and every value of Q and D the explanation gives is right.",
}
EDGES = (2, 4, 6, 8)
CHAIN = (r"Four full adders are chained to add the 4-bit numbers A = ([01]{4}) and B = ([01]{4})"
         r": the rightmost adder adds the rightmost bits with carry in 0, and each adder's carry "
         r"out is the carry in of the adder to its left\. How many of the four adders give a "
         r"carry out of 1\?")
TIMELINE = (r"Q of a D type flip-flop is ([01]) before the first rising edge of the clock\. The "
            r"clock has rising edges at t = 2, 4, 6 and 8; at each rising edge Q takes the value "
            r"D has at that moment, and between rising edges Q holds its value\. D is ([01]) at "
            r"t = 0 and changes value only at t = (.+)\. What is Q just after each of the four "
            r"rising edges\? Give the four values as bits, first edge first \(for example "
            r"(\d{4})\)\.")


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


def _times(text):
    return [float(t) for t in re.split(r", | and ", text)]


def test_the_two_forms_exist_each_in_its_own_family():
    assert len(NEW) == len(FORMS)
    for template in NEW:
        assert template.look_alike == FORMS[_slug(template)]
        assert LOOK_ALIKE[FORMS[_slug(template)]] == (_slug(template),)


def test_every_adder_and_flip_flop_question_kind_opens_differently():
    on_topic = [t for t in TEMPLATES if t.topic == TOPIC]
    openings = {_opening(make_item(t, 1, NOW)["prompt"]) for t in on_topic}
    assert len(on_topic) == 4 and len(openings) == 4, openings


@pytest.mark.parametrize("slug", FORMS)
def test_every_item_cites_ocr_declares_how_the_part_works_and_waits(slug):
    for item in generate(_template(slug), 7, NOW):
        assert "\n" not in item["prompt"]
        ocr = item["citations"][0]
        assert ocr["source_type"] == "location" and "1.4.3(e)" in ocr["location"]
        statements = [f["statement"] for f in item["facts"]]
        start = "A full adder" if slug.startswith("adder") else "A D type flip-flop"
        assert any(s.startswith(start) for s in statements), statements
        assert item["needs_human_approval"] is True


@pytest.mark.parametrize("slug", FORMS)
def test_each_engine_record_says_exactly_what_its_recheck_established(slug):
    for item in generate(_template(slug), 3, NOW):
        [engine] = [c for c in item["verification"]["checks"] if c["name"] == "maths-engine"]
        assert engine["tool"] == "revisionden-cs-engine"
        assert engine["notes"].endswith("The recheck established that " + RECORDS[slug])


# ---- adder-chain-carries ----

def _carries(a, b):
    carry, count = 0, 0
    for x, y in zip(reversed(a), reversed(b)):
        carry = int(int(x) + int(y) + carry >= 2)
        count += carry
    return count


def test_the_answer_is_how_many_adders_carry():
    for item in generate(_template("adder-chain-carries"), 7, NOW):
        a, b = re.fullmatch(CHAIN, item["prompt"]).groups()
        assert item["answer"]["accepted"] == [str(_carries(a, b))], item["id"]


def test_the_answers_cover_0_to_4_and_none_is_more_than_twice_as_common():
    # Lead 2026-12-15: spread the answers so no count can be guessed.
    counts = Counter(i["answer"]["accepted"][0] for i in generate(_template("adder-chain-carries"),
                                                                 7, NOW))
    assert set(counts) == {"0", "1", "2", "3", "4"}, counts
    assert max(counts.values()) <= 2 * min(counts.values()), counts


def test_no_two_adder_questions_add_the_same_pair():
    pairs = [frozenset(re.fullmatch(CHAIN, i["prompt"]).groups())
             for i in generate(_template("adder-chain-carries"), 7, NOW)]
    assert len(set(pairs)) == len(pairs)


@pytest.mark.parametrize("seed", range(1, 6))
def test_a_wrong_count_or_adder_value_is_caught(seed):
    def more(item):
        return {**item, "answer": {"accepted": [str((int(item["answer"]["accepted"][0]) + 1) % 5)]}}

    def flip_sum(item):
        text = re.sub(r"sum ([01])", lambda m: f"sum {1 - int(m.group(1))}", item["explanation"],
                      count=1)
        return {**item, "explanation": text}
    template = _template("adder-chain-carries")
    assert _recheck(template, seed, more)
    assert _recheck(template, seed, flip_sum)


def test_the_adder_answer_comes_from_the_cs_engine(monkeypatch):
    # The writer uses app.cs.logic.full_adder; the recheck adds the bits itself.
    from app.cs import logic
    from app.templates.core import GenerationError
    monkeypatch.setattr(logic, "full_adder", lambda a, b, c: (1 - (a ^ b ^ c), 1 - (a & b | c & (a ^ b))))
    for seed in range(1, 8):
        with pytest.raises(GenerationError):
            make_item(_template("adder-chain-carries"), seed, NOW)


# ---- flip-flop-timeline ----

def _d_at(d0, toggles, t):
    return d0 ^ (sum(x < t for x in toggles) % 2)


def _hidden(toggles):
    """Pulses of D that start and end between two rising edges, so Q never shows them."""
    ordered = sorted(toggles)
    return [(x, y) for x, y in zip(ordered, ordered[1:])
            if not any(x < e < y for e in EDGES)]


def test_q_after_each_edge_is_d_at_that_edge():
    for item in generate(_template("flip-flop-timeline"), 7, NOW):
        _, d0, times, _ = re.fullmatch(TIMELINE, item["prompt"]).groups()
        expected = "".join(str(_d_at(int(d0), _times(times), e)) for e in EDGES)
        assert item["answer"]["accepted"] == [expected], item["id"]


def test_every_timeline_states_q_before_the_first_edge_and_hides_a_pulse():
    # Lead 2026-12-15: the start of Q is never left unstated.
    for item in generate(_template("flip-flop-timeline"), 7, NOW):
        q0, _, times, example = re.fullmatch(TIMELINE, item["prompt"]).groups()
        assert q0 in "01"
        assert _hidden(_times(times)), times
        assert all(t not in EDGES for t in _times(times))  # D never changes on an edge
        assert example != item["answer"]["accepted"][0]


def test_no_two_timelines_are_the_same_and_the_answers_vary():
    items = generate(_template("flip-flop-timeline"), 7, NOW)
    shapes = [re.fullmatch(TIMELINE, i["prompt"]).groups()[:3] for i in items]
    assert len(set(shapes)) == len(shapes)
    assert len({i["answer"]["accepted"][0] for i in items}) >= 5


@pytest.mark.parametrize("seed", range(1, 6))
def test_a_wrong_q_or_d_value_is_caught(seed):
    def flip_last(item):
        a = item["answer"]["accepted"][0]
        return {**item, "answer": {"accepted": [a[:-1] + str(1 - int(a[-1]))]}}

    def flip_d(item):
        text = re.sub(r"is ([01]) at t = 2", lambda m: f"is {1 - int(m.group(1))} at t = 2",
                      item["explanation"], count=1)
        assert text != item["explanation"]
        return {**item, "explanation": text}
    template = _template("flip-flop-timeline")
    assert _recheck(template, seed, flip_last)
    assert _recheck(template, seed, flip_d)


@pytest.mark.parametrize("seed", range(1, 6))
def test_a_changed_start_of_q_or_example_in_the_question_is_caught(seed):
    def flip_q0(item):
        q0 = re.fullmatch(TIMELINE, item["prompt"]).group(1)
        prompt = item["prompt"].replace(f"flip-flop is {q0} before", f"flip-flop is {1 - int(q0)} before")
        return {**item, "prompt": prompt}

    def other_example(item):
        return {**item, "prompt": item["prompt"].replace("(for example 0101)", "(for example 1010)")}
    template = _template("flip-flop-timeline")
    assert _recheck(template, seed, flip_q0)
    assert _recheck(template, seed, other_example)


def test_the_explanation_starts_from_the_stated_q():
    for item in generate(_template("flip-flop-timeline"), 7, NOW):
        q0 = re.fullmatch(TIMELINE, item["prompt"]).group(1)
        assert item["explanation"].startswith(f"Q is {q0} before the first edge."), item["explanation"]
