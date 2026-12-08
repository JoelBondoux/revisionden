"""A-Level Computer Science templates (OCR H446), strand 5: scheduling 1.2.1 (d) and SQL 1.3.2 (d).

Answers come from the CS engine (app/cs/systems). These tests read each question back and
recompute the answer with their own short implementations, not app/cs/systems.

Citations (lead ruling 2026-12-01): OCR is cited by location only, with no quoted text, and the
quoted support is the DfE subject content for computer science (Open Government Licence).
"""
import re
from dataclasses import replace

import pytest

from app.templates import build
from app.templates.alevel_cs import TEMPLATES
from app.templates.core import GenerationError, generate, make_item

NOW = "2026-12-08T00:00:00Z"
TOPICS = ("alevel-cs-ocr-1-2-1-d", "alevel-cs-ocr-1-3-2-d")
SYSTEMS = [t for t in TEMPLATES if t.topic in TOPICS]
SLUGS = {
    "alevel-cs-ocr-1-2-1-d": {"fcfs-waiting", "sjf-order", "rr-finish"},
    "alevel-cs-ocr-1-3-2-d": {"sql-and-count", "sql-delete-remaining", "sql-join-lookup"},
}
QUOTES = {
    "alevel-cs-ocr-1-2-1-d": "the need for and functions of systems software",
    "alevel-cs-ocr-1-3-2-d": "the use of databases to store, retrieve and manipulate data, "
                             "including database programming and producing a data model",
}
DFE_URL = ("https://assets.publishing.service.gov.uk/media/5a7dbefb40f0b65d88634282/"
           "A_level_computer_science_subject_content.pdf")


def _slug(template):
    return template.id[len(template.topic) + 1:]


def _template(slug):
    return next(t for t in SYSTEMS if _slug(t) == slug)


def _jobs(prompt):
    return [(name, int(time)) for name, time in re.findall(r"([A-E]) needs (\d+) units?", prompt)]


def _answer(item):
    return item["answer"]["accepted"][0]


def test_every_systems_point_has_its_templates():
    found = {}
    for t in SYSTEMS:
        found.setdefault(t.topic, set()).add(_slug(t))
    assert found == SLUGS


def test_strand_five_adds_about_forty_items():
    assert len(SYSTEMS) * build.COURSES["alevel-cs"].count >= 42


@pytest.mark.parametrize("template", SYSTEMS, ids=lambda t: t.id)
def test_ocr_is_cited_by_location_only_and_the_dfe_content_is_quoted(template):
    item = make_item(template, 1, NOW)
    ocr = [c for c in item["citations"] if "ocr.org.uk" in c["url"]]
    dfe = [c for c in item["citations"] if c["url"] == DFE_URL]
    assert len(ocr) == 1 and "quote" not in ocr[0]
    spec = template.topic[len("alevel-cs-ocr-"):-2].replace("-", ".")
    assert spec in ocr[0]["location"]
    assert len(dfe) == 1 and dfe[0]["quote"] == QUOTES[template.topic]
    assert "page 2" in dfe[0]["location"]
    letter_spec = f"{spec}({template.topic[-1]})"
    assert item["source_ref"] == f"OCR H446 specification {letter_spec}"


@pytest.mark.parametrize("template", SYSTEMS, ids=lambda t: t.id)
def test_every_item_states_its_procedure_as_a_fact_and_needs_approval(template):
    for item in generate(template, 7, NOW):
        assert item["facts"] and item["needs_human_approval"] is True


def test_first_come_first_served_waiting_is_the_time_before_the_job_starts():
    for item in generate(_template("fcfs-waiting"), 7, NOW):
        jobs = _jobs(item["prompt"])
        target = re.search(r"What is job ([A-E])'s waiting time", item["prompt"]).group(1)
        start = 0
        for name, time in jobs:
            if name == target:
                break
            start += time
        assert start > 0
        assert _answer(item) == str(start)
        assert f"{start} unit" in item["answer"]["accepted"][1]


