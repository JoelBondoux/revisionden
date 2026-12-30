"""A-Level Computer Science templates (OCR H446). Strand 5b: SQL, specification 1.3.2 (d).

The query is in the item's ``code`` (``code_language`` ``sql``) and the table it runs on is one
sentence of the question (lead ruling 2026-12-09). The CS engine's SQL runner (``app.cs.sql``:
Python's built-in sqlite3, in memory, on tables built for the question, reading only, or deleting
from the one named table) gives the answer. Each template's ``recheck`` reads the table back from
the question and the query from ``code`` and filters the rows with its own few lines of Python, so
the two must agree; it also checks every row the explanation names. Each template's engine record
says exactly what its recheck established.

The tables hold stock items and towns, never people. A list answer gives the items in the order
their rows are listed (the runner orders rows the same way), and every question says so.
"""

import re

from app.cs import sql
from app.cs.sql import Table
from app.templates import alevel_cs_sources as sources
from app.templates.core import IntParam, Rule, Template

TOPIC = "alevel-cs-ocr-1-3-2-d"
ENGINE = "services/maths/app/cs/sql"
ITEMS = ("Pen", "Pencil", "Ruler", "Glue", "Paint", "Tape", "Card", "Ink", "Eraser", "Stapler",
         "Folder", "Marker")
CATEGORIES = ("stationery", "craft", "office")
TOWNS = ("Leeds", "Hull", "York")
ROWS = 5
ORDER = "Give them in the order their rows are listed, separated by commas."


def _note(established: str) -> str:
    return (f"Template cross-check: the CS engine ({ENGINE}, Python's sqlite3 in memory on the "
            "question's table) ran the query and wrote the answer, and the template's recheck read "
            "the table and the query back from the question and filtered the rows by a second "
            "method, its own Python; the two agreed. The recheck established that "
            f"{established}")


def _fact(statement: str, ask: str) -> dict:
    return {"statement": statement, "ask": ask}


SELECT_FACT = _fact(
    "In SQL, SELECT ... FROM ... WHERE returns the named columns of the rows for which the WHERE "
    "condition is true.",
    "In SQL, which rows does SELECT ... FROM ... WHERE return?")
AND_FACT = _fact("In an SQL condition, AND is true only when both conditions are true.",
                 "In an SQL WHERE condition, when is A AND B true?")
OR_FACT = _fact("In an SQL condition, OR is true when at least one of the conditions is true, and "
                "a row that meets the condition is returned once.",
                "In an SQL WHERE condition, when is A OR B true?")
LIKE_FACT = _fact("In SQL, LIKE compares text with a pattern in which % stands for any run of "
                  "characters, including none.",
                  "In an SQL LIKE pattern, what does % stand for?")
JOIN_FACT = _fact("An SQL INNER JOIN pairs each row of one table with the rows of another table "
                  "that meet the ON condition, and leaves out rows with no match.",
                  "Which rows does an SQL INNER JOIN produce?")
DELETE_FACT = _fact("In SQL, DELETE FROM ... WHERE removes every row of the table for which the "
                    "WHERE condition is true.",
                    "In SQL, which rows does DELETE FROM ... WHERE remove?")


# ---- the question's tables ----

def _and(words) -> str:
    words = [str(w) for w in words]
    return words[0] if len(words) == 1 else ", ".join(words[:-1]) + " and " + words[-1]


def _sentence(t: Table) -> str:
    rows = _and("(" + ", ".join(str(v) for v in r) + ")" for r in t.rows)
    return f"Table {t.name} has columns {_and(t.columns)}, and rows {rows}."


def parse_tables(prompt: str) -> list[Table]:
    """The tables a question describes, in the order it describes them."""
    tables = []
    for name, columns, rows in re.findall(r"Table (\w+) has columns (.+?), and rows (.+?)\.",
                                          prompt):
        cols = tuple(re.split(r", | and ", columns))
        values = [tuple(int(v) if v.isdigit() else v for v in r.split(", "))
                  for r in re.findall(r"\(([^)]*)\)", rows)]
        tables.append(Table(name, cols, tuple(values)))
    if not tables:
        raise ValueError(f"the question describes no table: {prompt!r}")
    return tables


