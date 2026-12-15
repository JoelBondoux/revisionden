"""The CPU scheduling simulator (app.cs.scheduling), OCR H446 1.2.1 (d)."""

import pytest

from app.cs import scheduling
from app.cs.scheduling import Process


def P(name, arrives, needs):
    return Process(name, arrives, needs)


def test_first_come_first_served_runs_in_arrival_order_and_waits_when_idle():
    run = scheduling.fcfs([P("A", 0, 3), P("B", 1, 2), P("C", 8, 1)])
    assert run.slices == [("A", 0, 3), ("B", 3, 5), ("C", 8, 9)]
    assert run.finish == {"A": 3, "B": 5, "C": 9}


def test_shortest_job_first_picks_the_shortest_arrived_job_and_never_interrupts():
    run = scheduling.sjf([P("A", 0, 6), P("B", 1, 4), P("C", 2, 1), P("D", 3, 2)])
    assert run.slices == [("A", 0, 6), ("C", 6, 7), ("D", 7, 9), ("B", 9, 13)]


def test_shortest_job_first_breaks_a_tie_by_earlier_arrival():
    run = scheduling.sjf([P("A", 0, 2), P("B", 1, 3), P("C", 0, 3)])
    # at time 2 both B and C need 3: C arrived first
    assert [s[0] for s in run.slices] == ["A", "C", "B"]


def test_shortest_remaining_time_interrupts_for_a_shorter_arrival():
    run = scheduling.srt([P("A", 0, 7), P("B", 2, 3), P("C", 4, 1)])
    assert run.slices == [("A", 0, 2), ("B", 2, 5), ("C", 5, 6), ("A", 6, 11)]
    assert run.finish == {"A": 11, "B": 5, "C": 6}


def test_shortest_remaining_time_keeps_the_running_job_on_a_tie_by_earlier_arrival():
    # at time 2, A has 2 left and B needs 2: A arrived first, so A carries on
    run = scheduling.srt([P("A", 0, 4), P("B", 2, 2)])
    assert run.slices == [("A", 0, 4), ("B", 4, 6)]


def test_round_robin_takes_turns_of_one_quantum_and_a_finished_job_leaves_at_once():
    run = scheduling.round_robin([P("A", 0, 5), P("B", 0, 2), P("C", 0, 4)], quantum=2)
    assert run.slices == [("A", 0, 2), ("B", 2, 4), ("C", 4, 6), ("A", 6, 8), ("C", 8, 10),
                          ("A", 10, 11)]
    assert run.finish == {"A": 11, "B": 4, "C": 10}


def test_round_robin_needs_every_job_to_arrive_at_time_zero():
    with pytest.raises(ValueError, match="arrive at time 0"):
        scheduling.round_robin([P("A", 0, 3), P("B", 1, 2)], quantum=2)


def test_waiting_time_is_finish_minus_arrival_minus_need():
    run = scheduling.fcfs([P("A", 0, 3), P("B", 1, 2)])
    assert run.waiting == {"A": 0, "B": 2}


@pytest.mark.parametrize("bad", [
    [P("A", 0, 0)],
    [P("A", -1, 2)],
    [P("A", 0, 2), P("A", 1, 2)],
    [],
])
def test_bad_process_lists_are_refused(bad):
    with pytest.raises(ValueError):
        scheduling.fcfs(bad)
