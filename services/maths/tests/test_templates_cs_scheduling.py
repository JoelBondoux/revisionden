"""A-Level Computer Science templates (OCR H446), strand 5a: scheduling algorithms, 1.2.1 (d).

Answers come from the CS engine (app/cs/scheduling). Each recheck reads the processes back from
the question and works the schedule out by a second method of its own; these tests break items the
way each engine-record statement rules out and expect the recheck to catch it.
"""
import re

import pytest

from app.cs import scheduling
from app.cs.scheduling import Process
from app.templates import build
from app.templates.alevel_cs import TEMPLATES
from app.templates.alevel_cs_scheduling import parse_processes, srt_has_tie
from app.templates.core import cross_check, draw_params, generate, make_item

NOW = "2026-12-09T00:00:00Z"
TOPIC = "alevel-cs-ocr-1-2-1-d"
SCHEDULING = [t for t in TEMPLATES if t.topic == TOPIC]
DFE_URL = ("https://assets.publishing.service.gov.uk/media/5a7dbefb40f0b65d88634282/"
           "A_level_computer_science_subject_content.pdf")
RECORDS = {
    "fcfs-finish": "the process finishes at that time, and each process runs over the times the "
                   "explanation lists.",
    "sjf-order": "the processes finish in that order, and the run times the explanation lists "
                 "are right.",
    "sjf-finish": "the process finishes at that time, and each process runs over the times the "
                  "explanation lists.",
    "srt-finish": "the process finishes at that time, and each stretch of processor time the "
                  "explanation lists is right.",
    "round-robin-finish": "the process finishes at that time, and each turn the explanation "
                          "lists is right.",
    "sched-waiting": "the process waits that long, and the run times, finish, arrival and need "
                     "the explanation states are right.",
    "sched-which-algorithm": "exactly one of the three algorithms gives the run the question "
                             "lists, and the runs the explanation gives for each are right.",
    "sched-sjf-saving": "the average waiting time falls by that much, and the runs and waiting "
                        "times the explanation gives for both algorithms are right.",
    "rr-switches": "the processor switches that many times, and each turn the explanation lists "
                   "is right.",
    "srt-running-at": "that process runs in that time unit, and each stretch of processor time "
                      "the explanation lists is right.",
}
NEW_FORMS = {"sched-waiting": "cs-sched-waiting", "sched-which-algorithm": "cs-sched-which",
             "sched-sjf-saving": "cs-sched-saving", "rr-switches": "cs-sched-switches",
             "srt-running-at": "cs-sched-running-at"}
ALGORITHM = {"fcfs-finish": scheduling.fcfs, "sjf-finish": scheduling.sjf,
             "srt-finish": scheduling.srt}


def _slug(template):
    return template.id[len(template.topic) + 1:]


def _recheck(template, seed, change):
    return cross_check(template, draw_params(template, seed), change(make_item(template, seed, NOW)))


def test_scheduling_has_its_templates_and_about_thirty_five_items():
    assert {_slug(t) for t in SCHEDULING} == set(RECORDS)
    assert len(SCHEDULING) * build.COURSES["alevel-cs"].count >= 35


@pytest.mark.parametrize("template", SCHEDULING, ids=lambda t: t.id)
def test_each_question_is_one_line_and_states_its_conventions(template):
    for item in generate(template, 7, NOW):
        prompt = item["prompt"]
        assert "\n" not in prompt and prompt.endswith(("?", "."))
        assert "code" not in item
        assert "no time to switch between processes" in prompt
        if _slug(template) == "round-robin-finish":
            assert re.search(r"time quantum of \d+ units", prompt)
            assert "all arrive at time 0" in prompt
            assert "joins the back of the queue" in prompt
            assert "gives up the processor as soon as it finishes" in prompt
        if _slug(template) in ("sjf-finish", "sjf-order"):
            assert "runs to the end once it starts" in prompt
        if _slug(template) == "srt-finish":
            assert "interrupts" in prompt
        if ", " in item["answer"]["accepted"][0]:
            assert "separated by commas" in prompt


@pytest.mark.parametrize("template", SCHEDULING, ids=lambda t: t.id)
def test_citations_follow_the_ocr_ruling(template):
    for item in generate(template, 2, NOW):
        ocr = [c for c in item["citations"] if "ocr.org.uk" in c["url"]]
        assert len(ocr) == 1 and ocr[0]["source_type"] == "location" and "quote" not in ocr[0]
        dfe = [c for c in item["citations"] if c["url"] == DFE_URL]
        assert [c["quote"] for c in dfe] == ["the need for and functions of systems software"]


