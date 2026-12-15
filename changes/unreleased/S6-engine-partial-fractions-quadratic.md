### Added

- S6 (maths engine, `partial_fractions`): a quadratic factor that does not factorise. A term may be a linear numerator over a power of such a factor, so `3/(x - 1) + 2/(x^2 + 1)` and `1/x - x/(x^2 + 1)` are partial fractions. Before, any term over a quadratic was called "not written as partial fractions", so a correct answer was marked wrong. A quadratic that does factorise (`x^2 - 1`, and `x^2 - 2` with surds), a cubic or higher factor, a numerator as large as its factor, and two terms over one factor are still refused.
