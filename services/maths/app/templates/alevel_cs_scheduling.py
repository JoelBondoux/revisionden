"""A-Level Computer Science templates (OCR H446). Strand 5a: scheduling algorithms, specification
1.2.1 (d): first come first served, shortest job first, shortest remaining time and round robin.

The CS engine (``app.cs.scheduling``) works out each schedule and gives the answer. Each
template's ``recheck`` reads the processes back from the question and works the schedule out by a
second method of its own (a closed formula for first come first served, jumping from event to
event for shortest remaining time, stepping one time unit at a time round the remaining processes
for round robin), so the two must agree. Explanations list every stretch of processor time, and
the recheck checks each one; each template's engine record says exactly what its recheck
established.

Every question states the conventions it depends on (no time to switch between processes; for
round robin, that all processes arrive at time 0 in a stated order, that a process that still needs
time joins the back of the queue and that a process gives up the processor as soon as it finishes).
Parameters are drawn so that no tie ever decides a schedule.
"""

import re

from app.cs import scheduling
from app.cs.scheduling import Process
from app.templates import alevel_cs_sources as sources
from app.templates.core import IntParam, Rule, Template

TOPIC = "alevel-cs-ocr-1-2-1-d"
NAMES = "ABCD"
ENGINE = "services/maths/app/cs/scheduling"
NO_SWITCH = "no time to switch between processes"


def _note(established: str) -> str:
    return (f"Template cross-check: the CS engine ({ENGINE}) worked out the schedule and wrote the "
            "answer, and the template's recheck read the processes back from the question and "
            "worked the schedule out by a second method, its own Python; the two agreed. The "
            f"recheck established that {established}")


def _fact(statement: str, ask: str) -> dict:
    return {"statement": statement, "ask": ask}


FCFS_FACT = _fact(
    "First come first served scheduling runs processes in the order they arrive, each to the end "
    "before the next one starts.",
    "In what order does first come first served scheduling run processes?")
SJF_FACT = _fact(
    "Shortest job first scheduling runs, of the processes waiting, the one that needs the least "
    "processor time, and lets it run to the end.",
    "Which waiting process does shortest job first scheduling run next, and can it be "
    "interrupted?")
SRT_FACT = _fact(
    "Shortest remaining time scheduling always runs the process with the least time left, so a "
    "new arrival that needs less time than the running process has left interrupts it.",
    "Which process does shortest remaining time scheduling run, and when does it interrupt the "
    "running process?")
RR_FACT = _fact(
    "Round robin scheduling gives each process in turn up to one time quantum of processor time; "
    "a process that still needs time goes to the back of the queue.",
    "How does round robin scheduling share the processor between processes?")


# ---- reading a question back ----

def _list(values) -> str:
    values = [str(v) for v in values]
    return ", ".join(values[:-1]) + " and " + values[-1]


def _ints(text: str) -> list[int]:
    return [int(x) for x in re.findall(r"\d+", text)]


def parse_processes(prompt: str) -> tuple[list[Process], str]:
    """The processes a question describes, and the process it asks about (or "" if none)."""
    names = re.search(r"^Processes ([A-Z](?:, [A-Z])* and [A-Z]) ", prompt)
    needs = re.search(r" need ([\d, ]+ and \d+) units of processor time", prompt)
    if not names or not needs:
        raise ValueError(f"the question does not list its processes: {prompt!r}")
    letters = re.findall(r"[A-Z]", names.group(1))
    times = re.search(r" arrive at times ([\d, ]+ and \d+) ", prompt)
    arrivals = _ints(times.group(1)) if times else [0] * len(letters)
    if not times and " all arrive at time 0" not in prompt:
        raise ValueError("the question does not say when the processes arrive")
    need = _ints(needs.group(1))
    if not len(letters) == len(arrivals) == len(need):
        raise ValueError("the question's lists have different lengths")
    target = re.search(r"does process ([A-Z]) finish\?$", prompt)
    return ([Process(n, a, t) for n, a, t in zip(letters, arrivals, need)],
            target.group(1) if target else "")


def _quantum(prompt: str) -> int:
    m = re.search(r"a time quantum of (\d+) units", prompt)
    if not m:
        raise ValueError("the question does not state the time quantum")
    return int(m.group(1))


