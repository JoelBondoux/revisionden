"""A-Level Computer Science templates (OCR H446). Strand 5: scheduling, specification 1.2.1 (d),
and SQL, specification 1.3.2 (d).

Answers are written with the CS engine (``app.cs.systems``; SQL runs in SQLite). Each template's
``recheck`` reads the question text back and recomputes the answer with its own short
implementation (plain Python, not ``app.cs.systems`` and not SQLite), so the two must agree.

Every scheduling question states the conventions it depends on (all jobs arrive together at the
start in the stated order, what a time slice does, what waiting time means). The SQL is written in the question
text: the ``code`` field holds only OCR pseudocode or Little Man Computer.

Citations (lead ruling 2026-12-01): OCR is cited by location only, with no quoted text. The quoted
support is the DfE subject content for computer science (Open Government Licence v3.0).
"""

import re

from app.cs import systems
from app.templates import alevel_cs_sources as sources
from app.templates.core import IntParam, Rule, Template

NAMES = "ABCDE"


def _match(pattern: str, prompt: str):
    m = re.search(pattern, prompt, flags=re.S)
    if not m:
        raise ValueError(f"the question does not read as expected: {prompt!r}")
    return m


def _same(item: dict, expected: str) -> list[str]:
    given = item["answer"]["accepted"][0]
    return [] if given == expected else [f"answer {given!r}, recomputed {expected!r}"]


def _fact(statement: str, ask: str) -> dict:
    return {"statement": statement, "ask": ask}


# ---- 1.2.1 (d) scheduling ----

def _jobs(p, n) -> list:
    return [(NAMES[i], p[f"t{i}"]) for i in range(n)]


def _describe(jobs) -> str:
    names = [name for name, _ in jobs]
    listed = ", ".join(names[:-1]) + f" and {names[-1]}"
    needs = ", ".join(f"{name} needs {_units(time)}" for name, time in jobs)
    return (f"Jobs {listed} all arrive together at the start and join the queue in that order. "
            f"Processor time needed: {needs}.")


def _units(n: int) -> str:
    return f"{n} unit" if n == 1 else f"{n} units"


def _read_jobs(prompt: str, p=None, n=None) -> list:
    jobs = [(name, int(time)) for name, time in re.findall(r"([A-E]) needs (\d+) units?", prompt)]
    if p is not None and jobs != _jobs(p, n):
        raise ValueError("the jobs in the question are not the drawn ones")
    return jobs


WAITING = ("A job's waiting time is the time it spends in the queue before it finishes, not "
           "counting the time it is running.")


def _write_fcfs(p):
    jobs, k = _jobs(p, 4), p["k"]
    run = systems.first_come_first_served(jobs)
    name = NAMES[k]
    wait = run.waiting[name]
    starts = "; ".join(f"{n} runs from {a} to {b}" for n, a, b in run.slices)
    return {
        "prompt": f"{_describe(jobs)} A first come first served scheduler runs each job to the "
                  f"end, in the order they joined the queue. {WAITING} What is job {name}'s "
                  "waiting time, in units?",
        "answer": {"accepted": [str(wait), _units(wait)]},
        "hint": "Draw a timeline and mark when each job starts and ends.",
        "explanation": f"{starts}. Job {name} waits from time 0 until it starts at {wait}, so its "
                       f"waiting time is {_units(wait)}.",
    }


def _check_fcfs(p, item):
    jobs = _read_jobs(item["prompt"], p, 4)
    name = _match(r"What is job ([A-E])'s waiting time", item["prompt"]).group(1)
    names = [n for n, _ in jobs]
    wait = sum(t for _, t in jobs[:names.index(name)])
    return _same(item, str(wait))


def _write_sjf(p):
    jobs = _jobs(p, 4)
    run = systems.shortest_job_first(jobs)
    order = ", ".join(run.order)
    return {
        "prompt": f"{_describe(jobs)} A shortest job first scheduler always runs the waiting job "
                  "that needs the least processor time next, to the end. In what order do the jobs "
                  "run? Give the job letters separated by commas.",
        "answer": {"accepted": [order]},
        "hint": "Compare the processor time each job needs.",
        "explanation": "Shortest first: " + "; ".join(
            f"{n} runs from {a} to {b}" for n, a, b in run.slices) + f". The order is {order}.",
    }


