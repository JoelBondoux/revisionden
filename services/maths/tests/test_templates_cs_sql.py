"""A-Level Computer Science templates (OCR H446), strand 5b: SQL, 1.3.2 (d).

The query is in the item's ``code`` (``code_language`` ``sql``) and the table is one sentence of
the question (lead ruling 2026-12-09). Answers come from the CS engine's SQL runner
(app/cs/sql, Python's sqlite3 in memory); each recheck reads the table and the query back and
filters the rows with its own Python. These tests break items the way each engine-record statement
rules out and expect the recheck to catch it.
"""
import re

import pytest

from app.cs import sql
from app.templates import build
from app.templates.alevel_cs import TEMPLATES
from app.templates.alevel_cs_sql import parse_tables
from app.templates.core import cross_check, draw_params, generate, make_item

NOW = "2026-12-09T00:00:00Z"
TOPIC = "alevel-cs-ocr-1-3-2-d"
SQL = [t for t in TEMPLATES if t.topic == TOPIC]
DFE_URL = ("https://assets.publishing.service.gov.uk/media/5a7dbefb40f0b65d88634282/"
           "A_level_computer_science_subject_content.pdf")
DFE_QUOTE = ("the use of databases to store, retrieve and manipulate data, including database "
             "programming and producing a data model")
RECORDS = {
    "and-count": "the query returns that many rows, and the rows the explanation names are the "
                 "ones that meet both conditions.",
    "or-items": "the query returns those items in that order, and the rows the explanation names "
                "for each condition are right.",
    "like-items": "the query returns those items in that order, as the explanation says.",
    "join-items": "the query returns those items in that order, and the supplier the explanation "
                  "names for each is right.",
    "delete-count": "that many rows are left, and the rows the explanation names as deleted are "
                    "the ones that meet the condition.",
}


def _slug(template):
    return template.id[len(template.topic) + 1:]


def _recheck(template, seed, change):
    return cross_check(template, draw_params(template, seed), change(make_item(template, seed, NOW)))


def test_sql_has_its_five_templates_and_about_thirty_five_items():
    assert {_slug(t) for t in SQL} == set(RECORDS)
    assert len(SQL) * build.COURSES["alevel-cs"].count >= 35


@pytest.mark.parametrize("template", SQL, ids=lambda t: t.id)
def test_the_query_is_in_code_and_the_table_is_one_sentence(template):
    for item in generate(template, 7, NOW):
        assert "\n" not in item["prompt"] and item["prompt"].endswith(("?", "."))
        assert item["code_language"] == "sql"
        lines = item["code"].split("\n")
        assert len(lines) <= 30 and max(map(len, lines)) <= 60
        assert item["code"].endswith(";") and "\t" not in item["code"]
        assert re.search(r"Table \w+ has columns ", item["prompt"])
        assert "Price is in pence" in item["prompt"] or "Price" not in item["prompt"]
        if ", " in item["answer"]["accepted"][0]:
            assert "separated by commas" in item["prompt"]
            assert "in the order their rows are listed" in item["prompt"]


@pytest.mark.parametrize("template", SQL, ids=lambda t: t.id)
def test_citations_follow_the_ocr_ruling(template):
    for item in generate(template, 2, NOW):
        ocr = [c for c in item["citations"] if "ocr.org.uk" in c["url"]]
        assert len(ocr) == 1 and ocr[0]["source_type"] == "location" and "quote" not in ocr[0]
        assert [c["quote"] for c in item["citations"] if c["url"] == DFE_URL] == [DFE_QUOTE]


@pytest.mark.parametrize("template", SQL, ids=lambda t: t.id)
def test_every_item_declares_how_sql_behaves_and_waits_for_approval(template):
    for item in generate(template, 2, NOW):
        assert item["facts"] and item["needs_human_approval"] is True
        for fact in item["facts"]:
            assert fact["statement"] not in item["hint"]


