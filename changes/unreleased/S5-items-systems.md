### Added

- S5: A-Level Computer Science strand 5, process scheduling and SQL (OCR H446 1.2.1 (d) and 1.3.2 (d), draft): 42 template items from `services/maths/app/templates/alevel_cs_systems.py` (first come first served waiting time, shortest job first order, round robin finish time, an SQL SELECT with AND, a DELETE and an INNER JOIN lookup). Answers come from a new CS engine module, `app/cs/systems.py` (SQL run in SQLite), and each template's own Python recomputes them. They cite OCR by location only, with a quoted line from the DfE subject content. All list their rules as facts and need individual approval. The engine's work is bounded (job count and size, table size, one statement of the expected kind, a step limit on SQLite) and anything that is not a whole number or text is refused. Tests: `services/maths/tests/test_cs_systems.py`, `services/maths/tests/test_templates_cs_systems.py`.

### What's new

- A-Level Computer Science has new draft questions on how an operating system schedules jobs and on reading SQL queries.
