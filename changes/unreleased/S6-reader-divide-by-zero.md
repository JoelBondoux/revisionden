### Fixed

- S6 (maths engine, shared reader): an expression with a part that is not a number is itself not a number, wherever the part sits. `(1/0)^-1`, `x/(1/0)` and `1/log(0)` used to read as 0 (SymPy turns 1/(1/0) into 0 while reading), so a typed answer that divides by zero could be marked right. The same holds for a function at a point where it has no value: `1/cot(0)`, `1/cosec(0)`, `1/sec(pi/2)` and `1/log(0)` no longer read as 0. The reader now looks at every written part; such an answer equals nothing and is marked wrong. A huge power such as `9^(9^9)` is still refused before it is worked out.
- S6 (maths engine, shared reader): the exponents of a power of a power now count together towards the reader's limit of 50. `((((3^50)^50)^50)^50)^50` kept every written exponent within the limit and did not finish being read (over 30 seconds, in every check and in live marking), and `((((x+1)^50)^50)^50)^50` ran most A-Level checks out of memory. `(x^2)^3` and `sqrt(x)^4` are read as before; `(x^10)^10` is refused as `x^100` already was. The check looks at each written part once, so many layers of brackets (`(((x)^1)^1)^1…`) do not slow it down, and an exponent counts as the number it works out to, so writing 50 as `x-x+50` does not get a tower past it.

- S6 (maths engine, shared reader): no number of more than 4300 digits is built while an expression is read. `exp(50*ln(...))` nested six deep is under 80 characters and is a tower of 50th powers that never passed the power check; it did not finish. Powers, products, sums and e^(...) are now sized from their parts before they are built (e^(...) both ways: a huge negative exponent is a huge denominator, and beside a letter the number is still worked out), and the reader walks a tree in which nothing has been worked out (SymPy's own unevaluated read still works out `abs(...)` and the A-Level function names as it reads).

### What's new

- An answer that divides by zero somewhere inside it (for example `(1/0)^-1`) is no longer marked right.
- An answer typed as a tower of powers, such as `((3^50)^50)^50`, is refused at once instead of making the app wait.
