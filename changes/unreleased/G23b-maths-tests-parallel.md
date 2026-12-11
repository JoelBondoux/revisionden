### Changed

- CI runs the maths engine tests in parallel (pytest-xdist, one worker per core): about 8-9 minutes
  instead of 12-17. Tests that time themselves run alone afterwards, listed by
  `scripts/maths-timed-tests.py`, and add to the same coverage report, so the 90% gate still
  holds (G23).