def _product(p, full=True) -> Table:
    if full:
        rows = tuple((i + 1, ITEMS[p[f"i{i}"]], CATEGORIES[p[f"k{i}"]], p[f"v{i}"] * 10,
                      p[f"s{i}"] * 5) for i in range(ROWS))
        return Table("Product", ("ProductID", "Item", "Category", "Price", "Stock"), rows)
    rows = tuple((i + 1, ITEMS[p[f"i{i}"]], p[f"u{i}"]) for i in range(ROWS))
    return Table("Product", ("ProductID", "Item", "SupplierID"), rows)


SUPPLIER = Table("Supplier", ("SupplierID", "Town"),
                 tuple((i + 1, town) for i, town in enumerate(TOWNS)))


def _intro(tables) -> str:
    text = " ".join(_sentence(t) for t in tables)
    return text + (" Price is in pence." if any("Price" in t.columns for t in tables) else "")


# ---- second method: the recheck's own filters ----

def _rows(prompt):
    tables = parse_tables(prompt)
    return tables, [dict(zip(tables[0].columns, r)) for r in tables[0].rows]


def _match(pattern, code):
    m = re.search(pattern, code)
    if not m:
        raise ValueError(f"the query does not read as expected: {code!r}")
    return m


def _names(text: str) -> list[str]:
    return re.split(r", | and ", text)


def _said(item, pattern) -> list[str] | None:
    m = re.search(pattern, item.get("explanation", ""))
    return _names(m.group(1)) if m else None


def _expect(item, pattern, values, what) -> list[str]:
    said = _said(item, pattern)
    if said is None:
        return [f"the explanation does not name {what}"]
    return [] if said == values else [f"the explanation names {what} {said}, not {values}"]


def _list_answer(items) -> dict:
    return {"accepted": [", ".join(items), ",".join(items)]}


def _check_list(item, items) -> list[str]:
    errors = []
    if item["answer"] != _list_answer(items):
        errors.append(f"answer {item['answer']['accepted'][0]!r}, recomputed {', '.join(items)!r}")
    if not item["explanation"].endswith(f"so the query returns {', '.join(items)}."):
        errors.append("the explanation does not end with the recomputed items")
    return errors


def _rows_word(n: int) -> str:
    return "1 row" if n == 1 else f"{n} rows"


def _is_are(items) -> str:
    return f"is {items[0]}" if len(items) == 1 else f"are {_and(items)}"


# ---- the templates ----

def _write_and(p):
    table = _product(p)
    cat, price = CATEGORIES[p["cat"]], p["pt"] * 10
    query = f"SELECT Item\nFROM Product\nWHERE Category = '{cat}' AND Price > {price};"
    rows = sql.select([table], query)
    items = [r[0] for r in rows]
    return {
        "prompt": f"{_intro([table])} How many rows does this query return?",
        "code": query, "code_language": "sql", "answer": {"accepted": [str(len(rows))]},
        "hint": "Check each row against both parts of the condition; a row is returned only if "
                "it passes both.",
        "explanation": f"The rows where Category = '{cat}' and Price > {price} {_is_are(items)}, "
                       f"so the query returns {_rows_word(len(rows))}."}


def _check_and(p, item):
    _, rows = _rows(item["prompt"])
    m = _match(r"WHERE Category = '(\w+)' AND Price > (\d+);$", item["code"])
    items = [r["Item"] for r in rows if r["Category"] == m.group(1) and r["Price"] > int(m.group(2))]
    errors = _expect(item, r" (?:is|are) (.+?), so the query", items, "the matching rows")
    if item["answer"]["accepted"] != [str(len(items))]:
        errors.append(f"answer {item['answer']['accepted']}, recomputed {len(items)}")
    if not item["explanation"].endswith(f"returns {_rows_word(len(items))}."):
        errors.append("the explanation does not end with the recomputed count")
    return errors


def _write_or(p):
    table = _product(p)
    stock, price = p["st"] * 5, p["pt"] * 10
    query = f"SELECT Item\nFROM Product\nWHERE Stock < {stock} OR Price > {price};"
    items = [r[0] for r in sql.select([table], query)]
    low = [r[1] for r in table.rows if r[4] < stock]
    dear = [r[1] for r in table.rows if r[3] > price]
    return {
        "prompt": f"{_intro([table])} Which items does this query return? {ORDER}",
        "code": query, "code_language": "sql", "answer": _list_answer(items),
        "hint": "Mark the rows that pass the first test, then the rows that pass the second; a "
                "row is returned if it passes either.",
        "explanation": f"Stock < {stock} holds for {_and(low)}, and Price > {price} holds for "
                       f"{_and(dear)}, so the query returns {', '.join(items)}."}


