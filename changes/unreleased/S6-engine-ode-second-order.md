### Added

- S6 (maths engine): `second_order_equation` checks a solution of a y'' + b y' + c y = f(x) with number coefficients. A particular solution must satisfy the equation and two conditions that fix exactly one solution; a general solution must hold exactly two arbitrary constants that can give every solution (A u + B v + p, or amplitude and phase such as R sin(2t + k)). Asked for by the Further Maths differential equations items, which until now could only have their arithmetic checked.
- S6 (maths engine): `coupled_equations` checks one of a coupled pair of first order equations (x' = a x + b y + f, y' = c x + d y + g), as a general solution or from starting values.
- S6 (content): both are verify methods for worked maths items, in the item schema and the content validator.
