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


WAIT_FACT = _fact(
    "A process's waiting time is the time from its arrival to its finish, less the processor "
    "time it needs.",
    "How is a process's waiting time worked out from its arrival, finish and the processor time "
    "it needs?")


# ---- reading a question back ----

def _list(values) -> str:
    values = [str(v) for v in values]
    return ", ".join(values[:-1]) + " and " + values[-1]


def _ints(text: str) -> list[int]:
    return [int(x) for x in re.findall(r"\d+", text)]


def parse_processes(prompt: str) -> tuple[list[Process], str]:
    """The processes a question describes, and the process it asks about (or "" if none)."""
    names = re.search(r"Processes ([A-Z](?:, [A-Z])* and [A-Z]) ", prompt)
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


# ---- more forms (lead 2026-12-11): each its own family; each text is built by one function
# that the writer feeds the engine's schedule and the recheck feeds its own ----

def _run_text(slices) -> str:
    return _list(f"{n} from {a} to {b}" for n, a, b in slices)


def _waiting_text(procs, target, slices):
    me = next(p for p in procs if p.name == target)
    end = max(e for n, _, e in slices if n == target)
    wait = end - me.arrives - me.needs
    return (f"{_stretches(slices)}, so process {target} finishes at time {end}; it arrived at "
            f"{me.arrives} and needs {me.needs}, so it waits {end} - {me.arrives} - {me.needs} = "
            f"{wait}."), str(wait)


def _waiting_prompt(p):
    procs = _processes(p)
    target = NAMES[p["t"]]
    return procs, target, (f"How many time units does process {target} spend waiting, between "
                           f"arriving and finishing, with {SJF_RULE}, and {NO_SWITCH}? "
                           f"{_describe(procs)}")


def _write_waiting(p):
    procs, target, prompt = _waiting_prompt(p)
    explanation, wait = _waiting_text(procs, target, scheduling.sjf(procs).slices)
    return {"prompt": prompt, "answer": {"accepted": [wait]},
            "hint": "Draw the time line; the waiting time runs from arriving to finishing, less "
                    "the time the process needs.",
            "explanation": explanation}


def _check_waiting(p, item):
    procs, _ = parse_processes(item["prompt"])
    target = re.search(r"does process ([A-Z]) spend waiting", item["prompt"]).group(1)
    explanation, wait = _waiting_text(procs, target, _sjf(procs))
    errors = [] if item["answer"]["accepted"] == [wait] else [
        f"answer {item['answer']['accepted']}, recomputed {wait}"]
    if item.get("explanation") != explanation:
        errors.append("the explanation's run times, finish, arrival or need are wrong")
    return errors


ALGORITHMS = (("first come first served", "FCFS"), ("shortest job first", "SJF"),
              ("shortest remaining time", "SRT"))


def _which_text(runs) -> str:
    return (f"First come first served would run {_run_text(runs[0])}; shortest job first would "
            f"run {_run_text(runs[1])}; shortest remaining time would run {_run_text(runs[2])}.")


def _which_prompt(procs, slices) -> str:
    return (f"Which scheduling algorithm, first come first served, shortest job first or shortest "
            f"remaining time, gives this run: {_run_text(slices)}? {_describe(procs)} There is "
            f"{NO_SWITCH}.")


def _write_which(p):
    procs = _processes(p)
    runs = [scheduling.fcfs(procs).slices, scheduling.sjf(procs).slices,
            scheduling.srt(procs).slices]
    name, short = ALGORITHMS[p["alg"]]
    return {"prompt": _which_prompt(procs, runs[p["alg"]]),
            "answer": {"accepted": [name, short]},
            "hint": "Work out the run each algorithm would give, then compare.",
            "explanation": _which_text(runs) + f" Only {name} gives the run in the question."}


def _check_which(p, item):
    procs, _ = parse_processes(item["prompt"])
    listed = re.search(r"gives this run: (.+?)\? Processes", item["prompt"]).group(1)
    runs = [_fcfs(procs), _sjf(procs), _srt(procs)]
    matches = [i for i, run in enumerate(runs) if _run_text(run) == listed]
    if len(matches) != 1:
        return [f"{len(matches)} algorithms give the listed run, not exactly one"]
    name, short = ALGORITHMS[matches[0]]
    errors = [] if item["answer"]["accepted"] == [name, short] else [
        f"answer {item['answer']['accepted']}, recomputed {name}"]
    if item.get("explanation") != _which_text(runs) + f" Only {name} gives the run in the question.":
        errors.append("the runs the explanation gives for the algorithms are wrong")
    return errors


