"""A-Level Computer Science templates (OCR H446): strand 1 (data representation) and strand 2
(Boolean algebra).

Answers come from the CS engine (app/cs) and each instance is rechecked by a second method.
"""
import json
import re
from collections import Counter
from dataclasses import replace
from fractions import Fraction
from pathlib import Path

import pytest

from app.templates import build
from app.templates.alevel_cs import TEMPLATES
from app.templates.core import GenerationError, cross_check, draw_params, generate, make_item

NOW = "2026-11-27T00:00:00Z"
REPO = Path(__file__).resolve().parents[3]
TREE = json.loads((REPO / "content/topic-trees/alevel-computer-science-ocr-h446.json").read_text())


def _leaves(nodes):
    for node in nodes:
        if "children" in node:
            yield from _leaves(node["children"])
        else:
            yield node


LEAVES = {leaf["id"]: leaf for leaf in _leaves(TREE["topics"])}


def test_there_are_enough_templates_for_about_120_items():
    assert len(TEMPLATES) * build.COURSES["alevel-cs"].count >= 110
    assert len({t.id for t in TEMPLATES}) == len(TEMPLATES)


DFE_URL = ("https://assets.publishing.service.gov.uk/media/5a7dbefb40f0b65d88634282/"
           "A_level_computer_science_subject_content.pdf")


# Lead ruling 2026-12-01: OCR is cited by location only (its leaf's citation, word for word), and
# the quoted support is the DfE subject content for computer science (Open Government Licence).
@pytest.mark.parametrize("template", TEMPLATES, ids=lambda t: t.id)
def test_each_template_cites_its_leaf_by_location_and_quotes_the_dfe_content(template):
    assert template.topic in LEAVES, template.topic
    [leaf_citation] = [c for c in LEAVES[template.topic]["citations"] if "ocr.org.uk" in c["url"]]
    if template.topic in ("alevel-cs-ocr-1-2-4-c", "alevel-cs-ocr-1-3-1-b"):
        # No DfE line covers Little Man Computer (#499) or compression (strand 6a): location
        # only, approved individually.
        [ocr] = template.citations
        assert ocr["source_type"] == "location" and "quote" not in ocr
        return
    ocr, dfe = template.citations
    same = {k: v for k, v in leaf_citation.items() if k != "supports"}
    assert {k: v for k, v in ocr.items() if k != "supports"} == same
    assert ocr["source_type"] == "location" and "quote" not in ocr
    assert ocr["supports"] == ["question"]
    assert dfe["source_type"] == "dfe_subject_content" and dfe["url"] == DFE_URL
    assert dfe["quote"] and dfe["retrieved_at"] and dfe["supports"] == ["question"]
    if template.topic.startswith("alevel-cs-ocr-1-4-1-"):
        assert dfe["quote"] == "Number representations and bases"
    if template.topic.startswith("alevel-cs-ocr-1-4-3-"):
        assert dfe["quote"] == "Boolean algebra"
    if template.topic.startswith("alevel-cs-ocr-2-3-1-"):
        assert dfe["quote"] == "following and writing algorithms"
    if template.topic.startswith("alevel-cs-ocr-2-2-1-"):
        assert dfe["quote"] == "fundamentals of programming"


@pytest.mark.parametrize("template", TEMPLATES, ids=lambda t: t.id)
def test_items_have_the_content_item_shape(template):
    for item in generate(template, 7, NOW):
        assert item["type"] in {"short_answer", "multiple_choice", "numeric"}
        assert item["id"].startswith(template.topic + "-t-")
        assert item["hint"] and item["explanation"]
        assert 1 <= item["difficulty"] <= 5
        assert item["verification"]["status"] == "draft"
        assert item["source_ref"].startswith("OCR H446 specification")
        if item["type"] == "multiple_choice":
            assert item["options"] and "accepted" not in item["answer"]


@pytest.mark.parametrize("template", TEMPLATES, ids=lambda t: t.id)
def test_every_instance_passes_the_independent_cross_check(template):
    for seed in range(1, 31):
        assert cross_check(template, draw_params(template, seed), make_item(template, seed, NOW)) == []