def _check_sjf(p, item):
    jobs = _read_jobs(item["prompt"], p, 4)
    left, order = list(jobs), []
    while left:
        best = left[0]
        for job in left[1:]:
            if job[1] < best[1]:
                best = job
        order.append(best[0])
        left.remove(best)
    return _same(item, ", ".join(order))


def _write_rr(p):
    jobs, q, name = _jobs(p, 3), p["q"], NAMES[p["k"]]
    run = systems.round_robin(jobs, q)
    end = run.finish[name]
    return {
        "prompt": f"{_describe(jobs)} A round robin scheduler uses a time slice of {q} units: the "
                  f"job at the front of the queue runs for up to {q} units, and if it has not "
                  f"finished it goes to the back of the queue. At what time does job {name} "
                  "finish?",
        "answer": {"accepted": [str(end), _units(end), f"time {end}"]},
        "hint": "Write down each time slice in turn, with the time it starts and ends.",
        "explanation": "Slice by slice: " + "; ".join(
            f"{n} runs from {a} to {b}" for n, a, b in run.slices)
        + f". Job {name} finishes at time {end}.",
    }


def _check_rr(p, item):
    jobs = _read_jobs(item["prompt"], p, 3)
    q = int(_match(r"time slice of (\d+) units", item["prompt"]).group(1))
    name = _match(r"At what time does job ([A-E]) finish", item["prompt"]).group(1)
    left = dict(jobs)
    queue, clock = [n for n, _ in jobs], 0
    while queue:
        current = queue.pop(0)
        step = q if left[current] > q else left[current]
        clock += step
        left[current] -= step
        if left[current] > 0:
            queue.append(current)
        elif current == name:
            return _same(item, str(clock))
    raise ValueError(f"job {name} never finishes")


FCFS_FACT = _fact(
    "A first come first served scheduler runs each job to completion in the order the jobs "
    "arrive.",
    "How does a first come first served scheduler decide which job runs next?")
SJF_FACT = _fact(
    "A shortest job first scheduler runs the waiting job with the shortest processing time next, "
    "to completion.",
    "How does a shortest job first scheduler decide which job runs next?")
RR_FACT = _fact(
    "A round robin scheduler gives each job a fixed time slice in turn; a job that has not "
    "finished at the end of its slice goes to the back of the queue.",
    "How does a round robin scheduler share the processor between jobs?")


# ---- 1.3.2 (d) SQL ----

PRODUCTS = ["Pen", "Ruler", "Glue", "Card", "Tape"]
TOWNS = ["Northby", "Eastholm", "Westmere"]


def _product_rows(p) -> list:
    return [(i + 1, PRODUCTS[i], p[f"p{i}"], p[f"s{i}"]) for i in range(len(PRODUCTS))]


def _tables(p) -> dict:
    return {
        "Product": (["ProductID", "Name", "Price", "SupplierID"], _product_rows(p)),
        "Supplier": (["SupplierID", "Town"], [(i + 1, t) for i, t in enumerate(TOWNS)]),
    }


def _show(name, columns, rows) -> str:
    shown = ", ".join("(" + ", ".join(str(v) for v in row) + ")" for row in rows)
    return f"{name} table ({', '.join(columns)}): {shown}."


def _show_products(p) -> str:
    return _show("Product", *_tables(p)["Product"]) + " Prices are in pence."


def _show_both(p) -> str:
    t = _tables(p)
    return f"{_show('Product', *t['Product'])} {_show('Supplier', *t['Supplier'])}"


def _read_table(prompt: str, name: str, p=None) -> list:
    block = _match(name + r" table \([^)]*\): (.*?)\.(?: |$)", prompt).group(1)
    rows = []
    for row in re.findall(r"\(([^)]*)\)", block):
        rows.append([int(v) if v.strip().isdigit() else v.strip() for v in row.split(",")])
    if p is not None and rows != [list(r) for r in _tables(p)[name][1]]:
        raise ValueError(f"the {name} table in the question is not the drawn one")
    return rows


