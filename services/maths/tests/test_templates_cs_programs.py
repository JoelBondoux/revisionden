"""A-Level Computer Science templates (OCR H446), strand 4: program tracing, 2.2.1 (a) to (d)
and 1.2.4 (c).

Answers come from the CS engine (app/cs/pseudocode, app/cs/lmc). Each recheck reads the program
back from the question and works it out with its own Python; these tests break items the way each
engine-record statement rules out and expect the recheck to catch it (lead ruling, 2026-12-01).
"""
import re

import pytest

from app.templates import build
from app.templates.alevel_cs import TEMPLATES
from app.templates.core import cross_check, draw_params, generate, make_item

NOW = "2026-12-01T00:00:00Z"
PROGRAMS = [t for t in TEMPLATES
            if t.topic.startswith(("alevel-cs-ocr-2-2-1-", "alevel-cs-ocr-1-2-4-c"))]
DFE_URL = ("https://assets.publishing.service.gov.uk/media/5a7dbefb40f0b65d88634282/"
           "A_level_computer_science_subject_content.pdf")
POINTS = {"alevel-cs-ocr-2-2-1-a", "alevel-cs-ocr-2-2-1-b", "alevel-cs-ocr-2-2-1-c",
          "alevel-cs-ocr-2-2-1-d", "alevel-cs-ocr-1-2-4-c"}
RECORDS = {
    "for-loop-total": "the program prints that number, and total takes the values the "
                      "explanation lists.",
    "while-loop-count": "the program prints that count, and the explanation's starting x, the "
                        "values x takes after each pass and its stopping test are right.",
    "if-elseif-branch": "the program prints that word, as the explanation says.",
    "nested-loop-count": "the program prints that count, and the inner loop runs the numbers of "
                         "times the explanation lists.",
    "do-until-loop": "the program prints that number, and n takes the values the explanation "
                     "lists.",
    "digit-sum": "the program prints that number, and total takes the values the explanation "
                 "lists.",
    "array-maximum": "the program prints that number, and the explanation's starting value "
                     "of biggest, its range of i and the values biggest takes are right.",
    "loop-line-count": "the line runs that many times, and the values the explanation says its "
                       "variable takes are the ones it takes.",
    "branch-boundary": "exactly the whole numbers in the explanation's range make the program print "
                       "that word, and the answer is the smallest or largest of them, as asked.",
    "recursive-function": "the program prints that number, and f(1) to f(n) are the values the "
                          "explanation lists.",
    "recursion-call-count": "f is called that many times in all, and the call counts the "
                            "explanation lists for each n are right.",
    "recursion-missing-base": "that base value makes the program print the stated number, and "
                              "the values of f the explanation lists are right.",
    "recursion-never-stops": "exactly one of the calls never reaches the base case, it is the "
                             "answer, and the values of n the explanation follows for each call "
                             "are right.",
    "recursion-waiting-calls": "those calls are waiting, in that order, when the base case starts, "
                               "and the base test and step the explanation gives are right.",
    "recursion-unwind": "the program prints those numbers in that order, and the stopping test "
                        "and step the explanation gives are right.",
    "byref-swapped-calls": "the program prints those two numbers, and the value each call gives "
                           "its byRef variable, as the explanation states, is right.",
    "function-nested-call": "the program prints that number, and the inner and outer return "
                            "values the explanation gives are right.",
    "function-true-count": "the program prints that count, and the values of i the explanation "
                           "lists are exactly those that make check return true.",
    "recursive-countdown": "the program prints those numbers in that order, and the call that "
                           "stops has the n the explanation states.",
    "local-and-global": "the program prints those two numbers, and the parameter's and the "
                        "global's values the explanation states are right.",
    "global-final-value": "the global total ends with that value, and the values the explanation "
                          "gives after each call are right.",
    "scope-start-value": "that start makes the global total end at the question's value, and the "
                         "additions and subtraction the explanation gives are right.",
    "scope-local-names": "those are exactly the parameters and the variables first assigned "
                         "inside the procedure without global, and the names the explanation "
                         "gives as local and as global are right.",
    "scope-error-variable": "the program stops at that variable, and the parameter and local "
                            "variable the explanation names are the procedure's own.",
    "scope-which-changes": "only that procedure changes the global total, and what the "
                           "explanation says each procedure changes is right.",
    "by-ref-and-by-val": "the program prints those two numbers, and the values the explanation "
                         "states for x and y are right.",
    "byref-which-param": "only that parameter being byRef gives the stated output, and the values "
                         "the explanation gives for each case are right.",
    "function-missing-arg": "that argument makes the program print the stated number, and the "
                            "working the explanation states is right.",
    "function-calls": "the program prints that number, and the two return values the "
                      "explanation states are right.",
    "lmc-arithmetic": "the program outputs that number, and the accumulator values the "
                      "explanation states are right.",
    "lmc-countdown": "the program outputs those numbers in that order, and the next value the "
                     "explanation states is right.",
    "lmc-bigger": "the program outputs the bigger input, and the subtraction and branch the "
                  "explanation states are right.",
    "lmc-machine-code": "the mailbox holds that number once assembled, and the opcode and "
                        "address the explanation states are right.",
    "lmc-mailbox-after": "the mailbox holds that value when the program halts, and the values "
                         "the explanation says it takes are right.",
    "lmc-missing-input": "that second input makes the program output the stated number, and the "
                         "working the explanation states is right.",
}


