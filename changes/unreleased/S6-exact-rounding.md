### Fixed

- S6: the maths engine's one rounding rule (`content_check._rounded`) now rounds exactly. A value within 10^-50 of a rounding boundary was rounded the wrong way, in every method that rounds (plain values, the A-Level methods, complex numbers, matrices, roots of polynomials, trigonometric equations), and an answer of more than 28 figures could not be compared. No item's answer changes.
