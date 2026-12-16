"""More sequence, iteration and branching forms on OCR H446 2.2.1 (a), toward 10 families (lead:
topics furthest below 10 first).

Two new kinds of question, each its own look-alike family and its own opening, neither asking what
a program prints: how many times one line of a loop runs, and the smallest or largest whole
number typed in that makes a branching program print a given word. The CS engine runs each
program; each recheck reads the program back and works it out by its own Python version. These
tests work every answer out a third way and break items the way each engine-record statement
rules out, expecting the recheck to catch it.
"""
import re
from collections import Counter

import pytest

from app.templates.alevel_cs import LOOK_ALIKE, TEMPLATES
from app.templates.core import cross_check, draw_params, generate, make_item

NOW = "2026-12-16T00:00:00Z"
TOPIC = "alevel-cs-ocr-2-2-1-a"
FORMS = {"loop-line-count": "cs-loop-line-count", "branch-boundary": "cs-branch-boundary"}
RECORDS = {
    "loop-line-count": "the line runs that many times, and the values the explanation says its "
                       "variable takes are the ones it takes.",
    "branch-boundary": "exactly the whole numbers in the explanation's range make the program print "
                       "that word, and the answer is the smallest or largest of them, as asked.",
}
LINE = r"How many times does the line `(.+)` run\?"
BOUNDARY = (r"This program reads a whole number into x\. What is the (smallest|largest) whole "
            r"number that makes it print (\w+)\?")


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


def test_the_new_forms_open_differently_from_every_other_question_on_the_topic():
    on_topic = [t for t in TEMPLATES if t.topic == TOPIC]
    old = {_opening(make_item(t, 1, NOW)["prompt"]) for t in on_topic if t not in NEW}
    new = [_opening(make_item(t, 1, NOW)["prompt"]) for t in NEW]
    assert len(set(new)) == 2 and not set(new) & old, (new, old)


@pytest.mark.parametrize("slug", FORMS)
def test_every_item_shows_its_program_cites_ocr_declares_the_rules_and_waits(slug):
    for item in generate(_template(slug), 7, NOW):
        assert item["code_language"] == "pseudocode" and item["code"]
        ocr = item["citations"][0]
        assert ocr["source_type"] == "location" and "2.2.1(a)" in ocr["location"]
        assert item["facts"] and item["needs_human_approval"] is True


@pytest.mark.parametrize("slug", FORMS)
def test_each_engine_record_says_exactly_what_its_recheck_established(slug):
    for item in generate(_template(slug), 3, NOW):
        [engine] = [c for c in item["verification"]["checks"] if c["name"] == "maths-engine"]
        assert "services/maths/app/cs/pseudocode" in engine["notes"]
        assert engine["notes"].endswith("The recheck established that " + RECORDS[slug])


@pytest.mark.parametrize("slug", FORMS)
def test_the_answers_are_all_different_so_none_can_be_guessed(slug):
    answers = [i["answer"]["accepted"][0] for i in generate(_template(slug), 7, NOW)]
    assert max(Counter(answers).values()) <= 2 and len(set(answers)) >= 6, answers


@pytest.mark.parametrize("slug", FORMS)
def test_no_two_programs_are_the_same_shape(slug):
    # numbers masked: two programs differing only in their numbers would feel the same
    shapes = [re.sub(r"-?\d+", "#", i["code"]) for i in generate(_template(slug), 7, NOW)]
    assert len(set(shapes)) >= 6, shapes


# ---- a third method: run the program in Python, counting one line ----

def _python(code, target=None):
    """OCR pseudocode as Python source, with a counter after the target line."""
    out, depth = ["runs = 0", "seen = []"], 0
    for raw in code.splitlines():
        line = raw.strip()
        expr = (line.replace(" MOD ", " % ").replace(" DIV ", " // ")
                .replace("int(input(", "int(_input(").replace(" then", ""))
        ind = "    " * depth
        if m := re.fullmatch(r"for (\w+) = (.+) to (.+)", expr):
            out.append(f"{ind}for {m[1]} in range({m[2]}, ({m[3]}) + 1):")
            depth += 1
        elif expr.startswith("next ") or expr in ("endwhile", "endif"):
            depth -= 1
        elif m := re.fullmatch(r"while (.+)", expr):
            out.append(f"{ind}while {m[1]}:")
            depth += 1
        elif expr == "do":
            out.append(f"{ind}while True:")
            depth += 1
        elif m := re.fullmatch(r"until (.+)", expr):
            out.append(f"{ind}if {m[1]}: break")
            depth -= 1
        elif m := re.fullmatch(r"if (.+)", expr):
            out.append(f"{ind}if {m[1]}:")
            depth += 1
        elif m := re.fullmatch(r"elseif (.+)", expr):
            out.append(f"{'    ' * (depth - 1)}elif {m[1]}:")
        elif expr == "else":
            out.append(f"{'    ' * (depth - 1)}else:")
        else:
            out.append(f"{ind}{expr.replace('print(', '_print(')}")
            if line == target:
                name = line.split(" = ")[0]
                out.append(f"{ind}runs += 1; seen.append({name})")
    return "\n".join(out)