# Guard (lead, 2026-11-27): an item must never rely on a convention the specification leaves
# open. Each question states its own format.
def test_every_question_states_the_conventions_it_depends_on():
    for template in TEMPLATES:
        for item in generate(template, 7, NOW):
            prompt = item["prompt"]
            if "floating point" in prompt:
                assert "two's complement" in prompt and "mantissa" in prompt, item["id"]
                assert "bits" in prompt and "exponent" in prompt, item["id"]
            if "two's complement" in prompt or "sign and magnitude" in prompt:
                assert re.search(r"\d+-bit|\d+ bits", prompt), item["id"]
            if "shift" in prompt:
                assert re.search(r"logical|arithmetic|circular", prompt), item["id"]
            if "Karnaugh map" in prompt:
                assert "00, 01, 11, 10" in prompt, item["id"]  # Gray code order, stated
            if "truth table" in prompt:
                assert "row by row" in prompt and "top row first" in prompt, item["id"]
            if "flip-flop" in prompt:
                assert "rising edge" in prompt, item["id"]


def test_each_learning_point_has_at_least_three_items():
    counts = Counter()
    for template in TEMPLATES:
        counts[template.learning_point] += build.COURSES["alevel-cs"].count
    assert min(counts.values()) >= 3


def _broken(template, change):
    def write(params):
        return change(template.write(params))
    return replace(template, write=write)


def _wrong_answer(q):
    q = dict(q)
    if "option" in q["answer"]:
        q["answer"] = {"option": (q["answer"]["option"] + 1) % len(q["options"])}
        return q
    if "value" in q["answer"]:
        q["answer"] = {**q["answer"], "value": str(Fraction(q["answer"]["value"]) + 1)}
        return q
    first = q["answer"]["accepted"][0]
    flipped = ("1" if first[-1] == "0" else "0") if first[-1] in "01" else (
        "0" if first[-1] != "0" else "1")
    q["answer"] = {**q["answer"], "accepted": [first[:-1] + flipped]}
    return q


@pytest.mark.parametrize("template", TEMPLATES, ids=lambda t: t.id)
def test_a_wrong_answer_is_caught(template):
    with pytest.raises(GenerationError):
        make_item(_broken(template, _wrong_answer), 1, NOW)


# Program items keep their numbers in code; test_templates_cs_programs.py changes those.
WITHOUT_CODE = [t for t in TEMPLATES if "code" not in make_item(t, 1, NOW)]


@pytest.mark.parametrize("template", WITHOUT_CODE, ids=lambda t: t.id)
def test_question_text_that_disagrees_with_its_numbers_is_caught(template):
    def change(q):
        q = dict(q)
        if re.search(r"[∧∨]", q["prompt"]):  # a Boolean expression: change its first operator
            q["prompt"] = re.sub(r"[∧∨]", lambda m: "∨" if m.group() == "∧" else "∧",
                                 q["prompt"], count=1)
            return q
        if "Karnaugh map" in q["prompt"]:  # change the first cell of the map
            q["prompt"] = re.sub(r"(: )([01])", lambda m: m.group(1) + str(1 - int(m.group(2))),
                                 q["prompt"], count=1)
            return q
        # Swap the first 0 and 1 (or digits) in the question's data so it no longer matches.
        q["prompt"] = re.sub(r"\b([01]{4,})\b", lambda m: m.group(1)[::-1] if m.group(1) !=
                             m.group(1)[::-1] else m.group(1)[1:] + "1", q["prompt"], count=1) \
            if re.search(r"\b[01]{4,}\b", q["prompt"]) else re.sub(
                r"(-?\d+(?:\.\d+)?|[0-9A-F]{2,3}\b)", lambda m: _bump(m.group(1)), q["prompt"],
                count=1)
        assert q["prompt"] != template.write(_params)["prompt"], "the change did nothing"
        return q
    _params = draw_params(template, 1)
    with pytest.raises(GenerationError):
        make_item(_broken(template, change), 1, NOW)


def _bump(text):
    if re.fullmatch(r"-?\d+", text):
        return str(int(text) + 1)
    if re.fullmatch(r"-?\d+\.\d+", text):
        return text + "1"
    return "1" + text


def test_committed_cs_items_match_a_fresh_generation():
    course = build.COURSES["alevel-cs"]
    assert build.check(REPO / course.out_dir, course=course) == []


