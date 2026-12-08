### Fixed

- A fresh two-run review pass now replaces an item's stored `relies_on_hashes` outright. A hash for
  a standard result the item no longer relies on, or one no longer verified, used to linger and
  keep the item invalid even after the new review (train #594 review).