def _execute(code, target=None, typed=None):
    printed = []
    scope = {"_print": printed.append, "_input": lambda prompt: str(typed)}
    exec(_python(code, target), scope)  # noqa: S102 (our own fixed programs)
    return scope["runs"], scope["seen"], printed


def test_the_line_runs_the_answer_number_of_times():
    for item in generate(_template("loop-line-count"), 7, NOW):
        target = re.fullmatch(LINE, item["prompt"]).group(1)
        assert sum(line.strip() == target for line in item["code"].splitlines()) == 1
        runs, _, _ = _execute(item["code"], target)
        assert item["answer"]["accepted"] == [str(runs)], item["id"]


def test_the_branch_answer_is_the_smallest_or_largest_whole_number_that_prints_the_word():
    asked = set()
    for item in generate(_template("branch-boundary"), 7, NOW):
        which, word = re.fullmatch(BOUNDARY, item["prompt"]).groups()
        asked.add(which)
        hits = [x for x in range(-100, 201) if _execute(item["code"], typed=x)[2] == [word]]
        assert hits and hits[0] > -100 and hits[-1] < 200  # a bounded range
        assert hits == list(range(hits[0], hits[-1] + 1))  # with no gaps
        want = hits[0] if which == "smallest" else hits[-1]
        assert item["answer"]["accepted"] == [str(want)], item["id"]
    assert asked == {"smallest", "largest"}


def test_the_branch_programs_mix_strict_and_inclusive_tests():
    codes = "\n".join(i["code"] for i in generate(_template("branch-boundary"), 7, NOW))
    assert all(op in codes for op in (" > ", " >= ", " < ", " <= "))


@pytest.mark.parametrize("slug", FORMS)
@pytest.mark.parametrize("seed", range(1, 6))
def test_a_wrong_answer_or_explanation_value_is_caught(slug, seed):
    def more(item):
        return {**item, "answer": {"accepted": [str(int(item["answer"]["accepted"][0]) + 1)]}}

    def bump(item):
        text = re.sub(r"(-?\d+)(?=[^\d]*$)", lambda m: str(int(m.group(1)) + 1),
                      item["explanation"], count=1)
        assert text != item["explanation"]
        return {**item, "explanation": text}

    def bump_first(item):
        text = re.sub(r"-?\d+", lambda m: str(int(m.group(0)) + 1), item["explanation"], count=1)
        return {**item, "explanation": text}
    template = _template(slug)
    assert _recheck(template, seed, more)
    assert _recheck(template, seed, bump)
    assert _recheck(template, seed, bump_first)


@pytest.mark.parametrize("which,first,second", [
    ("smallest", "x > 40", "x < 100"),   # medium for every x up to 40: no smallest
    ("largest", "x < 10", "x > 5"),      # medium for every x from 10 up: no largest
])
def test_an_open_ended_range_cannot_pass_as_a_boundary(which, first, second):
    # Lead 2026-12-16: the recheck fails when the answer it finds sits at the edge of its search.
    from app.templates.alevel_cs_programs import _check_branch_boundary
    code = (f"x = int(input(\"Enter a whole number: \"))\nif {first} then\n    print(\"high\")\n"
            f"elseif {second} then\n    print(\"medium\")\nelse\n    print(\"low\")\nendif")
    item = {"prompt": f"This program reads a whole number into x. What is the {which} whole "
                      "number that makes it print medium?",
            "code": code, "answer": {"accepted": ["0"]}, "explanation": ""}
    errors = _check_branch_boundary({}, item)
    assert errors == ["the whole numbers that print the word are not a bounded range"], errors


def test_the_input_fact_says_only_what_ocr_states_and_its_page_is_cited():
    # Lead 2026-12-16: a new fact needs an official OCR citation (by location, decision 0013).
    for item in generate(_template("branch-boundary"), 7, NOW):
        [fact] = [f for f in item["facts"] if "input(" in f["statement"]]
        assert "string" not in fact["statement"]  # the guide does not say input returns a string
        assert 'int("3") returns 3' in fact["statement"]
        appendix = [c for c in item["citations"] if "Appendix 5d" in c.get("location", "")]
        assert len(appendix) == 1
        [c] = appendix
        assert c["source_type"] == "location" and "quote" not in c
        assert c["location"] == ("H446 Appendix 5d, Casting and Taking Input from User "
                                 "(page 33; PDF page 39)")
        assert c["document_ref"] == "H446 Version 3.0 (April 2026)" and c["supports"] == ["answer"]