# Decision 0009: a hint or explanation that states a rule the specification does not state lists
# it in `facts`, and the item waits for individual human approval until the fact-check passes.
RULE_TEMPLATES = {
    "denary-to-twos-complement", "twos-complement-to-denary", "denary-to-sign-magnitude",
    "twos-complement-subtraction", "floating-point-to-denary", "denary-to-floating-point",
    "normalise-floating-point", "floating-point-addition", "shifts", "masks",
    # Lead ruling 2026-12-01: hexadecimal digit facts (the model check found them undeclared).
    "denary-to-hexadecimal", "hexadecimal-to-binary", "binary-to-hexadecimal",
    "hexadecimal-to-denary",
    "define-a-problem", "simplify-expression", "truth-table", "karnaugh-map-three-letters", "karnaugh-map-four-letters", "de-morgan",
    "name-the-rule", "full-adder", "d-type-flip-flop",
    "bubble-sort-pass", "bubble-sort-pass-count", "insertion-sort-pass", "quick-sort-partition",
    "binary-search-steps", "shortest-distance", "stack-contents", "circular-queue-pointers",
    "tree-traversal",
    # Strand 4 (program tracing): each item declares how OCR's pseudocode or LMC behaves.
    "for-loop-total", "while-loop-count", "if-elseif-branch", "nested-loop-count",
    "do-until-loop", "digit-sum", "array-maximum", "recursive-function", "recursive-countdown",
    "local-and-global", "by-ref-and-by-val", "function-calls", "lmc-arithmetic",
    "lmc-countdown", "lmc-bigger",
    # Strand 5a (scheduling): each item declares how its scheduling algorithm works.
    "fcfs-finish", "sjf-order", "sjf-finish", "srt-finish", "round-robin-finish",
    # Strand 5b (SQL): each item declares how SQL behaves.
    "and-count", "or-items", "like-items", "join-items", "delete-count",
    # Strand 6a (compression): each item declares how its coding method works.
    "rle-encode", "rle-decode", "rle-saving", "dict-encode", "dict-decode",
}
SOMETIMES = set()


@pytest.mark.parametrize("template", TEMPLATES, ids=lambda t: t.id)
def test_items_that_state_a_rule_list_it_as_a_fact_and_need_human_approval(template):
    item = make_item(template, 1, NOW)
    slug = template.id[len(template.topic) + 1:]
    if slug in SOMETIMES:
        if "facts" in item:
            assert item["needs_human_approval"] is True
        return
    if slug in RULE_TEMPLATES:
        assert item["facts"] and all(f["statement"] and f["ask"] for f in item["facts"])
        assert item["needs_human_approval"] is True
        for fact in item["facts"]:
            assert fact["statement"] not in item["hint"]  # the ask is neutral, not our wording
    else:
        assert "facts" not in item and "needs_human_approval" not in item


def test_the_mantissa_sign_bit_is_described_by_its_actual_value():
    for item in generate(next(t for t in TEMPLATES if t.id.endswith("floating-point-to-denary")),
                         7, NOW):
        mantissa = re.search(r"mantissa ([01]{8})", item["prompt"]).group(1)
        if mantissa[0] == "0":
            assert "worth -1" not in item["explanation"], item["id"]
        else:
            assert "worth -1" in item["explanation"], item["id"]


# Lead ruling 2026-11-27: floating point blind-answer failures go to individual review, and the
# reviewer must see that the CS engine and an independent recheck confirmed each answer.
def test_the_engine_check_says_how_a_cs_answer_was_confirmed():
    for template in TEMPLATES:
        item = make_item(template, 1, NOW)
        [engine] = [c for c in item["verification"]["checks"] if c["name"] == "maths-engine"]
        assert "CS engine" in engine["notes"] and "second method" in engine["notes"], template.id
        assert engine["tool"] == "revisionden-cs-engine"


def test_committed_cs_items_record_how_each_answer_was_confirmed():
    for path in (REPO / build.COURSES["alevel-cs"].out_dir).glob("*.json"):
        for item in json.loads(path.read_text()):
            [engine] = [c for c in item["verification"]["checks"] if c["name"] == "maths-engine"]
            assert "CS engine" in engine["notes"], item["id"]



# Codex review on #437: short answers are compared as text, so a denary answer must be marked by
# value (numeric: 1.1250 is 1.125, 034 is 34) and hexadecimal must accept 0x and a leading 0.
DENARY_RESULTS = {"binary-to-denary", "twos-complement-to-denary", "hexadecimal-to-denary",
                  "floating-point-to-denary"}
HEX_RESULTS = {"denary-to-hexadecimal", "binary-to-hexadecimal"}


