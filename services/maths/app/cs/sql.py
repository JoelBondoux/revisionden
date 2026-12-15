"""SQL runner for OCR H446 1.3.2 (d) questions: Python's built-in sqlite3, in memory, on tables
built for each question (lead ruling 2026-12-09).

There is no file, no network and no extension loading. An authorizer allows only reading the
question's tables (and, for ``delete``, deleting from the one table the question names), and a
query is a single SELECT or DELETE statement. Rows come back in the order of the first table in
the query (its rows are numbered as the question lists them), so an answer never depends on how
sqlite chooses to scan.
"""

import re
import sqlite3
from dataclasses import dataclass

_OK = sqlite3.SQLITE_OK
_DENY = sqlite3.SQLITE_DENY


@dataclass(frozen=True)
class Table:
    name: str
    columns: tuple[str, ...]
    rows: tuple[tuple, ...]


def _connect(tables: list[Table]) -> sqlite3.Connection:
    # isolation_level=None: no hidden BEGIN, so the authorizer sees only the question's statement
    con = sqlite3.connect(":memory:", isolation_level=None)
    for t in tables:
        if any(len(r) != len(t.columns) for r in t.rows):
            raise ValueError(f"table {t.name}: every row needs {len(t.columns)} values")
        con.execute(f"CREATE TABLE {t.name} ({', '.join(t.columns)})")
        marks = ", ".join("?" * len(t.columns))
        con.executemany(f"INSERT INTO {t.name} VALUES ({marks})", t.rows)
    return con


def _guard(con, names: set[str], delete_from: str | None):
    allowed = {n.lower() for n in names}

    def authorizer(action, arg1, arg2, db, source):
        if action == sqlite3.SQLITE_SELECT:
            return _OK
        if action == sqlite3.SQLITE_READ and (arg1 or "").lower() in allowed:
            return _OK
        if action == sqlite3.SQLITE_FUNCTION and (arg2 or "").lower() == "like":
            return _OK
        if (action == sqlite3.SQLITE_DELETE and delete_from
                and (arg1 or "").lower() == delete_from.lower()):
            return _OK
        return _DENY
    con.set_authorizer(authorizer)


def _one_statement(query: str, verb: str) -> str:
    text = query.strip()
    if not re.match(rf"{verb}\b", text, re.I):
        raise ValueError(f"the query must be a single {verb} statement")
    body = text[:-1] if text.endswith(";") else text
    if ";" in body:
        raise ValueError("the query must be a single statement")
    return body


def select(tables: list[Table], query: str) -> list[tuple]:
    """The rows a SELECT returns, in the order of its first table's rows."""
    body = _one_statement(query, "SELECT")
    if re.search(r"\bORDER\s+BY\b", body, re.I):
        raise ValueError("the runner orders rows itself")
    first = re.search(r"\bFROM\s+(\w+)", body, re.I)
    if not first:
        raise ValueError("the query has no FROM")
    con = _connect(tables)
    _guard(con, {t.name for t in tables}, None)
    try:
        return [tuple(r) for r in con.execute(f"{body}\nORDER BY {first.group(1)}.rowid")]
    except sqlite3.Error as e:
        raise ValueError(f"the query failed: {e}") from e
    finally:
        con.close()


def delete(tables: list[Table], query: str, table: str) -> list[tuple]:
    """The rows left in ``table`` after a DELETE on it, in their listed order."""
    body = _one_statement(query, "DELETE")
    if not re.match(rf"DELETE\s+FROM\s+{table}\b", body, re.I):
        raise ValueError(f"the DELETE must be on {table}")
    con = _connect(tables)
    _guard(con, {t.name for t in tables}, table)
    try:
        con.execute(body)
        con.set_authorizer(None)
        return [tuple(r) for r in con.execute(f"SELECT * FROM {table} ORDER BY rowid")]
    except sqlite3.Error as e:
        raise ValueError(f"the query failed: {e}") from e
    finally:
        con.close()