# ---- second methods: the recheck's own schedules, as (name, start, end) stretches ----

def _merge(stretches):
    out = []
    for name, start, end in stretches:
        if out and out[-1][0] == name and out[-1][2] == start:
            out[-1] = (name, out[-1][1], end)
        else:
            out.append((name, start, end))
    return out


def _fcfs(processes):
    """Each process ends at max(previous end, its arrival) + its need, in arrival order."""
    out, end = [], 0
    for p in sorted(processes, key=lambda p: p.arrives):
        start = max(end, p.arrives)
        end = start + p.needs
        out.append((p.name, start, end))
    return out


def _sjf(processes):
    out, time, left = [], 0, sorted(processes, key=lambda p: p.arrives)
    while left:
        waiting = [p for p in left if p.arrives <= time] or [left[0]]
        p = min(waiting, key=lambda q: (q.needs, q.arrives))
        start = max(time, p.arrives)
        out.append((p.name, start, start + p.needs))
        time = start + p.needs
        left.remove(p)
    return out


def _srt(processes):
    """Jump from event to event: the next arrival or the running process's end."""
    left = {p.name: p.needs for p in processes}
    arrivals = sorted({p.arrives for p in processes})
    out, time = [], 0
    while any(left.values()):
        ready = [p for p in processes if p.arrives <= time and left[p.name]]
        later = [a for a in arrivals if a > time]
        if not ready:
            time = later[0]
            continue
        p = min(ready, key=lambda q: (left[q.name], q.arrives))
        until = min([time + left[p.name]] + later)
        out.append((p.name, time, until))
        left[p.name] -= until - time
        time = until
    return _merge(out)


def _round_robin(processes, quantum):
    """Step one time unit at a time, going round the processes that still need time."""
    left = {p.name: p.needs for p in processes}
    order = [p.name for p in processes]
    out, time, pos = [], 0, 0
    while order:
        name = order[pos]
        used = 0
        while left[name] and used < quantum:
            out.append((name, time, time + 1))
            left[name] -= 1
            used += 1
            time += 1
        if left[name]:
            pos += 1
        else:
            order.pop(pos)  # the next process moves into this place
        if order:
            pos %= len(order)
    return _merge(out)


def srt_has_tie(processes) -> bool:
    """Whether two arrived processes ever have the same least time left (so a tie rule would
    decide the schedule)."""
    left = {p.name: p.needs for p in processes}
    time = 0
    while any(left.values()):
        ready = [left[p.name] for p in processes if p.arrives <= time and left[p.name]]
        if ready and ready.count(min(ready)) > 1:
            return True
        if ready:
            best = min((p for p in processes if p.arrives <= time and left[p.name]),
                       key=lambda q: left[q.name])
            left[best.name] -= 1
        time += 1
    return False


# ---- writing ----

def _processes(p, all_at_zero=False) -> list[Process]:
    arrivals = [0, 0, 0, 0] if all_at_zero else [0, p["g1"], p["g1"] + p["g2"],
                                                 p["g1"] + p["g2"] + p["g3"]]
    return [Process(n, a, p[f"n{i}"]) for i, (n, a) in enumerate(zip(NAMES, arrivals))]


def _describe(processes, all_at_zero=False, queued=False) -> str:
    names = _list(p.name for p in processes)
    needs = _list(p.needs for p in processes)
    if all_at_zero:
        when = "all arrive at time 0" + (", queued in that order," if queued else "")
    else:
        when = f"arrive at times {_list(p.arrives for p in processes)}"
    return f"Processes {names} {when} and need {needs} units of processor time."


def _stretches(slices) -> str:
    parts = [f"{name} from {start} to {end}" for name, start, end in slices]
    return "The processor runs " + _list(parts)


def _finish_item(prompt, slices, target, hint):
    end = max(e for n, _, e in slices if n == target)
    return {"prompt": prompt, "answer": {"accepted": [str(end)]}, "hint": hint,
            "explanation": f"{_stretches(slices)}, so process {target} finishes at time {end}."}


SJF_RULE = ("shortest job first scheduling, where the waiting process that needs the least time "
            "runs next and runs to the end once it starts")