@pytest.mark.parametrize("template", TEMPLATES, ids=lambda t: t.id)
def test_denary_answers_are_marked_by_value_and_hex_in_its_usual_forms(template):
    slug = template.id[len(template.topic) + 1:]
    for item in generate(template, 7, NOW):
        if slug in DENARY_RESULTS:
            assert item["type"] == "numeric", item["id"]
            assert item["verify"]["expression"] and "value" in item["answer"]
        elif slug in HEX_RESULTS:
            hexa = item["answer"]["accepted"][0]
            assert {f"0x{hexa}", f"0{hexa}"} <= set(item["answer"]["accepted"]), item["id"]
        elif not template.topic.startswith("alevel-cs-ocr-1-4-3-"):
            assert item["type"] == "short_answer", item["id"]


# Lead ruling 2026-12-01: each hexadecimal digit fact an item relies on is declared, with a
# cs_base engine proof that the engine itself passes.
HEX_TEMPLATES = [t for t in TEMPLATES if "hexadecimal" in t.id]


@pytest.mark.parametrize("template", HEX_TEMPLATES, ids=lambda t: t.id)
def test_hexadecimal_facts_are_declared_with_an_engine_proof_that_passes(template):
    from app import content_check
    for item in generate(template, 7, NOW):
        for fact in item["facts"]:
            assert fact["engine"]["kind"] == "cs_base", fact
            result = content_check.run_check(dict(fact["engine"], id="f"))
            assert result["ok"], (item["id"], fact, result)


def _hex_text(item):
    return re.search(r"hexadecimal number ([0-9A-F]+)|binary number ([01]{8}) in hex|"
                     r"denary number (\d+) in hex", item["prompt"])


def test_hexadecimal_to_binary_declares_four_bits_and_every_digit_value():
    template = next(t for t in HEX_TEMPLATES if t.id.endswith("hexadecimal-to-binary"))
    for item in generate(template, 7, NOW):
        statements = [f["statement"] for f in item["facts"]]
        assert any("exactly 4 bits" in s for s in statements), item["id"]
        text = re.search(r"hexadecimal number ([0-9A-F]{2})", item["prompt"]).group(1)
        for digit in set(text):
            assert any(s.startswith(f"The hexadecimal digit {digit} is ")
                       and format(int(digit, 16), "04b") in s for s in statements), (item["id"], digit)


@pytest.mark.parametrize("template", HEX_TEMPLATES, ids=lambda t: t.id)
def test_every_letter_digit_used_is_declared(template):
    for item in generate(template, 7, NOW):
        statements = " ".join(f["statement"] for f in item["facts"])
        answer = item["answer"].get("accepted", [None])[0] or ""
        shown = re.findall(r"[0-9A-F]{2,3}\b", item["prompt"]) + [answer]
        for digit in set("".join(shown)) & set("ABCDEF"):
            assert f"hexadecimal digit {digit}" in statements, (item["id"], digit)


@pytest.mark.parametrize("slug", ["denary-to-hexadecimal", "hexadecimal-to-denary"])
def test_a_hint_that_names_a_to_f_declares_all_six_letter_values(slug):
    template = next(t for t in HEX_TEMPLATES if t.id.endswith(slug))
    for item in generate(template, 7, NOW):
        assert "A to F" in item["hint"]
        statements = " ".join(f["statement"] for f in item["facts"])
        for digit, value in zip("ABCDEF", range(10, 16)):
            assert f"hexadecimal digit {digit} stands for {value} in denary" in statements


# Lead, 2026-12-01: the floating point intermediates an explanation states are proved by the
# recheck (with its own place-value decoder), and the engine record says exactly that.
FP_RECORDS = {
    "floating-point-to-denary": "the answer is the value of the mantissa and exponent, and the "
                                "exponent's value, the mantissa's value and the product the "
                                "explanation states are right.",
    "denary-to-floating-point": "the answer is normalised and worth the number, and the mantissa "
                                "value, power of 2 and exponent bits the explanation states are "
                                "right.",
    "normalise-floating-point": "the answer is normalised and worth the same as the question's "
                                "number, and the shifted mantissa, the exponent arithmetic and the "
                                "value the explanation states are right.",
    "floating-point-addition": "the answer is normalised and worth the sum, and the two values and "
                               "their sum that the explanation states are right.",
}


def _fp_template(slug):
    return next(t for t in TEMPLATES if t.id.endswith(slug))


@pytest.mark.parametrize("slug", list(FP_RECORDS))
def test_a_floating_point_record_says_the_intermediates_are_checked(slug):
    for item in generate(_fp_template(slug), 7, NOW):
        [engine] = [c for c in item["verification"]["checks"] if c["name"] == "maths-engine"]
        assert engine["notes"].endswith("The recheck established that " + FP_RECORDS[slug])


