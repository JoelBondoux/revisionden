"""Every piece of engine work runs within a hard budget of time and memory (app/budget.py)."""

import io
import json
import os
import time

import pytest

from app import budget as budget_module
from app.budget import Budget, OverBudget, WorkerCrashed
from app.content_check import main, run_check, run_checks_within

MB = 2**20
ORDINARY = {"id": "q", "kind": "solve", "equation": "x^2 - 5x + 6 = 0", "solutions": ["2", "3"]}
# Short, readable, and SymPy does not finish it: a quartic whose coefficients are nested roots,
# pi and e. No rule on what is written says how long this takes.
NEVER_FINISHES = {
    "id": "slow", "kind": "solve", "solutions": ["1"],
    "equation": ("x^4 - sqrt(2+sqrt(3+sqrt(5+sqrt(7+sqrt(11+sqrt(13))))))x^3 + pi*x^2"
                 " - sqrt(17+sqrt(19+sqrt(23+sqrt(29))))x + e = 0"),
}


def spin() -> None:                                       # work that never ends
    while True:
        pass


def hoard(megabytes: int) -> int:                         # work that takes memory and keeps it
    held = bytearray(megabytes * MB)
    for at in range(0, len(held), 4096):
        held[at] = 1
    time.sleep(0.2)
    return len(held)


def swallow_a_memory_error() -> str:                      # as a library might: carry on, wrongly
    try:
        raise MemoryError
    except MemoryError:
        pass
    raise MemoryError


def catch_a_memory_error_and_answer() -> str:             # the failure is handled inside the work
    try:
        bytearray(2**40)                                  # far more than the worker may have
    except MemoryError:
        return "an answer worked out after running out of memory"
    return "the allocation was allowed"


def spike(megabytes: int) -> str:                          # takes memory, gives it back, answers
    held = bytearray(megabytes * MB)
    for at in range(0, len(held), 4096):
        held[at] = 1
    del held
    return "an answer worked out with too much memory"


def nap(seconds: float) -> str:
    time.sleep(seconds)
    return "rested"


def break_() -> None:
    raise AttributeError("a bug in the engine")


def gone(pid: int) -> bool:
    try:
        os.kill(pid, 0)
    except ProcessLookupError:
        return True
    return False


@pytest.fixture
def tasks(monkeypatch):
    """The test's own work, named like the engine's. A forked worker inherits the names."""
    for name in ("spin", "hoard", "swallow_a_memory_error", "break_", "nap", "spike",
                 "catch_a_memory_error_and_answer"):
        monkeypatch.setitem(budget_module.TASKS, name, f"tests.test_budget:{name}")


@pytest.fixture
def small():
    budget = Budget(seconds=1, memory=64 * MB)
    yield budget
    budget.close()


def test_ordinary_work_gives_the_same_result_as_doing_it_here(small):
    assert small.run("check", ORDINARY) == run_check(ORDINARY) == {"id": "q", "ok": True}


def test_work_over_its_time_is_killed_not_abandoned(small, tasks):
    small.run("check", ORDINARY)
    worker = small.worker_pid
    start = time.monotonic()
    with pytest.raises(OverBudget, match="too large to check.*time budget of 1 second") as stopped:
        small.run("spin")
    assert stopped.value.what == "time"
    assert 1 <= time.monotonic() - start < 1.5            # inside the budget, give or take a look
    assert gone(worker)                                   # the work itself has stopped
    assert small.run("check", ORDINARY) == {"id": "q", "ok": True}   # and the next is served
    assert small.worker_pid != worker


def test_a_check_sympy_does_not_finish_is_stopped_within_the_budget(small):
    """A real one, not a stand-in: with coefficients like these SymPy's solver runs for minutes."""
    start = time.monotonic()
    with pytest.raises(OverBudget):
        small.run("check", NEVER_FINISHES)
    assert time.monotonic() - start < 1.5
    assert small.stopped == 1


def test_work_over_its_memory_is_killed(small, tasks):
    small.run("check", ORDINARY)
    worker = small.worker_pid
    with pytest.raises(OverBudget, match="memory allowance of 64 MB") as stopped:
        small.run("hoard", 200)
    assert stopped.value.what == "memory"
    assert gone(worker)
    assert small.run("hoard", 8) == 8 * MB                # within the allowance: not stopped