@pytest.mark.parametrize("template", SCHEDULING, ids=lambda t: t.id)
def test_every_item_declares_how_its_algorithm_works_and_waits_for_approval(template):
    for item in generate(template, 2, NOW):
        assert item["facts"] and item["needs_human_approval"] is True
        for fact in item["facts"]:
            assert fact["statement"] not in item["hint"]


@pytest.mark.parametrize("template", SCHEDULING, ids=lambda t: t.id)
def test_each_engine_record_says_exactly_what_its_recheck_established(template):
    for item in generate(template, 3, NOW):
        [engine] = [c for c in item["verification"]["checks"] if c["name"] == "maths-engine"]
        assert engine["tool"] == "revisionden-cs-engine"
        assert "services/maths/app/cs/scheduling" in engine["notes"]
        assert engine["notes"].endswith("The recheck established that " + RECORDS[_slug(template)])


@pytest.mark.parametrize("template", [t for t in SCHEDULING if _slug(t) in ALGORITHM],
                         ids=lambda t: t.id)
def test_the_answer_matches_the_engine_run_on_the_processes_in_the_question(template):
    for item in generate(template, 7, NOW):
        processes, target = parse_processes(item["prompt"])
        run = ALGORITHM[_slug(template)](processes)
        assert item["answer"]["accepted"] == [str(run.finish[target])]


def _wrong_answer(item):
    item = dict(item)
    first = item["answer"]["accepted"][0]
    if first.isdigit():
        wrong = [str(int(first) + 1)]
    elif " " in first and "," not in first:  # an algorithm's name
        wrong = ["round robin"]
    elif len(first) == 1:  # a process letter
        wrong = ["Z"]
    else:  # an order: swap the first two letters
        letters = first.split(", ")
        letters[0], letters[1] = letters[1], letters[0]
        wrong = [", ".join(letters), "".join(letters)]
    item["answer"] = {"accepted": wrong}
    return item


@pytest.mark.parametrize("template", SCHEDULING, ids=lambda t: t.id)
def test_the_answer_is_backed_by_the_recheck(template):
    for seed in range(1, 8):
        assert _recheck(template, seed, _wrong_answer), seed


def _wrong_run_time(item):
    """Change one stretch the explanation lists (not the last one, which the answer repeats)."""
    item = dict(item)
    text = item["explanation"]
    spans = list(re.finditer(r"from (\d+) to (\d+)", text))
    target = spans[0] if len(spans) == 1 else spans[-2]
    end = target.start(2)
    item["explanation"] = text[:end] + str(int(target.group(2)) + 1) + text[target.end(2):]
    return item


@pytest.mark.parametrize("template", SCHEDULING, ids=lambda t: t.id)
def test_the_run_times_the_explanation_lists_are_backed_by_the_recheck(template):
    for seed in range(1, 8):
        assert _recheck(template, seed, _wrong_run_time), seed


def _changed_need(item):
    """Change the first time a process needs, in the question."""
    item = dict(item)
    item["prompt"] = re.sub(r"(need )(\d+)", lambda m: m.group(1) + str(int(m.group(2)) + 1),
                            item["prompt"], count=1)
    return item


@pytest.mark.parametrize("template", SCHEDULING, ids=lambda t: t.id)
def test_a_question_that_disagrees_with_its_answer_is_caught(template):
    for seed in range(1, 8):
        assert _recheck(template, seed, _changed_need), seed


def test_a_hint_never_contains_the_answer():
    for template in SCHEDULING:
        for item in generate(template, 7, NOW):
            answer = item["answer"]["accepted"][0]
            assert not re.search(rf"\b{re.escape(answer)}\b", item["hint"]), (template.id, answer)


def test_shortest_remaining_time_questions_have_an_interruption_and_no_ties():
    template = next(t for t in SCHEDULING if _slug(t) == "srt-finish")
    for item in generate(template, 7, NOW):
        processes, _ = parse_processes(item["prompt"])
        assert len(scheduling.srt(processes).slices) > len(processes)  # an interruption
        assert not srt_has_tie(processes)


def test_the_tie_finder_spots_a_tie():
    assert srt_has_tie([Process("A", 0, 4), Process("B", 2, 2)])
    assert not srt_has_tie([Process("A", 0, 4), Process("B", 2, 1)])