def _bump_first(pattern):
    """Change the first number the pattern captures in the explanation."""
    def change(item):
        item = dict(item)
        m = re.search(pattern, item["explanation"])
        old = m.group(1)
        new = str(Fraction(old) + 1) if "/" not in old else old + "1"
        new = format(float(Fraction(old) + 1), "g") if "." in old else new
        item["explanation"] = item["explanation"][:m.start(1)] + new + item["explanation"][m.end(1):]
        return item
    return change


FP_BREAKS = {
    "floating-point-to-denary": [r"The exponent [01]{4} is (-?\d+)\.",
                                 r"The mantissa [01]{8} is (-?[\d.]+)",
                                 r"= (-?[\d.]+)\.$"],
    "denary-to-floating-point": [r"= (-?[\d.]+) × 2\^", r"× 2\^(-?\d+)",
                                 r"the exponent is (-?\d+), which"],
    "normalise-floating-point": [r"The value is unchanged: (-?[\d.]+)\.",
                                 r"goes down by (\d+):", r"= (-?\d+), which is"],
    "floating-point-addition": [r"The first number is (-?[\d.]+)",
                                r"the second is (-?[\d.]+)\.", r"Their sum is (-?[\d.]+)\."],
}


@pytest.mark.parametrize("slug,pattern", [(s, p) for s, ps in FP_BREAKS.items() for p in ps])
def test_a_wrong_floating_point_intermediate_is_caught(slug, pattern):
    from app.templates.core import cross_check
    template = _fp_template(slug)
    for seed in range(1, 6):
        item = _bump_first(pattern)(make_item(template, seed, NOW))
        assert cross_check(template, draw_params(template, seed), item), (seed, pattern)


# Lead request 2026-12-10 (owner bug: near-identical questions back to back). Templates whose
# questions read alike, though they sit on different learning points, name one look-alike family,
# and their items carry it, so the app can spread them (F44).
LOOK_ALIKE = {
    "cs-trace-print": {"for-loop-total", "while-loop-count", "nested-loop-count", "do-until-loop",
                       "digit-sum", "recursive-function", "function-calls", "if-elseif-branch",
                       "recursive-countdown", "by-ref-and-by-val"},
    "cs-scheduling": {"fcfs-finish", "sjf-order", "sjf-finish", "srt-finish",
                      "round-robin-finish"},
    "cs-floating-point": {"floating-point-to-denary", "denary-to-floating-point",
                          "normalise-floating-point", "floating-point-addition"},
    "cs-sql-product": {"and-count", "or-items", "like-items", "join-items", "delete-count"},
    "cs-karnaugh": {"karnaugh-map-three-letters", "karnaugh-map-four-letters"},
    "cs-bubble-sort": {"bubble-sort-pass", "bubble-sort-pass-count"},
    "cs-lmc": {"lmc-arithmetic", "lmc-countdown", "lmc-bigger"},
    "cs-rle": {"rle-encode", "rle-decode", "rle-saving"},
    "cs-dict-coding": {"dict-encode", "dict-decode"},
}


def _family_of(slug):
    return next((f for f, slugs in LOOK_ALIKE.items() if slug in slugs), None)


@pytest.mark.parametrize("template", TEMPLATES, ids=lambda t: t.id)
def test_each_template_names_its_look_alike_family_and_its_items_carry_it(template):
    slug = template.id[len(template.topic) + 1:]
    family = _family_of(slug)
    assert template.look_alike == family
    item = make_item(template, 1, NOW)
    if family:
        assert item["look_alike"] == family
    else:
        assert "look_alike" not in item


def _opening(template):
    """The first six words with values masked, as F's stemOpening does (packages/core
    look-alikes, F44): binary of 4+ digits, uppercase hex of 2+ characters, then numbers;
    lower-cased."""
    prompt = make_item(template, 1, NOW)["prompt"]
    masked = re.sub(r"\b[01]{4,}\b", "#", prompt)
    masked = re.sub(r"\b[0-9A-F]{2,}\b", "#", masked)
    masked = re.sub(r"\d+", "#", masked).lower()
    return " ".join(masked.split()[:6])


def test_questions_that_open_alike_on_different_learning_points_share_a_family():
    by_opening = {}
    for template in TEMPLATES:
        by_opening.setdefault(_opening(template), []).append(template)
    for opening, group in by_opening.items():
        if len({t.learning_point for t in group}) > 1:
            families = {t.look_alike for t in group}
            assert len(families) == 1 and None not in families, (opening, [t.id for t in group])