def _average(total: int, count: int) -> str:
    return str(total // count) if total % count == 0 else f"{total / count:g}"


def _saving_text(procs, first, second):
    def waits(slices):
        return [max(e for n, _, e in slices if n == q.name) - q.arrives - q.needs for q in procs]
    a, b = waits(first), waits(second)
    n = len(procs)
    who = _list(q.name for q in procs)
    drop = (sum(a) - sum(b)) // n
    return (f"First come first served: {_stretches(first)}, so the waits of {who} are {_list(a)}, "
            f"average {_average(sum(a), n)}. Shortest job first: {_stretches(second)}, so the "
            f"waits of {who} are {_list(b)}, average {_average(sum(b), n)}. {_average(sum(a), n)} - "
            f"{_average(sum(b), n)} = {drop}."), str(drop)


def _saving_prompt(procs) -> str:
    return (f"By how many time units does the average waiting time fall if {SJF_RULE}, replaces "
            f"first come first served scheduling? "
            f"{_describe(procs, all_at_zero=True, queued=True)} There is {NO_SWITCH}.")


def _write_saving(p):
    procs = _processes(p, all_at_zero=True)
    explanation, drop = _saving_text(procs, scheduling.fcfs(procs).slices,
                                     scheduling.sjf(procs).slices)
    return {"prompt": _saving_prompt(procs), "answer": {"accepted": [drop]},
            "hint": "Work out each process's wait under each algorithm, average each set, then "
                    "subtract.",
            "explanation": explanation}


def _check_saving(p, item):
    procs, _ = parse_processes(item["prompt"])
    explanation, drop = _saving_text(procs, _fcfs(procs), _sjf(procs))
    errors = [] if item["answer"]["accepted"] == [drop] else [
        f"answer {item['answer']['accepted']}, recomputed {drop}"]
    if item.get("explanation") != explanation:
        errors.append("the explanation's runs, waits or averages are wrong")
    return errors


RR_RULES = ("where a process that still needs time joins the back of the queue, a process gives "
            f"up the processor as soon as it finishes, and there is {NO_SWITCH}")


def _switch_text(slices, quantum):
    # A process with nobody waiting goes straight on into another turn: no switch.
    runs_on = "".join(
        f" {name} runs on past its time quantum because no other process is waiting, so there is "
        f"no switch between {start} and {end}."
        for name, start, end in slices if end - start > quantum)
    return (f"{_stretches(slices)}.{runs_on} The processor changes process {len(slices) - 1} "
            "times."), str(len(slices) - 1)


def _write_switches(p):
    procs = _processes(p, all_at_zero=True)
    prompt = (f"How many times does the processor switch from one process to another, with round "
              f"robin scheduling and a time quantum of {p['q']} units, {RR_RULES}? "
              f"{_describe(procs, all_at_zero=True, queued=True)}")
    explanation, k = _switch_text(scheduling.round_robin(procs, p["q"]).slices, p["q"])
    return {"prompt": prompt, "answer": {"accepted": [k]},
            "hint": "List the turns in order; a switch happens wherever one turn ends and a "
                    "different process's turn begins.",
            "explanation": explanation}


def _check_switches(p, item):
    procs, _ = parse_processes(item["prompt"])
    quantum = _quantum(item["prompt"])
    explanation, k = _switch_text(_round_robin(procs, quantum), quantum)
    errors = [] if item["answer"]["accepted"] == [k] else [
        f"answer {item['answer']['accepted']}, recomputed {k}"]
    if item.get("explanation") != explanation:
        errors.append("the turns or the count the explanation gives are wrong")
    return errors


SRT_RULE = ("shortest remaining time scheduling, where the arrived process with the least time "
            "left always runs, so a new arrival that needs less time than the running process has "
            "left interrupts it")


def _running_text(slices, t):
    who = next(n for n, a, b in slices if a <= t < b)
    return f"{_stretches(slices)}, so from {t} to {t + 1} process {who} runs.", who


def _write_running(p):
    procs = _processes(p)
    prompt = (f"Which process is running from time {p['at']} to time {p['at'] + 1}, with "
              f"{SRT_RULE}, and {NO_SWITCH}? {_describe(procs)}")
    explanation, who = _running_text(scheduling.srt(procs).slices, p["at"])
    return {"prompt": prompt, "answer": {"accepted": [who, f"Process {who}"]},
            "hint": "Track how much time each arrived process has left, and check again at "
                    "every arrival.",
            "explanation": explanation}


def _check_running(p, item):
    procs, _ = parse_processes(item["prompt"])
    t = int(re.search(r"running from time (\d+) to time", item["prompt"]).group(1))
    explanation, who = _running_text(_srt(procs), t)
    errors = [] if item["answer"]["accepted"] == [who, f"Process {who}"] else [
        f"answer {item['answer']['accepted']}, recomputed {who}"]
    if item.get("explanation") != explanation:
        errors.append("the stretches or the running process the explanation gives are wrong")
    return errors


def _at(slices, t):
    return next((n for n, a, b in slices if a <= t < b), None)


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


# v2 (question bank review, 2026-12-30): "Process C" is accepted for C, and the explanation says
# why a process that runs on alone is not a switch.
VERSION = {"rr-switches": 2, "srt-running-at": 2}


def _checked(write, recheck):
    def check(p, item):
        if item.get("prompt") != write(p)["prompt"]:
            return ["the question is not the one these parameters draw"]
        return recheck(p, item)
    return check


def _t(slug, write, recheck, params, rules, fact, difficulty=2, seconds=150):
    facts = fact if isinstance(fact, tuple) else (fact,)

    def written(p):
        return {**write(p), "facts": [dict(f) for f in facts]}
    return Template(
        id=f"{TOPIC}-{slug}", version=VERSION.get(slug, 1), topic=TOPIC, learning_point=f"{TOPIC}-lp-{slug}",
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
    _t("sched-waiting", _write_waiting, _check_waiting,
       _gaps(1, 2) + [_p("n0", 5, 9)] + [_p(f"n{i}", 1, 6) for i in range(1, 4)]
       + [_p("t", 1, 3)],
       [Rule("no two processes need the same time", _distinct),
        Rule("the asked process waits",
             lambda p: scheduling.sjf(_processes(p)).waiting[NAMES[p["t"]]] > 0)],
       (SJF_FACT, WAIT_FACT)),
    _t("sched-which-algorithm", _write_which, _check_which,
       _gaps(1, 3) + _needs(1, 8) + [_p("alg", 0, 2)],
       [Rule("no two processes need the same time", _distinct),
        Rule("no tie ever decides the shortest remaining time run",
             lambda p: not srt_has_tie(_processes(p))),
        Rule("the three algorithms give three different runs",
             lambda p: len({tuple(f(_processes(p)).slices) for f in
                            (scheduling.fcfs, scheduling.sjf, scheduling.srt)}) == 3)],
       (FCFS_FACT, SJF_FACT, SRT_FACT), difficulty=3, seconds=180),
    _t("sched-sjf-saving", _write_saving, _check_saving, _needs(1, 9),
       [Rule("no two processes need the same time", _distinct),
        Rule("shortest job first saves a whole number of time units on average",
             lambda p: (lambda f, s: f > s and (f - s) % 4 == 0)(
                 sum(scheduling.fcfs(_processes(p, True)).waiting.values()),
                 sum(scheduling.sjf(_processes(p, True)).waiting.values())))],
       (FCFS_FACT, SJF_FACT, WAIT_FACT), difficulty=3, seconds=180),
    _t("rr-switches", _write_switches, _check_switches, _needs(1, 9) + [_p("q", 2, 4)],
       [Rule("some process needs more than one turn",
             lambda p: max(p[f"n{i}"] for i in range(4)) > p["q"]),
        Rule("at most ten turns", lambda p: _rr_turns(p) <= 10)],
       RR_FACT),
    _t("srt-running-at", _write_running, _check_running,
       _gaps(1, 3) + _needs(1, 9) + [_p("at", 1, 20)],
       [Rule("no tie ever decides the schedule", lambda p: not srt_has_tie(_processes(p))),
        Rule("the time is inside the schedule and the running process differs from first come "
             "first served",
             lambda p: (lambda s, f: s is not None and s != f)(
                 _at(scheduling.srt(_processes(p)).slices, p["at"]),
                 _at(scheduling.fcfs(_processes(p)).slices, p["at"])))],
       SRT_FACT, difficulty=3, seconds=180),
]

# Look-alike families for this module's templates (F44), grouped by topic so forms PRs on
# different topics touch different lines; alevel_cs.LOOK_ALIKE merges every module's.
LOOK_ALIKE = {
    # 1.2.1 (d)
    "cs-scheduling": ("fcfs-finish", "sjf-order", "sjf-finish", "srt-finish", "round-robin-finish"),
    "cs-sched-waiting": ("sched-waiting",),
    "cs-sched-which": ("sched-which-algorithm",),
    "cs-sched-saving": ("sched-sjf-saving",),
    "cs-sched-switches": ("rr-switches",),
    "cs-sched-running-at": ("srt-running-at",),
}
