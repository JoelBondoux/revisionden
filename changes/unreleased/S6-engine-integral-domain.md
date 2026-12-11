### Fixed

- S6 (maths engine, `integral`): one message for one situation. An answer that is right where it exists but has no value on part of the function's domain (`arcosh(x/4) + c` for `1/sqrt(x^2 - 16)`, with no `domain`) was called "not an integral", while `ln(x) + c` for `1/x` was asked to "state the domain". Both now ask for the domain. An answer that is wrong where it does exist is still plainly wrong.
