"""Process scheduling and SQL (OCR H446 1.2.1 (d) and 1.3.2 (d)).

Scheduling conventions the specification does not fix are chosen here, and a question that
depends on one must state it:

- every job arrives at time 0, in list order, and needs the processor for a whole number of units;
- shortest job first runs the shortest job next and breaks a tie by list order;
- round robin gives each job one time slice in turn, and a job that has not finished goes to the
  back of the queue;
- a job's waiting time is its finish time minus the time it needs.

SQL is run by SQLite on an in-memory copy of the tables, so the given tables are never changed.
"""
import sqlite3
from collections import deque
from dataclasses import dataclass, field


@dataclass
class Schedule:
    order: list = field(default_factory=list)
    finish: dict = field(default_factory=dict)
    waiting: dict = field(default_factory=dict)
    slices: list = field(default_factory=list)


def _checked(jobs: list) -> list:
    names = [name for name, _ in jobs]
    if len(set(names)) != len(names):
        raise ValueError("job names must be different")
    for name, time in jobs:
        if not isinstance(name, str) or name == "":
            raise ValueError("a job needs a name")
        if not isinstance(time, int) or isinstance(time, bool) or time <= 0:
            raise ValueError(f"job {name} needs a positive whole number of time units")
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
    if not isinstance(time_slice, int) or isinstance(time_slice, bool) or time_slice <= 0:
        raise ValueError("the time slice must be a positive whole number")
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


def _database(tables: dict) -> sqlite3.Connection:
    db = sqlite3.connect(":memory:")
    for table, (columns, rows) in tables.items():
        names = ", ".join(f'"{c}"' for c in columns)
        db.execute(f'CREATE TABLE "{table}" ({names})')
        marks = ", ".join("?" for _ in columns)
        db.executemany(f'INSERT INTO "{table}" VALUES ({marks})', rows)
    return db


def run_sql(tables: dict, query: str) -> list:
    """The rows a SELECT returns, as tuples."""
    db = _database(tables)
    try:
        return [tuple(row) for row in db.execute(query).fetchall()]
    finally:
        db.close()


def records_after(tables: dict, statement: str, table: str) -> int:
    """How many records a table holds after an INSERT, UPDATE or DELETE statement."""
    db = _database(tables)
    try:
        db.execute(statement)
        return db.execute(f'SELECT COUNT(*) FROM "{table}"').fetchone()[0]
    finally:
        db.close()
