### Changed

- Content: an item switches the maths engine to complex mode with `verify.mode: "complex"` (it was
  `verify.domain`). `verify.domain` now means a set of values only, and a mode written there is
  refused with a message saying where it goes.
