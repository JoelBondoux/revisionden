### What's new

- In the starting test, an answer you give just before the time runs out now always counts in your results.

### Fixed

- Starting test (W32, Codex on release #588): when the timer ran out while an answer was still being saved, the results were asked for without waiting for it, so that answer could be left out of the score, topic mastery and rewards. At time up the test now stops taking answers at once, waits for the save (whether it works or not), then asks for the results.
