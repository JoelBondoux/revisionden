### Changed

- F27c: the maths engine's "checked quickly" test no longer asserts a 5 second wall-clock limit, which flaked on a busy CI runner. It now counts the letter-to-letter readings tried (repeats dropped, at most `MAX_READINGS`), and a new test shows a line over the limit is refused without trying any.
