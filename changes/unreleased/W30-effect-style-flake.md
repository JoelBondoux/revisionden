### Fixed

- Effect style picker (W30): opening it while an earlier check for earned styles was still running no longer drops its own check, so a style earned since always shows unlocked. The check runs once the earlier one finishes. This was also the cause of the flaky "checks again for newly earned styles each time it opens" test.
