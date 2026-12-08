### Changed

- S6 (maths engine, `derivative_roots`, `inverse`): "these are all the roots" is certified only where it is proved (a polynomial, a polynomial in one wave, and what identities reduce to those, now listed from the wave's own period with no solver). Anything else returns the new outcome `completeness_not_proved`, never a pass: each value given is still verified and a numeric scan may still disprove the set, but the item needs a person's approval for completeness. An `inverse` whose turning points are not proved complete is an error. No item on dev is affected.
