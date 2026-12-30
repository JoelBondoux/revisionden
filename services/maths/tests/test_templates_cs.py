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
    ocr, dfe, *extra = template.citations
    # A declared fact's own source (lead 2026-12-16) may follow: OCR, location only, an appendix.
    assert all(c["source_type"] == "location" and "quote" not in c and "ocr.org.uk" in c["url"]
               and "Appendix" in c["location"] for c in extra), extra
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
    "twos-complement-subtraction", "twos-missing-subtrahend", "floating-point-to-denary",
    "denary-to-floating-point",
    "normalise-floating-point", "floating-point-addition", "floating-point-subtraction",
    "fp-align-shift", "fp-precision-loss", "fp-sum-denary", "fp-which-normalised",
    "fp-missing-exponent", "fp-same-value",
    "fp-largest-value", "fp-compare", "fp-precision-gap",
    "hexadecimal-addition", "hexadecimal-missing-addend", "shifts", "masks",
    "mask-which-op", "shift-before", "mask-design", "shift-which-way",
    # Lead ruling 2026-12-01: hexadecimal digit facts (the model check found them undeclared).
    "denary-to-hexadecimal", "hexadecimal-to-binary", "binary-to-hexadecimal",
    "hexadecimal-to-denary", "hexadecimal-largest", "hexadecimal-digit-value",
    "hexadecimal-digits-needed",
    "define-a-problem", "define-a-problem-count", "boolean-which-row", "gate-circuit-output",
    "gate-find-input", "simplify-expression", "truth-table", "karnaugh-map-three-letters", "karnaugh-map-four-letters", "de-morgan",
    "name-the-rule", "rule-apply", "rule-wrong-row", "kmap-fewest-groups", "kmap-group-term",
    "full-adder", "d-type-flip-flop", "adder-chain-carries", "flip-flop-timeline",
    "bubble-sort-pass", "bubble-sort-pass-count", "insertion-sort-pass", "quick-sort-partition",
    "binary-search-steps", "shortest-distance", "stack-contents", "circular-queue-pointers",
    "tree-traversal",
    # Strand 4 (program tracing): each item declares how OCR's pseudocode or LMC behaves.
    # 1.2.4 (c)
    "lmc-arithmetic", "lmc-countdown", "lmc-bigger", "lmc-machine-code", "lmc-mailbox-after",
    "lmc-missing-input",
    # 2.2.1 (a)
    "for-loop-total", "while-loop-count", "if-elseif-branch", "nested-loop-count", "do-until-loop",
    "digit-sum", "array-maximum", "loop-line-count", "branch-boundary",
    # 2.2.1 (b)
    "recursive-function", "recursive-countdown", "recursion-call-count", "recursion-missing-base",
    "recursion-never-stops", "recursion-waiting-calls", "recursion-unwind",
    # 2.2.1 (c)
    "local-and-global", "global-final-value", "scope-start-value", "scope-local-names",
    "scope-error-variable", "scope-which-changes",
    # 2.2.1 (d)
    "by-ref-and-by-val", "function-calls", "byref-which-param", "function-missing-arg",
    "byref-swapped-calls", "function-nested-call", "function-true-count",
    # Strand 5a (scheduling): each item declares how its scheduling algorithm works.
    "fcfs-finish", "sjf-order", "sjf-finish", "srt-finish", "round-robin-finish",
    "sched-waiting", "sched-which-algorithm", "sched-sjf-saving", "rr-switches",
    "srt-running-at",
    # Strand 5b (SQL): each item declares how SQL behaves.
    "and-count", "or-items", "like-items", "join-items", "delete-count",
    "sql-which-condition", "sql-join-town",
    # Strand 6a (compression): each item declares how its coding method works.
    "rle-encode", "rle-decode", "rle-saving", "dict-encode", "dict-decode",
    "rle-wrong-pair", "rle-which-shorter", "dict-build", "dict-saving",
    # Strand 6b (linked lists and hash tables): each item declares how its structure works.
    "list-traverse", "list-insert", "list-delete", "hash-place", "hash-search",
    "list-wrong-pointer", "list-new-start", "hash-displaced", "hash-key-in-place",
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
DENARY_RESULTS = {"binary-to-denary", "binary-leftmost-one", "twos-complement-to-denary",
                  "hexadecimal-to-denary",
                  "floating-point-to-denary", "hexadecimal-digit-value", "fp-precision-loss",
                  "fp-sum-denary", "fp-largest-value", "fp-precision-gap"}
HEX_RESULTS = {"denary-to-hexadecimal", "binary-to-hexadecimal", "hexadecimal-addition",
               "hexadecimal-missing-addend"}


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
        elif template.type == "multiple_choice":
            assert "option" in item["answer"], item["id"]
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
    "floating-point-subtraction": "the answer is normalised and worth A - B, and the two values "
                                  "and their difference that the explanation states are right.",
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
    "floating-point-subtraction": [r"^A is (-?[\d.]+)", r" and B is (-?[\d.]+)\.",
                                   r"A - B is (-?[\d.]+)\."],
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
    # 1.4.1 (g), 1.4.1 (h)
    "cs-floating-point": {"floating-point-to-denary", "denary-to-floating-point",
                          "normalise-floating-point", "floating-point-addition",
                          "floating-point-subtraction"},

    # 2.2.1 (a)
    "cs-loop-line-count": {"loop-line-count"},
    "cs-branch-boundary": {"branch-boundary"},

    # 2.2.1 (a), 2.2.1 (b), 2.2.1 (d)
    "cs-trace-print": {"for-loop-total", "while-loop-count", "nested-loop-count", "do-until-loop",
                       "digit-sum", "recursive-function", "function-calls", "if-elseif-branch",
                       "recursive-countdown", "by-ref-and-by-val"},

    # 1.2.1 (d)
    "cs-scheduling": {"fcfs-finish", "sjf-order", "sjf-finish", "srt-finish", "round-robin-finish"},
    "cs-sched-waiting": {"sched-waiting"},
    "cs-sched-which": {"sched-which-algorithm"},
    "cs-sched-saving": {"sched-sjf-saving"},
    "cs-sched-switches": {"rr-switches"},
    "cs-sched-running-at": {"srt-running-at"},

    # 1.2.4 (c)
    "cs-lmc": {"lmc-arithmetic", "lmc-countdown", "lmc-bigger"},
    "cs-lmc-machine-code": {"lmc-machine-code"},
    "cs-lmc-memory": {"lmc-mailbox-after"},
    "cs-lmc-missing-input": {"lmc-missing-input"},

    # 1.3.1 (b)
    "cs-rle": {"rle-encode", "rle-decode", "rle-saving"},
    "cs-dict-coding": {"dict-encode", "dict-decode"},
    "cs-rle-wrong-pair": {"rle-wrong-pair"},
    "cs-rle-which-shorter": {"rle-which-shorter"},
    "cs-dict-build": {"dict-build"},
    "cs-dict-saving": {"dict-saving"},

    # 1.3.2 (d)
    "cs-sql-product": {"and-count", "or-items", "like-items", "join-items", "delete-count"},
    "cs-sql-which-condition": {"sql-which-condition"},
    "cs-sql-join-town": {"sql-join-town"},

    # 1.4.1 (b)
    "cs-bin-largest": {"binary-largest"},
    "cs-bin-leftmost-one": {"binary-leftmost-one"},
    "cs-bits-needed": {"bits-needed"},
    "cs-bin-count-ones": {"binary-count-ones"},
    "cs-bin-next": {"binary-next"},

    # 1.4.1 (d)
    "cs-bin-missing-addend": {"binary-missing-addend"},
    "cs-bin-carries": {"binary-carries"},
    "cs-twos-missing-subtrahend": {"twos-missing-subtrahend"},
    "cs-bin-borrows": {"binary-borrows"},

    # 1.4.1 (e)
    "cs-hex-missing-addend": {"hexadecimal-missing-addend"},
    "cs-hex-largest": {"hexadecimal-largest"},
    "cs-hex-digit-value": {"hexadecimal-digit-value"},
    "cs-hex-digits-needed": {"hexadecimal-digits-needed"},

    # 1.4.1 (g)
    "cs-fp-which-normalised": {"fp-which-normalised"},
    "cs-fp-largest": {"fp-largest-value"},
    "cs-fp-compare": {"fp-compare"},
    "cs-fp-gap": {"fp-precision-gap"},
    "cs-fp-missing-exponent": {"fp-missing-exponent"},
    "cs-fp-same-value": {"fp-same-value"},

    # 1.4.1 (h)
    "cs-fp-align": {"fp-align-shift"},
    "cs-fp-precision": {"fp-precision-loss"},
    "cs-fp-denary": {"fp-sum-denary"},

    # 1.4.1 (i)
    "cs-mask-which-op": {"mask-which-op"},
    "cs-shift-before": {"shift-before"},
    "cs-mask-design": {"mask-design"},
    "cs-shift-which-way": {"shift-which-way"},

    # 1.4.2 (c)
    "cs-linked-list": {"list-traverse", "list-insert", "list-delete"},
    "cs-hash-table": {"hash-place", "hash-search"},
    "cs-list-wrong-pointer": {"list-wrong-pointer"},
    "cs-list-new-start": {"list-new-start"},
    "cs-hash-displaced": {"hash-displaced"},
    "cs-hash-key-in-place": {"hash-key-in-place"},

    # 1.4.3 (a)
    "cs-boolean-which-row": {"boolean-which-row"},

    # 1.4.3 (b)
    "cs-karnaugh": {"karnaugh-map-three-letters", "karnaugh-map-four-letters"},
    "cs-kmap-fewest-groups": {"kmap-fewest-groups"},
    "cs-kmap-group-term": {"kmap-group-term"},

    # 1.4.3 (c)
    "cs-rule-apply": {"rule-apply"},
    "cs-rule-wrong-row": {"rule-wrong-row"},

    # 1.4.3 (d)
    "cs-gate-find-input": {"gate-find-input"},

    # 1.4.3 (e)
    "cs-adder-chain-carries": {"adder-chain-carries"},
    "cs-flip-flop-timeline": {"flip-flop-timeline"},

    # 2.2.1 (b)
    "cs-recursion-calls": {"recursion-call-count"},
    "cs-recursion-missing-base": {"recursion-missing-base"},
    "cs-recursion-never-stops": {"recursion-never-stops"},
    "cs-recursion-waiting": {"recursion-waiting-calls"},
    "cs-recursion-unwind": {"recursion-unwind"},

    # 2.2.1 (c)
    "cs-scope-final-value": {"global-final-value"},
    "cs-scope-start-value": {"scope-start-value"},
    "cs-scope-local-names": {"scope-local-names"},
    "cs-scope-error-variable": {"scope-error-variable"},
    "cs-scope-which-changes": {"scope-which-changes"},

    # 2.2.1 (d)
    "cs-byref-which": {"byref-which-param"},
    "cs-function-missing-arg": {"function-missing-arg"},
    "cs-byref-swapped": {"byref-swapped-calls"},
    "cs-function-nested": {"function-nested-call"},
    "cs-function-true-count": {"function-true-count"},

    # 2.3.1 (f)
    "cs-bubble-sort": {"bubble-sort-pass", "bubble-sort-pass-count"},
}


