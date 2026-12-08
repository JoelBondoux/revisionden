"""Process scheduling and SQL (OCR H446 1.2.1 (d) and 1.3.2 (d)).

Scheduling conventions the specification does not fix are chosen here, and a question that
depends on one must state it:

- every job arrives at time 0, in list order, and needs the processor for a whole number of units;
- shortest job first runs the shortest job next and breaks a tie by list order;
- round robin gives each job one time slice in turn, and a job that has not finished goes to the
  back of the queue;
- a job's waiting time is its finish time minus the time it needs.

SQL is run by SQLite on an in-memory copy of the tables, so the given tables are never changed.

Bounds (lead, 2026-12-08): at most ``MAX_JOBS`` jobs of at most ``MAX_TIME`` units, a time slice
of at most ``MAX_TIME``; tables of at most ``MAX_ROWS`` rows and ``MAX_COLUMNS`` columns whose
values are whole numbers or text; one statement of the expected kind (a SELECT runs read-only), at
most ``MAX_SQL`` characters, run for at most ``MAX_STEPS`` SQLite steps with values of at most ``MAX_LENGTH`` bytes. Anything
else is refused with ValueError before or during the run, never answered.
"""
import sqlite3
from collections import deque
from dataclasses import dataclass, field

MAX_JOBS = 10
MAX_TIME = 100
MAX_ROWS = 50
MAX_COLUMNS = 10
MAX_SQL = 1000
MAX_STEPS = 100_000
MAX_LENGTH = 10_000


@dataclass
class Schedule:
    order: list = field(default_factory=list)
    finish: dict = field(default_factory=dict)
    waiting: dict = field(default_factory=dict)
    slices: list = field(default_factory=list)


def _whole(value) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def _checked(jobs: list) -> list:
    if not 1 <= len(jobs) <= MAX_JOBS:
        raise ValueError(f"between 1 and {MAX_JOBS} jobs")
    names = [name for name, _ in jobs]
    if len(set(names)) != len(names):
        raise ValueError("job names must be different")
    for name, time in jobs:
        if not isinstance(name, str) or name == "":
            raise ValueError("a job needs a name")
        if not _whole(time) or not 1 <= time <= MAX_TIME:
            raise ValueError(f"job {name} needs a whole number of time units from 1 to {MAX_TIME}")
    return list(jobs)


def _run_in_order(jobs: list) -> Schedule:
    run, clock = Schedule(), 0
    needs = dict(jobs)
    for name, time in jobs:
        run.slices.append((name, clock, clock + time))
        clock += time
        run.order.append(name)
        run.finish[name] = clock
        run.waiting[name] = clock - needs[name]
    return run


def first_come_first_served(jobs: list) -> Schedule:
    return _run_in_order(_checked(jobs))


def shortest_job_first(jobs: list) -> Schedule:
    checked = _checked(jobs)
    # sorted() is stable, so equal times keep their list order.
    return _run_in_order(sorted(checked, key=lambda job: job[1]))


def round_robin(jobs: list, time_slice: int) -> Schedule:
    checked = _checked(jobs)
    if not _whole(time_slice) or not 1 <= time_slice <= MAX_TIME:
        raise ValueError(f"the time slice must be a whole number from 1 to {MAX_TIME}")
    needs = dict(checked)
    queue = deque((name, time) for name, time in checked)
    run, clock = Schedule(), 0
    while queue:
        name, left = queue.popleft()
        used = min(left, time_slice)
        run.slices.append((name, clock, clock + used))
        clock += used
        if left > used:
            queue.append((name, left - used))
        else:
            run.order.append(name)
            run.finish[name] = clock
    run.waiting = {name: run.finish[name] - needs[name] for name, _ in checked}
    return run


def _check_tables(tables: dict) -> None:
    for table, (columns, rows) in tables.items():
        if not 1 <= len(columns) <= MAX_COLUMNS or len(rows) > MAX_ROWS:
            raise ValueError(f"table {table}: at most {MAX_COLUMNS} columns and {MAX_ROWS} rows")
        for row in rows:
            if len(row) != len(columns):
                raise ValueError(f"table {table}: every row has one value per column")
            for value in row:
                if not (_whole(value) or isinstance(value, str)):
                    raise ValueError(f"table {table}: {value!r} is not a whole number or text")


def _check_statement(sql: str, kinds: tuple) -> None:
    if not isinstance(sql, str) or len(sql) > MAX_SQL:
        raise ValueError(f"an SQL statement of at most {MAX_SQL} characters")
    body = sql.rstrip().rstrip(";")
    if ";" in body or not sqlite3.complete_statement(body + ";"):  # a ";" in text is refused too
        raise ValueError("exactly one SQL statement")
    words = sql.split()
    first = words[0].upper() if words else ""
    if first not in kinds and not (first == "WITH" and "SELECT" in kinds):
        raise ValueError(f"only {' or '.join(kinds)} is allowed here")


def _database(tables: dict) -> sqlite3.Connection:
    _check_tables(tables)
    db = sqlite3.connect(":memory:")
    db.setlimit(sqlite3.SQLITE_LIMIT_LENGTH, MAX_LENGTH)
    db.setlimit(sqlite3.SQLITE_LIMIT_SQL_LENGTH, MAX_SQL * 2)
    db.setlimit(sqlite3.SQLITE_LIMIT_ATTACHED, 0)
    for table, (columns, rows) in tables.items():
        names = ", ".join(f'"{c}"' for c in columns)
        db.execute(f'CREATE TABLE "{table}" ({names})')
        marks = ", ".join("?" for _ in columns)
        db.executemany(f'INSERT INTO "{table}" VALUES ({marks})', rows)
    steps = [0]

    def tick():
        steps[0] += 1
        return 1 if steps[0] > MAX_STEPS // 100 else 0
    db.set_progress_handler(tick, 100)  # aborts after about MAX_STEPS SQLite steps
    return db


def _run(db, sql: str):
    try:
        return db.execute(sql)
    except sqlite3.Error as err:
        raise ValueError(f"the SQL could not be run within its bounds: {err}") from err


def run_sql(tables: dict, query: str) -> list:
    """The rows a SELECT returns, as tuples."""
    _check_statement(query, ("SELECT",))
    db = _database(tables)
    db.execute("PRAGMA query_only = ON")  # a WITH ... DELETE cannot change anything either
    try:
        cursor = _run(db, query)
        try:
            return [tuple(row) for row in cursor.fetchall()]
        except sqlite3.Error as err:
            raise ValueError(f"the SQL could not be run within its bounds: {err}") from err
    finally:
        db.close()


def records_after(tables: dict, statement: str, table: str) -> int:
    """How many records a table holds after an INSERT, UPDATE or DELETE statement."""
    _check_statement(statement, ("INSERT", "UPDATE", "DELETE"))
    db = _database(tables)
    try:
        _run(db, statement)
        db.set_progress_handler(None, 0)
        return db.execute(f'SELECT COUNT(*) FROM "{table}"').fetchone()[0]
    finally:
        db.close()
