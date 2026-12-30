# Verification protocol

> Live document. Requirement from the product owner: there can be no mistakes on the education
> side. Every question, answer, explanation, diagram, fact, concept and mark must be grounded in a
> source and verified, with at least one official citation wherever one exists. Citations are not
> shown in the app, but every item can produce an audit report on demand.

No process can promise zero errors. This one is built so that an error has to get past several
independent checks before a student sees it, every claim can be traced to its source, and any
error that slips through is caught, removed and traced to its cause quickly.

## 1. What must be verified

| Content                             | Must be verified                                                                                |
| ----------------------------------- | ----------------------------------------------------------------------------------------------- |
| Topic trees                         | Every leaf maps to a specification point                                                        |
| Questions                           | Wording, the correct answer, every wrong option (it really is wrong), explanation, worked steps |
| Flashcards                          | Front and back                                                                                  |
| Diagrams                            | Every label, value and relationship shown                                                       |
| Mark schemes and level descriptors  | Criteria, marks and wording                                                                     |
| Lesson text and interactive lessons | Every factual statement and every simulated behaviour                                           |
| AI marking                          | Each awarded mark tied to a criterion; overall accuracy measured (section 7)                    |
| Grade boundaries                    | The published figures for that board, tier and year                                             |

## 2. Citations

At least one citation per item, and one per factual claim within it where claims come from
different places. Stored with the content (`content/`), never shown to students.

**Allowed sources, in order of preference**

1. Exam board documents: specification, mark schemes, examiner reports, sample assessment
   materials, required practical handbooks, published grade boundaries.
2. Government and regulator documents: DfE subject content, Ofqual, and UK legislation on
   www.legislation.gov.uk for the definitions of units of measurement (source type
   `legislation`, for example the Weights and Measures Act 1985, Schedule 1: "Millilitre = 1/1000
   litre."; lead's ruling, 2026-11-27). A legislation location names its Part ("Schedule 1, Part
   III"), and the quote must sit under that Part's heading.
3. Other authoritative sources (for example national scientific bodies, standard reference
   data). Items relying only on these need human approval before release.

Commercial revision sites, forums and AI output are never sources.

A citation records whether its quote **states** the claim or only shows it is in **scope**; a
scope citation is enough only for a fact-table row on the curriculum route (section 3).

**Pearson documents: location only** (decision 0013). Pearson's terms reserve text and data mining
and AI training (`docs/research/pearson-terms-2026-11.md`), so a Pearson-owned document is cited
by location only: `source_type: "location"`, a `location` such as `1MA1 N7` or `9MA0 Pure 2.3`,
and no `quote`, `retrieved_at` or `sha256`. Our tools never fetch, store or machine-process
Pearson documents, and the quote checker skips location citations. The quoted official source is
the DfE subject content (GCSE: DFE-00233-2013; A-Level: the DfE AS and A level mathematics and
further mathematics subject content), published under the Open Government Licence v3.0, whose
statements share the board's numbering. Its attribution, used on the About page, is the OGL
default: "Contains public sector information licensed under the Open Government Licence v3.0."
An item with no DfE match keeps the location only and is reviewed individually
(`needs_human_approval: true`); its quote check then passes with the note "location only:
individual review", so it reaches the review queue, and it is never batch-sampled. A guard (`scripts/content/board-sources.test.mjs`) refuses any
quote from a Pearson, OCR or AQA source.

**AQA documents: location only too** (lead ruling 2026-12-08, S8,
`docs/research/aqa-terms-2026-12.md`). AQA's terms forbid download or storage beyond personal use
and any AI-related use, so AQA documents are cited exactly as Pearson and OCR documents are: by
location only, never quoted, and never fetched. The content validator rejects an AQA citation (by
publisher or by an `aqa.org.uk` address) that is not a location citation or carries a quote, and
`aqa.org.uk` is not among the quote checker's hosts. Quoted support comes from the DfE subject
content where it covers the point.

**Set texts** (decision 0010). A public-domain set text (`set_text`) counts as an official source
for **quotations only**: its words, who says them and where they occur. The item must also cite the
board's set-text list for scope, and commentary about the text needs its own citations. Each text
is read from one named plain-text edition, fixed, with its SHA-256 recorded; quotes are checked
against that edition only. (The `set_text` source type is not in the schema yet; it is added with
the first set-text import.)

**Standard definitions with no official source** (decision 0008). When no official source defines
a standard term (for example "tangent": the 1MA1 specification only names it), an item may rest on
the specification point that names the term, cited with its quote, plus a standard definition. It
must set `needs_human_approval: true` and is approved individually, never through a batch sample.
An official definition, where one exists, is always cited instead.

**Standard facts with no official source** (decision 0009). An item that rests on a standard maths
fact (not just a definition) that no cited source states lists it in `facts` and must pass the
**fact-check stage (step 4b)**. A fact passes with an official citation whose quote check passed and whose quote the judge confirms
states the fact (not just its topic),
or with both a maths engine proof (`engine`, for example `identity`) and a matching blind
statement. That statement comes from a third provider (neither the writer nor the blind
answerer), which answers the neutral `ask` without our wording; another provider judges the
match, with high confidence throughout. Items whose facts all pass go into normal batches. A fact
that fails or cannot be proved keeps `needs_human_approval` for individual review. An engine proof
only proves the check given, so reviewers check that it captures the fact.

**Shared standard results** (S4 declaration pass, lead ruling 2026-12-01). A rule many items rely
on is declared once in `content/standard-results/<subject>.json` (schema
`standard-results.schema.json`, one schema for every subject) as `{ id, statement, ask, route,
citations?, needs_human_approval?, verification }`, and items name it in `relies_on`. The `route`
records how it is backed, in order of preference: `quote` (a DfE or gov.uk quote that states it,
never a board's formula sheet or specification), `engine` (a maths engine proof), `fact-check`
(the decision-0009 fact-check, run once for the result instead of once per item) or `definition`
(a decision-0008 definition, which keeps individual approval: `needs_human_approval: true`). A result becomes verified in three steps (lead ruling 2026-12-01): the route's check passes; for a quote, a two-run model check (`quote-states-result`, `pnpm content:results --check <provider>`, a different provider from the writer) also passes, asking only "does the quoted text state this result, with nothing added?" (any added condition, formula or convention fails; both runs must pass, and runs that disagree mean not verified); then the owner signs off the generated one-page list (`pnpm content:results --list`, kept in `docs/STANDARD_RESULTS_SIGNOFF.md`) as one batch, recorded as `human-approval`. An engine proof replaces the two-run check; definitions keep individual approval. The validator (`pnpm content:validate`) refuses a result marked verified without every check its route needs (quote: `quote-check`, a two-run `quote-states-result` and `human-approval`; engine: `maths-engine` and `human-approval`; fact-check: `fact-check` and `human-approval`; definition: `human-approval`) or with any failed check, a result citation that breaks the citation rules (Pearson, OCR and AQA by location only, decision 0013, on every route), an item that relies
on an unknown result, and a verified item that relies on a result that is not verified. When an
item's review passes, the tool stores the SHA-256 of each relied-on statement in
`verification.relies_on_hashes` (`statementHash` in `scripts/content/validate.mjs`); a verified item
whose stored hash differs from the current statement is stale and refused until it is reviewed
again. Relying on a result is not proof that it covers a claim: the reviewer still judges that,
through the declared-facts pointer check, where a result that does not itself state the claim
does not back it. A verified result is immutable like other verified content: an edit needs a higher version. `loadStandardResults(contentRoot)` gives tools the results as a Map by id. `pnpm content:quote-check` checks result quotes like item quotes (the record names the result id) and writes the record back into the results file. The first file, `content/standard-results/gcse-maths.json`, holds four quote-route results (circle circumference and area from DfE G17, Pythagoras from G20, isosceles base angles from G6), all draft until the owner signs them off; the first two-run check passed circle area and isosceles base angles and failed circumference and Pythagoras (both runs: the statements say what r, d and c are, and that the triangle is right-angled, which the bare formulas quoted do not), so, on the lead's ruling, circumference was split into the quoted formula ("2πr, which is also πd", which then passed both runs) plus a definition result `gcse-maths-result-circle-radius-diameter` ("r is the radius, d the diameter", individual approval), and Pythagoras moved to the engine route: an `engine` field on the result (same form as an item fact's) is proved with `pnpm content:results --engine`, here by coordinates (right angle at the origin, legs on the axes: `(a - 0)**2 + (0 - b)**2 = a**2 + b**2`); the superseded failed `quote-states-result` records (both runs, with response ids) are kept in git history at commit e86bfe86, `content/standard-results/gcse-maths.json`. Fact-check is the last resort while the third-provider stage is capped; quotes keep the extracted PDF text's exact spacing (e.g. `2 π r`), since a near match is not a pass. The cosine rule waits for the fact-check route because the DfE G22 text extracts scrambled. Twelve shared basics were added after the two-run review pilot (lead ruling 2026-12-08), so that items stop failing on facts no quoted source states: the trigonometric ratios (quote route, DfE G20; two-run quote check passed); two index laws, multiplying a single term over a bracket and multiplying two binomials (engine identities, proved); and seven definitions for individual owner sign-off (gf(x) notation, column-vector directions, triangle side labels, bearings, a full turn of 360° and pie charts, regular polygons and their symmetry, the cube). 127 GCSE Higher items now name them in `relies_on` (generated template items cannot yet: the generator in `services/maths` does not emit `relies_on`). All twelve stay draft until the owner signs them off. Two more engine-route basics were added after the third pilot (lead's go-ahead 2026-12-09), for the facts named in g3-0105 and g3-0112 that the DfE G3 text does not state word for word: co-interior angles on parallel lines add up to 180° (cited to "understand and use alternate and corresponding angles on parallel lines"; the identity `a + (180 - a) = 180` is proved by the engine) and the exterior angles of a convex polygon add up to 360° (cited to the G3 polygon angle-sum line; `n*180 - (n - 2)*180 = 360` is proved). A third followed for g6-0107 (pilot 3b): an exterior angle of a triangle equals the sum of the two interior angles opposite it (cited to the same G3 line; `180 - (180 - a - b) = a + b` is proved). All three passed the quote check (page 9) and the engine. All three stay draft until the owner signs them off.
In the review (S5, format agreed with S4), `pnpm content:model-check --review` loads them and
shows the reviewer each result in the item's `relies_on` that exists and is verified, numbered
after the item's own declared facts as "N. <statement> (standard result <id>; route: <route>)".
A `declared_fact` pointer at that number resolves (noted as "backed by declared_fact N (standard
result <id>)"); an unverified, missing or unlisted result is not shown, so a claim leaning on it
stays unbacked. The hashes are written only on a two-run review pass, and only for the results the reviewer saw
(verified at review time), never on a fail or a `--single-run`. A pass replaces any hashes already stored, so a hash for a result the item no longer relies on, or that is no longer verified, is dropped. The prompt also says that substituting the item's own numbers into its own
expression is computation with an empty rule, not a rule.

**Fact proofs (maths engine, `services/maths/app/facts.py`).** Besides `identity`, a fact's
`engine` can be one of these kinds (the schema refuses any other). None uses AI:

| Kind             | Fields                                                      | Proves                                                                                                                                                                 |
| ---------------- | ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `transformation` | `graph` (with `f`, e.g. `f(x - a)`), `image` (`(x + a, y)`) | y = graph is the image of y = f(x) under (x, y) → image: symbolically for an unknown f, then on sampled functions and constants; the image must reach every x          |
| `implication`    | `given` (inequalities), `then`                              | No counterexample in 4,000 seeded samples, and a symbolic proof (each given written as a positive gap: b = a + p, c = −q); if either step fails the fact is not proved |
| `sign_change`    | `function` (of x), `interval` (`["1", "2"]`)                | The function is continuous on the interval, changes sign, and a root is found between the ends (root location by the intermediate value theorem, on this function)     |
| `parallel`       | `lines` (two equations), optional `parallel` (true/false)   | Numeric lines: parallel or not as claimed (gradients and intersection agree). Letter gradients: the lines meet at one point exactly when the gradients differ          |
| `trig_value`     | `function` (sin, cos, tan), `degrees`, `value`              | The exact value, or `undefined` (tan 90°)                                                                                                                              |
| `graph_measure`  | `y`, `x`, `measure` (gradient or area), `is`                | By units: gradient is y per x, area is y times x (distance-time gradient = speed; velocity-time area = displacement)                                                   |

**Complex-number fact proofs (S7).** A fact's `engine` can also be `complex_value`,
`complex_expression` or `complex_solve` (fields as for the item checks of the same names, under
"Complex mode" below), so a fact such as i² = -1 is proved in complex mode:
`{"kind": "complex_expression", "expression": "i^2", "answer": "-1"}`.