def _check_or(p, item):
    _, rows = _rows(item["prompt"])
    m = _match(r"WHERE Stock < (\d+) OR Price > (\d+);$", item["code"])
    stock, price = int(m.group(1)), int(m.group(2))
    low = [r["Item"] for r in rows if r["Stock"] < stock]
    dear = [r["Item"] for r in rows if r["Price"] > price]
    items = [r["Item"] for r in rows if r["Stock"] < stock or r["Price"] > price]
    return (_expect(item, r"Stock < \d+ holds for (.+?), and", low, "the low-stock rows")
            + _expect(item, r"Price > \d+ holds for (.+?), so", dear, "the dear rows")
            + _check_list(item, items))


def _write_like(p):
    table = _product(p)
    letter = ITEMS[p[f"i{p['lk']}"]][0]
    query = f"SELECT Item\nFROM Product\nWHERE Item LIKE '{letter}%';"
    items = [r[0] for r in sql.select([table], query)]
    return {
        "prompt": f"{_intro([table])} Which items does this query return? {ORDER}",
        "code": query, "code_language": "sql", "answer": _list_answer(items),
        "hint": "Read the pattern one character at a time and check each item's name against it.",
        "explanation": f"{_and(items)} begin with {letter}, so the query returns "
                       f"{', '.join(items)}."}


def _check_like(p, item):
    _, rows = _rows(item["prompt"])
    letter = _match(r"WHERE Item LIKE '([A-Z])%';$", item["code"]).group(1)
    items = [r["Item"] for r in rows if r["Item"].upper().startswith(letter)]
    return (_expect(item, r"^(.+?) begins? with", items, "the matching items")
            + _check_list(item, items))


def _write_join(p):
    table = _product(p, full=False)
    town = TOWNS[p["tw"]]
    query = ("SELECT Product.Item\nFROM Product\nINNER JOIN Supplier\n"
             "ON Product.SupplierID = Supplier.SupplierID\n"
             f"WHERE Supplier.Town = '{town}';")
    items = [r[0] for r in sql.select([table, SUPPLIER], query)]
    number = TOWNS.index(town) + 1
    return {
        "prompt": f"{_intro([table, SUPPLIER])} Which items does this query return? {ORDER}",
        "code": query, "code_language": "sql", "answer": _list_answer(items),
        "hint": "Find the supplier in the named town first, then the products that point to it.",
        "explanation": f"Supplier {number} is in {town}, and the products with SupplierID "
                       f"{number} {_is_are(items)}, so the query returns {', '.join(items)}."}


def _check_join(p, item):
    tables, rows = _rows(item["prompt"])
    town = _match(r"WHERE Supplier\.Town = '(\w+)';$", item["code"]).group(1)
    suppliers = {s[0] for s in tables[1].rows if s[1] == town}
    items = [r["Item"] for r in rows if r["SupplierID"] in suppliers]
    errors = []
    said = re.search(r"^Supplier (\d+) is in (\w+), and the products with SupplierID (\d+) ",
                     item.get("explanation", ""))
    if not said or {int(said.group(1))} != suppliers or said.group(2) != town \
            or said.group(1) != said.group(3):
        errors.append("the explanation's supplier is wrong")
    return (errors + _expect(item, r"SupplierID \d+ (?:is|are) (.+?), so", items, "the products")
            + _check_list(item, items))


def _write_delete(p):
    table = _product(p)
    stock = p["st"] * 5
    query = f"DELETE FROM Product\nWHERE Stock < {stock};"
    left = sql.delete([table], query, "Product")
    gone = [r[1] for r in table.rows if r[1] not in {x[1] for x in left}]
    it = "it is" if len(gone) == 1 else "they are"
    return {
        "prompt": f"{_intro([table])} How many rows are left in Product after this statement "
                  "runs?",
        "code": query, "code_language": "sql", "answer": {"accepted": [str(len(left))]},
        "hint": "Find the rows the condition picks out; those are the ones removed.",
        "explanation": f"The {'only row' if len(gone) == 1 else 'rows'} where Stock < {stock} "
                       f"{_is_are(gone)}, so {it} deleted and "
                       f"{_rows_word(len(left))} {'is' if len(left) == 1 else 'are'} left."}