def _and_query(p) -> str:
    return f"SELECT Name FROM Product WHERE Price > {p['a']} AND SupplierID = {p['s']}"


def _write_and(p):
    query = _and_query(p)
    rows = systems.run_sql(_tables(p), query)
    n = len(rows)
    names = ", ".join(sorted(r[0] for r in rows))
    return {
        "prompt": f"{_show_products(p)} How many records does this SQL query return? {query}",
        "answer": {"accepted": [str(n), f"{n} records"]},
        "hint": "Check each record against both conditions; AND needs both to be true.",
        "explanation": f"The records with a price over {p['a']} and supplier {p['s']} are: "
                       f"{names}. That is {n} record{'s' if n != 1 else ''}.",
    }


def _check_and(p, item):
    rows = _read_table(item["prompt"], "Product", p)
    price, supplier = map(int, _match(r"WHERE Price > (\d+) AND SupplierID = (\d+)",
                                      item["prompt"]).groups())
    return _same(item, str(len([r for r in rows if r[2] > price and r[3] == supplier])))


def _and_matters(p) -> bool:
    rows = _product_rows(p)
    both = [r for r in rows if r[2] > p["a"] and r[3] == p["s"]]
    price = [r for r in rows if r[2] > p["a"]]
    supplier = [r for r in rows if r[3] == p["s"]]
    return 1 <= len(both) < min(len(price), len(supplier))


def _write_delete(p):
    statement = f"DELETE FROM Product WHERE Price < {p['a']}"
    left = systems.records_after(_tables(p), statement, "Product")
    gone = [r[1] for r in _product_rows(p) if r[2] < p["a"]]
    return {
        "prompt": f"{_show_products(p)} This SQL statement is run: {statement}. How many records "
                  "are left in the Product table?",
        "answer": {"accepted": [str(left), f"{left} records"]},
        "hint": "Find the records that meet the condition: those are the ones removed.",
        "explanation": f"The statement removes every record with a price under {p['a']}: "
                       f"{', '.join(gone)}. {len(PRODUCTS)} - {len(gone)} = {left} records are "
                       "left.",
    }


def _check_delete(p, item):
    rows = _read_table(item["prompt"], "Product", p)
    price = int(_match(r"WHERE Price < (\d+)\.", item["prompt"]).group(1))
    return _same(item, str(len([r for r in rows if r[2] >= price])))


def _deletes_some(p) -> bool:
    return 1 <= len([r for r in _product_rows(p) if r[2] < p["a"]]) <= 3


def _write_join(p):
    product = PRODUCTS[p["k"]]
    query = ("SELECT Supplier.Town FROM Product INNER JOIN Supplier ON Product.SupplierID = "
             f"Supplier.SupplierID WHERE Product.Name = '{product}'")
    [(town,)] = systems.run_sql(_tables(p), query)
    supplier = p[f"s{p['k']}"]
    return {
        "prompt": f"{_show_both(p)} What does this SQL query return? {query}",
        "answer": {"accepted": [town]},
        "hint": "Find the product's SupplierID first, then look it up in the other table.",
        "explanation": f"{product} has SupplierID {supplier}, and the supplier with SupplierID "
                       f"{supplier} is in {town}, so the query returns {town}.",
    }


def _check_join(p, item):
    products = _read_table(item["prompt"], "Product", p)
    suppliers = _read_table(item["prompt"], "Supplier", p)
    name = _match(r"WHERE Product\.Name = '(\w+)'", item["prompt"]).group(1)
    [supplier] = [r[3] for r in products if r[1] == name]
    [town] = [s[1] for s in suppliers if s[0] == supplier]
    return _same(item, town)


SELECT_FACT = _fact(
    "In SQL, SELECT fields FROM table WHERE condition returns the records of the table that meet "
    "the condition; a condition joined by AND is met only when both parts are true.",
    "Which records does an SQL SELECT with a WHERE condition using AND return?")