# Lead 2026-12-11: each topic module declares the families of its own templates, so forms PRs on
# different topics no longer edit one shared list; alevel_cs.LOOK_ALIKE merges them unchanged.
CS_MODULES = ("alevel_cs_boolean", "alevel_cs_tracing", "alevel_cs_programs",
              "alevel_cs_scheduling", "alevel_cs_sql", "alevel_cs_compression",
              "alevel_cs_structures")


@pytest.mark.parametrize("name", CS_MODULES)
def test_each_topic_module_declares_only_its_own_templates_families(name):
    import importlib
    module = importlib.import_module(f"app.templates.{name}")
    own = {t.slug for t in module.TEMPLATES}
    for family, slugs in module.LOOK_ALIKE.items():
        assert set(slugs) <= own, (family, set(slugs) - own)


def test_no_family_is_declared_in_two_modules_and_the_merge_keeps_every_family():
    import importlib
    from app.templates import alevel_cs
    seen = dict(alevel_cs.OWN_LOOK_ALIKE)
    for name in CS_MODULES:
        for family, slugs in importlib.import_module(f"app.templates.{name}").LOOK_ALIKE.items():
            assert family not in seen, family
            seen[family] = slugs
    assert seen == alevel_cs.LOOK_ALIKE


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


# Lead plan 2026-12-10: a second kind of question on each one-kind topic, with its own opening.
SECOND_KINDS = {
    "alevel-cs-ocr-1-4-1-e": "hexadecimal-addition",
    "alevel-cs-ocr-1-4-1-h": "floating-point-subtraction",
    "alevel-cs-ocr-1-4-3-a": "define-a-problem-count",
    "alevel-cs-ocr-1-4-3-d": "gate-circuit-output",
    "alevel-cs-ocr-2-2-1-c": "global-final-value",
}


@pytest.mark.parametrize("topic,slug", list(SECOND_KINDS.items()))
def test_each_one_kind_topic_has_a_second_kind_with_its_own_opening(topic, slug):
    on_topic = [t for t in TEMPLATES if t.topic == topic]
    assert len(on_topic) >= 2 and any(t.id.endswith(slug) for t in on_topic)
    openings = {_opening(t) for t in on_topic}
    assert len(openings) == len(on_topic), openings


HEX_ADD = next((t for t in TEMPLATES if t.id.endswith("hexadecimal-addition")), None)


def test_hexadecimal_addition_adds_two_byte_values_with_a_carry():
    for item in generate(HEX_ADD, 7, NOW):
        a, b = re.search(r"^Add the hexadecimal numbers ([0-9A-F]{2}) and ([0-9A-F]{2})\.",
                         item["prompt"]).groups()
        total = int(a, 16) + int(b, 16)
        assert total <= 255 and int(a[1], 16) + int(b[1], 16) >= 16
        assert item["answer"]["accepted"][0] == format(total, "X")


@pytest.mark.parametrize("pattern", [r"^[0-9A-F]{2} is (\d+) and", r"and [0-9A-F]{2} is (\d+) in",
                                     r"= (\d+), which is"])
def test_a_wrong_number_in_the_hexadecimal_addition_working_is_caught(pattern):
    from app.templates.core import cross_check
    for seed in range(1, 6):
        item = _bump_first(pattern)(make_item(HEX_ADD, seed, NOW))
        assert cross_check(HEX_ADD, draw_params(HEX_ADD, seed), item), (seed, pattern)


def _template(slug):
    return next(t for t in TEMPLATES if t.id.endswith("-" + slug))


def _recheck_with(slug, seed, change):
    from app.templates.core import cross_check
    template = _template(slug)
    return cross_check(template, draw_params(template, seed), change(make_item(template, seed, NOW)))


def test_problem_count_answers_how_many_rows_make_q_one():
    for item in generate(_template("define-a-problem-count"), 7, NOW):
        rows = re.search(r"which is 1 for ABC = (.+?), so", item["explanation"]).group(1)
        count = len(re.split(r", | and ", rows))
        assert item["answer"]["accepted"] == [str(count)] and 3 <= count <= 6
        assert "8 combinations" in item["prompt"]


def _drop_a_row(item):
    item = dict(item)
    item["explanation"] = re.sub(r"ABC = ([01]{3}), ", "ABC = ", item["explanation"], count=1)
    return item


def _wrong_count(item):
    item = dict(item)
    item["answer"] = {"accepted": [str(int(item["answer"]["accepted"][0]) + 1)]}
    return item


@pytest.mark.parametrize("change", [_drop_a_row, _wrong_count])
def test_a_wrong_row_list_or_count_is_caught(change):
    for seed in range(1, 6):
        assert _recheck_with("define-a-problem-count", seed, change), seed


def test_a_gate_circuit_says_which_output_feeds_which_gate():
    for item in generate(_template("gate-circuit-output"), 7, NOW):
        prompt = item["prompt"]
        assert re.search(r"A and B go into an? (AND|OR|XOR) gate\. The output of the \1 gate and "
                         r"input C go into an? (AND|OR|XOR) gate", prompt), prompt
        assert re.search(r"What is Q when A = [01], B = [01] and C = [01]\?$", prompt)


def _flip_first_gate_result(item):
    item = dict(item)
    item["explanation"] = re.sub(r"gives ([01]) ([A-Z]+) ([01]) = ([01])",
                                 lambda m: f"gives {m[1]} {m[2]} {m[3]} = {1 - int(m[4])}",
                                 item["explanation"], count=1)
    return item


def _flip_answer(item):
    item = dict(item)
    item["answer"] = {"accepted": [str(1 - int(item["answer"]["accepted"][0]))]}
    return item


@pytest.mark.parametrize("change", [_flip_first_gate_result, _flip_answer])
def test_a_wrong_gate_output_is_caught(change):
    for seed in range(1, 6):
        assert _recheck_with("gate-circuit-output", seed, change), seed


def test_the_global_final_value_is_what_the_tracer_leaves_in_the_global():
    from app.cs import pseudocode
    for item in generate(_template("global-final-value"), 7, NOW):
        assert item["code_language"] == "pseudocode" and "print" not in item["code"]
        assert item["prompt"].startswith("After this program runs, what value does the global "
                                         "variable total hold?")
        final = pseudocode.run(item["code"]).variables["total"]
        assert item["answer"]["accepted"] == [str(final)]


def _bump_first_number(field):
    def change(item):
        item = dict(item)
        m = re.search(r"\d+", item[field])
        item[field] = item[field][:m.start()] + str(int(m.group()) + 1) + item[field][m.end():]
        return item
    return change


@pytest.mark.parametrize("field", ["explanation", "code"])
def test_a_wrong_global_value_or_changed_program_is_caught(field):
    for seed in range(1, 6):
        assert _recheck_with("global-final-value", seed, _bump_first_number(field)), seed


# Lead 2026-12-10 (owner: no identically feeling question twice): reversed forms, each its own
# family and recheck.
REVERSED = {"hexadecimal-missing-addend": "cs-hex-missing-addend",
            "boolean-which-row": "cs-boolean-which-row",
            "gate-find-input": "cs-gate-find-input",
            "scope-start-value": "cs-scope-start-value"}


@pytest.mark.parametrize("slug", list(REVERSED))
def test_a_reversed_form_has_its_own_family_and_a_wrong_answer_is_caught(slug):
    template = _template(slug)
    assert template.look_alike == REVERSED[slug]
    for seed in range(1, 6):
        item = make_item(template, seed, NOW)
        wrong = dict(item)
        if "option" in item["answer"]:
            wrong["answer"] = {"option": (item["answer"]["option"] + 1) % len(item["options"])}
        else:
            first = item["answer"]["accepted"][0]
            wrong["answer"] = {"accepted": [first[:-1] + ("1" if first[-1] != "1" else "2")]}
        assert _recheck_with(slug, seed, lambda _: wrong), seed


