"""A hard budget of time and memory for every piece of engine work.

No rule on what is written can bound SymPy: a short number (nested roots, pi^e) can take
minutes to simplify, and two short curves can take minutes to intersect. So the bound is a
budget, and it is enforced by stopping the work, not by ceasing to wait for it:

- The work runs in a separate worker process. The caller never runs SymPy itself.
- Over the time budget, the worker is killed (SIGKILL) and a fresh one started. A thread or an
  async timeout could only stop waiting: the SymPy call would keep a CPU busy until it ended.
- Memory: the worker's resident memory is watched while it works and it is killed above its
  allowance; an address-space limit (RLIMIT_AS, set in the worker) is the backstop for growth
  between two looks. A result is also thrown away if the most memory the worker ever held (its
  high-water mark, sent with every answer) is over the allowance, or if it met a MemoryError:
  SymPy may swallow one and carry on with a wrong answer.
- Either way the caller gets ``OverBudget``: a distinct outcome, never "right" and never "wrong".

One worker serves one piece of work at a time and keeps SymPy's caches warm between them, so
ordinary work pays only for a message each way. Work is named (``TASKS``), never sent as code.
"""

from __future__ import annotations

import importlib
import multiprocessing
import os
import resource
import sys
import threading
import time
from multiprocessing.connection import Connection

# What may run in a worker: a name and where its function lives. Each takes and returns plain
# data (dicts, lists, strings, numbers), so nothing but data crosses between the processes.
TASKS = {
    "check": "app.content_check:run_check",
    "equivalent": "app.tasks:equivalent",
    "solutions": "app.tasks:solutions",
    "working": "app.tasks:working",
}

PAGE = resource.getpagesize()
LOOK_EVERY = 0.02            # seconds between looks at the worker's memory while it works
BACKSTOP = 4                 # the address-space limit, in allowances above where the worker began


class OverBudget(Exception):
    """The work was stopped: it went over its time or its memory. Not right, not wrong."""

    def __init__(self, what: str, limit: str):
        super().__init__(f"too large to check: stopped after going over {limit}")
        self.what = what     # "time", "memory", or "busy" (the time ran out while waiting)


class WorkerCrashed(RuntimeError):
    """The work raised something the engine does not expect (a bug): reported, never hidden."""


def _resident(pid: int | str = "self") -> int | None:
    """Resident memory of a process in bytes, or None where it cannot be read (not Linux)."""
    try:
        with open(f"/proc/{pid}/statm") as statm:
            return int(statm.read().split()[1]) * PAGE
    except (OSError, ValueError, IndexError):
        return None


def _high_water() -> int | None:  # pragma: no cover (runs in the worker)
    """The most resident memory this process has held, in bytes, or None where it cannot be read."""
    try:
        with open("/proc/self/status") as status:
            for line in status:
                if line.startswith("VmHWM:"):
                    return int(line.split()[1]) * 1024
    except (OSError, ValueError, IndexError):
        pass
    return None


def _function(name: str):
    module, _, attribute = TASKS[name].partition(":")
    return getattr(importlib.import_module(module), attribute)


def _serve(connection: Connection, memory: int) -> None:  # pragma: no cover (runs in the worker)
    """The worker: do one named piece of work at a time, for as long as it is asked."""
    for name in TASKS:
        _function(name)                                   # loaded before the limit is measured
    begun = _resident()
    try:
        with open("/proc/self/statm") as statm:
            address_space = int(statm.read().split()[0]) * PAGE
        limit = address_space + BACKSTOP * memory
        resource.setrlimit(resource.RLIMIT_AS, (limit, limit))
    except (OSError, ValueError):
        pass                                              # no /proc: the watcher is the limit
    out_of_memory = _watch_for_memory_errors()
    try:
        with open("/proc/self/clear_refs", "w") as clear:  # the high-water mark starts from here,
            clear.write("5")                               # not from what the parent once held
    except OSError:
        pass
    begun = max(begun or 0, _high_water() or 0) or None
    connection.send(("ready", begun))
    while True:
        try:
            name, arguments = connection.recv()
        except EOFError:
            return
        try:
            reply = ("ok", _function(name)(*arguments))
        except MemoryError:
            reply = ("memory", None)
        except Exception as err:                          # noqa: BLE001 (reported to the caller)
            reply = ("crash", f"{type(err).__name__}: {err}")
        if out_of_memory:                                 # raised anywhere, caught or not
            reply = ("memory", None)
        # With the answer goes the most memory the worker has held: the caller looks only now
        # and then, and work can take too much and give it back between two looks.
        connection.send((*reply, _high_water()))
        if reply[0] == "memory":
            os._exit(1)


def _watch_for_memory_errors() -> list:  # pragma: no cover (runs in the worker)
    """A list that becomes non-empty the moment a MemoryError is raised anywhere in this process,
    whether or not the code that met it catches it. SymPy, or the engine, may catch one and carry
    on to an answer; that answer was worked out after running out of memory and is never used.

    Python tells a listener about every exception as it is raised (sys.monitoring, Python 3.12
    and later; the service and CI run 3.13). Before 3.12 there is no such listener, and only an
    error that escapes the work is seen."""
    seen: list = []
    monitoring = getattr(sys, "monitoring", None)
    if monitoring is None:
        return seen

    def raised(_code, _offset, error):
        if isinstance(error, MemoryError):
            seen.append(True)

    for tool in range(3, 5):                              # the ids Python leaves free for anyone
        try:
            monitoring.use_tool_id(tool, "maths-engine-budget")
        except ValueError:
            continue
        monitoring.register_callback(tool, monitoring.events.RAISE, raised)
        monitoring.set_events(tool, monitoring.events.RAISE)
        break
    return seen


