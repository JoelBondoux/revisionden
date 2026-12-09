### Fixed

- S6 (maths engine, shared reader): an expression with a part that is not a number is itself not a number, wherever the part sits. `(1/0)^-1`, `x/(1/0)` and `1/log(0)` used to read as 0 (SymPy turns 1/(1/0) into 0 while reading), so a typed answer that divides by zero could be marked right. The same holds for a function at a point where it has no value: `1/cot(0)`, `1/cosec(0)`, `1/sec(pi/2)` and `1/log(0)` no longer read as 0. The reader now looks at every written part; such an answer equals nothing and is marked wrong. A huge power such as `9^(9^9)` is still refused before it is worked out.

### What's new

- An answer that divides by zero somewhere inside it (for example `(1/0)^-1`) is no longer marked right.