def test_shortest_job_first_questions_differ_from_first_come_first_served():
    template = next(t for t in SCHEDULING if _slug(t) == "sjf-finish")
    for item in generate(template, 7, NOW):
        processes, _ = parse_processes(item["prompt"])
        assert scheduling.sjf(processes).slices != scheduling.fcfs(processes).slices


def test_round_robin_targets_need_more_than_one_turn():
    template = next(t for t in SCHEDULING if _slug(t) == "round-robin-finish")
    for item in generate(template, 7, NOW):
        processes, target = parse_processes(item["prompt"])
        quantum = int(re.search(r"time quantum of (\d+) units", item["prompt"]).group(1))
        need = next(p.needs for p in processes if p.name == target)
        assert need > quantum
        run = scheduling.round_robin(processes, quantum)
        assert item["answer"]["accepted"] == [str(run.finish[target])]


@pytest.mark.parametrize("slug", list(NEW_FORMS))
def test_each_new_scheduling_form_has_its_own_family(slug):
    template = next(t for t in SCHEDULING if _slug(t) == slug)
    assert template.look_alike == NEW_FORMS[slug]


def _form(slug):
    return next(t for t in SCHEDULING if _slug(t) == slug)


def test_the_waiting_time_is_finish_minus_arrival_minus_need():
    for item in generate(_form("sched-waiting"), 7, NOW):
        processes, _ = parse_processes(item["prompt"])
        target = re.search(r"does process ([A-Z]) spend waiting", item["prompt"]).group(1)
        assert item["answer"]["accepted"] == [str(scheduling.sjf(processes).waiting[target])]
        assert int(item["answer"]["accepted"][0]) > 0


def test_exactly_one_algorithm_gives_the_listed_run():
    names = {"first come first served": scheduling.fcfs, "shortest job first": scheduling.sjf,
             "shortest remaining time": scheduling.srt}
    seen = set()
    for item in generate(_form("sched-which-algorithm"), 7, NOW):
        processes, _ = parse_processes(item["prompt"])
        listed = [(n, int(a), int(b)) for n, a, b in
                  re.findall(r"([A-Z]) from (\d+) to (\d+)", item["prompt"])]
        matches = [n for n, run in names.items() if run(processes).slices == listed]
        assert matches == [item["answer"]["accepted"][0]]
        seen.add(matches[0])
    assert len(seen) >= 2


def test_the_sjf_saving_is_the_drop_in_average_waiting_time():
    for item in generate(_form("sched-sjf-saving"), 7, NOW):
        processes, _ = parse_processes(item["prompt"])
        fcfs = sum(scheduling.fcfs(processes).waiting.values())
        sjf = sum(scheduling.sjf(processes).waiting.values())
        assert (fcfs - sjf) % len(processes) == 0 and fcfs > sjf
        assert item["answer"]["accepted"] == [str((fcfs - sjf) // len(processes))]


def test_round_robin_switches_are_the_turns_less_one():
    for item in generate(_form("rr-switches"), 7, NOW):
        processes, _ = parse_processes(item["prompt"])
        q = int(re.search(r"time quantum of (\d+) units", item["prompt"]).group(1))
        assert item["answer"]["accepted"] == [str(len(scheduling.round_robin(processes, q).slices) - 1)]


def test_a_process_that_runs_on_alone_is_explained_as_no_switch():
    seen = 0
    for item in generate(_form("rr-switches"), 7, NOW):
        processes, _ = parse_processes(item["prompt"])
        q = int(re.search(r"time quantum of (\d+) units", item["prompt"]).group(1))
        long = [s for s in scheduling.round_robin(processes, q).slices if s[2] - s[1] > q]
        assert item["explanation"].count("runs on past its time quantum") == len(long)
        seen += len(long)
    assert seen


def test_the_running_process_is_the_srt_one_and_differs_from_fcfs():
    for item in generate(_form("srt-running-at"), 7, NOW):
        processes, _ = parse_processes(item["prompt"])
        t = int(re.search(r"from time (\d+) to", item["prompt"]).group(1))
        def at(run):
            return next(n for n, a, b in run.slices if a <= t < b)
        assert item["answer"]["accepted"] == [at(scheduling.srt(processes)),
                                             f"Process {at(scheduling.srt(processes))}"]
        assert at(scheduling.srt(processes)) != at(scheduling.fcfs(processes))