def _slug(template):
    return template.id[len(template.topic) + 1:]


def test_every_tracing_point_has_its_templates_and_about_a_hundred_items():
    assert {t.topic for t in PROGRAMS} == POINTS
    assert {_slug(t) for t in PROGRAMS} == set(RECORDS)
    assert len(PROGRAMS) * build.COURSES["alevel-cs"].count >= 100


@pytest.mark.parametrize("template", PROGRAMS, ids=lambda t: t.id)
def test_the_program_is_shown_in_code_under_a_one_line_question(template):
    language = "lmc" if template.topic.endswith("1-2-4-c") else "pseudocode"
    for item in generate(template, 7, NOW):
        assert "\n" not in item["prompt"] and item["prompt"].endswith(("?", "."))
        assert item["code_language"] == language
        lines = item["code"].split("\n")
        assert len(lines) <= 30 and max(map(len, lines)) <= 60
        assert "\t" not in item["code"] and not item["code"].endswith("\n")


@pytest.mark.parametrize("template", PROGRAMS, ids=lambda t: t.id)
def test_citations_follow_the_ocr_ruling(template):
    for item in generate(template, 2, NOW):
        ocr = [c for c in item["citations"] if "ocr.org.uk" in c["url"]]
        assert all(c["source_type"] == "location" and "quote" not in c for c in ocr)
        # one for the topic leaf, plus any appendix page a declared fact rests on (lead 2026-12-16)
        assert len([c for c in ocr if "Appendix" not in c["location"]]) == 1
        dfe = [c for c in item["citations"] if c["url"] == DFE_URL]
        if template.topic.startswith("alevel-cs-ocr-2-2-1-"):
            assert [c["quote"] for c in dfe] == ["fundamentals of programming"]
        else:  # no DfE line covers LMC (#499): location only, approved individually
            assert dfe == [] and item["needs_human_approval"] is True


@pytest.mark.parametrize("template", PROGRAMS, ids=lambda t: t.id)
def test_every_item_declares_how_the_language_behaves_and_waits_for_approval(template):
    for item in generate(template, 2, NOW):
        assert item["facts"] and item["needs_human_approval"] is True
        for fact in item["facts"]:
            assert fact["statement"] not in item["hint"]


@pytest.mark.parametrize("template", PROGRAMS, ids=lambda t: t.id)
def test_every_question_states_the_conventions_it_depends_on(template):
    for item in generate(template, 7, NOW):
        prompt = item["prompt"]
        if template.id.endswith("lmc-machine-code"):
            # Nothing is run, so how BRP branches does not matter: the number codes do.
            assert "BRP is 8xx" in prompt and "BRP branches" not in prompt
            continue
        if template.id.endswith("lmc-mailbox-after"):
            assert "from -999 to 999" in prompt
        if "BRP" in prompt:
            assert "BRP branches when the accumulator is zero or more" in prompt
        code = item["code"]
        if "BRP" in code:
            assert "BRP branches when the accumulator is zero or more" in prompt
        if "global count" in code:
            assert "the parameter count is local to bump" in prompt
        if "array " in code:
            assert "positions are numbered from 0" in prompt
        if "commas" in item["explanation"] or ", " in item["answer"]["accepted"][0]:
            assert "separated by commas" in prompt