def test_the_missing_addend_makes_the_total_and_needs_a_borrow():
    for item in generate(_template("hexadecimal-missing-addend"), 7, NOW):
        a, total = re.search(r"^In hexadecimal, ([0-9A-F]{2}) plus which number makes ([0-9A-F]{2})\?",
                             item["prompt"]).groups()
        b = item["answer"]["accepted"][0]
        assert int(a, 16) + int(b, 16) == int(total, 16) and len(b) == 2
        assert int(total[1], 16) < int(a[1], 16)


def test_which_row_has_exactly_one_row_that_makes_q_one():
    template = _template("boolean-which-row")
    for item in generate(template, 7, NOW):
        assert item["prompt"].startswith("Which of these rows of inputs makes Q equal to 1?")
        assert len(item["options"]) == 4 and len(set(item["options"])) == 4


def test_find_input_asks_only_when_exactly_one_value_of_c_works():
    for item in generate(_template("gate-find-input"), 7, NOW):
        assert re.match(r"For which value of C is Q equal to 1, when A = [01] and B = [01]\?",
                        item["prompt"])
        assert re.search(r"with C = 0 .+ Q = ([01]); with C = 1 .+ Q = ([01])",
                         item["explanation"])
        q0, q1 = re.search(r"with C = 0 .+ Q = ([01]); with C = 1 .+ Q = ([01])",
                           item["explanation"]).groups()
        assert {q0, q1} == {"0", "1"}


def test_the_start_value_is_the_one_that_makes_total_end_where_the_question_says():
    from app.cs import pseudocode
    for item in generate(_template("scope-start-value"), 7, NOW):
        final = int(re.search(r"equal to (\d+)\.", item["prompt"]).group(1))
        start = item["answer"]["accepted"][0]
        code = item["code"].replace("global total = start", f"global total = {start}")
        assert pseudocode.run(code).variables["total"] == final
        assert item["code"].startswith("global total = start\n")


# Lead 2026-12-10 (owner: shorter lessons, but every honest form built): three more forms on
# 1.4.1 (e), each a different thing asked, each its own family.
HEX_FORMS = {"hexadecimal-largest": "cs-hex-largest",
             "hexadecimal-digit-value": "cs-hex-digit-value",
             "hexadecimal-digits-needed": "cs-hex-digits-needed"}


@pytest.mark.parametrize("slug", list(HEX_FORMS))
def test_each_new_hexadecimal_form_sits_on_1_4_1_e_with_its_own_family(slug):
    template = _template(slug)
    assert template.topic == "alevel-cs-ocr-1-4-1-e" and template.look_alike == HEX_FORMS[slug]
    on_topic = [t for t in TEMPLATES if t.topic == template.topic]
    assert len({_opening(t) for t in on_topic}) == len(on_topic)


def test_the_largest_hexadecimal_number_is_the_marked_option_and_needs_the_second_digit():
    for item in generate(_template("hexadecimal-largest"), 7, NOW):
        assert item["type"] == "multiple_choice"
        assert item["prompt"].endswith(", ".join(item["options"][:-1]) + f" or {item['options'][-1]}?")
        values = [int(o, 16) for o in item["options"]]
        assert len(set(values)) == 4 and all(len(o) == 2 for o in item["options"])
        best = values.index(max(values))
        assert item["answer"]["option"] == best
        runner_up = sorted(values)[-2]
        assert runner_up // 16 == max(values) // 16, item["options"]  # same first digit


def test_a_digit_value_is_the_digit_times_its_place_and_the_digit_is_unambiguous():
    for item in generate(_template("hexadecimal-digit-value"), 7, NOW):
        text, digit = re.search(r"hexadecimal number ([0-9A-F]{3}), what is the digit ([0-9A-F]) "
                                r"worth in denary\?", item["prompt"]).groups()
        assert text.count(digit) == 1 and text.index(digit) < 2 and digit not in "01"
        place = 16 ** (2 - text.index(digit))
        assert Fraction(item["answer"]["value"]) == int(digit, 16) * place


def test_digits_needed_counts_hexadecimal_digits_not_denary_ones():
    for item in generate(_template("hexadecimal-digits-needed"), 7, NOW):
        n = int(re.search(r"denary number (\d+)", item["prompt"]).group(1))
        assert item["answer"]["accepted"] == [str(len(format(n, "X")))]
        assert len(str(n)) != len(format(n, "X")), n


@pytest.mark.parametrize("slug,change", [
    ("hexadecimal-largest", lambda i: {**i, "explanation": re.sub(r"\d+", lambda m: str(int(m.group()) + 1), i["explanation"], count=1)}),
    ("hexadecimal-digit-value", lambda i: {**i, "explanation": re.sub(r"= (\d+)\.$", lambda m: f"= {int(m.group(1)) + 1}.", i["explanation"])}),
    ("hexadecimal-digits-needed", lambda i: {**i, "explanation": re.sub(r"\(([0-9A-F]+) in hexadecimal\)", "(1 in hexadecimal)", i["explanation"])}),
])
def test_a_wrong_number_in_a_new_hexadecimal_explanation_is_caught(slug, change):
    for seed in range(1, 6):
        changed = change(make_item(_template(slug), seed, NOW))
        assert changed["explanation"] != make_item(_template(slug), seed, NOW)["explanation"]
        assert _recheck_with(slug, seed, lambda _: changed), seed

# Lead 2026-12-15: more forms on 1.4.1 (b) toward 10 families, each a different thing asked and
# each its own family. Binary place values are course content, so these declare no facts.
BINARY_FORMS = {"binary-largest": "cs-bin-largest", "binary-leftmost-one": "cs-bin-leftmost-one",
                "bits-needed": "cs-bits-needed"}


@pytest.mark.parametrize("slug", list(BINARY_FORMS))
def test_each_new_binary_form_sits_on_1_4_1_b_with_its_own_family(slug):
    template = _template(slug)
    assert template.topic == "alevel-cs-ocr-1-4-1-b" and template.look_alike == BINARY_FORMS[slug]
    on_topic = [t for t in TEMPLATES if t.topic == template.topic]
    assert len({_opening(t) for t in on_topic}) == len(on_topic)


def test_the_largest_binary_number_is_the_marked_option_and_the_first_four_bits_do_not_decide():
    for item in generate(_template("binary-largest"), 7, NOW):
        assert item["type"] == "multiple_choice"
        assert item["prompt"].endswith(", ".join(item["options"][:-1]) + f" or {item['options'][-1]}?")
        assert all(re.fullmatch(r"[01]{8}", o) for o in item["options"])
        values = [int(o, 2) for o in item["options"]]
        assert len(set(values)) == 4
        assert item["answer"]["option"] == values.index(max(values))
        runner_up = sorted(values)[-2]
        assert runner_up >> 4 == max(values) >> 4, item["options"]  # same left-hand four bits


def test_the_leftmost_one_is_worth_its_place_value():
    seen = set()
    for item in generate(_template("binary-leftmost-one"), 7, NOW):
        bits = re.search(r"binary number ([01]{8}), what is the leftmost 1 worth", item["prompt"]).group(1)
        assert Fraction(item["answer"]["value"]) == 2 ** (7 - bits.index("1"))
        assert bits.count("1") >= 2  # another 1 to the right, so the place matters
        seen.add(bits.index("1"))
    assert len(seen) >= 3


def test_bits_needed_counts_binary_digits():
    seen = set()
    for item in generate(_template("bits-needed"), 7, NOW):
        n = int(re.search(r"denary number (\d+)", item["prompt"]).group(1))
        assert item["answer"]["accepted"] == [str(n.bit_length()), f"{n.bit_length()} bits"]
        seen.add(n.bit_length())
    assert len(seen) >= 3


@pytest.mark.parametrize("slug,change", [
    ("binary-largest", lambda i: {**i, "explanation": re.sub(r"\d+", lambda m: str(int(m.group()) + 1), i["explanation"], count=1)}),
    ("binary-leftmost-one", lambda i: {**i, "explanation": re.sub(r"(\d+)s place", lambda m: f"{int(m.group(1)) * 2}s place", i["explanation"], count=1)}),
    ("bits-needed", lambda i: {**i, "explanation": re.sub(r"reach only (\d+)", lambda m: f"reach only {int(m.group(1)) + 2}", i["explanation"], count=1)}),
])
def test_a_wrong_number_in_a_new_binary_explanation_is_caught(slug, change):
    for seed in range(1, 6):
        changed = change(make_item(_template(slug), seed, NOW))
        assert changed["explanation"] != make_item(_template(slug), seed, NOW)["explanation"]
        assert _recheck_with(slug, seed, lambda _: changed), seed

# Lead 2026-12-10: three more forms on 1.4.1 (h) (ceiling 4), each its own family. The denary
# answer form is the weakest (a different answer format only) and was built last.
FP_FORMS = {"fp-align-shift": "cs-fp-align", "fp-precision-loss": "cs-fp-precision",
            "fp-sum-denary": "cs-fp-denary"}
FP_FORM_RECORDS = {
    "fp-align-shift": "the number with the smaller exponent is the one named, the shift is the "
                      "difference of the exponents, and the exponent values and shifted mantissa "
                      "the explanation states are right.",
    "fp-precision-loss": "the answer is the exact sum minus the value stored with the extra "
                         "mantissa bits cut off, and the values, stored bits and difference the "
                         "explanation states are right.",
    "fp-sum-denary": "the answer is the sum of the two values, and the two values the "
                     "explanation states are right.",
}


def _ab(item):
    return re.search(r"A has mantissa ([01]{8}) and exponent ([01]{4}), and B has mantissa "
                     r"([01]{8}) and exponent ([01]{4})", item["prompt"]).groups()


def _bits_value(bits):
    return -int(bits[0]) * 2 ** (len(bits) - 1) + int(bits[1:], 2)


