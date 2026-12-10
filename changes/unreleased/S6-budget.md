### What's new

- A maths answer that would take the checker too long is now stopped after a few seconds and left unmarked, instead of making the app wait.

### Added

- S6 (maths engine): a hard budget of time and memory for every check (`services/maths/app/budget.py`). All engine work runs in a worker process that is killed and replaced when it goes over: 5 seconds and 256 MB for a live request (HTTP 413 with `too_large: true`), 20 seconds and 256 MB for a content check (`outcome: "over_budget"`, the item fails and the rest of the batch still runs). An ordinary check pays under a millisecond. `MATHS_BUDGET_SECONDS` and `MATHS_BUDGET_MEMORY_MB` change the numbers. Waiting for the worker counts against the time (a request still waiting when its time is up gets HTTP 503 with `busy: true`), and an answer worked out after a memory error is never used, even when the work caught the error itself.