@pytest.mark.parametrize("template", PROGRAMS, ids=lambda t: t.id)
def test_each_engine_record_says_exactly_what_its_recheck_established(template):
    for item in generate(template, 3, NOW):
        [engine] = [c for c in item["verification"]["checks"] if c["name"] == "maths-engine"]
        assert engine["tool"] == "revisionden-cs-engine"
        assert "CS engine" in engine["notes"] and "second method" in engine["notes"]
        assert engine["notes"].endswith("The recheck established that " + RECORDS[_slug(template)])


def _recheck(template, seed, change):
    return cross_check(template, draw_params(template, seed), change(make_item(template, seed, NOW)))


def _wrong_answer(item):
    item = dict(item)
    first = item["answer"]["accepted"][0]
    numbers = re.findall(r"-?\d+", first)
    words = {"high": "middle", "middle": "low", "low": "high"}
    wrong = (first[: first.rfind(numbers[-1])] + str(int(numbers[-1]) + 1) if numbers
             else words[first] if first in words else first + "z")  # a name: no such variable
    item["answer"] = {"accepted": [wrong]}
    return item


@pytest.mark.parametrize("template", PROGRAMS, ids=lambda t: t.id)
def test_the_printed_output_is_backed_by_the_recheck(template):
    for seed in range(1, 8):
        assert _recheck(template, seed, _wrong_answer), seed


def _wrong_explanation(item):
    """Change the last number the explanation states before its final clause."""
    item = dict(item)
    text = item["explanation"]
    numbers = list(re.finditer(r"-?\d+", text))
    target = numbers[-2] if len(numbers) > 1 else numbers[-1]
    item["explanation"] = text[:target.start()] + str(int(target.group()) + 1) + text[target.end():]
    return item


NAME_ANSWERS = {"scope-local-names", "scope-error-variable", "scope-which-changes",
                "byref-which-param"}


@pytest.mark.parametrize("template", [t for t in PROGRAMS if _slug(t) != "if-elseif-branch"
                                      and _slug(t) not in NAME_ANSWERS],
                         ids=lambda t: t.id)
def test_the_values_the_explanation_states_are_backed_by_the_recheck(template):
    for seed in range(1, 8):
        assert _recheck(template, seed, _wrong_explanation), seed


def test_the_branch_word_in_the_explanation_is_backed_by_the_recheck():
    template = next(t for t in PROGRAMS if _slug(t) == "if-elseif-branch")

    def other_word(item):
        item = dict(item)
        word = item["answer"]["accepted"][0]
        other = {"high": "middle", "middle": "low", "low": "high"}[word]
        item["explanation"] = re.sub(rf"prints {word}\.$", f"prints {other}.", item["explanation"])
        return item
    for seed in range(1, 8):
        assert _recheck(template, seed, other_word), seed


def _bump_program_number(item):
    """Change the first number in the program that the output depends on."""
    item = dict(item)
    program = item["code"]
    m = re.search(r"(?<![\[\w])(\d+)(?![\]\w])", program)
    if m:
        item["code"] = program[:m.start()] + str(int(m.group()) + 1) + program[m.end():]
    else:  # the numbers are the inputs in the question (LMC)
        item["prompt"] = re.sub(r"\d+", lambda n: str(int(n.group()) + 1), item["prompt"],
                                count=1)
    return item


@pytest.mark.parametrize("template", PROGRAMS, ids=lambda t: t.id)
def test_a_program_that_disagrees_with_its_answer_is_caught(template):
    for seed in range(1, 8):
        assert _recheck(template, seed, _bump_program_number), seed


def test_an_array_that_does_not_match_its_declared_size_is_caught():
    template = next(t for t in PROGRAMS if _slug(t) == "array-maximum")

    def bigger_size(item):
        item = dict(item)
        item["code"] = re.sub(r"array nums\[(\d+)\]",
                              lambda m: f"array nums[{int(m.group(1)) + 1}]", item["code"])
        return item
    for seed in range(1, 8):
        assert _recheck(template, seed, bigger_size), seed