def _check_delete(p, item):
    _, rows = _rows(item["prompt"])
    stock = int(_match(r"WHERE Stock < (\d+);$", item["code"]).group(1))
    gone = [r["Item"] for r in rows if r["Stock"] < stock]
    left = len(rows) - len(gone)
    errors = _expect(item, r" (?:is|are) (.+?), so (?:it is|they are) deleted", gone,
                     "the deleted rows")
    if item["answer"]["accepted"] != [str(left)]:
        errors.append(f"answer {item['answer']['accepted']}, recomputed {left}")
    if not re.search(rf"deleted and {_rows_word(left)} (?:is|are) left\.$", item["explanation"]):
        errors.append("the explanation does not end with the recomputed count")
    return errors


# ---- reversed forms (lead 2026-12-11): the result is given, part of the query is asked; each its
# own family. One function builds the explanation; the writer feeds it sqlite's rows and the
# recheck its own filter. ----

LETTERS = "ABCD"


def _conditions(p) -> list[str]:
    return [f"Price > {p['pt'] * 10}", f"Stock < {p['st'] * 5}",
            f"Category = '{CATEGORIES[p['cat']]}'", f"Price < {p['pl'] * 10}"]


def _picks(items) -> str:
    return _and(items) if items else "no rows"


def _condition_text(conditions, picked, letter, stated) -> str:
    parts = [f"{LETTERS[k]} ({c}) picks {_picks(picked[k])}" for k, c in enumerate(conditions)]
    return "; ".join(parts) + f", so only {letter} returns exactly {_and(stated)}."


def _condition_prompt(table, conditions, stated) -> str:
    listed = "; ".join(f"{LETTERS[k]}: {c}" for k, c in enumerate(conditions))
    return (f"Which condition, A, B, C or D, makes this query return exactly {_and(stated)}? "
            f"{listed}. {_intro([table])} Give the letter.")


def _write_condition(p):
    table = _product(p)
    conditions = _conditions(p)
    picked = [[r[0] for r in sql.select([table], f"SELECT Item FROM Product WHERE {c};")]
              for c in conditions]
    stated = picked[p["ans"]]
    letter = LETTERS[p["ans"]]
    return {
        "prompt": _condition_prompt(table, conditions, stated),
        "code": "SELECT Item\nFROM Product\nWHERE condition;", "code_language": "sql",
        "answer": {"accepted": [letter]},
        "hint": "Try each condition on every row and see which gives exactly the items asked "
                "for, no more and no fewer.",
        "explanation": _condition_text(conditions, picked, letter, stated)}


def _own_filter(rows, condition):
    column, op, value = _match(r"^(\w+) ([<>=]) '?(\w+)'?$", condition).groups()
    test = {">": lambda a: a > int(value), "<": lambda a: a < int(value),
            "=": lambda a: a == value}[op]
    return [r["Item"] for r in rows if test(r[column])]


def _check_condition(p, item):
    _, rows = _rows(item["prompt"])
    m = _match(r"return exactly (.+?)\? A: (.+?); B: (.+?); C: (.+?); D: (.+?)\. Table",
               item["prompt"])
    stated, conditions = _names(m.group(1)), list(m.group(2, 3, 4, 5))
    picked = [_own_filter(rows, c) for c in conditions]
    hits = [k for k, found in enumerate(picked) if found == stated]
    if len(hits) != 1:
        return [f"{len(hits)} conditions give the stated items, not exactly one"]
    letter = LETTERS[hits[0]]
    errors = [] if item["answer"]["accepted"] == [letter] else [
        f"answer {item['answer']['accepted']}, recomputed {letter}"]
    if item.get("explanation") != _condition_text(conditions, picked, letter, stated):
        errors.append("the rows the explanation names for a condition are wrong")
    return errors


JOIN_UNKNOWN = ("SELECT Product.Item\nFROM Product\nINNER JOIN Supplier\n"
                "ON Product.SupplierID = Supplier.SupplierID\nWHERE Supplier.Town = '?';")