@pytest.mark.parametrize("slug", list(FP_FORMS))
def test_each_new_floating_point_form_sits_on_1_4_1_h_with_its_own_family_and_record(slug):
    template = _fp_template(slug)
    assert template.topic == "alevel-cs-ocr-1-4-1-h" and template.look_alike == FP_FORMS[slug]
    assert template.version == (2 if slug == "fp-align-shift" else 1)
    for item in generate(template, 3, NOW):
        assert FP_FORMAT_WORDS in item["prompt"]
        [engine] = [c for c in item["verification"]["checks"] if c["name"] == "maths-engine"]
        assert engine["notes"].endswith("The recheck established that " + FP_FORM_RECORDS[slug])


FP_FORMAT_WORDS = "the mantissa is 8 bits and the exponent is 4 bits, both in two's complement"


def test_the_shifted_number_is_the_one_with_the_smaller_exponent():
    letters = set()
    for item in generate(_fp_template("fp-align-shift"), 7, NOW):
        ma, ea, mb, eb = _ab(item)
        x, y = _bits_value(ea), _bits_value(eb)
        assert x != y
        letter = "A" if x < y else "B"
        assert item["answer"]["accepted"][0] == f"{letter} {abs(x - y)}"
        letters.add(letter)
    assert letters == {"A", "B"}


def test_the_precision_loss_is_the_exact_sum_minus_the_truncated_value():
    from app.cs import floating
    for item in generate(_fp_template("fp-precision-loss"), 7, NOW):
        ma, ea, mb, eb = _ab(item)
        exact = floating.decode(ma, ea) + floating.decode(mb, eb)
        stored = floating.decode(*floating.encode_truncated(exact, 8, 4))
        loss = Fraction(item["answer"]["value"])
        assert loss == exact - stored and loss > 0
        assert ma[:2] == "01" and mb[:2] == "01"  # positive numbers only
        assert "cut off" in item["prompt"]


def test_the_denary_sum_is_the_two_values_added():
    from app.cs import floating
    for item in generate(_fp_template("fp-sum-denary"), 7, NOW):
        ma, ea, mb, eb = _ab(item)
        assert Fraction(item["answer"]["value"]) == floating.decode(ma, ea) + floating.decode(mb, eb)


FP_FORM_BREAKS = {
    "fp-align-shift": [r"A's exponent [01]{4} is (-?\d+)", r"B's exponent [01]{4} is (-?\d+)",
                       r"smaller by (\d+)"],
    "fp-precision-loss": [r"^A is ([\d.]+)", r" and B is ([\d.]+),", r"the exact sum is ([\d.]+)\.",
                          r"worth ([\d.]+)\.", r"= ([\d.]+)\.$"],
    "fp-sum-denary": [r"^A is (-?[\d.]+)", r" and B is (-?[\d.]+)\.", r"A \+ B is (-?[\d.]+)\."],
}


@pytest.mark.parametrize("slug,pattern", [(s, p) for s, ps in FP_FORM_BREAKS.items() for p in ps])
def test_a_wrong_number_in_a_new_floating_point_explanation_is_caught(slug, pattern):
    from app.templates.core import cross_check
    template = _fp_template(slug)
    for seed in range(1, 6):
        item = _bump_first(pattern)(make_item(template, seed, NOW))
        assert cross_check(template, draw_params(template, seed), item), (seed, pattern)


def test_a_wrong_shifted_mantissa_in_the_alignment_explanation_is_caught():
    from app.templates.core import cross_check
    template = _fp_template("fp-align-shift")
    for seed in range(1, 6):
        item = dict(make_item(template, seed, NOW))
        item["explanation"] = re.sub(r"becomes ([01]+)", lambda m: "becomes " + m.group(1)[::-1]
                                     if m.group(1) != m.group(1)[::-1] else "becomes 1" + m.group(1),
                                     item["explanation"])
        assert cross_check(template, draw_params(template, seed), item), seed


# Lead 2026-12-11: more forms on 1.4.1 (g) (floating point representation and normalisation),
# each its own family and engine record, version 1.
G_FORMS = {"fp-which-normalised": "cs-fp-which-normalised", "fp-largest-value": "cs-fp-largest",
           "fp-compare": "cs-fp-compare", "fp-precision-gap": "cs-fp-gap"}


@pytest.mark.parametrize("slug", list(G_FORMS))
def test_each_new_representation_form_sits_on_1_4_1_g_with_its_own_family(slug):
    template = _fp_template(slug)
    assert template.topic == "alevel-cs-ocr-1-4-1-g" and template.look_alike == G_FORMS[slug]
    assert template.version == 1
    for item in generate(template, 3, NOW):
        [engine] = [c for c in item["verification"]["checks"] if c["name"] == "maths-engine"]
        assert "The recheck established that" in engine["notes"]


def test_exactly_one_listed_mantissa_is_normalised_and_it_is_the_marked_option():
    for item in generate(_fp_template("fp-which-normalised"), 7, NOW):
        assert item["type"] == "multiple_choice"
        normal = [o[0] != o[1] and set(o) != {"0"} for o in item["options"]]
        assert normal.count(True) == 1 and item["answer"]["option"] == normal.index(True)
        assert all(o in item["prompt"] for o in item["options"])


def _format(prompt):
    return [int(x) for x in re.search(r"the mantissa is (\d+) bits and the exponent is (\d+) "
                                      r"bits", prompt).groups()]


def test_the_largest_value_is_the_largest_mantissa_times_the_largest_power():
    seen = set()
    for item in generate(_fp_template("fp-largest-value"), 7, NOW):
        m, e = _format(item["prompt"])
        expected = (1 - Fraction(1, 2 ** (m - 1))) * Fraction(2) ** (2 ** (e - 1) - 1)
        assert Fraction(item["answer"]["value"]) == expected
        seen.add((m, e))
    assert len({e for _, e in seen}) > 1 and len({m for m, _ in seen}) > 1


def test_the_larger_number_is_not_the_one_with_the_larger_mantissa_alone():
    from app.cs import floating
    for item in generate(_fp_template("fp-compare"), 7, NOW):
        ma, ea, mb, eb = _ab(item)
        va, vb = floating.decode(ma, ea), floating.decode(mb, eb)
        assert va != vb and item["answer"]["accepted"][0] == ("A" if va > vb else "B")
        # the mantissas alone point the other way, so the exponents matter
        assert (_bits_value(ma) > _bits_value(mb)) != (va > vb)


def test_the_precision_gap_is_the_last_mantissa_bit_times_the_power_of_two():
    for item in generate(_fp_template("fp-precision-gap"), 7, NOW):
        exponent = re.search(r"exponent ([01]{4})", item["prompt"]).group(1)
        assert Fraction(item["answer"]["value"]) == Fraction(1, 128) * Fraction(2) ** _bits_value(exponent)


G_BREAKS = {
    "fp-largest-value": [r"worth ([\d.]+), and", r"worth (\d+), so", r"= ([\d.]+)\.$"],
    "fp-compare": [r"^A is (-?[\d.]+)", r" and B is (-?[\d.]+),"],
    "fp-precision-gap": [r"the exponent [01]{4} is (-?\d+)", r"= ([\d.]+)\.$"],
}


@pytest.mark.parametrize("slug,pattern", [(s, p) for s, ps in G_BREAKS.items() for p in ps])
def test_a_wrong_number_in_a_representation_explanation_is_caught(slug, pattern):
    from app.templates.core import cross_check
    template = _fp_template(slug)
    for seed in range(1, 6):
        item = _bump_first(pattern)(make_item(template, seed, NOW))
        assert cross_check(template, draw_params(template, seed), item), (seed, pattern)


def test_a_wrong_reason_in_the_normalised_explanation_is_caught():
    from app.templates.core import cross_check
    template = _fp_template("fp-which-normalised")
    for seed in range(1, 6):
        item = dict(make_item(template, seed, NOW))
        item["explanation"] = item["explanation"].replace("starts 01", "starts 00", 1).replace(
            "starts 10", "starts 11", 1)
        assert cross_check(template, draw_params(template, seed), item), seed


def test_the_gap_is_described_as_one_unit_of_the_last_place_not_a_one_bit_change():
    # Codex on #851: 01000111 + 1 = 01001000 changes four bits, so "differs only in its last
    # bit" teaches a wrong increment rule. The gap is one unit of the last place's value.
    for item in generate(_fp_template("fp-precision-gap"), 7, NOW):
        for text in (item["hint"], item["explanation"]):
            assert "only in its last bit" not in text and "differ by the last bit" not in text
        assert "one unit of the last place" in item["explanation"]


# Lead 2026-12-15: more forms on 1.4.1 (i) toward 10 families, each a different thing asked and
# each its own family; they declare the same facts as the forward forms.
SHIFT_MASK_FORMS = {"mask-which-op": "cs-mask-which-op", "shift-before": "cs-shift-before"}


@pytest.mark.parametrize("slug", list(SHIFT_MASK_FORMS))
def test_each_new_shift_or_mask_form_sits_on_1_4_1_i_with_its_own_family(slug):
    template = _template(slug)
    assert template.topic == "alevel-cs-ocr-1-4-1-i"
    assert template.look_alike == SHIFT_MASK_FORMS[slug]
    on_topic = [t for t in TEMPLATES if t.topic == template.topic]
    assert len({_opening(t) for t in on_topic}) == len(on_topic)