def test_shortest_job_first_runs_the_jobs_shortest_first():
    for item in generate(_template("sjf-order"), 7, NOW):
        jobs = _jobs(item["prompt"])
        assert len({t for _, t in jobs}) == len(jobs)
        expected = [name for name, _ in sorted(jobs, key=lambda j: j[1])]
        assert expected != [name for name, _ in jobs]
        assert _answer(item) == ", ".join(expected)
        assert "separated by commas" in item["prompt"]


def test_a_round_robin_finish_time_is_recomputed_slice_by_slice():
    for item in generate(_template("rr-finish"), 7, NOW):
        jobs = _jobs(item["prompt"])
        q = int(re.search(r"time slice of (\d+) units", item["prompt"]).group(1))
        target = re.search(r"At what time does job ([A-E]) finish", item["prompt"]).group(1)
        assert dict(jobs)[target] > q
        left, clock, finish = dict(jobs), 0, {}
        order = [name for name, _ in jobs]
        while order:
            name = order.pop(0)
            used = min(left[name], q)
            clock += used
            left[name] -= used
            if left[name]:
                order.append(name)
            else:
                finish[name] = clock
        assert _answer(item) == str(finish[target])


def _table(prompt, name):
    block = re.search(name + r" table \(([^)]*)\): (.*?)\.(?: |$)", prompt).group(2)
    rows = []
    for row in re.findall(r"\(([^)]*)\)", block):
        rows.append([int(v) if v.strip().isdigit() else v.strip() for v in row.split(",")])
    return rows


def test_a_select_with_and_counts_records_meeting_both_conditions():
    for item in generate(_template("sql-and-count"), 7, NOW):
        rows = _table(item["prompt"], "Product")
        price, supplier = map(int, re.search(r"WHERE Price > (\d+) AND SupplierID = (\d+)",
                                             item["prompt"]).groups())
        n = sum(1 for r in rows if r[2] > price and r[3] == supplier)
        assert n >= 1
        assert n < sum(1 for r in rows if r[2] > price)
        assert n < sum(1 for r in rows if r[3] == supplier)
        assert _answer(item) == str(n)


def test_a_delete_leaves_the_records_that_do_not_meet_the_condition():
    for item in generate(_template("sql-delete-remaining"), 7, NOW):
        rows = _table(item["prompt"], "Product")
        price = int(re.search(r"WHERE Price < (\d+)", item["prompt"]).group(1))
        left = sum(1 for r in rows if not r[2] < price)
        assert 1 <= len(rows) - left <= 3
        assert _answer(item) == str(left)


def test_a_join_looks_up_the_matching_record_in_the_other_table():
    for item in generate(_template("sql-join-lookup"), 7, NOW):
        products = _table(item["prompt"], "Product")
        suppliers = _table(item["prompt"], "Supplier")
        name = re.search(r"WHERE Product.Name = '(\w+)'", item["prompt"]).group(1)
        [product] = [r for r in products if r[1] == name]
        [town] = [s[1] for s in suppliers if s[0] == product[3]]
        assert _answer(item) == town


def test_the_sql_is_in_the_question_text_not_the_code_field():
    for template in SYSTEMS:
        if template.topic.endswith("1-3-2-d"):
            item = make_item(template, 1, NOW)
            assert "code" not in item
            assert re.search(r"(SELECT|DELETE) ", item["prompt"])


@pytest.mark.parametrize("template", SYSTEMS, ids=lambda t: t.id)
def test_a_wrong_answer_is_caught(template):
    def write(p):
        return {**template.write(p), "answer": {"accepted": ["999"]}}
    with pytest.raises(GenerationError):
        make_item(replace(template, write=write), 1, NOW)


def test_one_unit_is_singular():
    for template in SYSTEMS[:3]:
        for item in generate(template, 7, NOW):
            assert not re.search(r"\b1 units", item["prompt"] + item["explanation"]), item["id"]