def test_an_lmc_question_without_the_brp_rule_is_caught():
    for slug in ("lmc-countdown", "lmc-bigger"):
        template = next(t for t in PROGRAMS if _slug(t) == slug)

        def no_rule(item):
            item = dict(item)
            item["prompt"] = item["prompt"].replace(
                "In this program BRP branches when the accumulator is zero or more. ", "")
            return item
        assert _recheck(template, 1, no_rule)


def test_a_hint_never_contains_the_answer():
    # The validator's hint check (content:validate): "MOD 10" in the digit-sum hint must not be the
    # answer itself.
    for template in PROGRAMS:
        for item in generate(template, 7, NOW):
            answer = item["answer"]["accepted"][0]
            assert not re.search(rf"(?<![\d.]){re.escape(answer)}(?![\d.])", item["hint"]), item["id"]


def _template(slug):
    return next(t for t in PROGRAMS if _slug(t) == slug)


WHILE_EXPLANATION = re.compile(
    r"^x starts at (\d+)\. The loop body runs (\d+) times?, and x becomes ([\d, ]+)\. "
    r"Then (\d+) < (\d+) is false, so the loop stops and the program prints (\d+)\.$")
ARRAY_EXPLANATION = re.compile(
    r"^biggest starts as nums\[0\] = (-?\d+)\. After the pass for each i from 1 to (\d+), "
    r"biggest is ([-\d, ]+), so the program prints (-?\d+)\.$")


def test_the_while_loop_explanation_keeps_the_start_apart_from_the_passes():
    for seed in range(1, 8):
        item = make_item(_template("while-loop-count"), seed, NOW)
        m = WHILE_EXPLANATION.match(item["explanation"])
        assert m, item["explanation"]
        start, runs, after, last, limit, printed = m.groups()
        assert f"x = {start}\n" in item["code"] and f"while x < {limit}" in item["code"]
        values = [int(v) for v in after.split(", ")]
        assert len(values) == int(runs) == int(printed) and values[-1] == int(last)


def test_the_array_maximum_explanation_names_the_start_and_each_pass():
    for seed in range(1, 8):
        item = make_item(_template("array-maximum"), seed, NOW)
        m = ARRAY_EXPLANATION.match(item["explanation"])
        assert m, item["explanation"]
        start, top, seen, printed = m.groups()
        assert f"nums[0] = {start}\n" in item["code"] and f"for i = 1 to {top}" in item["code"]
        assert len(seen.split(", ")) == int(top) and seen.split(", ")[-1] == printed


@pytest.mark.parametrize("slug", ["while-loop-count", "array-maximum"])
def test_every_number_in_the_reworded_explanations_is_checked(slug):
    template = _template(slug)
    for seed in range(1, 8):
        item = make_item(template, seed, NOW)
        for k, number in enumerate(re.finditer(r"-?\d+", item["explanation"])):
            text = item["explanation"]

            def change(it, n=number, t=text):
                it = dict(it)
                it["explanation"] = t[:n.start()] + str(int(n.group()) + 1) + t[n.end():]
                return it
            if slug == "array-maximum" and text[number.start() - 5:number.start()] == "nums[":
                continue  # the 0 in nums[0] is the position's name, not a value
            assert _recheck(template, seed, change), (seed, k)


def test_the_reworded_templates_are_at_version_two():
    assert _template("while-loop-count").version == 2
    assert _template("array-maximum").version == 2


# Lead 2026-12-10: three more forms on 2.2.1 (c) (ceiling 6), each a different thing asked and
# its own look-alike family. Their answers are names, so their checks change names, not numbers.
SCOPE_FORMS = {"scope-local-names": "cs-scope-local-names",
               "scope-error-variable": "cs-scope-error-variable",
               "scope-which-changes": "cs-scope-which-changes"}