def test_exactly_one_operation_turns_the_number_into_the_result_and_it_is_marked():
    seen = set()
    for item in generate(_template("mask-which-op"), 7, NOW):
        assert item["type"] == "multiple_choice" and item["options"] == ["AND", "OR", "XOR"]
        a, result, mask = re.search(r"8-bit binary number ([01]{8}) into ([01]{8}) with the mask "
                                    r"([01]{8})", item["prompt"]).groups()
        a, mask = int(a, 2), int(mask, 2)
        outs = {"AND": a & mask, "OR": a | mask, "XOR": a ^ mask}
        fits = [op for op, v in outs.items() if format(v, "08b") == result]
        assert fits == [item["options"][item["answer"]["option"]]]
        assert len(set(outs.values())) == 3
        seen.add(fits[0])
    assert seen == {"AND", "OR", "XOR"}


def test_shifting_the_answer_gives_the_stated_register_and_loses_only_zeros():
    from app.cs import bases
    seen = set()
    for item in generate(_template("shift-before"), 7, NOW):
        direction, k, after = re.search(r"logical shift (left|right) by (\d) places? and then holds "
                                        r"([01]{8})", item["prompt"]).groups()
        before = item["answer"]["accepted"][0]
        assert bases.shift(before, int(k), direction=direction, kind="logical") == after
        lost = before[:int(k)] if direction == "left" else before[-int(k):]
        assert set(lost) == {"0"}
        seen.add(direction)
    assert seen == {"left", "right"}


@pytest.mark.parametrize("slug,change", [
    ("mask-which-op", lambda i: {**i, "explanation": re.sub(r"[01]{8}", "11111111", i["explanation"], count=1)}),
    ("shift-before", lambda i: {**i, "explanation": re.sub(r"held ([01]{8})", "held 00000000", i["explanation"])}),
])
def test_a_wrong_value_in_a_new_shift_or_mask_explanation_is_caught(slug, change):
    for seed in range(1, 6):
        changed = change(make_item(_template(slug), seed, NOW))
        assert changed["explanation"] != make_item(_template(slug), seed, NOW)["explanation"]
        assert _recheck_with(slug, seed, lambda _: changed), seed


# Lead 2026-12-15: more forms on 1.4.1 (d) toward 10 families, each a different thing asked and
# each its own family. Column addition is course content, so these declare no facts.
ARITH_FORMS = {"binary-missing-addend": "cs-bin-missing-addend",
               "binary-carries": "cs-bin-carries"}


@pytest.mark.parametrize("slug", list(ARITH_FORMS))
def test_each_new_binary_arithmetic_form_sits_on_1_4_1_d_with_its_own_family(slug):
    template = _template(slug)
    assert template.topic == "alevel-cs-ocr-1-4-1-d"
    assert template.look_alike == ARITH_FORMS[slug]
    on_topic = [t for t in TEMPLATES if t.topic == template.topic]
    assert len({_opening(t) for t in on_topic}) == len(on_topic)


def test_the_missing_addend_makes_the_stated_total_and_needs_a_carry():
    for item in generate(_template("binary-missing-addend"), 7, NOW):
        a, total = re.search(r"^([01]{8}) plus which 8-bit unsigned binary number makes ([01]{8})\?",
                             item["prompt"]).groups()
        b = item["answer"]["accepted"][0]
        assert int(a, 2) + int(b, 2) == int(total, 2)
        assert int(a, 2) & int(b, 2)  # some column carries, so it is not just bit flipping


def test_the_carry_count_is_the_number_of_columns_that_carry():
    seen = set()
    for item in generate(_template("binary-carries"), 7, NOW):
        x, y = re.search(r"numbers ([01]{8}) and ([01]{8}) are added", item["prompt"]).groups()
        carry, count = 0, 0
        for a, b in zip(reversed(x), reversed(y)):
            carry = (int(a) + int(b) + carry) // 2
            count += carry
        assert item["answer"]["accepted"] == [str(count)]
        seen.add(count)
    assert len(seen) >= 3


@pytest.mark.parametrize("slug,change", [
    ("binary-missing-addend", lambda i: {**i, "explanation": re.sub(r"= (\d+)", lambda m: f"= {int(m.group(1)) + 1}", i["explanation"], count=1)}),
    ("binary-carries", lambda i: {**i, "explanation": re.sub(r"are ([01]{8}):", "are 00000000:", i["explanation"])}),
])
def test_a_wrong_value_in_a_new_binary_arithmetic_explanation_is_caught(slug, change):
    for seed in range(1, 6):
        changed = change(make_item(_template(slug), seed, NOW))
        assert changed["explanation"] != make_item(_template(slug), seed, NOW)["explanation"]
        assert _recheck_with(slug, seed, lambda _: changed), seed


# Lead 2026-12-15 (second set): more forms on 1.4.1 (d), new families only; the approved items
# stay as they are.
ARITH_MORE = {"twos-missing-subtrahend": "cs-twos-missing-subtrahend",
              "binary-borrows": "cs-bin-borrows"}


@pytest.mark.parametrize("slug", list(ARITH_MORE))
def test_each_further_binary_arithmetic_form_has_its_own_family_and_opening(slug):
    template = _template(slug)
    assert template.topic == "alevel-cs-ocr-1-4-1-d"
    assert template.look_alike == ARITH_MORE[slug]
    on_topic = [t for t in TEMPLATES if t.topic == template.topic]
    assert len({_opening(t) for t in on_topic}) == len(on_topic)


def test_the_missing_subtrahend_gives_the_stated_result():
    for item in generate(_template("twos-missing-subtrahend"), 7, NOW):
        x, r = re.search(r"^([01]{8}) minus which 8-bit two's complement number gives ([01]{8})\?",
                         item["prompt"]).groups()
        y = item["answer"]["accepted"][0]
        assert _bits_value(x) - _bits_value(y) == _bits_value(r)
        assert item["facts"] and item["needs_human_approval"] is True


def test_the_borrow_count_matches_column_subtraction_and_is_at_least_two():
    for item in generate(_template("binary-borrows"), 7, NOW):
        x, y = re.search(r"^When the 8-bit unsigned binary number ([01]{8}) is taken from "
                         r"([01]{8})", item["prompt"]).groups()[::-1]
        borrow, count = 0, 0
        for a, b in zip(reversed(x), reversed(y)):
            column = int(a) - int(b) - borrow
            borrow = 1 if column < 0 else 0
            count += borrow
        assert borrow == 0 and count >= 2
        assert item["answer"]["accepted"] == [str(count)]


@pytest.mark.parametrize("slug,change", [
    ("twos-missing-subtrahend", lambda i: {**i, "explanation": re.sub(r"is (-?\d+) and",
                                                                       lambda m: f"is {int(m.group(1)) + 1} and",
                                                                       i["explanation"], count=1)}),
    ("binary-borrows", lambda i: {**i, "explanation": re.sub(r"The difference is ([01]{8})",
                                                              "The difference is 00000000",
                                                              i["explanation"])}),
])
def test_a_wrong_value_in_a_further_arithmetic_explanation_is_caught(slug, change):
    for seed in range(1, 6):
        changed = change(make_item(_template(slug), seed, NOW))
        assert changed["explanation"] != make_item(_template(slug), seed, NOW)["explanation"]
        assert _recheck_with(slug, seed, lambda _: changed), seed


# Lead 2026-12-15 (second set): more forms on 1.4.1 (i), new families only; the approved items
# stay as they are.
SHIFT_MASK_MORE = {"mask-design": "cs-mask-design", "shift-which-way": "cs-shift-which-way"}


@pytest.mark.parametrize("slug", list(SHIFT_MASK_MORE))
def test_each_further_shift_or_mask_form_has_its_own_family_and_opening(slug):
    template = _template(slug)
    assert template.topic == "alevel-cs-ocr-1-4-1-i"
    assert template.look_alike == SHIFT_MASK_MORE[slug]
    on_topic = [t for t in TEMPLATES if t.topic == template.topic]
    assert len({_opening(t) for t in on_topic}) == len(on_topic)
    for item in generate(template, 2, NOW):
        assert item["facts"] and item["needs_human_approval"] is True


_PLACE_NAMES = ["1s", "2s", "4s", "8s", "16s", "32s", "64s", "128s"]


def test_the_designed_mask_does_exactly_what_the_question_asks_for_every_byte():
    ops = {"AND": lambda a, b: a & b, "OR": lambda a, b: a | b, "XOR": lambda a, b: a ^ b}
    effects = {"AND": "clears", "OR": "sets", "XOR": "flips"}
    seen = set()
    for item in generate(_template("mask-design"), 7, NOW):
        op = re.search(r"used with (AND|OR|XOR),", item["prompt"]).group(1)
        assert effects[op] in item["prompt"]
        named = re.search(r" the ([\w, ]+?) bits? of any", item["prompt"]).group(1)
        places = {_PLACE_NAMES.index(w) for w in re.split(r", | and ", named)}
        mask = int(item["answer"]["accepted"][0], 2)
        for n in range(256):
            out = ops[op](n, mask)
            for i in range(8):
                before, after = n >> i & 1, out >> i & 1
                if i not in places:
                    assert after == before
                else:
                    assert after == {"AND": 0, "OR": 1, "XOR": 1 - before}[op]
        seen.add(op)
    assert seen == {"AND", "OR", "XOR"}


def test_exactly_one_shift_turns_the_first_number_into_the_second():
    for item in generate(_template("shift-which-way"), 7, NOW):
        x, y = re.search(r"turns the 8-bit number ([01]{8}) into ([01]{8})\.", item["prompt"]).groups()
        fits = []
        for k in (1, 2, 3):
            if format(int(x, 2) << k & 255, "08b") == y:
                fits.append(f"left {k}")
            if format(int(x, 2) >> k, "08b") == y:
                fits.append(f"right {k}")
        assert fits == [item["answer"]["accepted"][0]]


