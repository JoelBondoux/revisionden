"""CPU scheduling simulator for OCR H446 1.2.1 (d): first come first served, shortest job first,
shortest remaining time and round robin.

Time is in whole units, there is no time to switch between processes, and a process that
finishes early gives up the processor at once. Ties are broken by earlier arrival, then by the
order the processes are listed. Round robin here needs every process to arrive at time 0, so no
question depends on where a new arrival joins the queue (a convention the specification leaves
open).
"""

from collections import deque
from dataclasses import dataclass


@dataclass(frozen=True)
class Process:
    name: str
    arrives: int
    needs: int


@dataclass(frozen=True)
class Run:
    slices: list[tuple[str, int, int]]  # (process, start, end), in time order
    finish: dict[str, int]
    waiting: dict[str, int]


def _checked(processes: list[Process]) -> list[Process]:
    if not processes:
        raise ValueError("there are no processes")
    names = [p.name for p in processes]
    if len(set(names)) != len(names):
        raise ValueError("process names must differ")
    for p in processes:
        if p.arrives < 0 or p.needs < 1:
            raise ValueError(f"process {p.name}: arrival must be 0 or more and need 1 or more")
    return list(processes)


def _result(processes: list[Process], slices: list[tuple[str, int, int]]) -> Run:
    merged: list[tuple[str, int, int]] = []
    for name, start, end in slices:
        if merged and merged[-1][0] == name and merged[-1][2] == start:
            merged[-1] = (name, merged[-1][1], end)
        else:
            merged.append((name, start, end))
    finish = {name: end for name, _, end in merged}
    waiting = {p.name: finish[p.name] - p.arrives - p.needs for p in processes}
    return Run(merged, {p.name: finish[p.name] for p in processes}, waiting)


def _order(processes: list[Process]):
    position = {p.name: i for i, p in enumerate(processes)}
    return lambda p: (p.arrives, position[p.name])


def fcfs(processes: list[Process]) -> Run:
    processes = _checked(processes)
    time, slices = 0, []
    for p in sorted(processes, key=_order(processes)):
        time = max(time, p.arrives)
        slices.append((p.name, time, time + p.needs))
        time += p.needs
    return _result(processes, slices)


def sjf(processes: list[Process]) -> Run:
    """Shortest job first, without interruption."""
    processes = _checked(processes)
    order = _order(processes)
    waiting, time, slices = list(processes), 0, []
    while waiting:
        ready = [p for p in waiting if p.arrives <= time]
        if not ready:
            time = min(p.arrives for p in waiting)
            continue
        p = min(ready, key=lambda q: (q.needs, order(q)))
        slices.append((p.name, time, time + p.needs))
        time += p.needs
        waiting.remove(p)
    return _result(processes, slices)


def srt(processes: list[Process]) -> Run:
    """Shortest remaining time: at every time unit the arrived process with the least time left
    runs, so a shorter arrival interrupts the running one."""
    processes = _checked(processes)
    order = _order(processes)
    left = {p.name: p.needs for p in processes}
    time, slices = 0, []
    while any(left.values()):
        ready = [p for p in processes if p.arrives <= time and left[p.name]]
        if not ready:
            time += 1
            continue
        p = min(ready, key=lambda q: (left[q.name], order(q)))
        slices.append((p.name, time, time + 1))
        left[p.name] -= 1
        time += 1
    return _result(processes, slices)


def round_robin(processes: list[Process], quantum: int) -> Run:
    processes = _checked(processes)
    if quantum < 1:
        raise ValueError("the time quantum must be 1 or more")
    if any(p.arrives != 0 for p in processes):
        raise ValueError("round robin here needs every process to arrive at time 0")
    queue = deque((p.name, p.needs) for p in processes)
    time, slices = 0, []
    while queue:
        name, left = queue.popleft()
        turn = min(quantum, left)
        slices.append((name, time, time + turn))
        time += turn
        if left > turn:
            queue.append((name, left - turn))
    return _result(processes, slices)