@pytest.mark.parametrize("template", SQL, ids=lambda t: t.id)
def test_each_engine_record_says_exactly_what_its_recheck_established(template):
    for item in generate(template, 3, NOW):
        [engine] = [c for c in item["verification"]["checks"] if c["name"] == "maths-engine"]
        assert engine["tool"] == "revisionden-cs-engine"
        assert "services/maths/app/cs/sql" in engine["notes"] and "sqlite3" in engine["notes"]
        assert engine["notes"].endswith("The recheck established that " + RECORDS[_slug(template)])


@pytest.mark.parametrize("template", SQL, ids=lambda t: t.id)
def test_the_answer_matches_sqlite_on_the_table_in_the_question(template):
    for item in generate(template, 7, NOW):
        tables = parse_tables(item["prompt"])
        if _slug(template) == "delete-count":
            left = sql.delete(tables, item["code"], tables[0].name)
            assert item["answer"]["accepted"] == [str(len(left))]
        else:
            rows = sql.select(tables, item["code"])
            if _slug(template) == "and-count":
                assert item["answer"]["accepted"] == [str(len(rows))]
            else:
                assert item["answer"]["accepted"][0] == ", ".join(r[0] for r in rows)


def _wrong_answer(item):
    item = dict(item)
    first = item["answer"]["accepted"][0]
    if first.isdigit():
        wrong = [str(int(first) + 1)]
    else:
        parts = first.split(", ")
        wrong_parts = parts[1:] + parts[:1] if len(parts) > 1 else parts + ["Ink"]
        wrong = [", ".join(wrong_parts), ",".join(wrong_parts)]
    item["answer"] = {"accepted": wrong}
    return item


@pytest.mark.parametrize("template", SQL, ids=lambda t: t.id)
def test_the_answer_is_backed_by_the_recheck(template):
    for seed in range(1, 8):
        assert _recheck(template, seed, _wrong_answer), seed


def _wrong_row_named(item):
    """Swap the first row the explanation names for another item in the table."""
    item = dict(item)
    tables = parse_tables(item["prompt"])
    items = [r[1] for r in tables[0].rows]
    text = item["explanation"]
    named = [i for i in items if re.search(rf"\b{i}\b", text)]
    other = next(i for i in items if i not in named)
    item["explanation"] = re.sub(rf"\b{named[0]}\b", other, text, count=1)
    return item


@pytest.mark.parametrize("template", SQL, ids=lambda t: t.id)
def test_the_rows_the_explanation_names_are_backed_by_the_recheck(template):
    for seed in range(1, 8):
        assert _recheck(template, seed, _wrong_row_named), seed


def _changed_number(item):
    """Change the first number in the query (or, for LIKE, its letter)."""
    item = dict(item)
    code = item["code"]
    m = re.search(r"(?<![\w.])(\d+)(?![\w.])", code)
    if m:
        item["code"] = code[:m.start()] + str(int(m.group()) + 7) + code[m.end():]
    else:
        item["code"] = re.sub(r"'([A-Z])%'", lambda x: f"'{chr(ord(x.group(1)) + 1)}%'", code)
        if item["code"] == code:  # the join: change the town
            item["code"] = re.sub(r"Town = '(\w+)'", "Town = 'Nowhere'", code)
    return item


@pytest.mark.parametrize("template", SQL, ids=lambda t: t.id)
def test_a_query_that_disagrees_with_its_answer_is_caught(template):
    for seed in range(1, 8):
        assert _recheck(template, seed, _changed_number), seed


def test_a_hint_never_contains_the_answer():
    for template in SQL:
        for item in generate(template, 7, NOW):
            for answer in item["answer"]["accepted"][0].split(", "):
                assert not re.search(rf"\b{re.escape(answer)}\b", item["hint"]), (template.id,
                                                                                  answer)


def test_the_tables_hold_no_people():
    for template in SQL:
        for item in generate(template, 7, NOW):
            for table in parse_tables(item["prompt"]):
                assert table.name in ("Product", "Supplier")