**Matrix fact proofs (S7).** A fact's `engine` can also be `matrix_value` (fields as for the item
check, under "Matrices" below): `{"kind": "matrix_value", "expression": "det([[1, 2], [2, 4]])",
"answer": "0"}`. `matrix_choice` is registered too (the engine's registry and the schema list must
match), but a fact is one statement, so prove it with `matrix_value`.

**Roots fact proofs (S7).** A fact's `engine` can also be `roots_value` or `roots_expression`:
`{"kind": "roots_expression", "expression": "roots(x^2 + p x + q, x, alpha + beta)", "answer": "-p"}`
proves that the sum of the roots of a quadratic is -p.

**CS fact proofs (CS engine, `services/maths/app/cs/facts.py`; S5, lead ruling 2026-11-27).**
For A-Level Computer Science items, a fact's `engine` can also be one of these. Each is paired with
the third provider's blind statement, as above; a proof alone never passes a fact.

| Kind                   | Fields                                                                                                | Proves                                                                                                                                                                                                                                                                   |
| ---------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `cs_arithmetic`        | `expression` (whole numbers, `+ - * ^ DIV MOD`, brackets), `value`                                    | The expression equals the value (own parser, no `eval`); a power whose result would pass 4,096 bits is refused before it is worked out                                                                                                                                   |
| `cs_base`              | `value`, `from_base`, `to_base` (2, 10 or 16), `result`                                               | The conversion, two ways (Python's own and repeated division), which must agree                                                                                                                                                                                          |
| `cs_signed`            | `representation` (`twos_complement`, `sign_magnitude`), then `bits` and `value`, or `width` (2 to 16) | With bits: their value. With a width: the rule for every pattern of it (two's complement: the leftmost bit is worth -2^(n-1), and inverting then adding 1 negates every pattern except the most negative, which maps to itself; sign and magnitude: sign bit, then size) |
| `cs_logic_equivalence` | `left`, `right`, optional `equivalent` (default true)                                                 | Equivalent (or not) by truth table over all their letters, in OCR's notation                                                                                                                                                                                             |

**A-Level verify methods (maths engine, workstream S6).** An item's `verify` block can name a
method the engine works out **from the function in the question**, so the writer never supplies
the derivative, integral, composite or inverse that the answer is checked against
(`services/maths/app/calculus.py`, `functions.py`, `partial_fractions.py`, `coordinate.py`, `sequences.py`, `trigonometry.py`; none uses AI). In these
methods the letter e is Euler's number.

| Method                  | Item type and fields                                                                                                                                                                                                                                                                       | The engine checks                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `derivative`            | worked: `function`, optional `variable`, `order` (1 to 10). numeric: also `at`                                                                                                                                                                                                             | It differentiates the function; `answer.expression` must equal the result, or `answer.value` its value at `at`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `integral`              | worked: `function`, optional `variable`, `constant`, `domain` (`[lower, upper]`, null for no bound). numeric: `function`, `lower`, `upper`                                                                                                                                                 | Indefinite: the derivative of `answer.expression` is the function (any antiderivative passes) and it adds a constant of integration unless `constant` is false. Improper (a limit written `infinity` or `-infinity`, or a function with no value at a limit): accepted only when the function is defined everywhere strictly between the limits, an antiderivative has a finite limit at each end (and is proved to be an antiderivative on the whole stretch: its derivative is exactly the function, it is defined all the way between the limits, and it has no floor, sign or piecewise part that could hide a jump), and a numeric integral does not disagree. SymPy's own definite integral is not asked, because for some of these it does not finish; one that does not converge is an error. Definite: the value                                            |
| `compose`               | worked: `functions` (name to rule), `composite` (`"fg"` is f(g(x))), optional `variable`. numeric: also `at`                                                                                                                                                                               | It builds the composite, right-hand function first; `answer.expression` must equal it, or `answer.value` its value at `at`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `inverse`               | worked: `function`, optional `variable`, `domain_point`, `domain` (`[lower, upper]`). numeric: also `at`                                                                                                                                                                                   | The inverse is taken on one branch: the stretch of the function's domain around `domain_point` on which it is one to one. A branch ends at turning points (which belong to it) and at breaks in the function such as x = 0 in 1/x^2 (which do not). With no domain point the function must be one to one on its whole domain, or on the declared `domain`; otherwise the check is an error. Numeric: `answer.value` is the one value on the branch that the function sends to `at`; a value the branch never reaches is an error. A branch ends only where the function changes direction: a stationary point of inflection (x = 0 for x^3) does not end one. Worked: `answer.expression` g passes when f(g(b)) = b for b in the branch's image (so x^2 is the inverse of sqrt(x)) and g(f(a)) = a for values a across the branch; an odd root in g is the real root |
| `partial_fractions`     | worked: `expression`, optional `variable`                                                                                                                                                                                                                                                  | `answer.expression` equals the expression **and** is a sum of polynomial terms, constants over powers of one linear factor, and linear numerators over powers of one quadratic factor that does not factorise (number coefficients, negative discriminant), no denominator used twice                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `derivative_roots`      | worked: `function`, optional `variable`, `order`, `interval` (`[lower, upper]`); `answer.solutions`                                                                                                                                                                                        | The solutions are exactly the real values, or the values in the interval, where that derivative is zero (stationary points for order 1). A derivative that is zero endlessly often (sin x) is an error unless an interval is given: a partial set never passes. `steps` are checked as solving steps                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `tangent`               | worked: `function`, `at`, optional `variable`, `normal`                                                                                                                                                                                                                                    | `answer.expression` (the right-hand side of y = ...) is the tangent at that point, or with `normal: true` the normal; a vertical normal is an error                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `implicit_derivative`   | numeric: `equation` in two letters, `point` (two coordinates), optional `variable`, `dependent`. worked: without `point`                                                                                                                                                                   | It differentiates implicitly. Numeric: dy/dx at the point, which must lie on the curve. Worked: an expression in both letters, compared on the curve                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `parametric_derivative` | numeric: `x`, `y` in a `parameter` (default t), `at`. worked: without `at`                                                                                                                                                                                                                 | dy/dx as (dy/dt)/(dx/dt): its value at that parameter value, or as an expression; dx/dt = 0 there is an error                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `differential_equation` | worked: `rhs` (the equation is dy/dx = rhs), optional `variable`, `dependent`, `through` (a point)                                                                                                                                                                                         | `answer.expression` (y in terms of x) satisfies the equation. With `through` it passes through the point (the particular solution); without, it is the general solution and holds exactly one arbitrary constant, which must be able to give every solution: at a test value of x the answer has to be real and reach every y the equation allows except single values (so x^2 + c^2 and e^(x + c) are refused, c e^x and -1/(x + c) pass; one branch of a square root needs `through`). A value that is not a number in any input is an error, and an answer whose powers, once put into the equation, would pass degree 50 is refused before anything is compared                                                                                                                                                                                                  |
| `second_order_equation` | worked: `coefficients` (three numbers a, b, c: the equation is a y'' + b y' + c y = rhs), optional `rhs` (a function of the variable, default 0), `variable`, `dependent`, `conditions` (exactly two, each `{"at", "value"}` or `{"at", "gradient"}`)                                      | `answer.expression` (y in terms of x) satisfies the equation for every x. With `conditions` it meets both and holds no constant: the conditions must fix exactly one solution (decided from the roots of the auxiliary equation), or the check is refused. Without, it is the general solution: exactly two arbitrary constants that can give every solution, each multiplying a function (A u + B v + p, with u and v independent) or as amplitude and phase (R sin(wt + k) + p); A^2, e^A and the like are not passed. The answer as written must be defined for every x and every value of its constants. Refused as not decided: a letter in a coefficient, an `rhs` not defined for every x, an answer of degree above 50 as written                                                                                                                            |
| `coupled_equations`     | worked: `matrix` ([[a, b], [c, d]]: x' = a x + b y + f, y' = c x + d y + g), `find` (which of the two the answer gives), optional `forcing` ([f, g], default 0), `variable` (default t), `dependents` (default x, y), `initial` (`{"at", "values": [x0, y0]}`)                             | `answer.expression` gives the one named by `find`. The other is fixed by it, so the pair is solved exactly when the answer solves the second order equation got by eliminating the other, which is checked as `second_order_equation` is: with `initial`, the particular solution (its value and gradient at the start follow from both starting values); without, the general solution with two arbitrary constants. Refused: an equation for the found one that does not hold the other (it is first order on its own), a letter in the matrix, forcing not defined and differentiable for every value of the variable                                                                                                                                                                                                                                             |
| `line`                  | worked: the line given one way: `equation`; `bisects` (two points); or `through` with exactly one of `gradient`, `second_point`, `parallel_to`, `perpendicular_to`; optional `layout` (`explicit`, `integer`). numeric: also `find` (`gradient`, `y_intercept`, `x_intercept`)             | It builds the line. `answer.expression` is an equation and must be that same line in any form (a non-zero multiple); a zero multiple, an extra factor or another curve fails. `layout` also checks how it is written (y = ..., or ... = 0 with whole-number coefficients). Numeric: `answer.value` is the number named by `find`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `circle`                | worked: the circle given one way: `equation`; `centre` with `radius` or `through`; `diameter` (two ends); `points` (three). numeric: also `find` (`radius`, `centre_x`, `centre_y`)                                                                                                        | It builds the circle (completing the square for an `equation`). `answer.expression` must be that same circle in any form. An equation that is not a circle (unequal squares, an xy term, radius squared zero or less) is an error                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `circle_tangent`        | worked: a circle as above and `at` (a point); optional `layout`. numeric: also `find` as for `line`                                                                                                                                                                                        | The point must lie on the circle (else an error). `answer.expression` is the tangent there, at right angles to the radius, compared as a line                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `intersection`          | worked: `equations` (two, polynomial in x and y), `find` (`x` or `y`); `answer.solutions`                                                                                                                                                                                                  | The solutions are exactly the real values of that coordinate where the two curves meet. Curves that meet endlessly often are an error; so is an equation with a letter in a denominator, root or function as written (y = x²/x)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `cartesian`             | worked: `x`, `y` in a `parameter` (default t); optional `parameter_range`, `x_range` or `y_range`                                                                                                                                                                                          | It eliminates the parameter itself (polynomials, fractions of them, and sin, cos, tan of the parameter). `answer.expression` is an equation and must be that curve: a zero multiple, an extra factor or another curve fails, and so does an answer that as written is defined for only part of the curve (y = sqrt(x)^4 for y = x²). A bare parameter beside trigonometry (x = t, y = sin t) is an error. See "part of a curve" below                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `binomial`              | worked: `expression` of the form (a + bx)^n, optional `terms`. numeric: also `find` (`coefficient` with `power`; `valid_below`; `approximation` with `terms` and `at`)                                                                                                                     | It expands the expression itself. Worked: the full expansion for a positive whole n, or the first `terms` in ascending powers; exactly those terms. Any other rational n has only first terms. `valid_below` is the k in \|x\| < k, from the form as written (\|a/b\|). An approximation states its number of terms and is an error unless \|bx/a\| < 1 strictly                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `choose`                | numeric: `n`, optional `r`                                                                                                                                                                                                                                                                 | nCr, or n! without `r`; whole numbers with 0 ≤ r ≤ n                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `sequence`              | numeric: `nth_term` (in n), or `first` and `next` (in x, the term before); `find` (`term` with `n`; `period`). As a fact proof: `behaviour` (`increasing`, `decreasing`, `periodic`, `neither`), optional `from_term`                                                                      | Terms are worked in exact fractions; a recurrence is followed for at most 1,000 terms. `period` is the least number of terms after which the sequence returns to its start (never within 60, or constant: an error). Increasing and decreasing are proved for every n from an nth-term formula; `neither` only by a pair of terms that does not rise and a pair that does not fall, never for want of a proof                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `series_sum`            | numeric: `term` in an `index` letter (default r), `lower`, `upper`                                                                                                                                                                                                                         | Added up term by term (at most 10,000 terms). `upper: "infinity"` only for a geometric term whose ratio is between -1 and 1; anything else is an error                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `arithmetic`            | numeric: `first` and `difference`, or `terms` (two, by position); `find` (`term`, `sum` with `n`; `first`; `difference`; `number_of_terms` with `last` or `total`; `least_n` with one of `term_above`, `term_below`, `sum_above`, `sum_below`). worked: `find` `nth_term` or `sum_formula` | The engine finds the first term and difference itself. A number of terms must come to one positive whole number. `least_n` is found by stepping through the terms                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `geometric`             | numeric: `first` and `ratio`, or `terms` (two) with `ratio_sign` when both a positive and a negative ratio fit; `find` (`term`, `sum`, `sum_to_infinity`, `first`, `ratio`, `least_n`). worked: `find` `nth_term`                                                                          | As `arithmetic`. `sum_to_infinity` is an error unless the ratio is strictly between -1 and 1. Two terms that fit two ratios are an error without `ratio_sign`; no real ratio is an error                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `triangle`              | numeric: exactly three of the sides `a`, `b`, `c` and the angles `A`, `B`, `C` opposite them (at least one side), `unit` (`degrees`, `radians`), optional `case` (`acute`, `obtuse`); `find` (a side, an angle or `area`)                                                                  | It solves the triangle, choosing the cosine rule, the sine rule or (1/2)ab sin C itself. Lengths that make no triangle and angles that reach 180° are errors. Two sides and an angle not between them that fit two triangles are an error without `case`; `case` where only one triangle fits is an error too                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `sector`                | numeric: exactly two of `radius`, `angle`, `arc_length`, `area`; `unit`; `find` (one of the other two, `perimeter` or `segment_area`)                                                                                                                                                      | It finds the radius and angle, then the arc length rθ, area r²θ/2, perimeter or segment area. The angle must be more than zero and at most a full turn                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `trig_graph`            | numeric: `function` of the form a + b sin(cx + d), or cos or tan, in x; `unit`; `find` (`period`, `amplitude`, `maximum`, `minimum`)                                                                                                                                                       | It reads a, b and c from the function. Period 360°/c (180°/c for tan), or in radians; amplitude and greatest and least values for sin and cos only. Anything that is not one plain wave is an error                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `trig_solve`            | worked: `equation` in one letter, `interval` (`[lower, upper]`), `unit`; optional `ends` (`closed` by default, `open`, `left_open`, `right_open`), `decimal_places` or `significant_figures`; `answer.solutions`                                                                           | The solutions are exactly those in the interval. The engine solves factor by factor, keeps only solutions that satisfy the equation as written, and then proves the set complete against a fine numeric scan of the interval (crossings and touching points); a mismatch is an error, never a pass. Rounded solutions are compared half up; one within rounding of an end of the interval is an error unless `ends` is stated                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `harmonic_form`         | numeric: `expression` a cos x + b sin x (plus a constant), `target` (`cos_minus` for R cos(x - α), `cos_plus`, `sin_plus`, `sin_minus`), `unit`; `find` (`R`, `alpha`, `maximum`, `minimum`)                                                                                               | R = √(a² + b²) and α from the target form; a target that does not give α between 0 and a right angle is an error                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `small_angle`           | numeric or worked: `expression` in sin, cos and tan of multiples of x                                                                                                                                                                                                                      | It replaces sin kx and tan kx by kx and cos kx by 1 - (kx)²/2 and simplifies; the answer is the result. An angle that is not a multiple of x is an error                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `trapezium`             | numeric: `function`, `lower`, `upper`, `strips` (1 to 100), optional `variable`; or `ordinates` (2 to 101 y values in order) with `width`                                                                                                                                                  | The trapezium rule estimate from equal strips: half the width times (first + last + twice the rest). The function as written must be defined and real on the whole interval, not only at the ordinates                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `newton_raphson`        | numeric: `function`, `start`, optional `steps` (1 to 10, default 1), `variable`                                                                                                                                                                                                            | The value after that many steps of x - f(x)/f'(x), exactly: nothing is carried as an approximation. A step between fractions is exact arithmetic. Any other step (cos 1, e^0.5, a surd) keeps the point as that exact expression, and a value that is not a fraction is compared only to `decimal_places` or `significant_figures` (a tolerance or no rounding is an error). Also errors: a zero gradient, a gradient or a domain edge that cannot be told from the point, a step outside the function's domain (the last step included), a fraction of more than 2,000 digits, a point of more than 300 operations                                                                                                                                                                                                                                                  |

**Numerical methods** (`services/maths/app/numerical.py`: `trapezium`, `newton_raphson`). The engine does the arithmetic the
question describes, so the writer never supplies the estimate. Every given is a number as written (no letter that cancels,
real in every part) or the check is an error. Newton-Raphson carries nothing as an approximation (lead ruling 2026-12-15): a step between fractions is exact however
long they are, and any other step keeps the point as the exact expression it is (x*2 for cos x - x from 1 is
1 - (cos 1 - 1)/(-sin 1 - 1)), with the next step worked out from that. For such a point the two decisions a step needs
are made by SymPy's strict evaluation (figures that are right, or an error): that the point is inside the domain, clear
of every edge, and that the gradient is not zero. A point that cannot be told from a domain edge, or a gradient that
cannot be told from zero, is an error. Away from fractions the function and its gradient must be smooth (sums, products,
powers, exponentials, logarithms, trigonometric and hyperbolic functions and their inverses; not |x|), and a function
whose domain cannot be written as stretches with numbers for ends (tan x) is not followed. A value that is not a
fraction is compared only to a rounding. Both methods hand an exact value to the engine's one rounding rule, which is exact: a fraction is rounded wherever its
digits are and however close to a rounding boundary it lies, and a trapezium estimate that is not a fraction (surds,
logarithms) is worked out to figures that are right until it is clear of a boundary, or is an error. An approximation is
never rounded or compared. What bounds the work: at most 100 strips and 10 steps, a function of at most 200 operations and degree 50 as
written, no point or value above 10^100 (found in floating point before any exact work), Newton-Raphson fractions of at most 2,000 digits, a Newton-Raphson point that is not a fraction of at most 300 operations (it roughly quadruples at every step, so about three steps of a short function; the next size is estimated before a step is worked out, which keeps a check inside live marking's 5 seconds), and at most 2,000 figures to decide one rounding; the check budget covers the rest.
Iteration x*(n+1) = g(x_n) uses `sequence` (`first`, `next`); a change of sign is the fact kind `sign_change`.

**Coordinate geometry methods** (`services/maths/app/coordinate.py`; the letters are always x and
y, a point is `["3", "4"]`). The writer gives how the line, circle or curve is defined in the
question and never the equation the answer is checked against, so the perpendicular gradient,
the completed square, the tangent to a circle and the elimination of a parameter are all the
engine's own work. Anything the engine cannot decide is an error, never a pass. Every constant
part of everything it reads (equations, parametric x and y, answers, solutions) is real as written:
(x - sqrt(-1))^2 + y^2 = 1 is an error, and so is a part that is not real but cancels. For a parametric curve, an angle is
kt for a whole number k (plus at most a rational multiple of pi) and the degree its trigonometry
expands to is read from what is written and capped at 50 before anything is expanded. The meeting
points of two curves are never taken on the solver's word: eliminating one letter gives a
polynomial whose real roots hold every place the curves can meet, and each root is either a point
found or is shown to have no real point on both curves; anything else is an error. A value that
is not a number (1/0) in any input, the answer included, is an error. What bounds the work: two
curves that could meet in more than 36 points, a parametric curve of degree above 8 (after sin
and cos are written in the half-angle tangent), and any equation or expression of more than 500
terms or degree above 50 when multiplied out are refused before any work. That size is read from
what is written: ((x + y)^50)^50 is one short term of degree 2500.

_Part of a curve._ Parametric equations can trace only part of the curve their Cartesian equation
describes: x = t², y = t⁴ gives y = x² only for x ≥ 0. The `cartesian` check decides this for
every item. Where only part is traced, the check is an error unless the item states the part as
`x_range` (or `y_range` for a curve of the form x = h(y)): a list of `[lower, upper]` stretches,
`null` for no bound, which must be exactly the values the parametric equations reach. The item's
question or explanation must then say so in words (reviewers check the wording). Where the whole
curve is traced, stating a range is an error. "Whole" and "exactly" are up to a few single points
(a hole, an end point). The engine decides in two cases, and otherwise reports that it cannot
decide: the curve is a graph (y = g(x) or x = h(y)), where the part traced is exactly where x (or
y) reaches; or the parameter is unrestricted and every point of the curve comes from one parameter
value (one turn of a circle or ellipse, for example). So half a circle (a restricted angle) and a
circle traced twice (cos 2t, sin 2t) are not checked by this method.

A numeric answer from these methods takes `tolerance`, `decimal_places`, `significant_figures` and
`form` exactly as a plain numeric item does. `steps` are allowed only with `solve`, `expression` and
`derivative_roots`. With every other method the lines of working are not equal to one another, so
the line-by-line check does not apply, and an unchecked model solution is not allowed;
the working goes in the explanation. An integral the engine cannot do is an error, never a pass. The same holds for an implicit
answer the engine cannot compare on the curve, and one check the engine cannot do never stops the
other checks in the run.

**Sequences and series methods** (`services/maths/app/sequences.py`). Every count of terms (`n`,
`terms`, `power`, the limits of a sum, a position in `terms`) must be a whole number; anything else
is an error. Conditions are enforced, not assumed: a sum to infinity needs a ratio strictly between
-1 and 1, and a binomial approximation needs x strictly inside the range of validity. Nothing
is read off a few terms: "increasing" or "decreasing" is proved for every n at once (the change
from one term to the next never has the wrong sign) or the check is an error, and it is not
attempted with sin, cos or tan; a period is proved from the rule itself; "neither" is shown by two
pairs of terms the engine finds. A value that is not a number (1/0) in any input is an error. What
bounds the work: an expansion has at most 20 terms, a recurrence 1000 steps, a sum or a search for
the least n 10 000 terms, a period 60; and exact values are followed only while they stay under
2000 digits (or, for surds, 200 operations), so a rule that squares a fraction, or a sum of
thousands of roots, is refused at once.

**Trigonometry methods** (`services/maths/app/trigonometry.py`: `triangle`, `sector`, `trig_graph`).
The engine solves the triangle or sector itself from what the question gives. Every comparison the
working depends on (three lengths make a triangle, an angle is under 180 degrees, the ambiguous
case of the sine rule) must be known to hold, or the check is an error; the ambiguous case must
say which triangle. A value that is not a number (1/0) in any input is an error. What bounds the
work: nothing is solved, searched or expanded; each answer is one formula on input the reader has
already bounded. Part B (`trig_solve`, `harmonic_form`, `small_angle`): an equation is solved on
its interval by the one root finder (`calculus.roots_in`), factor by factor, and the exact set is
cross-checked against the one numeric scan (`calculus.scanned_roots`, which sees crossings and
places where the curve only touches zero); a mismatch is an error, and the scan can only refuse.
Each solution must satisfy the equation as written. What bounds that work, refused before any
solving: every angle is a multiple of the unknown plus a constant, no wave makes more than 12 turns
across the interval, and powers stay at 6 or below. **Complete, or not claimed** (lead ruling,
2026-12-08). The engine certifies "these are ALL the roots in the interval" only where that is
proved: a polynomial (algebra); a polynomial in one sin, cos or tan of a multiple of the unknown,
where the wave's own period lists every root with no solver; and equations that identities reduce
to those (tan as sin over cos, double angles written out, sin² as 1 − cos², products of waves as
sums, a sin x + b cos x as R sin(x + α)). For anything else (waves that stay mixed; ln or e^x with
the unknown beside it) each root given is still verified exactly and a numeric scan may still show
the set is wrong, but the check returns the distinct outcome `completeness_not_proved`
("completeness not proved: ..."), which is never a pass: the item cannot be verified by the engine
alone. Such items are not supported yet: nothing records a person's approval of completeness, so
the item fails content validation. If a real item needs one, the approval will be a named check in
the item's verification record (S5's reviewer tools), not an item field (lead decision,
2026-12-08). The same holds for `derivative_roots`; an `inverse` whose turning points are not proved complete is an error.

**The same equation** (`services/maths/app/equation.py`, check kind `equation`: `expected`, `given`,
optional `euler`). Two equations are the same relation when one side minus the other, for one, is
a non-zero constant multiple of the same for the other, exactly, and both are restricted as
written in the same way (the same denominators, roots and logarithms). So x + 2y = 12,
2y = 12 - x and y = -x/2 + 6 are one relation; y = -x/2 + 7 is not; xy = x is not y = 1 (the
multiple depends on a letter); and y = 1/x is not xy = 1 (only the first rules out x = 0).
A side that is not a number (1/0) is an error. What bounds the work: the number of terms each
side would have when multiplied out is counted from how it is written, including what is inside
every function, root and denominator, and an equation above 500 is refused first, before
anything is expanded, factored or simplified (live marking then marks it not correct rather than
hanging). Its degree is read from how it is written in the same way (powers multiply, products
add), and an equation of degree above 50 is refused at the same point.

Two rules hold for every one of these methods:

- **Exact decimals.** Every method reads its expressions through one reader
  (`services/maths/app/calculus.py`, `read`), which takes a decimal as the exact fraction it writes
  (2.675 is 2675/1000, never a binary float). So a value ending in 5 rounds half up, as the
  rounding rule above requires. A test fails if any A-Level module calls the parser another way.
- **Only where the function is defined.** A method solves and evaluates on the real domain of the
  function **as the item writes it** (`written_domain`, the one domain routine): x^3/x is not
  defined at 0 although it reads as x^2, and (x^2 - 1)/(x - 1) is not defined at 1. Every
  denominator, root and logarithm in the written expression counts, whether or not it cancels. Differentiating can lose that: ln x is only defined for x > 0, though its derivative 1/x
  has a value at -1. So stationary points outside the domain are not solutions; a value, gradient
  or tangent asked for at a point where the function (or its derivative) is not defined is an
  error; a definite integral across a point where the function is not defined (1/x from -1 to 1)
  is an error, as is one that starts at such a point; and a composite is worked out one function
  at a time, so a value an inner function cannot take is never passed on.
  A point or value is accepted only when **every part** of the expression, as the item writes it,
  is real and finite there (`real_here`): ln(-1) = ln(-1) does not put (-1, -1) on the curve
  ln x = ln y, because the two sides agree only through values that are not real. Each side of an
  equation is checked on its own.
- **Letters are real numbers.** The reader says so once (`calculus.read`, `calculus.letter`), so the
  derivative of ln|x| is 1/x and ln|x| + c is accepted as an integral of 1/x, as are
  ln|2x + 1|/2 and -ln|cos x| for their functions. An indefinite integral must be defined
  wherever the function is: ln x + c is an integral of 1/x only for x > 0, so it is accepted only
  when the item states that with `domain: ["0", null]` (an open interval; null means no bound).
- **Not a number, not accepted.** A value that is not a number (1/0, 0/0) is refused in every
  input of every method, by the one reader: a function, an answer, a point, a limit, an end of a
  domain or interval. Infinity and nan cannot be typed at all. This holds wherever the part
  sits: the reader looks at every written part, so (1/0)^-1, x/(1/0) and 1/log(0), which would
  otherwise read as 0, are not numbers either, and nothing equals them.
- **The budget.** Size rules cannot bound SymPy (a short number with nested roots can take
  minutes to simplify), so every check also runs within a hard budget, enforced by killing the
  work (`services/maths/app/budget.py`): 20 seconds and 256 MB for a content check, 5 seconds and
  256 MB for a live request. A check stopped this way has the outcome `over_budget` ("too large to
  check"): never a pass, the item fails, and the rest of the batch still runs.
- **What bounds the work.** Oversized input is refused from what is written, before anything is
  expanded, solved or integrated: an expression is at most 200 characters with powers up to 50
  (the reader), and the exponents of a power of a power multiply towards that 50, so (x^10)^10
  is refused as x^100 is (an exponent counts as the number it works out to, so x - x + 50 is 50; a root counts as 1; a written 0, 1 or -1 to any power is no work), and no number of more than 4300 digits is built while reading, however it is written (e^(50 ln 9) is 9^50); a number written as functions inside functions is read to two deep and no deeper (sin(arccos(3/5)) is read, sin(cos(tan(1))) is refused; round a letter depth is not limited); a derivative's `order` is at most 10; a composite names at most 6 functions,
  and its powers multiplied together stay within 50 and its size within 200 operations; a
  definite integral of anything but a polynomial is refused above the 12th power (it would be
  integrated by parts once per power); a numeric scan is always 3600 steps.
- **Proved, not sampled.** A finite set of test values can show an answer is wrong; it never
  shows one is right. So: every root set is proved complete (algebra for polynomials, factor by
  factor; anything with sin, ln or e^x needs a bounded interval, and a numeric scan can only
  refuse) or the check is an error; a branch for an inverse ends wherever the gradient is zero
  **or not defined** and changes sign (the corner of |x - 1| at 1, a cusp), decided exactly; an
  inverse expression is proved to land on the branch (its range, not a few values); dy/dx on a
  curve is compared by algebra on the curve itself; "real roots only" counts only roots known to
  be real. What each method assumes, and the test that holds it to that, is tabled in PR #493.
- **Complete, or not claimed** (lead ruling, 2026-12-08). The engine certifies "these are ALL the
  roots" only where that is proved: a polynomial (algebra); a factor that is never zero (e^x);
  a polynomial in one sin, cos or tan of a multiple of x on a bounded interval, where the wave's
  own period lists every root with an exact count and no solver; and what identities reduce to
  those (tan as sin over cos, double angles written out, sin² as 1 − cos², products of waves as
  sums, a sin x + b cos x as R sin(x + α)); and a polynomial in one e^u, u = rx + s, which is
  what sinh and cosh of one angle are (5 sinh x − 3 cosh x is e^x − 4e^−x): e^u takes each
  positive value once, so the roots are the logarithms of the polynomial's positive roots, on
  any interval or none (degree at most 12). For anything else (waves that stay mixed; ln or e^x
  with x beside it, such as e^x − 2x) each value given is still verified and a numeric scan may
  still show the set is wrong, but `derivative_roots` returns the distinct outcome
  `completeness_not_proved` ("completeness not proved: ..."), which is never a pass: the item
  cannot be verified by the engine alone. Such items are not supported yet: nothing records a
  person's approval of completeness, so the item fails content validation. If a real item needs
  one, the approval will be a named check in the item's verification record (S5's reviewer
  tools), not an item field (lead decision, 2026-12-08). An `inverse` whose turning points are not proved complete is an error. The numeric
  scan (`calculus.scanned_roots`) sees crossings and places where the curve only touches zero.
- **The form asked for is enforced.** When an item's answer has a `form` (a fraction, factorised,
  expanded), every method holds the model answer to it, by the same rule live marking uses; a
  form a method cannot enforce is an error, not ignored. `pnpm content:validate` also puts every
  worked item's model answer through the live-marking check as one typed line, so an answer
  cannot be verified here and then marked wrong for the learner who types it.
  A model answer that is itself an equation (y = 2x - 1) goes through the same check as an
  equation in any form (`expected.equation` on `/check-working`).
  The model answer compared with itself would always pass, so the same check is also run on the
  answer written another way (as the engine prints it, exp(3x) for e^(3x), and as an
  unsimplified fraction) and on a near miss (the answer plus 1), which must be marked wrong. An
  answer held to a form is checked against the near miss only.
- **Live marking reads the item the way content checking did.** `/check-working` takes two
  options in `expected`, both false by default: `euler` (the letter e is Euler's number) and
  `real` (every letter is a real number, so sqrt(x^2) is |x|). They select the same reader
  content checking uses (`app.equivalence.reader`). Request contract for the app (F27 part two):
  for a `worked_maths` item whose `verify.method` is one of the A-Level methods in this
  section, send `expected: { expression, form?, subject?, euler: true, real: true }`; for every
  other item send what is sent today. **F47 (2026-12-15): the app now sends these**, and an
  item's `verify.mode` (complex, matrix, roots) too, from one function shared with content
  checking (`liveExpectedAnswer` in `packages/core/src/live-expected.ts`, used by the API's
  `markItem` and by `liveAnswerChecks` here), so a model answer that passes content checking is
  marked right live. Before F47 the app sent only the answer key, so complex, matrix and roots
  answers, and A-Level answers with e, were read as ordinary algebra. A complex-mode equation and
  a typed line or plane have no live check: the answer is left unmarked, never marked wrong. For a
  `partial_fractions` item the app also sends `form: "partial_fractions"` and the question's
  fraction (`verify.expression`), with `variable` when it is not x (engine side S6 #910; app side
  F48): the route marks the final line with the content check itself, so the unsplit fraction is
  not accepted. For the general solution of a `second_order_equation` or `coupled_equations` item
  it also sends `constants: ["A", "B"]`, so the answer is right with the two constants either way
  round.
- **An answer with a point removed is not the answer.** The answer as written must be defined
  wherever the right answer is, for every method that compares an expression (`derivative`,
  `integral`, `compose`, `inverse` on every path, `tangent`, `parametric_derivative`,
  `partial_fractions`): 2x^2/x is not 2x, and x/sqrt(x) is not the inverse of x^2 on x >= 0. One
  rule (`calculus.defined_wherever`). A restricted part is never dropped because it has no x
  in it: a part that is, or becomes, a constant must be a real, finite one, so a composite such
  as f(g(x)) with f = sqrt(x)^2 and g = -1 is an error, not -1 (`calculus.parts_domain`, the
  one place parts become a domain). Not covered: `implicit_derivative` as an expression, which
  has two letters; it is compared on the curve by algebra only (recorded limit).
  `expanded` follows the live-marking rule (F33): no bracketed sum is left in the answer as
  written, so 2(x - 1) + 1 is not expanded and 2x - 1 is. Content validation and live marking
  share this one rule. (This replaces the limit recorded earlier on 2026-12-01, when such an
  answer still counted as expanded.)

A fact's `engine` proof (decision 0009) can use any of these methods as its kind, for example
`{"kind": "derivative", "function": "e^(k x)", "answer": "k e^(k x)"}` for the rule that e^(kx)
differentiates to k e^(kx).

Known limit (lead ruling, 2026-12-01; a follow-up will fix it): the answers of `derivative_roots`
and of `solve` with `real: true` are checked over the real numbers, but an item's `steps` are still
compared line by line over the complex numbers. Valid real working with a line such as
`x^3 + 1 = 0` followed by `x = -1` is therefore refused. It is a false rejection, never a false
pass; until the follow-up lands, leave such steps out and put the working in the explanation.

Two options on existing methods, both off by default so nothing else changes: `real: true` on
`solve` counts only real roots (x^3 + 2 = 10 has the one solution 2; by default complex roots
count), and `euler: true` on `solve` or on a numeric `verify.expression` reads the letter e as
Euler's number (ln(e^3) is 3; by default e is an unknown). Not built: products of two letters
written together ("xh"). They would also have to be accepted by the step checker that marks
students' working, which is a wider change; write `x*h`, or use multiple choice.

**Template items** (workstream T1, `docs/TEMPLATES.md`). Maths items generated by the maths
engine from a template record `template: {id, version, seed}`. Before one is written, the content
checks (step 5) and an independent recheck of the question text must agree with the template's
own computation, or the build fails. Generation records `grounded-writing` and `maths-engine`;
every other step (quote check, blind answer, adversarial review, human approval or batch
sampling) runs as for any item. Template citations reuse quotes already checked in the same topic.

**The judge compares meaning, not wording** (S3-A run, 2026-11-25). B is the same as A when it
states all of A, however worded; it may explain, give an example or an equivalent form, make
explicit a condition A's words imply ("non-vertical" for lines with a gradient), or add further
related facts. It is not the same when it contradicts A, states a different fact, leaves out part
of A or a condition A needs, adds a condition that changes when the fact holds, or covers only a
narrower case. Unsure means not the same. `pnpm evals fact-judge --golden
evals/golden/fact-judge.json --judge gemini --live` checks the judge on 20 pairs: 8 recorded
same-fact pairs from the S3-A run and 12 that differ in meaning. Bars: every different pair refused,
at least 90% of same pairs accepted. On 2026-11-25, with `gemini-2.5-pro`, the old prompt accepted
3 of 8 same pairs, and the new one accepted 8 of 8 and refused 12 of 12 (two runs).

**Citation record**

| Field          | Meaning                                                                                                                                                |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `source_type`  | specification, mark_scheme, examiner_report, sample_assessment, dfe_subject_content, ofqual, required_practical, grade_boundaries, other_authoritative |
| `publisher`    | For example AQA, Pearson Edexcel, OCR, WJEC Eduqas, DfE, Ofqual                                                                                        |
| `title`        | Document title                                                                                                                                         |
| `document_ref` | Code, version or year                                                                                                                                  |
| `url`          | Official location                                                                                                                                      |
| `location`     | Page, section, paragraph or specification point                                                                                                        |
| `quote`        | Short verbatim excerpt (about 50 words at most) that supports the claim                                                                                |
| `supports`     | Which part it backs: question, answer, explanation, option N, diagram                                                                                  |
| `retrieved_at` | Date the source was read                                                                                                                               |

Copies of exam board documents are not stored in the public repository. A private archive of the
source PDFs (with their SHA-256 hashes recorded in the citation) is kept in a private bucket once
storage exists, so a citation still works if a board moves a document.

## 3. The pipeline every item passes before release

| Step | Check              | Who or what                                                                                                                                                                           | Fails if                                                             |
| ---- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- |
| 1    | Grounded writing   | Writer model, given only the source excerpts                                                                                                                                          | Any claim lacks a citation                                           |
| 2    | Quote check        | Code                                                                                                                                                                                  | The quoted text is not found in the source at the stated location    |
| 3    | Blind answer       | A model from a different provider, without seeing the answer                                                                                                                          | Its answer differs                                                   |
| 4    | Adversarial review | A third pass told to find errors, ambiguity, a second correct option, or content outside the specification                                                                            | Any problem found                                                    |
| 4b   | Fact check         | Items with `facts` only: official citation, or maths engine proof plus a third provider's blind statement. A fact backed by a verified fact-table row of either route counts as cited | A fact neither cited nor proved and matched (then individual review) |
| 5    | Exact checks       | Maths engine (all numeric and algebraic answers), unit checks, chemical equation balancing, equation-sheet checks                                                                     | Any mismatch                                                         |
| 6    | Schema and links   | Content validator in CI                                                                                                                                                               | Missing fields, broken topic links, duplicate IDs                    |
| 7    | Human approval     | Product owner or a subject teacher, in a review queue                                                                                                                                 | Rejected, or any earlier step marked uncertain                       |

**Extended answers and essays.** There is no single correct answer to check blind, so step 3
becomes **blind marking**: the writer also produces three exemplar answers from the mark scheme
(top, middle and low band) with their intended levels; a model from a different provider marks
them against the mark scheme without seeing the intended levels and must match all three exactly.
Every extended-answer item also needs individual human approval (never batch sampling).

Release rule: an item is published only when steps 1 to 6 all pass unanimously **and** it is
human-approved, or it falls in a batch that passed the sampling rule below with zero defects.

**Sampling rule for large batches.** A human reviews a random 10% of each batch (at least 30
items). One confirmed error sends the whole batch back through steps 3 to 5 and a fresh sample.
Items needing human approval (section 2) are always reviewed individually. When an
approved draft is changed, its `human-approval` check is removed and its id is listed in
`scripts/content/awaiting-approval.mjs` until the owner approves the new wording.

**Template batches** (decision 0010). A batch in which **every** item comes from a template whose
preview the owner approved (a passing `template-approval` check naming the same template id and
version) and whose cross-check passed (`maths-engine`) is sampled at 3%, at least 10. Any other
batch, including a mixed one, keeps 10%, at least 30. The owner approves each template preview
once; a new template version needs a new approval.

**Teaching notes** (decision 0010). In-house notes are approved individually until 50
consecutive notes pass with no corrections; then they are batch-sampled at 10% (at least 30). Any
correction resets the count. A note may start from an Oak lesson published after 1 September 2022
(Open Government Licence v3.0), with Oak's attribution shown wherever adapted text appears, but Oak
is never a citation source: every claim still needs an official citation. Oak content from before
that date and anything Oak marks as third-party are never used.

**Fact tables** (decision 0010; curriculum route, decision 0015). Items generated by code from
fact-table rows that were each approved individually may be batch-sampled; every item still
passes steps 1 to 6. A fact-table row is verified by one of two routes, and its `source_route`
says which. **Official source states it** (`dfe`, `official`): a permitted official source
states the fact in its own words and the quote is attached. **Curriculum-cited, human-approved**
(`curriculum`): used only where no permitted source states the fact. The row cites the DfE GCSE
subject content statement it falls under (document, SHA-256, location, quote), marked as showing
scope; it carries a human-approval check from the owner; and two models from two different
providers, neither the provider that drafted the row, each judge the statement `correct` at GCSE
level and within the quoted DfE statement, without being told of the owner's approval. Any other
answer from either model returns the row to the owner, and a reworded row is checked again from
the start. A quote that only partly states the fact (citation role `partial`) never counts as
stating it; such a row takes the curriculum route with the partial quote kept. A source that
states the fact, when one exists, takes precedence and is attached. The curriculum route is for
fact-table rows only (GCSE Biology at first); it is never used for calculable facts, standard
results or hand-written questions. When the DfE replaces a cited document, every row citing the
old file is flagged for re-review and stays in use until it has been re-reviewed.

A row that cites the NHS website (any `nhs.uk` address) in any role, stating, partial or scope,
must be `held: true`, and so stays draft and is never used, until the solicitor has looked at the
NHS terms (lead ruling 2026-12-08). The content validator refuses such a row that is not held.
The host is compared lower-cased and without a trailing dot, and a citation whose address cannot
be read also forces the hold.

**Items that rely on fact rows** (S4, lead 2026-12-11). An item names the fact rows it rests on in
`relies_on_facts` (row ids, beside `relies_on` for standard results) and pins each one in
`verification.relies_on_fact_hashes` by the SHA-256 of the row's statement (the same hash as a
row check's `statement_sha256`, `factHash` in `scripts/verify/fact-rows.mjs`). The content
validator refuses an item that names a row that does not exist or a held row (draft items
included: no question may use a held row), stores a hash for a row it does not name, or stores a
hash that no longer matches the row's statement (a reworded row makes the item stale until it is
checked again). A verified item also needs every row it names verified (which means owner-approved
and not held) and a stored hash for each. Draft items may use draft rows without hashes. In the review, `pnpm content:model-check
--review` shows the reviewer each row the item names that is verified and not held, numbered as
declared facts after any standard results, as "N. <statement> (fact row <id>; approved by the
owner)"; a pointer at that number resolves (noted as "backed by declared_fact N (fact row <id>)"),
and a draft, held or missing row is not shown, so a claim leaning on it stays unbacked. A fact row
does not back a strategy (only a standard result does). On a two-run pass the tool writes
`relies_on_fact_hashes` for the shown rows only, replacing any earlier ones.

The quote check for a fact table is its own tool, `pnpm content:fact-quote-check --table <file>`.
Every quote on a row must be found word for word, whatever its role: a quote from a PDF on its
stated page, in the file whose SHA-256 the citation records; a web page is cited whole, so its
quote only has to be on the page. A near match fails. The record stores one hash over the row's
quotes, addresses, locations and recorded file hashes, and a verified row's quote check must
match the current ones.
Besides the item checker's hosts the tool may read only the hosts the lead has cleared for fact
rows (`FACT_TABLE_HOSTS` in `scripts/verify/fact-quote-check.mjs`); the item quote checker never
reads those.

## 4. Diagrams and images

- No AI-generated images for teaching content.
- Diagrams are drawn by code (SVG) from verified data, so labels and values are exactly what was
  checked, and each diagram has its own citations. How they are made and the rules they keep:
  `docs/DIAGRAMS.md`. The blind answer and the adversarial review do not see diagrams yet, so a
  question must be answerable from its words alone.
- Any photograph comes from a licensed source with its licence recorded.

## 5. Versions and audit trail

- Verified items are immutable. A change creates a new version and goes through the pipeline again.
- Each version keeps a verification record: every check, its result, the tool or model and its
  version, the time, and the reviewer's role (never a name).
- Student answers record the item version they saw, so any past question can be audited exactly.

## 6. Reporting and correction

- Every item has "Report a problem". A report hides the item from all students at once
  (status `quarantined`) until it is reviewed. Limits (F34, lead 2026-12-01, so one account
  cannot hide everything): one report per family per item version (a repeat is accepted and adds
  nothing), and at most 20 reports per family per day (UTC, claimed atomically) hide an item for everyone; past that a report
  is still recorded for triage and hides the item only for the reporting family (and never keeps it hidden for anyone
  else), until triage decides or a newer version of the item arrives. A report must name an item in the database
  (otherwise 404), so made-up ids cannot be hidden.
- A confirmed error: the item is fixed or retired; affected students' scores and mastery are
  recalculated; the cause is recorded in `project_memory/misadventures/`; every item from the same
  batch, writer prompt or source is re-checked.
- **Audit report on demand:** `pnpm content:audit <item-id | topic | subject>` produces a report
  listing each item's citations (with quotes and locations), every check and result, the reviewer
  role, version history and any reports. The parent portal can export the same report as a PDF.

## 7. Marking systems

| Marking                                       | How it is verified                                                                                                                                                                                                                                                                                               |
| --------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Multiple choice, numeric, short fixed answers | Exact rules, not AI; covered by unit tests                                                                                                                                                                                                                                                                       |
| Maths working                                 | Maths engine, line by line                                                                                                                                                                                                                                                                                       |
| Short written answers                         | Rule match first; AI only for wording variants, checked against the official mark scheme points                                                                                                                                                                                                                  |
| Long answers, essays, homework                | Two independent AI markings against the official mark scheme or level descriptors; each awarded mark must cite the criterion it meets; if the two differ by more than one level, or either is unsure, the result says so and recommends a teacher check instead of giving a mark; always labelled "Marked by AI" |

Marking accuracy is measured against a golden set with known marks before release and on every
prompt or model change (pass bars in `docs/AI.md`). Teacher marks entered by families are compared
with AI marks over time.

## 8. Targets

| Measure                                      | Target                          |
| -------------------------------------------- | ------------------------------- |
| Published items with at least one citation   | 100%                            |
| Citations whose quote is found in the source | 100%                            |
| Confirmed errors in released items           | 0 (each one triggers section 6) |
| Time from report to quarantine               | Immediate                       |
| Time from report to decision                 | Within 48 hours                 |

## 9. How the pipeline is built (workstream V)

The tools live in `scripts/verify/` (offline, run by content sessions), the review queue and
quarantine in `apps/api` and `apps/web/src/features/review/`, and the marking rules in
`packages/core`. Commands:

| Command                                                | Step | What it does                                                                                                                                                                                           |
| ------------------------------------------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `pnpm content:quote-check [--only <id>] [--write]`     | 2    | Fetches each cited source, finds the quote at its location, records the result and source SHA-256                                                                                                      |
| `pnpm content:model-check --blind <p> --review <p>`    | 3, 4 | Blind answer and adversarial review, run twice (providers: `anthropic`, `openai`, `gemini`; `--single-run` explores once and records nothing); costs money, so a run with `--review` is capped (below) |
| `pnpm content:exact-check [--only <id>] [--write]`     | 5    | Units, chemical equations and equation-sheet lookups (maths stays with `pnpm content:validate`)                                                                                                        |
| `pnpm content:audit <item, topic, tree or subject id>` | 6    | Markdown audit report (`--reports <file>` adds reports exported from the review API)                                                                                                                   |
| `pnpm evals essay --golden <file> --live`              | 7    | Double-marking accuracy against a golden set; never in CI                                                                                                                                              |

`--write` only changes draft content: verified versions are immutable. For `quote-check` and
`exact-check`, `--write` without `--only <id>` (the whole folder) needs `--all`; without it the
command writes nothing and says how many files it would rewrite (lead ruling 2026-12-10), so use
`--only <id>` for the items you changed. A rerun replaces each check where it stands in the
record and keeps the rest of the file as it was; only the check's time (`at`) is new, because
the failed-batch recheck (`recheckedSince`) reads it.

**The spending cap on the review** (S4, lead ruling 2026-12-09, the same pieces as the fact-row
cap in #710). A run with `--review` needs four arguments: `--budget <usd>` (the approved cap),
`--max-output-tokens <n>`, `--prices <file>` (US dollars per million input and output tokens for
each `provider:model`, as `{"openai:<model>": {"input_per_million": 2.5, "output_per_million": 15}}`)
and `--ledger <file>`. Every call in the run (blind answer and fact-check too) carries the output
limit (`max_completion_tokens` for OpenAI, `maxOutputTokens` for Gemini; hidden reasoning bills as
output) and is held at its worst case (the whole output limit plus one input token per byte sent
and a margin) before it is sent. An item starts only if the worst case of all its review calls
fits in what is left of the budget, counting the spend the ledger already records; a call that
would not fit is never sent. Each charge goes to the ledger as `held`, then `settled` at the usage
the provider reported, or `unresolved` (counted at its worst case) if it reported none; an
unresolved charge, a refused call or a ledger write that fails ends the run. Calls and ledger writes run one at a time; the ledger is written to a temporary file and renamed over the old one, and the budget check counts the charges held in memory, so a failed write can never lower the spend it counts; no call is sent until its held charge is written. When the budget stops a run, the items not
started are listed. All input is priced at the full input rate, so cached input is over-counted,
never under. A blind-answer or fact-check run without `--review` is not capped yet.

**Unit words (step 5).** The unit check (`scripts/verify/exact/units.mjs`) reads units written in
symbols ("min", "km/h") and the words the app spells them with (`unitSpellings` in
`packages/core`): "minutes", "hours", "seconds", "days", "metres", "litres", "grams", "degrees",
"percent", "pounds", "pence" and their listed variants, and "per" between units ("litres per
minute"). Each word stands for one unit and takes no prefix; any other word is refused, never
guessed. `pnpm content:exact-check` does not yet run in CI.

**Checks run by hand in a chat app** (owner ruling 2026-12-30). When no provider account has credit,
the owner may run steps 3 and 4 in a chat app, and the results count as those steps. For now this
covers the 164 GCSE Maths Higher questions with new explanations or changed wording. The file given to
the app holds the tool's own questions, one new chat per file, and the blind-answer file holds no
answers. The reply is matched by the tool's own code, never by eye, and step 4 still runs twice. The
record's tool is `<app>:app-by-hand` and its `tool_version` is the model the app showed, or says that none
was shown. Copilot on its "Auto" setting shows no model, so for those records it is not known which
provider answered; the owner accepted that. The app must not be set to the writer's provider. This is
never human approval (step 7).

**Quote check (step 2).** Sources are fetched only from the official hosts in
`scripts/verify/sources.mjs` (Eduqas, WJEC, gov.uk; never Pearson, decision 0013, OCR,
lead ruling 2026-12-01, or AQA, lead ruling 2026-12-08: all three are cited by location only) over https, and cached
outside the repository (`REVISIONDEN_SOURCE_CACHE`, default `~/.cache/revisionden/sources`);
exam board documents are never committed. Text is compared after normalising whitespace,
ligatures, curly quotes, dashes, soft hyphens, words split across lines and spaces inside
brackets or before punctuation; letter case and words must match exactly. Only that exact
match passes on its own. Text extraction can still break a genuine quote, so the checker then
looks for a **near match**, which never passes automatically:

- `letters`: the same letters and digits in order, ignoring everything else (a hyphen dropped
  at a line end, "position-toterm"; "n th" for a superscript);
- `words`: every word of the quote within a window only slightly longer than the quote,
  allowing inserted fragments ("Y" from a two-column layout, the "1" of a fraction) and some
  reordering (a formula split across lines); confidence is the share of words in order, and
  anything below 0.5 is not a match.

A near match makes the citation `near` and the entry's quote-check `fail`, with notes such as
"near match (words, confidence 0.60): a reviewer must confirm it". A reviewer compares the quote
with the source by hand; the content session then records the quote-check as passed with the
reviewer's role as the tool. A quote that appears
more than once (Foundation and Higher tiers repeat text) passes if any copy is at the stated
location. The location must be checkable:

- `page N` matches the PDF page or the printed page number on that page (board specifications
  number pages from the start of the content, so printed page 5 can be PDF page 17);
- a specification code (`N7`, `A17`, `4.2.1`) must be the nearest code of its kind before the
  quote, or inside it; a section code also covers its subsections (`4.2.1` covers `4.2.1.3`);
- a spreadsheet (`.xlsx`, `.ods`) location is "sheet, row, cell" (for example `sheet
French_required_words_(F), row 261, cell C261`), and the quote must equal that cell's text
  (decision 0010; not yet implemented in the checker, so such citations fail until it is);
- a UK Act or regulation page is located by its Part (`Schedule 1, Part III`): the nearest
  "Part …" heading before the quote must be that Part. Only a heading element on the page counts
  (text extraction marks where each heading starts; the marks are kept as positions only, so a quote that runs across a heading still matches exactly), never a "See Part III" cross-reference in
  the running text;
- a web page with no codes can be located by its heading (`under the heading "Skills"`): the
  nearest heading element above the quote must be exactly that heading;
- a web page has no pages, so its citations need a code, a Part or a heading; a location with
  nothing to check fails. Anything the checker cannot confirm fails, for a person to fix.

**Blind marking for extended answers (step 3).** The item lists three `exemplars` (`band`: top,
middle or low; the intended `level`; the `answer`), written from the mark scheme. Each is marked
by a model from a different provider from the writer (`scripts/verify/blind-marking.mjs`,
run by `pnpm content:model-check --blind <provider>`), given only the question, the exemplar
and the mark scheme. The check passes only if all three are marked at exactly their intended
levels (total marks for mark-point schemes), confidently, with every mark citing the scheme.
Verified extended answers need a passing `blind-marking` check (not `blind-answer`), all three
exemplars, and a `human-approval` check; review batches always include them in the sample.

**Blind answer and adversarial review (steps 3 and 4).** Providers share one interface
(`scripts/verify/providers.mjs`) with structured JSON output that is validated before use. To go
through the authenticated AI Gateway, set `<PROVIDER>_BASE_URL` to the gateway's provider URL and
`AI_GATEWAY_TOKEN`; the token is sent as `cf-aig-authorization`, with
`cf-aig-collect-log-payload: false` so prompts and answers are not logged. The token is sent only to
https addresses on `gateway.ai.cloudflare.com`, never to a provider's own API. The blind answer must come from a different provider from the writer (Claude by default, read from
the grounded-writing check). It sees no answer, hint or explanation, and passes only on a match
with high confidence (multiple choice: same option; numeric: within the item tolerance, or, when the answer sets `decimal_places` or `significant_figures`, written to exactly that accuracy with the correctly rounded value (see "Answer format" below); standard form in any common spelling, and proper standard form when the answer is in standard form, as marking reads it, and the `answer.form` when the item sets one; short
answers: same words ignoring case and end punctuation, or the same answer under the marking normaliser (`sameAnswer` in `packages/core`: maths notation such as `x²` for `x^2`, plus the item's `any_order` and `units`); flashcards: same words ignoring case and end punctuation; maths flashcards with a
`back_formula`: the maths engine finds the same formula (`±` gives both branches, a bare right-hand
side is compared with the expected one, notation is read strictly so `/ 2a` is not `/ (2a)`), and the
answer states every listed condition such as `a ≠ 0` as a whole clause (`a ≠ 0.5` does not count), otherwise it fails for a person to check; worked maths: the same
solutions in any order (a solution may use other letters, `x = 2a`), or the same expression; an answer written `<subject> = …` counts as its right-hand side when the item declares that `answer.subject`). The reviewer sees the whole item and the
quoted sources (and, for typed answers, a note of the marking normaliser's rules such as spaces and multiply signs, and for `any_order` items a note not to ask for reordered versions of the accepted answers, so it does not ask for forms marking already accepts; and, for an item with a hint, that a hint is a method nudge judged against what the maths engine really checked (the answer, via `verify.expression`, and a worked item's model solution steps), never the explanation: it must not reveal the answer, must agree with the steps, must be mathematically correct and suitable for the age group, and any new factual claim in it still needs a quoted source). The reviewer also carries out each step of the hint, explanation and model solution literally on the question's numbers, and reports a factual_error if doing exactly what it says gives a wrong value or does not reach the marked answer ("write 2.45 over 100" gives 0.0245). The reviewer is told the explanation is never engine-checked, so it checks the explanation independently and needs a quoted source for any factual claim in it and must report factual errors, a wrong answer, ambiguity, a second correct
option, content outside the specification, unsupported claims or poor wording. The verdict comes
from structured fields, not the reviewer's free text (lead ruling 2026-12-01). The reviewer lists
every claim no quoted source states, even one it thinks is backed, and every problem says
in `backed_by` what in the item backs its claim (`declared_fact`, `definition`, `engine_record`,
`quoted_source` or `nothing`) and in `backed_ref` which fact or source it means. The code checks
the pointer on the item: a declared fact must exist at that number, a definition must be declared
(decision 0008), the engine record must be present and passing, and a quoted source must exist at
that number with quoted text (never a citation by location only). An `unsupported_claim` whose
pointer resolves is not counted (it is kept in the notes as "not counted: … backed by
declared_fact 2"); a missing or unresolved pointer counts as unbacked and fails, and any other
problem fails. A step that only computes with the item's own numbers or expressions (arithmetic,
substitution, rearranging) is not a sourced fact: the reviewer tags it `computation` and names in
`rule` any rule, definition or convention it uses, and the code exempts it only when `rule` is
empty; one that names a rule (the gradient rule, the sine ratio, what fg(x) means, how bearings are
written) needs a resolving backing like an `unsupported_claim`, so standard rules are declared as
facts or definitions on the item. Computation is still checked for correctness, by the engine
record or the reviewer's literal factual_error check.

**Computations and strategies (lead ruling, 2026-12-08, S4 pilot #625).** A bare computation is
never counted, however the model labels it: every `unsupported_claim` also says in `content`
whether it is a `fact`, a `computation` or a `strategy`, and one whose content is `computation`
with an empty `rule` is treated like a `computation` step (r2-0110, "3 × 50 = 150", had been filed
as an unsupported claim and slipped through). A strategy or mnemonic in a hint or explanation
("walk round the polygon", "look at the first number", "a C shape") is not itself a claim and is
not counted when its `fact` field is empty. Any mathematical fact a strategy encodes goes in
`fact` and still needs a resolving backing, normally `declared_fact` pointing at a verified
standard result the item relies on; the notes record it ("not counted: strategy (hint) encoding
"…" backed by declared_fact 2 (standard result …)"). A missing or unknown `content` counts as a
fact, and a strategy with no `fact` field counts as encoding one, so the model cannot skip either.
Lead review of #629: a bare computation names no rule and no fact, and a bare strategy names
neither; a strategy is only possible in the hint or the explanation (in the question, answer or
anywhere else it counts as a fact). Blank means a string of whitespace at most: a missing, null or
non-string `rule` or `fact` is not blank. **The backing must state the claim** (lead, 2026-12-08, closing the earlier limit that only the
pointer was checked): every problem copies into `backing_quote`, word for word, the words of its
backing that state the claim, and the pointer resolves only if at least three of those words, as a
run, are really in that declared fact, definition, passing engine record or quoted source
(compared with the quote checker's normaliser, `normaliseText`: spacing, curly quotes, dashes and minus signs evened out; case and words exact; the quote must start and end on whole words and whole numbers, so "angle is isosceles" is not found in "triangle is isosceles" and "3 means" is not found in "-3 means" or "1.3 means"). A strategy's fact is backed only by a
verified standard result the item relies on: not the item's own declared fact, a definition, the
engine record or a quoted source. The notes record the quote ("backed by declared_fact 2 (…)
("…")") for audit. Remaining limit: the code proves the words are in the backing, not that they
mean the same as the claim; the two runs and the person who approves the item cover that.
Nothing else is loosened: named rules still need a backing, the two-run rule is unchanged and no
call pins temperature or seed. A review with no
counted problems passes whatever confidence it states; a confidence other than high is recorded
in the notes for the person who approves the item. Tests use recorded fixtures only.

**Claim scope (owner approved 2026-12-08, via the lead; off by default).** `--claim-scope
answer-path` (`claimScope` in `scripts/verify/adversarial-review.mjs`) asks for a quote only on
the answer path: the question, the answer, the mark scheme and the worked steps. In the hint and
the explanation a fact needs no quote, but the prompt asks both runs to check every fact there for
truth and to report any false or doubtful one as `factual_error`, which counts. The hint
instructions in this mode never ask for a quote, and in every scope the prompt says a statement
the reviewer believes false is always a `factual_error`, never an `unsupported_claim`, so a false
hint cannot slip through as merely unsourced (lead's stand-in review of #649). Only the sourcing
kinds are let through there (`unsupported_claim`, and a `computation` that names a rule); a
factual error, wrong answer, wording or ambiguity problem in a hint still counts, and either run
reporting one fails the two-run review. Each accepted fact is recorded in the notes ("accepted
without a quote (explanation): …") so a person can sample them, and the notes say "claim scope
answer-path". A wrong option is not a claim the item makes (lead, 2026-12-09, after S4's pilot 3b
on #745): in this mode the prompt says not to report `unsupported_claim` for one, and a sourcing
flag whose part names a numbered option other than the answer is not counted ("not counted:
unsupported_claim on a wrong option (option 1): …"). A wrong option that is also correct
(`second_correct_option`) or false (`factual_error`) still counts, and the correct option still needs
a quote. Without the flag (`strict`, the default) every claim needs a quote, as above. S4's
second pilot (#648), re-read offline: 16 pass, 15 fail, 9 unstable in strict mode; 38, 0 and 2
under answer-path, a best case, because those runs were not yet asked to flag doubtful facts.

**The review runs twice (lead ruling, 2026-12-01).** `--review` runs the review as two separate
calls and passes only if both runs pass. If they disagree, the check fails with the notes
"reviewer unstable — individual review: 1 of 2 runs passed", so a person decides. The check keeps
both runs' notes, each with the provider's own response id ("run 1 (chatcmpl-…): …"), so a later
reader can see they were separate draws. A two-run pass is the only review whose notes start with
the fixed prefix "2 of 2 runs passed." (`TWO_RUN_PASS` in `scripts/verify/record.mjs`), and code
reads it with `isTwoRunReviewPass(check)`, never by parsing the rest of the notes. The content
validator uses it: a verified item needs a two-run review pass. No call pins its sampling
(temperature or seed).
`--single-run` runs the review once for cheap exploration: that run is printed and never recorded,
so it can never mark an item as passed review. The reason is a variance study on a fixed sample of
40 of S4's 172 GCSE items (seed 532; gpt-5.4, review only, 2026-12-01): the same code run twice
flipped 10 of 40 verdicts (25%; 7 pass to fail, 3 fail to pass). Every flip came from
`unsupported_claim`: the code's decision was consistent, but the model listed different borderline
claims each time (a factorisation stated in an explanation, a restated definition); `wrong_answer`
was stable. Pinning temperature 0 and a seed made the runs agree (1 flip in 40) but only froze one
draw: 6 items passed both pinned runs and failed an unpinned one. Two unpinned runs that must both
pass let 17 of 40 through; only 1 of those failed a later pinned run. A "pass" recorded from a
single run before this rule stays valid on a draft, but the item is checked again under the two-run
rule before anyone marks it verified.

**Two-run pilot on the control sample (S4, 2026-12-08, owner's go-ahead).** The same 40 items (seed 532), reviewed twice each by `openai:gpt-5.4-2026-03-05` on dev `ae8b7fcb` with the five standard results verified: 17 pass, 16 fail in both runs, 7 unstable (1 of 2 runs passed); every run is recorded on the item and none was re-run. 80 calls used 118,044 input and 8,340 output tokens (about 2,950 in and 210 out per item, no cached input), about $0.42 at list prices ($2.50 and $15 per million), so about $0.0105 an item. Of the 23 that did not pass, 22 failed on `unsupported_claim` only, for basic facts in hints and explanations that no quoted source states (trigonometric ratio definitions and SOH CAH TOA, shape properties, vector and labelling conventions, algebra steps such as a factorisation or an index law); one (a20-0104) failed on `factual_error` about an iterate's stated accuracy.

**Second two-run pilot, same 40 items (S4, 2026-12-08, after the twelve shared basics, their sign-off and S5's strategy and computation fix #629):** 16 pass, 15 fail in both runs, 9 unstable (first pilot: 17, 16, 7). 80 calls, 153,310 input and 7,744 output tokens, about $0.50. The reviewer now cites the shared results, but flags the next claim along: a rectangle's or kite's symmetry, a cube's view from above, due east as 90° from north, the equal sides of a right-angled isosceles triangle, "a pie chart is a full circle" against the declared "angles add up to 360°". Verdicts also moved for reasons unrelated to the change: 8 of 40 items switched between pass and fail (4 each way), for claims one run listed and the other did not ("milli means one thousandth"). Adding standard results one claim at a time does not shorten the owner's queue on this evidence.

**Third two-run pilot, answer-path scope (S4, 2026-12-09, owner's approval, run under the spending cap).** The same 40 items (seed 532), in id order, reviewed twice each by `openai:gpt-5.4-2026-03-05` with `--claim-scope answer-path`, `--budget 0.50` and `--max-output-tokens 4000` on dev `b8730a1d`. The cap stopped the run after 28 items. With the output limit, each item's worst case (two calls of about 2,400 input tokens plus 4,000 output tokens each) is about $0.17, and after 28 items that no longer fitted in what was left of $0.50, so g6-0107 and the 11 items after it were not started. Real spend was $0.334 on the ledger (56 calls, 119,384 input and 2,361 output tokens, no reasoning tokens, all input at the full rate). At the $0.25 cached rate it would be about $0.23, because 46,592 input tokens were cached. That is about $0.012 an item on the ledger. On those 28 items: 25 pass, 2 fail, 1 unstable (pilot 1: 9, 14 and 5; pilot 2: 9, 11 and 8). Sixteen items that did not pass in pilot 2 now pass, and none that passed now fails. What is left:

- g1-0104 failed in both runs on `factual_error`, and this is a false alarm. The reviewer said a non-square rhombus does not have 2 lines of symmetry, but it does (its diagonals); its own notes contradict themselves. Run 2 also raised `ambiguity` and `second_correct_option`: a square is a rhombus under the inclusive definition. That point is for the owner to judge.
- g3-0105 failed in both runs on `unsupported_claim`. The question names co-interior angles, the DfE quote names only alternate and corresponding angles, and the declared fact was not counted as backing. The question is on the answer path, so this follows the rule; a shared basic for co-interior angles would answer it.
- g3-0112 was unstable. One run raised the same kind of gap for the exterior-angle sum named in the question.

As the lead's brief asked, no item file was changed: the per-run results and the run log are in PR #745, and nothing was re-run.

**Pilot 3b: the rest of the pilot-3 items (run by the lead in the lead session on the owner's direct approval, 2026-12-09).** S4's command, the 12 items not started, `--budget 0.20` on a new ledger, `--max-output-tokens 1000`, no `--write`, fresh dev `ab00ba3a`. The cap stopped this run too, after 10 of the 12: s4-0112 and s6-0102 were not started and stay unrun. S4's estimate that all 12 would fit was wrong again, because the worst case counts one input token for every byte sent, about four times the real token count. With a 1,000-token limit an item's worst case is about $0.085. Spend was $0.124 on the second ledger (20 charges). Results: 8 pass, 1 fail (p5-0103), 1 unstable (g6-0107). The flags:

- g6-0107, run 2: `unsupported_claim` on the exterior-angle-of-a-triangle theorem named in the question. This is real under the rule and the same kind of gap as g3-0112. Run 1 accepted it through declared fact 3.
- p5-0103, both runs: false alarms. Run 1 flagged the correct option ("more rolls are needed") as unsupported, but the cited DfE P5 line (unbiased samples tend towards the theoretical distribution as the sample grows) supports it, as run 2 found. Run 2 flagged the three wrong options as unsupported claims, but a distractor is not a claim the item makes.

**All 38 items run (pilot 3 and 3b): 33 pass, 3 fail, 2 unstable** (pilot 1 on the same 38: 15, 16, 7; pilot 2: 14, 15, 9). Twenty items that did not pass in pilot 2 now pass. One that passed (g6-0107) is now unstable. Total spend was $0.458 on the two ledgers.

**Declared facts and definitions in the review (S4, lead's ruling, 2026-11-27).** When an item
lists `facts` (decision 0009), the reviewer sees them, numbered, and is told each is checked
separately at step 4b. When an item needs individual approval under decision 0008, the reviewer
also sees the definition named in its grounded-writing note ("Decision 0008: … (the definition)
that …"). A claim that matches a declared fact or definition is not `unsupported_claim`. The
reviewer must still report `factual_error` for a declared fact or definition that is false or
misapplied, and `unsupported_claim` for any claim that is neither cited nor declared. Its output
lists `facts_relied_on`, recorded in the check notes ("relied on declared fact 1 (…)") so the
reliance can be audited. The bar is unchanged: every declared fact still has to pass step 4b, and
0008 items still go to a person.

**Location-only citations and CS engine checks in the review (S5, agreed with S4, 2026-12-01).**
A source cited by location only (decision 0013 for Pearson; the lead's ruling of 2026-12-01 for
OCR) is shown to the reviewer as "cited by location only, by policy; no quoted text". The reviewer
is told it places the topic in the specification, its missing text is not grounds for
`outside_specification` or `unsupported_claim`, and it never supports a factual claim: only quoted
sources, declared facts and definitions, and what the engine checked do. A citation by location
only does not count as citing a claim. When a CS template item's `maths-engine` check passed
(tool `revisionden-cs-engine`), the reviewer is shown that check's own record of what the
template's recheck established, word for word (for example, for a Boolean choice question, that
the marked option and no other has the truth table the question describes), and told the engine
checked nothing else; a claim that is what the engine established is not `unsupported_claim`.
Each template writes its own record, and the maths engine tests tie every statement in it to the
check that backs it (lead ruling, 2026-12-01). A failed check says nothing.

**Number answers in the blind check (S4, 2026-11-27).** A flashcard whose back is a number or a
fraction, optionally with £ or a unit ("0.1", "1/4", "20 heads", "£121", "180°"), passes when the
final value of the answer (after its last "=") equals it as a number, so "3/30 = 0.1" matches 0.1;
any other back is still compared word for word. The final value must be a number on its own (an optional £ before it or a unit after it), so "75\*2", "75^2" and "75 or 76" never match. The number compare fails closed (lead ruling on #433): a number answer passes automatically only when it reads fully as a number, has the key's value, is in the key's form (the same fraction for a fraction key, no fraction otherwise), and after the number carries nothing, the key's own unit or word in a known spelling ("100 centimetres" for "100 cm", "20 head" for "20 heads"), or, when the key has no word, the unit the question asks for ("30000 cm²" for "How many cm² …?"). Anything else (another unit, money or a percentage against a key without one, "thousand", "recurring", a converted form such as "10%" for 0.1, text it cannot parse) is a mismatch, and a mismatch sends the item to individual review: a false mismatch costs a person a minute, a false pass hides a wrong key. One rule decides the text around the number, for every path: a currency sign stands alone or with its own unit's name ("£121", "£121 pounds"), never with anything else ("£121 thousand", "£121 cm", "£121p"); without a sign, the whole tail must be nothing, exactly one known unit spelling, or the key's own word. A test mutates every number key in the bank (other unit, "thousand", "recurring", %, £, $, other form, an extra word, and for currency keys the same with the sign kept) and requires each to fail. One to three letters that are not a unit are algebra, so "2" never matches a back of "2n". A program-tracing item's program (`code`, with `code_language` "pseudocode" or "lmc") is shown under the question exactly as written, labelled "Program (OCR pseudocode):" or "Little Man Computer program:"; the answer never is. The prompt asks for plain calculator notation, never LaTeX, for number and worked answers. An answer written in LaTeX anyway is read into plain notation first (`scripts/verify/plain-notation.mjs`), by a design that cannot change a value (lead ruling on #510): every converted group is bracketed (`\frac{a}{b}` is `((a)/(b))`, `\sqrt{a}` is `sqrt(a)`, `^{a}` is `^(a)`), a converted group next to anything is joined by an explicit `*`, and the converted answer is compared only by the maths engine, never as text, so a conversion can never make a textual match. Worked expressions, worked solutions and plain numeric values (no unit, rounding or asked form) go to the engine; any other item answered in LaTeX goes to a person, and so does LaTeX the converter cannot read (a cube root, a subscript, a matrix, unbalanced braces, `\pm`, which the expression check would read as a single minus, a number just before a fraction, which may be a mixed number, or a command straight after `^` with no braces); each expected solution needs its own given solution. A property test evaluates each converted case at sample points against its intended value. A plain √ or ± is left to the maths engine's own notation rules (F27). A worked expression that is a number is compared
the same way ("£75", "150/2 = 75"), after the answer passes the number form the item asks for (a fraction, simplest or improper fraction, standard or index form), so "2.4" never matches 12/5 asked as an improper fraction. A blind-answer test runs this compare over every item in the bank: each item's own key passes, and its key with an algebra letter or its fraction form dropped fails. Any other worked expression that is not written the same is
sent to the maths engine's `expression` check, so "3.6v" matches 18v/5 and "3.5v" does not; the check keeps the item's required form (`answer.form`, or else `verify.form`). If the engine cannot run, the answer is not accepted and the note says the engine was unavailable.

**Hints (S3-A-H, 2026-11-26).** A `hint` is educational content and goes through the same checks
as the rest of the item (the adversarial review sees it; the blind answer does not). It is a one- or
two-sentence nudge toward the method, grounded in the item's own steps, explanation and citations,
and never the answer or a step that gives it away. `pnpm content:validate` refuses a hint that
contains the item's final answer (`scripts/content/hint-check.mjs`): the accepted text for short
answers, the expression or solutions for worked maths, the correct option for multiple choice and
the back of a flashcard (ignoring case, spaces next to symbols and the minus sign used), or, for a
numeric answer, any number in the hint (standard form, mixed numbers, fractions and decimals
with thousands separators all count) equal to it or within 0.5% of it (`1/2` for 0.5, `1.333` for
4/3, `640000000` or `6.4 × 10⁸` for 6.4 × 10^8; powers may be written with `^` or in superscript), unless the question already shows that number written the same way.

**Answer format (S3-A rulings, 2026-11-25).** One set of rules in `packages/core/src/answer-format.ts`
serves student marking, content validation and the blind check, and the maths engine applies the same
ones:

- _Subject._ A numeric or expression answer may declare `answer.subject` (`t`, `f^-1(x)`). An answer
  written `<subject> = RHS` (spaces ignored) is then read as RHS; another letter, or no declared
  subject, is not. When a number answer's question names a letter that is not the answer (the
  letter names a curve, a line or a class interval), the item says so with `answer.no_subject`, a
  short reason; the S4 guard (`scripts/content/s4-marking.test.mjs`) requires one or the other
  for every S4 number answer whose question has a lone or subscripted letter (Codex on #452). In a student's working the final line may state the subject; with a letter
  subject, a rearranging step may multiply or divide by anything without that letter (so
  `a t = v - u` to `t = (v - u)/a` follows), and a function-notation line such as
  `f^-1(x) = (x + 3)/2` follows from `y = (x + 3)/2`.
- _Rounding._ When a question asks for rounding, the numeric answer sets `decimal_places` (0 to 10)
  or `significant_figures` (1 to 15) instead of `tolerance` (the schema refuses two of these
  together). A right answer has the correctly rounded value and is written to that accuracy:
  `28.274` and `28.270` are wrong for 2 decimal places. Whole numbers with trailing zeros may count
  them or not (4500 is 2, 3 or 4 significant figures). The engine rounds the exact value half up,
  as UK exams do. The rounding is exact: a fraction is rounded in whole number arithmetic, and any other value is worked
  out to figures that are right until it is clear of a rounding boundary; a value that cannot be told from a boundary is
  an error, never a guess (`content_check._rounded`, the one rule for every method that rounds). Validation fails an item whose question asks for the answer itself to be rounded
  ("give your answer correct to 2 decimal places", "give the positive solution correct to…",
  "round 7.8463 to 2 decimal places") without one of these fields, one with a field whose question
  never mentions decimal places, significant figures or the nearest whole number, and one whose
  `answer.value` is not itself written to that accuracy. Accuracy words about the working or a given
  measurement ("by rounding each number to 1 significant figure, estimate…", "a mass is 4.6 kg,
  correct to 1 decimal place") do not ask for a rounded answer.
- _Decimals._ The engine reads every decimal as the exact fraction it writes, on every path
  (`parse` in `services/maths/app/equivalence.py` is its one way in), so `0.1 + 0.2` is `0.3` and
  `1/3` is never `0.3333333333`. No comparison or rounding is made in floating point; only a
  declared `tolerance` allows a near value.
- _Answer form._ A numeric question that asks for its answer in a form ("give / write / express
  your answer … as a fraction", "… in its simplest form" or "lowest terms", "… in standard form",
  "write 360 in index form") must set `answer.form` to `fraction`, `simplest_fraction`,
  `improper_fraction` ("as an improper fraction", which wins over "simplest form"),
  `standard_form` or `index_form`; a set form needs those words, its `answer.value` must itself be
  in that form, and a fraction form never sets `tolerance` or rounding. Words about the question
  ("0.00045 is written in standard form as A × 10^n. Find n") do not ask for a form. The form
  goes to the maths engine as `check.form` (a worked expression uses it instead of `verify.form`;
  an item never sets both), so the engine checks the written form too. Worked maths items may set
  `answer.form`, and their answer or solutions must then be in it, but validation does not
  require it ("simplest form" for 3x + 10 is no fraction form).

**Clean text.** Model output is recorded in check notes, and models sometimes return control
characters. `withCheck` (`scripts/verify/record.mjs`), which writes every check record, replaces
any control character other than tab and newline with a space, and `pnpm content:validate` refuses
any that reach content by hand, naming the field (for example
`control character U+0000 in verification.checks[5].notes`). Postgres cannot store `\u0000` in
jsonb, so one such character fails the whole content sync (22P05).

**Modulus (step 5, S7).** `verify.expression`, `verify.equation`, answers and model-solution lines
may use a modulus, written `abs(2x - 1)` or `|2x - 1|`. Bars pair left to right and may not be
nested (use `abs(...)` inside). A modulus equation is solved over the real numbers.

**Complex mode (step 5, S7).** A numeric or worked-maths item opts in with
`verify.mode: "complex"` (a mode is never written in `verify.domain`, which is a set of values: the
interval an inverse or an integral is meant on). Only then does the engine read `i` as the imaginary unit (elsewhere it
stays an ordinary letter). Methods:

| Item                               | Engine check         | Confirms                                                                                        |
| ---------------------------------- | -------------------- | ----------------------------------------------------------------------------------------------- |
| numeric                            | `complex_value`      | `answer.value` is the value of `verify.expression` (`abs`, `arg`, `re`, `im`, `conj` allowed)   |
| worked maths, `method: expression` | `complex_expression` | `answer.expression` is the same complex number, in `verify.form` if set                         |
| worked maths, `method: solve`      | `complex_solve`      | `answer.solutions` are exactly the distinct complex roots, any order; polynomial equations only |

`verify.form` is `cartesian`, `modulus_argument` or `exponential` (modulus positive, argument in
-π < θ ≤ π). Model-solution `steps` are checked line by line in complex mode (expression lines by
value, equation lines by their complex roots). The blind-answer step compares a complex or
matrix answer with the maths engine, as one line of working in that mode, and fails closed when
the answer cannot be read or the engine cannot be reached.

**sec, cosec and cot (step 5, S7).** Expressions may use `sec(x)`, `cosec(x)` and `cot(x)`. The
engine reads them as the reciprocals they are (`1/cos(x)`, `1/sin(x)`, `cos(x)/sin(x)`), so they
behave exactly as those do on every path and are not defined where the reciprocal is not. The
same holds for `sech(x)`, `cosech(x)` and `coth(x)` (`1/cosh(x)`, `1/sinh(x)`, `cosh(x)/sinh(x)`).

**Hyperbolic and inverse functions (step 5, S7).** Expressions may use `sinh`, `cosh`, `tanh`,
`arsinh`, `arcosh`, `artanh`, `arcsin`, `arccos` and `arctan`.

**Matrices (step 5, S7).** A numeric item or a worked-maths item with `method: expression` opts in
with `verify.mode: "matrix"`. The engine check is `matrix_value`: `verify.expression` (matrices
written by rows, with products, powers, `^-1`, `^T`, `det`, `inv`, `entry`) has the same value as
the answer, a matrix of the same size with equal entries, or a number. `steps` are checked line by
line. No `form`.

**Vectors in matrix mode (S6, 2026-12-11; in S7's reader by the lead's ruling of that date).** The
`matrix_value` check and the expected side of a line of working may name the question's matrices
with `where` (single letters, at most 10); the answer is read without the names. `norm(v)` is the
magnitude of a vector of numbers, and `abs` and every function the ordinary reader knows (`sqrt`,
`arccos`, ...) take a number, so a length, a distance or an angle can be worked from the vectors. Two more check kinds take a typed answer:
`line_equation` (a point plus a parameter times a direction: any point on the line, any multiple
of the direction but zero) and `plane_equation` (an equation of degree one in x, y and z: the
expected one times any number but zero). F47 (2026-12-15) wires these to items: `verify.where`
(single letters, at most 10) beside `mode: "matrix"` on a numeric item or a worked `expression`
item, sent with `matrix_value` and with the steps' expected answer; and `verify.method:
"line_equation"` (`line`, optional `parameter`, optional `where`) and `"plane_equation"` (`plane`,
or `normal` and `point` with optional `where`) on a worked item, sent as checks of those kinds.
Live marking sends a matrix item its answer (which has no names) in matrix mode, so it does not
need `where`; the engine's `/check-working` route does not take `where` today (its request model
drops it). A typed line or plane is checked in content only: the app leaves it unmarked live
until the engine has a route for those two kinds. Neither may have model `steps` (the schema refuses them, as for the
other computed methods): the engine cannot follow a vector line or plane line by line.

**Roots of polynomial equations (step 5, S7).** A numeric item or a worked-maths item with
`method: expression` opts in with `verify.mode: "roots"`. `verify.expression` may then use
`roots(p, x, expression)` (a symmetric expression in the roots `alpha`, `beta`, `gamma`, `delta`,
worked out from the coefficients without solving) and `transformed(p, x, m x + c, w)` (the
polynomial whose roots are a linear change of the roots of `p`). The engine checks are
`roots_value` and `roots_expression`. When `verify.expression` is written as an equation
(`transformed(...) = 0`) the answer must be an equation: that one times any number but 0, arranged
any way. Otherwise the answer must be the same expression. The answer is read by the ordinary
parser. `steps` are checked line by line. No `form`.

**Multiple choice worked out by the engine (step 5, S7; lead ruling 2026-12-01).** A
multiple-choice item is counted as engine-checked only when the engine derives its answer. It adds
`verify: { "mode": "matrix", "where": { "M": "…" }, "options": [[claims for option 1], …] }` and
`checked_by` includes `maths-engine`. The engine check is `matrix_choice`: every claim of the keyed
option must be proved, and every other option must have a claim that is proved false, so a wrong
key, a second right option, and an option the engine cannot decide all fail validation. Claims are
`X = Y`, `X != Y`, `defined(X)`, `parallel(u, v)` and `consistent(M, b)` (with `not` in front of
the last three, and `or` between claims), and may use the transformation matrices the engine works out itself
(`rotation(90)`, `reflection(45)`, `enlargement(3)`, `rotationz(90)`, `mirrorx()` and so on; list
in `services/maths/README.md`). A claim with letters is a statement about every value of the
letters. Multiple-choice items without `verify` are not engine-checked and are listed for
individual review.

**Exact checks (step 5).** An item names the facts to check in an optional `exact` block:
`quantity` (its `answer.unit` must have that dimension), `chemical_equation` (atoms and charge
balance, coefficients in lowest terms) and `equation_sheet` (`sheet`, `equation`, optional
`as_written`). Verified items then need a passing `units`, `chemical-equation` or
`equation-sheet` check. Equation sheets are sourced content in `content/equation-sheets/`
(`id`, `title`, `citations`, `verification`, `equations[]` with `id`, `equation`, `symbols` as
units); every sheet equation must be dimensionally consistent, and an item can only use a
verified sheet. `as_written` matches the same equation in any equivalent form (`1/2` or `0.5`,
any order of factors); a rearranged equation does not match and needs a person. Chemical
equations put spaces around `+` between species and write a polyatomic charge above 1 with `^`
or a space (`SO4^2-`).

**Human review (step 7).** Reviewers are parent accounts with a row in `reviewer_roles`
(`subject-specialist`, `content-lead` or `parent-reviewer`), added by the product owner; every
decision stores the role, never a name. A batch (`POST /v1/review/batches`, with a snapshot of
each item) draws its sample with a recorded seed so the draw can be replayed. One confirmed
error fails the batch and files re-check requests for the batch (steps 3 to 5 and a fresh
sample), its writer prompt and its source. A passed batch is then recorded in each item as a
`batch-sample` check by the content session. A batch's sampling rule (`standard` or `template`,
decision 0010) is worked out from the item snapshots and returned when the batch is created.

**Batches from draft items (S2).** Content sync keeps each item's full content record, with its
linked mark scheme as `mark_scheme_detail`, in `items.review_snapshot` (never served). On
`/review`, a `content-lead` sees how many drafts are ready and can **Create batch from draft
items** (`GET, POST /v1/review/batches/from-drafts`): only drafts whose snapshot has every
automated check passed (grounded writing, quote check, blind answer or blind marking, adversarial
review, schema, and the maths engine for maths items; `readyForHumanReview` in
`packages/core`), and not already in a batch under review or passed at that version. An item with
`facts` also needs a fact-check record; if it failed, the item is batched for individual review
(`needsIndividualReview`), never sampling. Exact checks the item names (units, chemical equation, equation
sheet) must pass too. After a batch fails, its items stay out of new batches until the batch's
recheck is marked done and their steps 3 to 5 checks have re-run since the failure (`recheckedSince`). The batch
page shows each item's hint, mark scheme, exemplars and checks.

**Reports and quarantine (section 6).** "Report a problem" stores only the item, its version and
a reason (no free text, so no personal data) and hides the item at once: a row in
`quarantined_items` and status `quarantined` in `items`, which the learning loop's content gate
never serves. Students report by the item id the app was given. Every content sync puts the
`quarantined` status back (`reapplyQuarantine`), so content/ cannot lift it. "No error" releases
the item once no report is left open and restores its earlier status. A confirmed-error
quarantine lifts when a newer version of the item is synced (a fixed version that has been
through the pipeline again). A confirmed error keeps it hidden, queues a recalculation job, calls the
`onConfirmedError` hook (the learning loop recalculates scores and mastery there) and files an
item re-check. The audit report reads version history from git and reports from
`GET /v1/review/reports?item=<id>`. The parent-portal PDF export is still to do.

**Double marking (section 7).** `packages/core/src/double-marking.ts`: each marking must cite a
mark point code or the level (`L3`) for every mark, with evidence, and stay within the scheme.
An invalid or unsure marking, a marker failure, or a gap of more than one level (more than one
mark for mark-point schemes) gives "check with your teacher" instead of a mark. When the two
agree, the lower marking is used. Every result carries the AI label.