@pytest.mark.parametrize("slug,change", [
    ("mask-design", lambda i: {**i, "explanation": re.sub(r"([01]{8})\.$", "00000000.",
                                                          i["explanation"])}),
    ("shift-which-way", lambda i: {**i, "explanation": re.sub(r"gives ([01]{8})",
                                                              "gives 00000000",
                                                              i["explanation"], count=1)}),
])
def test_a_wrong_value_in_a_further_shift_or_mask_explanation_is_caught(slug, change):
    for seed in range(1, 6):
        changed = change(make_item(_template(slug), seed, NOW))
        assert changed["explanation"] != make_item(_template(slug), seed, NOW)["explanation"]
        assert _recheck_with(slug, seed, lambda _: changed), seed


# Lead 2026-12-15: more forms on 1.4.1 (b) toward 10 families, each a different thing asked and
# each its own family. Binary place values are course content, so these declare no facts.
BINARY_FORMS = {"binary-largest": "cs-bin-largest", "binary-leftmost-one": "cs-bin-leftmost-one",
                "bits-needed": "cs-bits-needed"}


@pytest.mark.parametrize("slug", list(BINARY_FORMS))
def test_each_new_binary_form_sits_on_1_4_1_b_with_its_own_family(slug):
    template = _template(slug)
    assert template.topic == "alevel-cs-ocr-1-4-1-b" and template.look_alike == BINARY_FORMS[slug]
    on_topic = [t for t in TEMPLATES if t.topic == template.topic]
    assert len({_opening(t) for t in on_topic}) == len(on_topic)


def test_the_largest_binary_number_is_the_marked_option_and_the_first_four_bits_do_not_decide():
    for item in generate(_template("binary-largest"), 7, NOW):
        assert item["type"] == "multiple_choice"
        assert item["prompt"].endswith(", ".join(item["options"][:-1]) + f" or {item['options'][-1]}?")
        assert all(re.fullmatch(r"[01]{8}", o) for o in item["options"])
        values = [int(o, 2) for o in item["options"]]
        assert len(set(values)) == 4
        assert item["answer"]["option"] == values.index(max(values))
        runner_up = sorted(values)[-2]
        assert runner_up >> 4 == max(values) >> 4, item["options"]  # same left-hand four bits


def test_the_leftmost_one_is_worth_its_place_value():
    seen = set()
    for item in generate(_template("binary-leftmost-one"), 7, NOW):
        bits = re.search(r"binary number ([01]{8}), what is the leftmost 1 worth", item["prompt"]).group(1)
        assert Fraction(item["answer"]["value"]) == 2 ** (7 - bits.index("1"))
        assert bits.count("1") >= 2  # another 1 to the right, so the place matters
        seen.add(bits.index("1"))
    assert len(seen) >= 3


def test_bits_needed_counts_binary_digits():
    seen = set()
    for item in generate(_template("bits-needed"), 7, NOW):
        n = int(re.search(r"denary number (\d+)", item["prompt"]).group(1))
        assert item["answer"]["accepted"] == [str(n.bit_length()), f"{n.bit_length()} bits"]
        seen.add(n.bit_length())
    assert len(seen) >= 3


@pytest.mark.parametrize("slug,change", [
    ("binary-largest", lambda i: {**i, "explanation": re.sub(r"\d+", lambda m: str(int(m.group()) + 1), i["explanation"], count=1)}),
    ("binary-leftmost-one", lambda i: {**i, "explanation": re.sub(r"(\d+)s place", lambda m: f"{int(m.group(1)) * 2}s place", i["explanation"], count=1)}),
    ("bits-needed", lambda i: {**i, "explanation": re.sub(r"reach only (\d+)", lambda m: f"reach only {int(m.group(1)) + 2}", i["explanation"], count=1)}),
])
def test_a_wrong_number_in_a_new_binary_explanation_is_caught(slug, change):
    for seed in range(1, 6):
        changed = change(make_item(_template(slug), seed, NOW))
        assert changed["explanation"] != make_item(_template(slug), seed, NOW)["explanation"]
        assert _recheck_with(slug, seed, lambda _: changed), seed

# Lead 2026-12-10: three more forms on 1.4.1 (h) (ceiling 4), each its own family. The denary
# answer form is the weakest (a different answer format only) and was built last.
FP_FORMS = {"fp-align-shift": "cs-fp-align", "fp-precision-loss": "cs-fp-precision",
            "fp-sum-denary": "cs-fp-denary"}
FP_FORM_RECORDS = {
    "fp-align-shift": "the number with the smaller exponent is the one named, the shift is the "
                      "difference of the exponents, and the exponent values and shifted mantissa "
                      "the explanation states are right.",
    "fp-precision-loss": "the answer is the exact sum minus the value stored with the extra "
                         "mantissa bits cut off, and the values, stored bits and difference the "
                         "explanation states are right.",
    "fp-sum-denary": "the answer is the sum of the two values, and the two values the "
                     "explanation states are right.",
}


def _ab(item):
    return re.search(r"A has mantissa ([01]{8}) and exponent ([01]{4}), and B has mantissa "
                     r"([01]{8}) and exponent ([01]{4})", item["prompt"]).groups()


def _bits_value(bits):
    return -int(bits[0]) * 2 ** (len(bits) - 1) + int(bits[1:], 2)


@pytest.mark.parametrize("slug", list(FP_FORMS))
def test_each_new_floating_point_form_sits_on_1_4_1_h_with_its_own_family_and_record(slug):
    template = _fp_template(slug)
    assert template.topic == "alevel-cs-ocr-1-4-1-h" and template.look_alike == FP_FORMS[slug]
    assert template.version == (2 if slug == "fp-align-shift" else 1)
    for item in generate(template, 3, NOW):
        assert FP_FORMAT_WORDS in item["prompt"]
        [engine] = [c for c in item["verification"]["checks"] if c["name"] == "maths-engine"]
        assert engine["notes"].endswith("The recheck established that " + FP_FORM_RECORDS[slug])


FP_FORMAT_WORDS = "the mantissa is 8 bits and the exponent is 4 bits, both in two's complement"


def test_the_shifted_number_is_the_one_with_the_smaller_exponent():
    letters = set()
    for item in generate(_fp_template("fp-align-shift"), 7, NOW):
        ma, ea, mb, eb = _ab(item)
        x, y = _bits_value(ea), _bits_value(eb)
        assert x != y
        letter = "A" if x < y else "B"
        assert item["answer"]["accepted"][0] == f"{letter} {abs(x - y)}"
        letters.add(letter)
    assert letters == {"A", "B"}


def test_the_precision_loss_is_the_exact_sum_minus_the_truncated_value():
    from app.cs import floating
    for item in generate(_fp_template("fp-precision-loss"), 7, NOW):
        ma, ea, mb, eb = _ab(item)
        exact = floating.decode(ma, ea) + floating.decode(mb, eb)
        stored = floating.decode(*floating.encode_truncated(exact, 8, 4))
        loss = Fraction(item["answer"]["value"])
        assert loss == exact - stored and loss > 0
        assert ma[:2] == "01" and mb[:2] == "01"  # positive numbers only
        assert "cut off" in item["prompt"]


def test_the_denary_sum_is_the_two_values_added():
    from app.cs import floating
    for item in generate(_fp_template("fp-sum-denary"), 7, NOW):
        ma, ea, mb, eb = _ab(item)
        assert Fraction(item["answer"]["value"]) == floating.decode(ma, ea) + floating.decode(mb, eb)


FP_FORM_BREAKS = {
    "fp-align-shift": [r"A's exponent [01]{4} is (-?\d+)", r"B's exponent [01]{4} is (-?\d+)",
                       r"smaller by (\d+)"],
    "fp-precision-loss": [r"^A is ([\d.]+)", r" and B is ([\d.]+),", r"the exact sum is ([\d.]+)\.",
                          r"worth ([\d.]+)\.", r"= ([\d.]+)\.$"],
    "fp-sum-denary": [r"^A is (-?[\d.]+)", r" and B is (-?[\d.]+)\.", r"A \+ B is (-?[\d.]+)\."],
}


@pytest.mark.parametrize("slug,pattern", [(s, p) for s, ps in FP_FORM_BREAKS.items() for p in ps])
def test_a_wrong_number_in_a_new_floating_point_explanation_is_caught(slug, pattern):
    from app.templates.core import cross_check
    template = _fp_template(slug)
    for seed in range(1, 6):
        item = _bump_first(pattern)(make_item(template, seed, NOW))
        assert cross_check(template, draw_params(template, seed), item), (seed, pattern)


def test_a_wrong_shifted_mantissa_in_the_alignment_explanation_is_caught():
    from app.templates.core import cross_check
    template = _fp_template("fp-align-shift")
    for seed in range(1, 6):
        item = dict(make_item(template, seed, NOW))
        item["explanation"] = re.sub(r"becomes ([01]+)", lambda m: "becomes " + m.group(1)[::-1]
                                     if m.group(1) != m.group(1)[::-1] else "becomes 1" + m.group(1),
                                     item["explanation"])
        assert cross_check(template, draw_params(template, seed), item), seed


# Lead 2026-12-11: more forms on 1.4.1 (g) (floating point representation and normalisation),
# each its own family and engine record, version 1.
G_FORMS = {"fp-which-normalised": "cs-fp-which-normalised", "fp-largest-value": "cs-fp-largest",
           "fp-compare": "cs-fp-compare", "fp-precision-gap": "cs-fp-gap"}