def _write_fcfs(p):
    procs = _processes(p)
    target = NAMES[p["t"]]
    prompt = (f"{_describe(procs)} With first come first served scheduling and {NO_SWITCH}, at "
              f"what time does process {target} finish?")
    return _finish_item(prompt, scheduling.fcfs(procs).slices, target,
                        "Draw a time line: each process starts when the one before it ends, or "
                        "when it arrives if that is later.")


def _write_sjf(p):
    procs = _processes(p)
    target = NAMES[p["t"]]
    prompt = (f"{_describe(procs)} With {SJF_RULE}, and {NO_SWITCH}, at what time does process "
              f"{target} finish?")
    return _finish_item(prompt, scheduling.sjf(procs).slices, target,
                        "Each time the processor is free, look only at the processes that have "
                        "arrived and pick the one that needs least.")


def _write_sjf_order(p):
    procs = _processes(p, all_at_zero=True)
    slices = scheduling.sjf(procs).slices
    order = [n for n, _, _ in slices]
    prompt = (f"{_describe(procs, all_at_zero=True)} With {SJF_RULE}, and {NO_SWITCH}, in what "
              "order do the processes finish? Give the letters separated by commas.")
    return {"prompt": prompt,
            "answer": {"accepted": [", ".join(order), "".join(order), ",".join(order)]},
            "hint": "With every process waiting from the start, sort them by the time they need.",
            "explanation": f"{_stretches(slices)}, so the processes finish in the order "
                           f"{', '.join(order)}."}


def _write_srt(p):
    procs = _processes(p)
    target = NAMES[p["t"]]
    prompt = (f"{_describe(procs)} With shortest remaining time scheduling, where the arrived "
              "process with the least time left always runs, so a new arrival that needs less "
              f"time than the running process has left interrupts it, and {NO_SWITCH}, at what "
              f"time does process {target} finish?")
    return _finish_item(prompt, scheduling.srt(procs).slices, target,
                        "At every arrival, compare the new process's need with the time the "
                        "running process still has left.")


def _write_rr(p):
    procs = _processes(p, all_at_zero=True)
    target = NAMES[p["t"]]
    prompt = (f"{_describe(procs, all_at_zero=True, queued=True)} With round robin scheduling "
              f"and a time quantum of {p['q']} units, where a process that still needs time "
              "joins the back of the queue, a process gives up the processor as soon as it "
              f"finishes, and there is {NO_SWITCH}, at what time does process {target} finish?")
    return _finish_item(prompt, scheduling.round_robin(procs, p["q"]).slices, target,
                        "Keep a queue of letters and the time each still needs; take one turn at "
                        "a time from the front.")


# ---- rechecks ----

def _listed(item) -> list[tuple[str, int, int]]:
    return [(n, int(a), int(b)) for n, a, b in
            re.findall(r"([A-Z]) from (\d+) to (\d+)", item.get("explanation", ""))]


def _check(item, slices, kind="finish") -> list[str]:
    errors = []
    if _listed(item) != slices:
        errors.append(f"the explanation lists {_listed(item)}, recomputed {slices}")
    if kind == "order":
        order = [n for n, _, _ in slices]
        expected = [", ".join(order), "".join(order), ",".join(order)]
        if item["answer"]["accepted"] != expected:
            errors.append(f"answer {item['answer']['accepted']}, recomputed {expected}")
        if not item["explanation"].endswith(f"in the order {', '.join(order)}."):
            errors.append("the explanation does not end with the recomputed order")
        return errors
    _, target = parse_processes(item["prompt"])
    end = str(max(e for n, _, e in slices if n == target))
    if item["answer"]["accepted"] != [end]:
        errors.append(f"answer {item['answer']['accepted']}, recomputed {end}")
    if not item["explanation"].endswith(f"process {target} finishes at time {end}."):
        errors.append("the explanation does not end with the recomputed finish time")
    return errors


def _check_fcfs(p, item):
    return _check(item, _fcfs(parse_processes(item["prompt"])[0]))


def _check_sjf(p, item):
    return _check(item, _sjf(parse_processes(item["prompt"])[0]))


def _check_sjf_order(p, item):
    return _check(item, _sjf(parse_processes(item["prompt"])[0]), kind="order")