@pytest.mark.parametrize("slug", list(SCOPE_FORMS))
def test_each_new_scope_form_sits_on_2_2_1_c_with_its_own_family(slug):
    template = _template(slug)
    assert template.topic == "alevel-cs-ocr-2-2-1-c" and template.look_alike == SCOPE_FORMS[slug]


def _globals_of(code):
    return set(re.findall(r"^global (\w+) =", code, re.M))


def test_local_names_are_the_parameters_and_unshared_assignments_in_alphabetical_order():
    seen = set()
    for item in generate(_template("scope-local-names"), 7, NOW):
        code = item["code"]
        params = re.search(r"^procedure tally\((\w+), (\w+)\)$", code, re.M).groups()
        body = re.findall(r"^    (\w+) = ", code, re.M)
        local = sorted(set(params) | (set(body) - _globals_of(code)))
        assert item["answer"]["accepted"] == [", ".join(local)]
        assert "total" not in local and "separated by commas" in item["prompt"]
        seen.add(len(local))
    assert seen == {3, 4}, seen  # sometimes a second body variable is global


def test_the_error_variable_is_the_first_printed_name_that_is_not_global():
    firsts = set()
    for item in generate(_template("scope-error-variable"), 7, NOW):
        printed = re.findall(r"^print\((\w+)\)$", item["code"], re.M)
        first = next(n for n in printed if n not in _globals_of(item["code"]))
        assert item["answer"]["accepted"] == [first]
        firsts.add(first)
    assert len(firsts) == 2  # sometimes the parameter, sometimes the local variable


def test_exactly_one_procedure_changes_the_global_and_it_is_the_answer():
    from app.cs import pseudocode
    for item in generate(_template("scope-which-changes"), 7, NOW):
        names = re.findall(r"^procedure (\w+)\(", item["code"], re.M)
        assert len(names) == 3
        start = pseudocode.run(item["code"]).variables["total"]
        changers = [n for n in names
                    if pseudocode.run(item["code"] + f"\n{n}(5)").variables["total"] != start]
        assert changers == item["answer"]["accepted"]


@pytest.mark.parametrize("slug", list(SCOPE_FORMS))
def test_a_wrong_name_in_a_scope_explanation_is_caught(slug):
    template = _template(slug)
    for seed in range(1, 8):
        item = make_item(template, seed, NOW)
        first = re.search(r"\b(total)\b", item["explanation"])

        def change(it, m=first):
            it = dict(it)
            t = it["explanation"]
            it["explanation"] = t[:m.start()] + "totals" + t[m.end():]
            return it
        assert first and _recheck(template, seed, change), seed


# Lead 2026-12-11: more forms on 2.2.1 (d), each its own family.
PARAM_FORMS = {"byref-which-param": "cs-byref-which", "function-missing-arg": "cs-function-missing-arg"}


@pytest.mark.parametrize("slug", list(PARAM_FORMS))
def test_each_new_parameter_form_has_its_own_family(slug):
    assert _template(slug).look_alike == PARAM_FORMS[slug]


def test_only_the_named_parameter_being_byref_gives_the_stated_output():
    from app.cs import pseudocode
    seen = set()
    for item in generate(_template("byref-which-param"), 7, NOW):
        stated = re.search(r"output is (-?\d+), then (-?\d+)\.", item["prompt"]).groups()
        fits = []
        for name in ("amount", "extra"):
            header = ("procedure change(amount:byRef, extra:byVal)" if name == "amount"
                      else "procedure change(amount:byVal, extra:byRef)")
            src = item["code"].replace("procedure change(amount, extra)", header)
            if tuple(pseudocode.run(src).output) == stated:
                fits.append(name)
        assert fits == item["answer"]["accepted"]
        seen.add(fits[0])
    assert seen == {"amount", "extra"}


def test_the_missing_argument_makes_the_program_print_the_stated_number():
    from app.cs import pseudocode
    for item in generate(_template("function-missing-arg"), 7, NOW):
        out = re.search(r"prints (\d+)\.", item["prompt"]).group(1)
        k = item["answer"]["accepted"][0]
        assert pseudocode.run(f"k = {k}\n" + item["code"]).output == [out]


# Lead 2026-12-11: more forms on 1.2.4 (c), each its own family.
LMC_FORMS = {"lmc-machine-code": "cs-lmc-machine-code", "lmc-mailbox-after": "cs-lmc-memory",
             "lmc-missing-input": "cs-lmc-missing-input"}


