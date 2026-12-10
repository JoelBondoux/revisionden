"""Loaded once by the process that makes workers for a server (multiprocessing's forkserver), so
each new worker starts with the engine already imported and is ready in milliseconds."""

from app.budget import TASKS, _function

for _name in TASKS:
    _function(_name)