def _check_srt(p, item):
    return _check(item, _srt(parse_processes(item["prompt"])[0]))


def _check_rr(p, item):
    return _check(item, _round_robin(parse_processes(item["prompt"])[0], _quantum(item["prompt"])))


# ---- the templates ----

ESTABLISHED = {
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
}


def _checked(write, recheck):
    def check(p, item):
        if item.get("prompt") != write(p)["prompt"]:
            return ["the question is not the one these parameters draw"]
        return recheck(p, item)
    return check


def _t(slug, write, recheck, params, rules, fact, difficulty=2, seconds=150):
    def written(p):
        return {**write(p), "facts": [dict(fact)]}
    return Template(
        id=f"{TOPIC}-{slug}", version=1, topic=TOPIC, learning_point=f"{TOPIC}-lp-{slug}",
        type="short_answer", difficulty=difficulty, expected_seconds=seconds, marks=1,
        source_ref="OCR H446 specification 1.2.1(d)",
        citations=(sources.ocr_location(TOPIC), dict(sources.SYSTEMS_SOFTWARE)),
        params=tuple(params), rules=tuple(rules), write=written,
        recheck=_checked(write, recheck), engine_tool="revisionden-cs-engine",
        engine_note=_note(ESTABLISHED[slug]))


def _p(name, low, high):
    return IntParam(name, low, high)


def _needs(low, high):
    return [_p(f"n{i}", low, high) for i in range(4)]


def _gaps(low, high):
    return [_p("g1", low, high), _p("g2", low, high), _p("g3", low, high)]


def _distinct(p):
    return len({p[f"n{i}"] for i in range(4)}) == 4


def _rr_turns(p):
    return len(scheduling.round_robin(_processes(p, all_at_zero=True), p["q"]).slices)


TEMPLATES = [
    _t("fcfs-finish", _write_fcfs, _check_fcfs, _gaps(1, 4) + _needs(2, 7) + [_p("t", 1, 3)],
       [Rule("some process waits after it arrives",
             lambda p: any(w for w in scheduling.fcfs(_processes(p)).waiting.values()))],
       FCFS_FACT, difficulty=1, seconds=90),
    _t("sjf-order", _write_sjf_order, _check_sjf_order, _needs(1, 9),
       [Rule("no two processes need the same time", _distinct),
        Rule("the order is not the listed order",
             lambda p: [n for n, _, _ in scheduling.sjf(_processes(p, True)).slices]
             != list(NAMES))],
       SJF_FACT, difficulty=1, seconds=90),
    _t("sjf-finish", _write_sjf, _check_sjf,
       _gaps(1, 2) + [_p("n0", 5, 9)] + [_p(f"n{i}", 1, 6) for i in range(1, 4)]
       + [_p("t", 1, 3)],
       [Rule("no two processes need the same time", _distinct),
        Rule("the asked process finishes at a different time from first come first served",
             lambda p: scheduling.sjf(_processes(p)).finish[NAMES[p["t"]]]
             != scheduling.fcfs(_processes(p)).finish[NAMES[p["t"]]])],
       SJF_FACT),
    _t("srt-finish", _write_srt, _check_srt, _gaps(1, 3) + _needs(1, 9) + [_p("t", 0, 3)],
       [Rule("no tie ever decides the schedule", lambda p: not srt_has_tie(_processes(p))),
        Rule("some process is interrupted",
             lambda p: len(scheduling.srt(_processes(p)).slices) > 4),
        Rule("the asked process finishes at a different time from first come first served",
             lambda p: scheduling.srt(_processes(p)).finish[NAMES[p["t"]]]
             != scheduling.fcfs(_processes(p)).finish[NAMES[p["t"]]])],
       SRT_FACT, difficulty=3, seconds=180),
    _t("round-robin-finish", _write_rr, _check_rr, _needs(1, 9) + [_p("q", 2, 4), _p("t", 0, 3)],
       [Rule("the asked process needs more than one turn",
             lambda p: p[f"n{p['t']}"] > p["q"]),
        Rule("at most ten turns", lambda p: _rr_turns(p) <= 10)],
       RR_FACT, seconds=180),
]
