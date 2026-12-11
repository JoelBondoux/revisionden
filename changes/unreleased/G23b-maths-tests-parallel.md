### Changed

- CI runs the maths engine tests in parallel (pytest-xdist, one worker per core): about 8-9 minutes
  instead of 12-17. The budget tests, which time real seconds, run alone afterwards and add to the
  same coverage report, so the 90% gate still holds (G23).