@pytest.mark.parametrize("slug", list(G_FORMS))
def test_each_new_representation_form_sits_on_1_4_1_g_with_its_own_family(slug):
    template = _fp_template(slug)
    assert template.topic == "alevel-cs-ocr-1-4-1-g" and template.look_alike == G_FORMS[slug]
    assert template.version == 1
    for item in generate(template, 3, NOW):
        [engine] = [c for c in item["verification"]["checks"] if c["name"] == "maths-engine"]
        assert "The recheck established that" in engine["notes"]


def test_exactly_one_listed_mantissa_is_normalised_and_it_is_the_marked_option():
    for item in generate(_fp_template("fp-which-normalised"), 7, NOW):
        assert item["type"] == "multiple_choice"
        normal = [o[0] != o[1] and set(o) != {"0"} for o in item["options"]]
        assert normal.count(True) == 1 and item["answer"]["option"] == normal.index(True)
        assert all(o in item["prompt"] for o in item["options"])


def _format(prompt):
    return [int(x) for x in re.search(r"the mantissa is (\d+) bits and the exponent is (\d+) "
                                      r"bits", prompt).groups()]


def test_the_largest_value_is_the_largest_mantissa_times_the_largest_power():
    seen = set()
    for item in generate(_fp_template("fp-largest-value"), 7, NOW):
        m, e = _format(item["prompt"])
        expected = (1 - Fraction(1, 2 ** (m - 1))) * Fraction(2) ** (2 ** (e - 1) - 1)
        assert Fraction(item["answer"]["value"]) == expected
        seen.add((m, e))
    assert len({e for _, e in seen}) > 1 and len({m for m, _ in seen}) > 1


def test_the_larger_number_is_not_the_one_with_the_larger_mantissa_alone():
    from app.cs import floating
    for item in generate(_fp_template("fp-compare"), 7, NOW):
        ma, ea, mb, eb = _ab(item)
        va, vb = floating.decode(ma, ea), floating.decode(mb, eb)
        assert va != vb and item["answer"]["accepted"][0] == ("A" if va > vb else "B")
        # the mantissas alone point the other way, so the exponents matter
        assert (_bits_value(ma) > _bits_value(mb)) != (va > vb)


def test_the_precision_gap_is_the_last_mantissa_bit_times_the_power_of_two():
    for item in generate(_fp_template("fp-precision-gap"), 7, NOW):
        exponent = re.search(r"exponent ([01]{4})", item["prompt"]).group(1)
        assert Fraction(item["answer"]["value"]) == Fraction(1, 128) * Fraction(2) ** _bits_value(exponent)


G_BREAKS = {
    "fp-largest-value": [r"worth ([\d.]+), and", r"worth (\d+), so", r"= ([\d.]+)\.$"],
    "fp-compare": [r"^A is (-?[\d.]+)", r" and B is (-?[\d.]+),"],
    "fp-precision-gap": [r"the exponent [01]{4} is (-?\d+)", r"= ([\d.]+)\.$"],
}


@pytest.mark.parametrize("slug,pattern", [(s, p) for s, ps in G_BREAKS.items() for p in ps])
def test_a_wrong_number_in_a_representation_explanation_is_caught(slug, pattern):
    from app.templates.core import cross_check
    template = _fp_template(slug)
    for seed in range(1, 6):
        item = _bump_first(pattern)(make_item(template, seed, NOW))
        assert cross_check(template, draw_params(template, seed), item), (seed, pattern)


def test_a_wrong_reason_in_the_normalised_explanation_is_caught():
    from app.templates.core import cross_check
    template = _fp_template("fp-which-normalised")
    for seed in range(1, 6):
        item = dict(make_item(template, seed, NOW))
        item["explanation"] = item["explanation"].replace("starts 01", "starts 00", 1).replace(
            "starts 10", "starts 11", 1)
        assert cross_check(template, draw_params(template, seed), item), seed


def test_the_gap_is_described_as_one_unit_of_the_last_place_not_a_one_bit_change():
    # Codex on #851: 01000111 + 1 = 01001000 changes four bits, so "differs only in its last
    # bit" teaches a wrong increment rule. The gap is one unit of the last place's value.
    for item in generate(_fp_template("fp-precision-gap"), 7, NOW):
        for text in (item["hint"], item["explanation"]):
            assert "only in its last bit" not in text and "differ by the last bit" not in text
        assert "one unit of the last place" in item["explanation"]


# Lead 2026-12-15: more forms on 1.4.1 (i) toward 10 families, each a different thing asked and
# each its own family; they declare the same facts as the forward forms.
SHIFT_MASK_FORMS = {"mask-which-op": "cs-mask-which-op", "shift-before": "cs-shift-before"}


@pytest.mark.parametrize("slug", list(SHIFT_MASK_FORMS))
def test_each_new_shift_or_mask_form_sits_on_1_4_1_i_with_its_own_family(slug):
    template = _template(slug)
    assert template.topic == "alevel-cs-ocr-1-4-1-i"
    assert template.look_alike == SHIFT_MASK_FORMS[slug]
    on_topic = [t for t in TEMPLATES if t.topic == template.topic]
    assert len({_opening(t) for t in on_topic}) == len(on_topic)


def test_exactly_one_operation_turns_the_number_into_the_result_and_it_is_marked():
    seen = set()
    for item in generate(_template("mask-which-op"), 7, NOW):
        assert item["type"] == "multiple_choice" and item["options"] == ["AND", "OR", "XOR"]
        a, result, mask = re.search(r"8-bit binary number ([01]{8}) into ([01]{8}) with the mask "
                                    r"([01]{8})", item["prompt"]).groups()
        a, mask = int(a, 2), int(mask, 2)
        outs = {"AND": a & mask, "OR": a | mask, "XOR": a ^ mask}
        fits = [op for op, v in outs.items() if format(v, "08b") == result]
        assert fits == [item["options"][item["answer"]["option"]]]
        assert len(set(outs.values())) == 3
        seen.add(fits[0])
    assert seen == {"AND", "OR", "XOR"}


def test_shifting_the_answer_gives_the_stated_register_and_loses_only_zeros():
    from app.cs import bases
    seen = set()
    for item in generate(_template("shift-before"), 7, NOW):
        direction, k, after = re.search(r"logical shift (left|right) by (\d) places? and then holds "
                                        r"([01]{8})", item["prompt"]).groups()
        before = item["answer"]["accepted"][0]
        assert bases.shift(before, int(k), direction=direction, kind="logical") == after
        lost = before[:int(k)] if direction == "left" else before[-int(k):]
        assert set(lost) == {"0"}
        seen.add(direction)
    assert seen == {"left", "right"}


@pytest.mark.parametrize("slug,change", [
    ("mask-which-op", lambda i: {**i, "explanation": re.sub(r"[01]{8}", "11111111", i["explanation"], count=1)}),
    ("shift-before", lambda i: {**i, "explanation": re.sub(r"held ([01]{8})", "held 00000000", i["explanation"])}),
])
def test_a_wrong_value_in_a_new_shift_or_mask_explanation_is_caught(slug, change):
    for seed in range(1, 6):
        changed = change(make_item(_template(slug), seed, NOW))
        assert changed["explanation"] != make_item(_template(slug), seed, NOW)["explanation"]
        assert _recheck_with(slug, seed, lambda _: changed), seed


# Lead 2026-12-15: more forms on 1.4.1 (d) toward 10 families, each a different thing asked and
# each its own family. Column addition is course content, so these declare no facts.
ARITH_FORMS = {"binary-missing-addend": "cs-bin-missing-addend",
               "binary-carries": "cs-bin-carries"}


@pytest.mark.parametrize("slug", list(ARITH_FORMS))
def test_each_new_binary_arithmetic_form_sits_on_1_4_1_d_with_its_own_family(slug):
    template = _template(slug)
    assert template.topic == "alevel-cs-ocr-1-4-1-d"
    assert template.look_alike == ARITH_FORMS[slug]
    on_topic = [t for t in TEMPLATES if t.topic == template.topic]
    assert len({_opening(t) for t in on_topic}) == len(on_topic)


def test_the_missing_addend_makes_the_stated_total_and_needs_a_carry():
    for item in generate(_template("binary-missing-addend"), 7, NOW):
        a, total = re.search(r"^([01]{8}) plus which 8-bit unsigned binary number makes ([01]{8})\?",
                             item["prompt"]).groups()
        b = item["answer"]["accepted"][0]
        assert int(a, 2) + int(b, 2) == int(total, 2)
        assert int(a, 2) & int(b, 2)  # some column carries, so it is not just bit flipping


def test_the_carry_count_is_the_number_of_columns_that_carry():
    seen = set()
    for item in generate(_template("binary-carries"), 7, NOW):
        x, y = re.search(r"numbers ([01]{8}) and ([01]{8}) are added", item["prompt"]).groups()
        carry, count = 0, 0
        for a, b in zip(reversed(x), reversed(y)):
            carry = (int(a) + int(b) + carry) // 2
            count += carry
        assert item["answer"]["accepted"] == [str(count)]
        seen.add(count)
    assert len(seen) >= 3


@pytest.mark.parametrize("slug,change", [
    ("binary-missing-addend", lambda i: {**i, "explanation": re.sub(r"= (\d+)", lambda m: f"= {int(m.group(1)) + 1}", i["explanation"], count=1)}),
    ("binary-carries", lambda i: {**i, "explanation": re.sub(r"are ([01]{8}):", "are 00000000:", i["explanation"])}),
])
def test_a_wrong_value_in_a_new_binary_arithmetic_explanation_is_caught(slug, change):
    for seed in range(1, 6):
        changed = change(make_item(_template(slug), seed, NOW))
        assert changed["explanation"] != make_item(_template(slug), seed, NOW)["explanation"]
        assert _recheck_with(slug, seed, lambda _: changed), seed