@pytest.mark.parametrize("slug", list(LMC_FORMS))
def test_each_new_lmc_form_has_its_own_family(slug):
    assert _template(slug).look_alike == LMC_FORMS[slug]


def test_the_machine_code_is_what_the_engine_assembles():
    from app.cs import lmc
    for item in generate(_template("lmc-machine-code"), 7, NOW):
        k = int(re.search(r"into mailbox (\d+)\?", item["prompt"]).group(1))
        assert item["answer"]["accepted"] == [str(lmc.assemble(item["code"])[k])]
        assert lmc.assemble(item["code"])[k] >= 100  # an instruction with an address


def test_the_mailbox_after_is_what_the_engine_leaves():
    from app.cs import lmc
    for item in generate(_template("lmc-mailbox-after"), 7, NOW):
        label = re.search(r"mailbox (\w+) hold when", item["prompt"]).group(1)
        address = [ln.split()[0] for ln in item["code"].split("\n") if not ln.startswith(" ")]
        lines = item["code"].split("\n")
        k = next(i for i, ln in enumerate(lines) if ln.startswith(label + " "))
        assert item["answer"]["accepted"] == [str(lmc.run(item["code"], []).memory[k])]
        assert address


def test_the_missing_input_makes_the_stated_output():
    from app.cs import lmc
    for item in generate(_template("lmc-missing-input"), 7, NOW):
        first, out = map(int, re.search(r"input (\d+) first, this Little Man Computer program "
                                        r"outputs (-?\d+)", item["prompt"]).groups())
        second = int(item["answer"]["accepted"][0])
        assert lmc.run(item["code"], [first, second]).output == [out]


# Lead 2026-12-11: more forms on 2.2.1 (b), each its own family.
RECURSION_FORMS = {"recursion-call-count": "cs-recursion-calls",
                   "recursion-missing-base": "cs-recursion-missing-base"}


@pytest.mark.parametrize("slug", list(RECURSION_FORMS))
def test_each_new_recursion_form_has_its_own_family(slug):
    assert _template(slug).look_alike == RECURSION_FORMS[slug]


def _calls(n, stop):
    return 1 if n <= stop else 1 + _calls(n - 1, stop) + _calls(n - 2, stop)


def test_the_call_count_follows_the_two_branch_recursion():
    seen = set()
    for item in generate(_template("recursion-call-count"), 7, NOW):
        stop = int(re.search(r"if n <= (\d+) then", item["code"]).group(1))
        n = int(re.search(r"^print\(f\((\d+)\)\)$", item["code"], re.M).group(1))
        assert item["answer"]["accepted"] == [str(_calls(n, stop))]
        seen.add(item["answer"]["accepted"][0])
    assert len(seen) >= 4


def test_the_missing_base_makes_the_program_print_the_stated_number():
    from app.cs import pseudocode
    for item in generate(_template("recursion-missing-base"), 7, NOW):
        out = re.search(r"prints (-?\d+)\.", item["prompt"]).group(1)
        start = item["answer"]["accepted"][0]
        assert pseudocode.run(f"global start = {start}\n" + item["code"]).output == [out]
        assert "return start" in item["code"]


# Lead 2026-12-15: three more forms on 2.2.1 (b) toward 10 families, each its own family and
# opening.
MORE_RECURSION = {"recursion-never-stops": "cs-recursion-never-stops",
                  "recursion-waiting-calls": "cs-recursion-waiting",
                  "recursion-unwind": "cs-recursion-unwind"}


@pytest.mark.parametrize("slug", list(MORE_RECURSION))
def test_each_further_recursion_form_has_its_own_family_and_opening(slug):
    template = _template(slug)
    assert template.look_alike == MORE_RECURSION[slug]
    on_topic = [t for t in PROGRAMS if t.topic == template.topic]
    openings = {}
    for t in on_topic:
        words = " ".join(make_item(t, 1, NOW)["prompt"].lower().split()[:6])
        openings.setdefault(re.sub(r"\d+", "#", words), set()).add(t.look_alike)
    assert all(len(f) == 1 for f in openings.values()), openings
    assert len(on_topic) >= 7