class Budget:
    """Runs named work in a worker process, within ``seconds`` and ``memory`` bytes each.

    ``memory`` is an allowance above what the worker holds when it starts (SymPy loaded), so the
    number means the same on any machine. ``start`` is how the worker process is made: "fork"
    from a plain script, "forkserver" from a server with threads (forking those is not safe).
    """

    def __init__(self, seconds: float, memory: int, start: str = "fork",
                 clock=time.monotonic):
        self.seconds, self.memory = seconds, memory
        self._context = multiprocessing.get_context(start)
        if start == "forkserver":
            self._context.set_forkserver_preload(["app.budget_preload"])
        self._clock = clock
        self._lock = threading.Lock()
        self._process = None
        self._connection: Connection | None = None
        self._begun: int | None = None
        self.stopped = 0                                  # how many workers have been killed

    @property
    def worker_pid(self) -> int | None:
        return self._process.pid if self._process is not None else None

    def _start(self, deadline: float) -> bool:
        """Start a worker and wait, no later than the deadline, for it to say it is ready."""
        ours, theirs = self._context.Pipe()
        self._process = self._context.Process(target=_serve, args=(theirs, self.memory),
                                              daemon=True)
        self._process.start()
        theirs.close()
        self._connection = ours
        while not ours.poll(LOOK_EVERY):
            if self._clock() >= deadline or not self._process.is_alive():
                return False
        try:
            _, self._begun = ours.recv()
        except EOFError:
            return False
        return True

    def _stop(self) -> None:
        """Kill the worker and wait until it is gone."""
        if self._process is None:
            return
        self._process.kill()
        self._process.join()
        self._connection.close()
        self._process = self._connection = None
        self.stopped += 1

    def warm(self) -> None:
        """Start the worker now, without a deadline: for a service to call as it starts, so the
        first request does not spend its own time on loading the engine."""
        with self._lock:
            if self._process is None or not self._process.is_alive():
                self._stop()
                self.stopped -= 1 if self.stopped else 0
                self._start(float("inf"))

    def close(self) -> None:
        with self._lock:
            self._stop()

    def _over_memory(self) -> bool:
        now = _resident(self._process.pid)
        return now is not None and self._begun is not None and now - self._begun > self.memory

    def run(self, name: str, *arguments):
        """The result of the named work, or OverBudget. One piece of work at a time.

        Nothing here waits without a limit, and nothing is returned without a look at the clock:
        - the wait for the worker to be free: the lock is taken with the whole budget as its limit;
        - the wait for a new worker to be ready: ``_start`` looks at the deadline every 20 ms;
        - sending the work: only after a look at the deadline (a few hundred bytes into a pipe
          the worker is reading);
        - the wait for the result: a look at the deadline and the worker's memory every 20 ms;
        - the result itself: accepted only if the deadline has not passed;
        - stopping a worker: SIGKILL, which cannot be caught, then a wait for the process to go.
        The one step with no limit of its own is asking the operating system to make the worker
        process; a service does that as it starts (``warm``), not in a request."""
        if name not in TASKS:
            raise KeyError(f"{name!r} is not work the engine does")
        megabytes = f"its memory allowance of {self.memory // 2**20} MB"
        # The budget starts now, not when the worker is free: waiting for it counts. Whoever is
        # still waiting when the time is up is told so at once, and never starts.
        deadline = self._clock() + self.seconds
        busy = OverBudget("busy", f"its time budget of {self.seconds:g} seconds while "
                                  "waiting: the engine was busy")
        if not self._lock.acquire(timeout=self.seconds):
            raise busy
        try:
            if self._process is None or not self._process.is_alive():
                self._stop()
                self.stopped -= 1 if self.stopped else 0  # a worker that died idle is not a stop
                if not self._start(deadline):             # not ready in time: stop it, half-started
                    self._stop()
                    self.stopped -= 1
                    raise busy
            if self._clock() >= deadline:                 # the time went on waiting: never start
                raise busy
            self._connection.send((name, arguments))
            while not self._connection.poll(LOOK_EVERY):
                if self._clock() >= deadline:
                    self._stop()
                    raise OverBudget("time", f"its time budget of {self.seconds:g} seconds")
                if self._over_memory() or not self._process.is_alive():
                    self._stop()
                    raise OverBudget("memory", megabytes)
            try:
                kind, value, high_water = self._connection.recv()
            except EOFError:                              # died mid-reply: the backstop limit
                self._stop()
                raise OverBudget("memory", megabytes) from None
            peaked = (high_water is not None and self._begun is not None
                      and high_water - self._begun > self.memory)
            if kind == "memory" or peaked or self._over_memory():
                self._stop()
                raise OverBudget("memory", megabytes)
            if self._clock() >= deadline:                 # in hand, but after the time was up
                raise OverBudget("time", f"its time budget of {self.seconds:g} seconds")
            if high_water is not None and self._begun is not None and (
                    high_water - self._begun > self.memory // 2):
                # The mark never comes down: a worker that has honestly used half its allowance
                # is replaced now, so that it cannot fail whatever is asked of it next.
                self._stop()
                self.stopped -= 1
            if kind == "crash":
                raise WorkerCrashed(value)
            return value
        finally:
            self._lock.release()


def budget_from_environment(seconds: float, megabytes: int, start: str) -> Budget:
    """The budget for one use of the engine. The defaults are the product's numbers; the two
    environment variables exist so a deployment or a slow machine can change them without code."""
    seconds = float(os.environ.get("MATHS_BUDGET_SECONDS", seconds))
    megabytes = int(os.environ.get("MATHS_BUDGET_MEMORY_MB", megabytes))
    return Budget(seconds, megabytes * 2**20, start=start)
