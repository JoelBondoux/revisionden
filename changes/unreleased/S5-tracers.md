### Added

- S5: algorithm tracers (`services/maths/app/cs/tracers.py`: bubble, insertion, merge and quick sort, linear and binary search, stacks, queues, binary search trees, Dijkstra, A*, which refuses an inconsistent heuristic (Codex review)) and a Little Man Computer assembler and simulator (`app/cs/lmc.py`). Tests: `services/maths/tests/test_cs_tracers.py`, `test_cs_lmc.py`.

### Fixed

- S5 (Codex review): Dijkstra and A* from a start node with no edges report that nothing else can be reached instead of raising an error.
- S5 (Codex review): the Little Man Computer simulator reports an error, instead of crashing, when a program runs past mailbox 99 without halting.