def test_exactly_one_call_never_reaches_the_base_case_and_the_engine_cannot_finish_it():
    from app.cs import pseudocode
    for item in generate(_template("recursion-never-stops"), 7, NOW):
        calls = [int(x) for x in re.search(r"Which of the calls f\((\d+)\), f\((\d+)\) and "
                                           r"f\((\d+)\)", item["prompt"]).groups()]
        stuck = []
        for n in calls:
            try:
                pseudocode.run(item["code"] + f"\nprint(f({n}))")
            except pseudocode.PseudocodeError:
                stuck.append(n)
        assert stuck == [int(item["answer"]["accepted"][0])]
        assert calls == sorted(calls)


def test_the_waiting_calls_are_every_call_above_the_base_case():
    from app.cs import pseudocode
    for item in generate(_template("recursion-waiting-calls"), 7, NOW):
        traced = item["code"].replace("function f(n)\n", "function f(n)\n    print(n)\n")
        entered = pseudocode.run(traced).output[:-1]
        assert item["answer"]["accepted"][0] == ", ".join(entered[:-1])
        assert 3 <= len(entered) - 1 <= 5


def test_the_unwinding_prints_in_increasing_order():
    from app.cs import pseudocode
    for item in generate(_template("recursion-unwind"), 7, NOW):
        out = pseudocode.run(item["code"]).output
        assert item["answer"]["accepted"][0] == ", ".join(out)
        assert [int(x) for x in out] == sorted(int(x) for x in out) and 3 <= len(out) <= 6
        assert item["code"].index("up(n - ") < item["code"].index("print(n)")


# Lead 2026-12-15: three more forms on 2.2.1 (d) toward 10 families, each its own family and
# opening.
MORE_PARAMS = {"byref-swapped-calls": "cs-byref-swapped",
               "function-nested-call": "cs-function-nested",
               "function-true-count": "cs-function-true-count"}


@pytest.mark.parametrize("slug", list(MORE_PARAMS))
def test_each_further_parameter_form_has_its_own_family_and_opening(slug):
    template = _template(slug)
    assert template.look_alike == MORE_PARAMS[slug]
    on_topic = [t for t in PROGRAMS if t.topic == template.topic]
    openings = {}
    for t in on_topic:
        words = " ".join(make_item(t, 1, NOW)["prompt"].lower().split()[:6])
        openings.setdefault(re.sub(r"\d+", "#", words), set()).add(t.look_alike)
    assert all(len(f) == 1 for f in openings.values()), openings
    assert len(on_topic) >= 7


def test_the_swapped_calls_change_a_different_variable_each_time():
    from app.cs import pseudocode
    for item in generate(_template("byref-swapped-calls"), 7, NOW):
        code = item["code"]
        assert "change(x, y)\nchange(y, x)" in code and "a:byRef, b:byVal" in code
        x, y = (int(v) for v in pseudocode.run(code).output)
        x0 = int(re.search(r"^x = (\d+)$", code, re.M).group(1))
        y0 = int(re.search(r"^y = (\d+)$", code, re.M).group(1))
        assert x != x0 and y != y0
        assert item["answer"]["accepted"] == [f"{x}, {y}"]


def test_the_nested_call_runs_the_inner_function_first():
    from app.cs import pseudocode
    for item in generate(_template("function-nested-call"), 7, NOW):
        inner = re.search(r"^print\(\w+\((\w+)\(", item["code"], re.M).group(1)
        assert item["explanation"].startswith(f"The inner call runs first: {inner}(")
        assert item["answer"]["accepted"] == pseudocode.run(item["code"]).output


def test_the_true_count_is_the_number_of_values_with_that_remainder():
    for item in generate(_template("function-true-count"), 7, NOW):
        k, r = map(int, re.search(r"return n MOD (\d+) == (\d+)", item["code"]).groups())
        top = int(re.search(r"for i = 1 to (\d+)", item["code"]).group(1))
        hits = [i for i in range(1, top + 1) if i % k == r]
        assert item["answer"]["accepted"] == [str(len(hits))] and 3 <= len(hits) <= 6
