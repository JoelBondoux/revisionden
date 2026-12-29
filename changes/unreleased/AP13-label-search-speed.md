### Fixed

- AP13 angle turner: finding a clear spot for the x label takes about a quarter of the time, with
  the label in exactly the same places. The old search was slow enough for its test to reach the
  20-second limit on a busy CI machine, which turned `dev` red.