def _town_text(stated, number, town) -> str:
    return (f"{_and(stated)} {'has' if len(stated) == 1 else 'have'} SupplierID {number}, and "
            f"Supplier {number} is in {town}, so the WHERE clause names {town}.")


def _write_town(p):
    table = _product(p, full=False)
    town = TOWNS[p["tw"]]
    stated = [r[0] for r in sql.select([table, SUPPLIER], JOIN_UNKNOWN.replace("?", town))]
    others = [t for t in TOWNS if t != town and [r[0] for r in sql.select(
        [table, SUPPLIER], JOIN_UNKNOWN.replace("?", t))] == stated]
    if others:
        raise ValueError(f"another town gives the same items: {others}")
    return {
        "prompt": f"This query returns exactly {_and(stated)}. Which town does its WHERE clause "
                  f"name? {_intro([table, SUPPLIER])}",
        "code": JOIN_UNKNOWN, "code_language": "sql", "answer": {"accepted": [town]},
        "hint": "Find the SupplierID the returned products share, then look that supplier up.",
        "explanation": _town_text(stated, TOWNS.index(town) + 1, town)}


def _check_town(p, item):
    tables, rows = _rows(item["prompt"])
    stated = _names(_match(r"^This query returns exactly (.+?)\. Which town", item["prompt"])
                    .group(1))
    towns = [(n, t) for n, t in tables[1].rows
             if [r["Item"] for r in rows if r["SupplierID"] == n] == stated]
    if len(towns) != 1:
        return [f"{len(towns)} towns give the stated items, not exactly one"]
    number, town = towns[0]
    errors = [] if item["answer"]["accepted"] == [town] else [
        f"answer {item['answer']['accepted']}, recomputed {town}"]
    if item.get("explanation") != _town_text(stated, number, town):
        errors.append("the explanation's supplier or town is wrong")
    return errors


ESTABLISHED = {
    "and-count": "the query returns that many rows, and the rows the explanation names are the "
                 "ones that meet both conditions.",
    "or-items": "the query returns those items in that order, and the rows the explanation names "
                "for each condition are right.",
    "like-items": "the query returns those items in that order, as the explanation says.",
    "join-items": "the query returns those items in that order, and the supplier the explanation "
                  "names for each is right.",
    "delete-count": "that many rows are left, and the rows the explanation names as deleted are "
                    "the ones that meet the condition.",
    "sql-which-condition": "exactly one listed condition returns the stated items, it is the "
                           "letter given, and the rows the explanation names for each condition "
                           "are right.",
    "sql-join-town": "only that town's supplier gives the stated items, and the supplier the "
                     "explanation names is right.",
}


def _checked(write, recheck):
    def check(p, item):
        drawn = write(p)
        if any(item.get(k) != drawn[k] for k in ("prompt", "code", "code_language")):
            return ["the question or query is not the one these parameters draw"]
        return recheck(p, item)
    return check


def _t(slug, write, recheck, params, rules, facts, difficulty=2, seconds=150):
    def written(p):
        return {**write(p), "facts": [dict(f) for f in facts]}
    return Template(
        id=f"{TOPIC}-{slug}", version=2 if slug == "delete-count" else 1, topic=TOPIC, learning_point=f"{TOPIC}-lp-{slug}",
        type="short_answer", difficulty=difficulty, expected_seconds=seconds, marks=1,
        source_ref="OCR H446 specification 1.3.2(d)",
        citations=(sources.ocr_location(TOPIC), dict(sources.DATABASES)),
        params=tuple(params), rules=tuple(rules), write=written,
        recheck=_checked(write, recheck), engine_tool="revisionden-cs-engine",
        engine_note=_note(ESTABLISHED[slug]))


def _p(name, low, high):
    return IntParam(name, low, high)


def _table_params(full=True):
    params = [_p(f"i{i}", 0, len(ITEMS) - 1) for i in range(ROWS)]
    if full:
        params += [_p(f"k{i}", 0, 2) for i in range(ROWS)]
        params += [_p(f"v{i}", 6, 48) for i in range(ROWS)]
        params += [_p(f"s{i}", 0, 12) for i in range(ROWS)]
    else:
        params += [_p(f"u{i}", 1, 3) for i in range(ROWS)]
    return params


