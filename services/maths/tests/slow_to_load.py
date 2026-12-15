"""Work that takes half a second to load, for the budget's tests: a worker loads everything it
may be asked for before it says it is ready."""

import time

time.sleep(0.5)


def nothing() -> None:
    return None
