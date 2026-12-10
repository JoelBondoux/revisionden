"""The live service does all of its work within the budget (app/budget.py, app/main.py)."""

import time

import pytest
from fastapi.testclient import TestClient

from app import main
from app.budget import budget_from_environment
from tests.test_budget import gone

client = TestClient(main.app)
# What a learner could type: a quartic with nested roots, pi and e. SymPy runs on it for minutes.
QUARTIC = ("x^4 - sqrt(2+sqrt(3+sqrt(5+sqrt(7+sqrt(11+sqrt(13))))))x^3 + pi*x^2"
           " - sqrt(17+sqrt(19+sqrt(23+sqrt(29))))x + e")


@pytest.fixture
def one_second(monkeypatch):
    """The service as deployed (a worker made by the forkserver), with a budget of one second."""
    monkeypatch.setenv("MATHS_BUDGET_SECONDS", "1")
    budget = budget_from_environment(main.REQUEST_SECONDS, main.REQUEST_MEGABYTES, "forkserver")
    monkeypatch.setattr(main, "_budget", budget)
    yield budget
    budget.close()


def test_the_service_gives_each_request_five_seconds_and_256_megabytes(monkeypatch):
    monkeypatch.delenv("MATHS_BUDGET_SECONDS", raising=False)
    monkeypatch.delenv("MATHS_BUDGET_MEMORY_MB", raising=False)
    monkeypatch.setattr(main, "_budget", None)
    try:
        assert (main.budget().seconds, main.budget().memory) == (5, 256 * 2**20)
        assert main.budget() is main.budget()
    finally:
        main.budget().close()


def test_a_request_sympy_does_not_finish_is_stopped_and_answered_too_large(one_second):
    assert client.post("/equivalent", json={"a": "x + x", "b": "2x"}).json() == {"equivalent": True}
    worker = one_second.worker_pid
    start = time.monotonic()
    res = client.post("/solutions", json={"expression": QUARTIC, "answers": ["1"]})
    assert time.monotonic() - start < 2
    assert res.status_code == 413                       # not 200 (a mark) and not 400 (a refusal)
    assert res.json() == {"too_large": True, "detail": "too large to check: stopped after going "
                                                       "over its time budget of 1 seconds"}
    assert gone(worker)                                 # the work was stopped, not left running
    after = client.post("/check-working", json={"lines": ["2x = 4", "x = 2"],
                                                "expected": {"solutions": ["2"]}})
    assert after.json() == {"first_wrong_line": None, "final_answer_correct": True}


def test_refusals_and_unreadable_lines_are_answered_as_before(one_second):
    refused = client.post("/equivalent", json={"a": "__import__('os')", "b": "1"})
    assert refused.status_code == 400 and "detail" in refused.json()
    unreadable = client.post("/check-working", json={"lines": ["2x = 4", "x = 2 @"]})
    assert unreadable.status_code == 400 and unreadable.json()["unreadable_line"] == 1


def test_requests_that_arrive_together_share_the_time_and_none_waits_past_the_budget(one_second):
    """Three learners send a request SymPy does not finish at the same moment. One is worked on
    and stopped (413); the two behind it are told the engine was busy (503) as soon as their own
    second is up. None is marked, and none waits two or three seconds."""
    from concurrent.futures import ThreadPoolExecutor

    client.post("/equivalent", json={"a": "x", "b": "x"})          # the worker is up

    def ask(_):
        start = time.monotonic()
        res = client.post("/solutions", json={"expression": QUARTIC, "answers": ["1"]})
        return res.status_code, res.json(), time.monotonic() - start

    with ThreadPoolExecutor(3) as pool:
        replies = list(pool.map(ask, range(3)))
    assert sorted(status for status, _, _ in replies) == [413, 503, 503]
    assert all(took < 2 for _, _, took in replies), replies
    busy = next(body for status, body, _ in replies if status == 503)
    assert busy["busy"] is True and "busy" in busy["detail"] and "too_large" not in busy
    assert client.post("/equivalent", json={"a": "x + x", "b": "2x"}).json() == {"equivalent": True}


def test_the_service_starts_its_worker_when_it_starts_not_on_the_first_request(monkeypatch):
    """A worker takes a moment to load the engine. That moment belongs to starting the service,
    not to the first learner's five seconds."""
    monkeypatch.setattr(main, "_budget", None)
    with TestClient(main.app) as started:                   # runs the service's start and stop
        worker = main.budget().worker_pid
        assert worker is not None and not gone(worker)
        assert started.post("/equivalent", json={"a": "x + x", "b": "2x"}).json() == {
            "equivalent": True}
        assert main.budget().worker_pid == worker
    assert gone(worker)                                     # and stops it when it stops


def test_slow_but_legal_algebra_in_a_live_request_is_answered_too_large(one_second):
    """Found by S7: are_equivalent("(x+a+b+c+d+f+g+h)^50", "x") did not return in 15 seconds."""
    start = time.monotonic()
    res = client.post("/equivalent", json={"a": "(x+a+b+c+d+f+g+h)^50", "b": "x"})
    assert res.status_code == 413 and res.json()["too_large"] is True
    assert time.monotonic() - start < 2