DISTINCT = Rule("no item is listed twice", lambda p: len({p[f"i{i}"] for i in range(ROWS)}) == ROWS)


def _count(p, test) -> int:
    return sum(1 for r in _product(p).rows if test(r))


def _and_ok(p):
    cat, price = CATEGORIES[p["cat"]], p["pt"] * 10
    both = _count(p, lambda r: r[2] == cat and r[3] > price)
    return (1 <= both <= 3 and _count(p, lambda r: r[2] == cat) > both
            and _count(p, lambda r: r[3] > price) > both)


def _or_ok(p):
    stock, price = p["st"] * 5, p["pt"] * 10
    low = {r[0] for r in _product(p).rows if r[4] < stock}
    dear = {r[0] for r in _product(p).rows if r[3] > price}
    return bool(low) and bool(dear) and not (low & dear) and 2 <= len(low | dear) <= 3


def _like_ok(p):
    letter = ITEMS[p[f"i{p['lk']}"]][0]
    return 2 <= sum(1 for i in range(ROWS) if ITEMS[p[f"i{i}"]][0] == letter) <= 3


def _join_ok(p):
    return 2 <= sum(1 for i in range(ROWS) if p[f"u{i}"] == p["tw"] + 1) <= 3


def _condition_ok(p):
    table = _product(p)
    rows = [dict(zip(table.columns, row)) for row in table.rows]
    picked = [_own_filter(rows, c) for c in _conditions(p)]
    stated = picked[p["ans"]]
    return 1 <= len(stated) <= 3 and sum(found == stated for found in picked) == 1


def _delete_ok(p):
    return 1 <= _count(p, lambda r: r[4] < p["st"] * 5) <= 3


TEMPLATES = [
    _t("and-count", _write_and, _check_and,
       _table_params() + [_p("cat", 0, 2), _p("pt", 10, 40)],
       [DISTINCT, Rule("AND matters: each part alone picks more rows", _and_ok)],
       (SELECT_FACT, AND_FACT), difficulty=1, seconds=90),
    _t("or-items", _write_or, _check_or,
       _table_params() + [_p("st", 2, 8), _p("pt", 20, 40)],
       [DISTINCT, Rule("each part picks its own rows, two or three in all", _or_ok)],
       (SELECT_FACT, OR_FACT)),
    _t("like-items", _write_like, _check_like, _table_params() + [_p("lk", 0, ROWS - 1)],
       [DISTINCT, Rule("two or three items start with the letter", _like_ok)],
       (SELECT_FACT, LIKE_FACT), difficulty=1, seconds=90),
    _t("join-items", _write_join, _check_join, _table_params(full=False) + [_p("tw", 0, 2)],
       [DISTINCT, Rule("two or three products come from the town", _join_ok)],
       (SELECT_FACT, JOIN_FACT), difficulty=3, seconds=180),
    _t("delete-count", _write_delete, _check_delete, _table_params() + [_p("st", 2, 8)],
       [DISTINCT, Rule("one to three rows are deleted", _delete_ok)],
       (DELETE_FACT,)),
    _t("sql-which-condition", _write_condition, _check_condition,
       _table_params() + [_p("pt", 20, 40), _p("st", 2, 8), _p("cat", 0, 2), _p("pl", 10, 25),
                          _p("ans", 0, 3)],
       [DISTINCT, Rule("only the answer's condition gives one to three items, exactly",
                       _condition_ok)],
       (SELECT_FACT,), difficulty=2, seconds=150),
    _t("sql-join-town", _write_town, _check_town, _table_params(full=False) + [_p("tw", 0, 2)],
       [DISTINCT, Rule("two or three products come from the town", _join_ok)],
       (SELECT_FACT, JOIN_FACT), difficulty=3, seconds=150),
]

# Look-alike families for this module's templates (F44), grouped by topic so forms PRs on
# different topics touch different lines; alevel_cs.LOOK_ALIKE merges every module's.
LOOK_ALIKE = {
    # 1.3.2 (d)
    "cs-sql-product": ("and-count", "or-items", "like-items", "join-items", "delete-count"),
    "cs-sql-which-condition": ("sql-which-condition",),
    "cs-sql-join-town": ("sql-join-town",),
}