DELETE_FACT = _fact(
    "In SQL, DELETE FROM table WHERE condition removes every record of the table that meets the "
    "condition.",
    "Which records does an SQL DELETE with a WHERE condition remove?")
JOIN_FACT = _fact(
    "In SQL, an INNER JOIN ... ON combines each record of one table with the records of another "
    "table whose named fields match.",
    "How does an SQL INNER JOIN combine records from two tables?")


# ---- the templates ----

ENGINE_NOTE = ("Template cross-check: the CS engine (services/maths/app/cs/systems; SQL run in "
               "SQLite) wrote the answer, and the template's recheck read the question text back "
               "and recomputed it by a second method (its own short implementation in plain "
               "Python); the two agreed.")

QUOTES = {"1-2-1": sources.SYSTEMS_SOFTWARE, "1-3-2": sources.DATABASES}


def _t(slug, section, write, recheck, params, rules=(), difficulty=2, seconds=120, facts=()):
    topic = f"alevel-cs-ocr-{section}-d"
    spec = section.replace("-", ".")

    def written(p):
        return {**write(p), "facts": [dict(f) for f in facts]}
    return Template(
        id=f"{topic}-{slug}", version=1, topic=topic, learning_point=f"{topic}-lp-{slug}",
        type="short_answer", difficulty=difficulty, expected_seconds=seconds, marks=1,
        source_ref=f"OCR H446 specification {spec}(d)",
        citations=(sources.ocr_location(topic), dict(QUOTES[section])),
        params=tuple(params), rules=tuple(rules), write=written, recheck=recheck,
        engine_tool="revisionden-cs-engine", engine_note=ENGINE_NOTE)


def _times(n, high=9):
    return [IntParam(f"t{i}", 1, high) for i in range(n)]


def _prices():
    return ([IntParam(f"p{i}", 40, 300, step=10) for i in range(len(PRODUCTS))]
            + [IntParam(f"s{i}", 1, len(TOWNS)) for i in range(len(PRODUCTS))])


def _distinct_prices(p) -> bool:
    return len({p[f"p{i}"] for i in range(len(PRODUCTS))}) == len(PRODUCTS)


def _sjf_reorders(p) -> bool:
    times = [p[f"t{i}"] for i in range(4)]
    return len(set(times)) == 4 and sorted(times) != times


TEMPLATES = [
    _t("fcfs-waiting", "1-2-1", _write_fcfs, _check_fcfs, _times(4) + [IntParam("k", 1, 3)],
       facts=(FCFS_FACT,)),
    _t("sjf-order", "1-2-1", _write_sjf, _check_sjf, _times(4),
       [Rule("the times are different and the order changes", _sjf_reorders)],
       facts=(SJF_FACT,)),
    _t("rr-finish", "1-2-1", _write_rr, _check_rr,
       _times(3, 7) + [IntParam("q", 2, 3), IntParam("k", 0, 2)],
       [Rule("the job needs more than one time slice", lambda p: p[f"t{p['k']}"] > p["q"])],
       difficulty=3, seconds=150, facts=(RR_FACT,)),
    _t("sql-and-count", "1-3-2", _write_and, _check_and,
       _prices() + [IntParam("a", 50, 250, step=10), IntParam("s", 1, len(TOWNS))],
       [Rule("the prices are different", _distinct_prices),
        Rule("both conditions rule out a record", _and_matters)],
       facts=(SELECT_FACT,)),
    _t("sql-delete-remaining", "1-3-2", _write_delete, _check_delete,
       _prices() + [IntParam("a", 50, 250, step=10)],
       [Rule("the prices are different", _distinct_prices),
        Rule("the statement removes one to three records", _deletes_some)],
       facts=(DELETE_FACT,)),
    _t("sql-join-lookup", "1-3-2", _write_join, _check_join,
       _prices() + [IntParam("k", 0, len(PRODUCTS) - 1)],
       [Rule("the products have more than one supplier",
             lambda p: len({p[f"s{i}"] for i in range(len(PRODUCTS))}) > 1)],
       facts=(JOIN_FACT,)),
]
