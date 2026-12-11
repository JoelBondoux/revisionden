"""List the maths engine tests that time themselves, one pytest node id per line (G23).

CI runs the maths engine tests in parallel, then these alone: a test that asserts how long
something took, or waits with a time limit, can fail when other workers share the CPU (#871).

A test function is listed when its own source reads the clock, passes a timeout or sets a time
budget. A file is listed whole when anything else in it does (a helper, a fixture), since any of
its tests may rely on that. pytest's --deselect matches by prefix, so a test whose name starts with a listed
name is listed as well; otherwise the parallel run would drop it and this list would not run it.

Usage (from services/maths): python ../../scripts/maths-timed-tests.py tests
"""

import ast
import pathlib
import re
import sys

# Reading the clock, waiting with a limit, or giving the engine a time budget.
CLOCK = re.compile(r"\btime\.(monotonic|perf_counter|time|sleep)\(|\btimeout=|\bBudget\(|_BUDGET_SECONDS\b")


def timed(directory: str) -> list[str]:
    ids = []
    for path in sorted(pathlib.Path(directory).glob("test_*.py")):
        source = path.read_text()
        tests, helpers = {}, False
        for node in ast.parse(source).body:
            text = ast.get_source_segment(source, node) or ""
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)) and node.name.startswith("test_"):
                tests[node.name] = bool(CLOCK.search(text))
            elif CLOCK.search(text):
                helpers = True
        if helpers:
            ids.append(path.as_posix())
            continue
        listed = [name for name, uses in tests.items() if uses]
        names = sorted(n for n in tests if any(n.startswith(t) for t in listed))
        ids.extend(f"{path.as_posix()}::{name}" for name in names)
    return ids


if __name__ == "__main__":
    print("\n".join(timed(sys.argv[1])))