# Lead 2026-12-15 (second set): more forms on 1.4.1 (d), new families only; the approved items
# stay as they are.
ARITH_MORE = {"twos-missing-subtrahend": "cs-twos-missing-subtrahend",
              "binary-borrows": "cs-bin-borrows"}


@pytest.mark.parametrize("slug", list(ARITH_MORE))
def test_each_further_binary_arithmetic_form_has_its_own_family_and_opening(slug):
    template = _template(slug)
    assert template.topic == "alevel-cs-ocr-1-4-1-d"
    assert template.look_alike == ARITH_MORE[slug]
    on_topic = [t for t in TEMPLATES if t.topic == template.topic]
    assert len({_opening(t) for t in on_topic}) == len(on_topic)


def test_the_missing_subtrahend_gives_the_stated_result():
    for item in generate(_template("twos-missing-subtrahend"), 7, NOW):
        x, r = re.search(r"^([01]{8}) minus which 8-bit two's complement number gives ([01]{8})\?",
                         item["prompt"]).groups()
        y = item["answer"]["accepted"][0]
        assert _bits_value(x) - _bits_value(y) == _bits_value(r)
        assert item["facts"] and item["needs_human_approval"] is True


def test_the_borrow_count_matches_column_subtraction_and_is_at_least_two():
    for item in generate(_template("binary-borrows"), 7, NOW):
        x, y = re.search(r"^When the 8-bit unsigned binary number ([01]{8}) is taken from "
                         r"([01]{8})", item["prompt"]).groups()[::-1]
        borrow, count = 0, 0
        for a, b in zip(reversed(x), reversed(y)):
            column = int(a) - int(b) - borrow
            borrow = 1 if column < 0 else 0
            count += borrow
        assert borrow == 0 and count >= 2
        assert item["answer"]["accepted"] == [str(count)]


@pytest.mark.parametrize("slug,change", [
    ("twos-missing-subtrahend", lambda i: {**i, "explanation": re.sub(r"is (-?\d+) and",
                                                                       lambda m: f"is {int(m.group(1)) + 1} and",
                                                                       i["explanation"], count=1)}),
    ("binary-borrows", lambda i: {**i, "explanation": re.sub(r"The difference is ([01]{8})",
                                                              "The difference is 00000000",
                                                              i["explanation"])}),
])
def test_a_wrong_value_in_a_further_arithmetic_explanation_is_caught(slug, change):
    for seed in range(1, 6):
        changed = change(make_item(_template(slug), seed, NOW))
        assert changed["explanation"] != make_item(_template(slug), seed, NOW)["explanation"]
        assert _recheck_with(slug, seed, lambda _: changed), seed


# Lead 2026-12-15: more forms on 1.4.1 (b) toward 10 families, each its own family and opening.
# Place values are course content, so these declare no facts.
BIN_MORE = {"binary-count-ones": "cs-bin-count-ones", "binary-next": "cs-bin-next"}


@pytest.mark.parametrize("slug", list(BIN_MORE))
def test_each_further_binary_form_has_its_own_family_opening_and_no_facts(slug):
    template = _template(slug)
    assert template.topic == "alevel-cs-ocr-1-4-1-b"
    assert template.look_alike == BIN_MORE[slug]
    on_topic = [t for t in TEMPLATES if t.topic == template.topic]
    assert len({_opening(t) for t in on_topic}) == len(on_topic)
    for item in generate(template, 2, NOW):
        assert "facts" not in item


def test_the_count_of_ones_matches_the_8_bit_form():
    seen = set()
    for item in generate(_template("binary-count-ones"), 7, NOW):
        n = int(re.search(r"when (\d+) is written", item["prompt"]).group(1))
        ones = format(n, "08b").count("1")
        assert item["answer"]["accepted"] == [str(ones)] and 2 <= ones <= 6
        seen.add(ones)
    assert len(seen) >= 3


def test_the_next_number_carries_through_at_least_two_ones():
    for item in generate(_template("binary-next"), 7, NOW):
        x = re.search(r"straight after ([01]{8})\?", item["prompt"]).group(1)
        assert x.endswith("11") and x != "11111111"
        assert item["answer"]["accepted"][0] == format(int(x, 2) + 1, "08b")


@pytest.mark.parametrize("slug,change", [
    ("binary-count-ones", lambda i: {**i, "explanation": re.sub(r"it is ([01]{8})",
                                                                "it is 00000000", i["explanation"])}),
    ("binary-next", lambda i: {**i, "explanation": re.sub(r"is (\d+) in denary",
                                                          lambda m: f"is {int(m.group(1)) + 2} in denary",
                                                          i["explanation"], count=1)}),
])
def test_a_wrong_value_in_a_further_binary_explanation_is_caught(slug, change):
    for seed in range(1, 6):
        changed = change(make_item(_template(slug), seed, NOW))
        assert changed["explanation"] != make_item(_template(slug), seed, NOW)["explanation"]
        assert _recheck_with(slug, seed, lambda _: changed), seed


# Lead 2026-12-15: more forms on 1.4.1 (g) toward 10 families, each its own family and opening.
FP_G_MORE = {"fp-missing-exponent": "cs-fp-missing-exponent", "fp-same-value": "cs-fp-same-value"}
FP_G_RECORDS = {
    "fp-missing-exponent": "the answer is the only exponent that makes the mantissa worth the "
                           "stated value, and the mantissa's value, the ratio and the power the "
                           "explanation states are right.",
    "fp-same-value": "exactly one option is worth the same as the given number, it is the marked "
                     "option, and every value the explanation states is right.",
}


@pytest.mark.parametrize("slug", list(FP_G_MORE))
def test_each_further_fp_representation_form_has_its_own_family_opening_and_record(slug):
    template = _fp_template(slug)
    assert template.topic == "alevel-cs-ocr-1-4-1-g" and template.look_alike == FP_G_MORE[slug]
    # the original forms share one family and one opening; each new form opens differently
    others = [t for t in TEMPLATES if t.topic == template.topic and t is not template]
    assert _opening(template) not in {_opening(t) for t in others}
    for item in generate(template, 3, NOW):
        assert FP_FORMAT_WORDS in item["prompt"]
        assert item["facts"] and item["needs_human_approval"] is True
        [engine] = [c for c in item["verification"]["checks"] if c["name"] == "maths-engine"]
        assert engine["notes"].endswith("The recheck established that " + FP_G_RECORDS[slug])


def test_the_missing_exponent_makes_the_mantissa_worth_the_value():
    from app.cs import floating
    for item in generate(_fp_template("fp-missing-exponent"), 7, NOW):
        mantissa, value = re.search(r"has mantissa ([01]{8})\. What exponent, in denary, makes it "
                                    r"worth (-?[\d.]+)\?", item["prompt"]).groups()
        e = int(item["answer"]["accepted"][0])
        assert -8 <= e <= 7
        assert floating.decode(mantissa, format(e % 16, "04b")) == Fraction(value)


def test_exactly_one_option_has_the_same_value_and_it_is_marked():
    from app.cs import floating
    for item in generate(_fp_template("fp-same-value"), 7, NOW):
        m, e = re.search(r"with mantissa ([01]{8}) and exponent ([01]{4}):", item["prompt"]).groups()
        target = floating.decode(m, e)
        values = [floating.decode(*o.split()) for o in item["options"]]
        assert [v == target for v in values].count(True) == 1
        assert values.index(target) == item["answer"]["option"]
        assert not floating.is_normalised(item["options"][item["answer"]["option"]].split()[0])


@pytest.mark.parametrize("slug,pattern", [("fp-missing-exponent", r"is worth (-?[\d.]+);"),
                                          ("fp-same-value", r"is worth (-?[\d.]+)\.")])
def test_a_wrong_number_in_a_further_fp_representation_explanation_is_caught(slug, pattern):
    from app.templates.core import cross_check
    template = _fp_template(slug)
    for seed in range(1, 6):
        item = _bump_first(pattern)(make_item(template, seed, NOW))
        assert cross_check(template, draw_params(template, seed), item), (seed, pattern)


def test_the_right_same_value_option_is_not_given_away_by_its_exponent():
    # The right option's exponent must not always be the largest (or the smallest) of the three,
    # or a student could pick it without working anything out.
    ranks = set()
    for item in generate(_fp_template("fp-same-value"), 7, NOW):
        exponents = [_bits_value(o.split()[1]) for o in item["options"]]
        right = exponents[item["answer"]["option"]]
        ranks.add(sorted(exponents).index(right))
    assert len(ranks) >= 2, ranks


# Question bank review, 2026-12-30: small wording faults that must not come back.
def test_generated_computing_questions_have_no_known_wording_faults():
    for slug in ("denary-to-binary", "fp-align-shift", "shifts", "tree-traversal", "delete-count",
                 "full-adder", "flip-flop-timeline", "truth-table"):
        for item in generate(_template(slug), 7, NOW):
            text = " ".join((item["prompt"], item["hint"], item["explanation"]))
            assert not re.search(r"\b1 places\b|\ba arithmetic\b|\b[Aa] in-order\b|\b0 inputs\b", text)
            assert not re.search(r"The rows where [^.]* is ", item["explanation"])
            if slug == "denary-to-binary":
                bits = item["answer"]["accepted"][0]
                assert ("leading zeros" in item["explanation"]) == (bits[0] == "0")
            if slug == "truth-table":
                assert ("bracket" in item["hint"]) == ("(" in item["prompt"].split(". Work")[0])
            for x, y in re.findall(r"pulse in D from t = ([\d.]+) to t = ([\d.]+) starts and ends "
                                   r"between two rising edges", item["explanation"]):
                assert 2 < float(x) and float(y) < 8
