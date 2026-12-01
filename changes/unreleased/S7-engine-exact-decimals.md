### Fixed

- Maths engine: a decimal is now read as its exact fraction on every path, not only in lines of
  working, so content checks agree that `0.1 + 0.2` is `0.3` and `1.2*3` is `3.6`. No comparison
  is made in floating point. Live marking already read decimals exactly and is unchanged.

### Changed

- Maths engine: the trig, graph-transformation and gradient fact checks use the engine's one
  equality rule instead of their own.