def test_a_memory_error_inside_the_work_is_over_budget_never_a_result(small, tasks):
    with pytest.raises(OverBudget):
        small.run("swallow_a_memory_error")
    assert small.run("check", ORDINARY)["ok"] is True


def test_a_memory_error_caught_inside_the_work_still_throws_its_answer_away(small, tasks):
    """Codex on #786: work that runs out of memory, catches the error itself and returns an
    answer. The worker's memory never rose, so only the error itself shows what happened."""
    small.run("check", ORDINARY)
    worker = small.worker_pid
    with pytest.raises(OverBudget) as stopped:
        small.run("catch_a_memory_error_and_answer")
    assert stopped.value.what == "memory" and gone(worker)
    assert small.run("check", ORDINARY)["ok"] is True


def test_time_spent_waiting_for_the_worker_counts_against_the_budget(tasks):
    """Codex on #786: three requests arriving together each got a fresh budget when their turn
    came, so the third waited for the first two. The budget starts when the work is asked for:
    whoever is still waiting when it runs out is told the engine was busy, at once."""
    import threading

    budget = Budget(seconds=1, memory=64 * MB)
    budget.run("check", ORDINARY)
    outcomes, lock = [], threading.Lock()

    def ask() -> None:
        start = time.monotonic()
        try:
            result = budget.run("spin")
        except OverBudget as stopped:
            result = stopped.what
        with lock:
            outcomes.append((result, time.monotonic() - start))

    threads = [threading.Thread(target=ask) for _ in range(3)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()
    budget.close()
    assert sorted(what for what, _ in outcomes) == ["busy", "busy", "time"]
    assert all(1 <= took < 1.5 for _, took in outcomes), outcomes


def test_work_that_waited_gets_only_the_time_that_is_left(tasks):
    import threading

    budget = Budget(seconds=1, memory=64 * MB)
    budget.run("check", ORDINARY)
    first = threading.Thread(target=budget.run, args=("nap", 0.6))
    first.start()
    time.sleep(0.1)
    start = time.monotonic()
    with pytest.raises(OverBudget) as stopped:            # 0.5 s of waiting, then 0.5 s of work
        budget.run("nap", 0.8)
    first.join()
    budget.close()
    assert stopped.value.what == "time" and time.monotonic() - start < 1.3


def test_a_bug_in_the_work_is_reported_not_hidden_and_the_worker_lives_on(small, tasks):
    small.run("check", ORDINARY)
    worker = small.worker_pid
    with pytest.raises(WorkerCrashed, match="AttributeError: a bug in the engine"):
        small.run("break_")
    assert small.worker_pid == worker and small.stopped == 0


def test_work_is_asked_for_by_name_and_nothing_else_will_run(small):
    with pytest.raises(KeyError):
        small.run("os:system", "true")


def test_closing_the_budget_leaves_no_worker_behind(tasks):
    budget = Budget(seconds=1, memory=64 * MB)
    budget.run("check", ORDINARY)
    worker = budget.worker_pid
    budget.close()
    assert gone(worker) and budget.worker_pid is None


def test_the_cost_of_the_budget_on_an_ordinary_check_is_a_few_milliseconds(small):
    """Measured, not assumed: about 0.1 to 0.7 ms a check on the build machine. Pinned loosely."""
    small.run("check", ORDINARY)
    run_check(ORDINARY)
    rounds = 100
    start = time.perf_counter()
    for _ in range(rounds):
        run_check(ORDINARY)
    here = time.perf_counter() - start
    start = time.perf_counter()
    for _ in range(rounds):
        small.run("check", ORDINARY)
    there = time.perf_counter() - start
    assert (there - here) / rounds < 0.01


# --- content verification: python -m app.content_check ---------------------------------------

def test_a_batch_marks_the_check_that_went_over_and_still_checks_the_rest(small):
    results = run_checks_within(small, [ORDINARY, NEVER_FINISHES, {**ORDINARY, "id": "after"}])
    assert results[0] == {"id": "q", "ok": True} and results[2] == {"id": "after", "ok": True}
    assert results[1] == {"id": "slow", "ok": False, "outcome": "over_budget",
                          "error": "too large to check: stopped after going over its time "
                                   "budget of 1 seconds"}


def test_the_content_check_command_runs_every_check_within_a_budget(small):
    stdout = io.StringIO()
    code = main(io.StringIO(json.dumps({"checks": [NEVER_FINISHES, ORDINARY]})), stdout, small)
    assert code == 0
    slow, ordinary = json.loads(stdout.getvalue())["results"]
    assert slow["ok"] is False and slow["outcome"] == "over_budget"
    assert ordinary == {"id": "q", "ok": True}
    assert small.worker_pid is None                       # the command leaves no worker behind


def test_the_content_check_command_has_a_budget_when_none_is_given(monkeypatch):
    monkeypatch.setenv("MATHS_BUDGET_SECONDS", "1")
    stdout = io.StringIO()
    start = time.monotonic()
    assert main(io.StringIO(json.dumps({"checks": [NEVER_FINISHES]})), stdout) == 0
    assert json.loads(stdout.getvalue())["results"][0]["outcome"] == "over_budget"
    assert time.monotonic() - start < 3


# --- the live service's work, as data (app/tasks.py) ------------------------------------------

def test_the_services_work_gives_plain_data_for_an_answer_a_refusal_and_an_unreadable_line():
    from app import tasks
    assert tasks.equivalent("2(x + 3)", "2x + 6") == {"equivalent": True}
    assert "refused" in tasks.equivalent("__import__('os')", "1")
    assert tasks.solutions("x^2 = 4", ["2", "-2"], "x") == {"correct": True}
    assert "refused" in tasks.solutions("__import__('os')", ["2"], "x")
    assert tasks.working(["2x = 4", "x = 2"], {"solutions": ["2"]}) == {
        "first_wrong_line": None, "final_answer_correct": True, "final_answer_form_ok": None}
    assert tasks.working(["2x = 4", "x = 2 @"], None)["unreadable_line"] == 1
    assert "refused" in tasks.working(["2x = 4", "x = 2"], {"solutions": ["__import__('os')"]})


# --- starting up (Codex on #786, second pass) --------------------------------------------------

def test_a_worker_that_is_slow_to_start_does_not_outlast_the_budget(monkeypatch):
    """The wait for a new worker to say it is ready had no limit, and work sent after the time
    was up was still accepted if it answered quickly. The time is the caller's, whatever it is
    spent on: when it runs out before the worker is ready, the caller is told the engine was
    busy, and the half-started worker is stopped."""
    import sys

    sys.modules.pop("tests.slow_to_load", None)            # so the worker has to load it
    monkeypatch.setitem(budget_module.TASKS, "slow_to_load", "tests.slow_to_load:nothing")
    budget = Budget(seconds=0.2, memory=64 * MB)
    start = time.monotonic()
    with pytest.raises(OverBudget) as stopped:
        budget.run("check", ORDINARY)
    assert stopped.value.what == "busy" and time.monotonic() - start < 0.4
    assert budget.worker_pid is None
    budget.close()


def test_the_service_makes_one_budget_however_many_requests_arrive_first(monkeypatch):
    """Forty requests reaching a service that has just started must share one budget, and so
    one worker and one memory allowance: forty budgets would be forty workers."""
    import threading

    from app import main

    made = []

    def slow_to_make(*arguments, **named):
        time.sleep(0.05)                                   # long enough for every thread to arrive
        made.append(object())
        return made[-1]

    monkeypatch.setattr(main, "budget_from_environment", slow_to_make)
    monkeypatch.setattr(main, "_budget", None)
    seen = []
    threads = [threading.Thread(target=lambda: seen.append(main.budget())) for _ in range(40)]
    for thread in threads:
        thread.start()
    for thread in threads:
        thread.join()
    assert len(made) == 1 and all(budget is made[0] for budget in seen)


def test_a_result_that_arrives_after_the_time_is_up_is_not_accepted():
    """Every way out of the budget looks at the clock. Here the clock is the test's own: the
    work is quick, but by the time its answer is in hand the time has gone."""
    asked = []

    def clock() -> float:
        asked.append(None)
        return 0.0 if len(asked) <= 2 else 100.0           # the deadline, the check before sending

    budget = Budget(seconds=1, memory=64 * MB)
    for _ in range(20):                                    # warm, so the work takes a millisecond
        budget.run("check", ORDINARY)
    budget._clock = clock
    with pytest.raises(OverBudget) as stopped:
        budget.run("check", ORDINARY)
    assert stopped.value.what == "time" and len(asked) == 3
    budget.close()


# --- slow but legal algebra (found by S7): what the budget is for ------------------------------

# One power, its exponent within the reader's limit, eight letters: nothing about it is too
# large to read, and multiplying it out to compare does not finish.
SLOW_ALGEBRA = "(x+a+b+c+d+f+g+h)^50"


def test_slow_but_legal_algebra_in_a_content_check_is_over_budget(small):
    start = time.monotonic()
    [result] = run_checks_within(small, [{"id": "s7", "kind": "value", "expression": SLOW_ALGEBRA,
                                          "answer": "x"}])
    assert result["ok"] is False and result["outcome"] == "over_budget"
    assert time.monotonic() - start < 1.5


def test_memory_taken_and_given_back_between_two_looks_still_counts(tasks, monkeypatch):
    """Codex on #786: the worker's memory is looked at every 20 ms and once more with the answer,
    so work that took too much and gave it back in between was accepted. The worker's own
    high-water mark is read with the answer. Here the looks are switched off (one every 30 s),
    so only the high-water mark can see it."""
    monkeypatch.setattr(budget_module, "LOOK_EVERY", 30)
    budget = Budget(seconds=5, memory=64 * MB)
    budget.run("check", ORDINARY)
    worker = budget.worker_pid
    with pytest.raises(OverBudget) as stopped:
        budget.run("spike", 200)
    assert stopped.value.what == "memory" and gone(worker)
    assert budget.run("spike", 8).startswith("an answer")  # within the allowance: accepted
    budget.close()


def test_a_worker_that_has_used_half_its_allowance_is_replaced_before_it_can_fail_the_next(tasks):
    """The high-water mark never comes down, so a worker that has honestly used most of its
    allowance would fail whatever came next. Its answer is kept and it is quietly replaced."""
    budget = Budget(seconds=5, memory=64 * MB)
    budget.run("check", ORDINARY)
    worker = budget.worker_pid
    assert budget.run("spike", 40).startswith("an answer")
    assert gone(worker) and budget.stopped == 0            # replaced, and not counted as a stop
    assert budget.run("spike", 40).startswith("an answer")
    budget.close()


# --- coordinate geometry: the two classes no rule on what is written can bound ------------------

# Found in review of the coordinate checks. Each is short and legal, and the algebra did not
# finish in 20 seconds: (1) a circle through three points whose coordinates are nested roots and
# powers of pi and e, where proving the answer is or is not that circle never ends; (2) two
# curves of degree six and three with irrational coefficients, whose meeting points SymPy does
# not find. Only the budget bounds them. They are reached through content checking alone: the
# live service has no route to a coordinate check.
SLOW_CIRCLE = {
    "id": "circle", "kind": "circle", "answer": "x^2 + y^2 = 1",
    "points": [["sqrt(2+sqrt(3+sqrt(5+sqrt(7))))", "pi^e"],
               ["sqrt(11+sqrt(13+sqrt(17)))", "e^pi"],
               ["ln(2)^ln(3)", "sqrt(19+sqrt(23+sqrt(29)))"]],
}
SLOW_INTERSECTION = {
    "id": "meet", "kind": "intersection", "find": "x", "solutions": ["1"],
    "equations": ["x^3y^3 + x - sqrt(2) = 0", "x^3 - y^3 + pi*x*y = 1"],
}


@pytest.mark.parametrize("check", [SLOW_CIRCLE, SLOW_INTERSECTION], ids=["circle", "intersection"])
def test_a_coordinate_check_that_does_not_finish_is_over_budget_and_its_work_is_stopped(
        small, check):
    assert small.run("check", ORDINARY) == {"id": "q", "ok": True}
    worker = small.worker_pid
    start = time.monotonic()
    [result] = run_checks_within(small, [check])
    assert time.monotonic() - start < 1.5
    assert result == {"id": check["id"], "ok": False, "outcome": "over_budget",
                      "error": "too large to check: stopped after going over its time budget "
                               "of 1 seconds"}
    assert gone(worker)                                   # stopped, not left running
    assert small.run("check", ORDINARY) == {"id": "q", "ok": True}


def test_a_batch_with_both_slow_coordinate_checks_still_checks_the_rest(small):
    results = run_checks_within(small, [SLOW_CIRCLE, ORDINARY, SLOW_INTERSECTION,
                                        {**ORDINARY, "id": "after"}])
    assert [result.get("outcome") for result in results] == ["over_budget", None, "over_budget",
                                                             None]
    assert results[1] == {"id": "q", "ok": True} and results[3] == {"id": "after", "ok": True}
