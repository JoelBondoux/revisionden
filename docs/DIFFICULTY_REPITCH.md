# Difficulty re-pitch log

Changes to item `difficulty` made by applying [our pitch guide](DIFFICULTY.md), strand by strand
(S4, lead ruling 2026-12-01). Only the `difficulty` tag changes; wording never changes in these
PRs. Each strand is then checked independently: a fresh deterministic sample of 50 items is rated
against the guide by a second model (`openai:gpt-5.4-2026-03-05`) that never sees our tag.

## Ratio (R1 to R16), 2026-12-01

61 of 186 items changed (all pitched one or two steps lower; the earlier 50-item spot check found
the same one-way drift).

| Item     | Old | New |
| -------- | --- | --- |
| R1-0103  | 3   | 2   |
| R1-0104  | 4   | 3   |
| R1-0107  | 3   | 2   |
| R10-0106 | 4   | 3   |
| R11-0104 | 3   | 2   |
| R11-0105 | 3   | 2   |
| R11-0106 | 4   | 2   |
| R11-0107 | 4   | 2   |
| R11-0110 | 3   | 2   |
| R12-0101 | 3   | 2   |
| R12-0104 | 3   | 2   |
| R12-0107 | 3   | 2   |
| R12-0108 | 3   | 2   |
| R13-0101 | 3   | 2   |
| R13-0102 | 4   | 3   |
| R13-0103 | 4   | 3   |
| R13-0105 | 4   | 3   |
| R13-0106 | 4   | 3   |
| R13-0107 | 3   | 2   |
| R13-0108 | 3   | 2   |
| R13-0112 | 3   | 2   |
| R14-0107 | 3   | 2   |
| R15-0101 | 3   | 2   |
| R15-0104 | 4   | 3   |
| R15-0105 | 4   | 2   |
| R15-0106 | 4   | 2   |
| R15-0107 | 3   | 2   |
| R15-0108 | 3   | 2   |
| R16-0104 | 4   | 3   |
| R16-0107 | 4   | 3   |
| R16-0109 | 3   | 2   |
| R16-0110 | 4   | 3   |
| R2-0104  | 3   | 2   |
| R3-0103  | 3   | 2   |
| R3-0105  | 3   | 2   |
| R3-0107  | 3   | 2   |
| R3-0108  | 4   | 3   |
| R4-0103  | 3   | 2   |
| R4-0105  | 3   | 2   |
| R4-0108  | 3   | 2   |
| R4-0109  | 3   | 2   |
| R5-0103  | 3   | 2   |
| R5-0104  | 3   | 2   |
| R5-0106  | 3   | 2   |
| R5-0108  | 4   | 3   |
| R5-0109  | 4   | 3   |
| R5-0110  | 4   | 3   |
| R6-0102  | 3   | 2   |
| R6-0103  | 3   | 2   |
| R6-0105  | 3   | 2   |
| R6-0106  | 3   | 2   |
| R7-0102  | 3   | 2   |
| R7-0103  | 3   | 2   |
| R7-0106  | 3   | 2   |
| R7-0107  | 3   | 2   |
| R8-0106  | 3   | 2   |
| R8-0107  | 3   | 2   |
| R9-0103  | 3   | 2   |
| R9-0108  | 4   | 3   |
| R9-0109  | 4   | 3   |
| R9-0110  | 3   | 2   |

**Independent check** (sample: Ratio items sorted by id, every 3rd from offset 1, first 50):
exact agreement 25 of 50, within one step 48 of 50. Where we differ, our tag is higher in 21 and
lower in 4. Two or more steps apart: R1-0108 (ours 4, model 2) and R6-0108 (ours 4, model 2),
listed for the lead. The model rates most routine two-step questions 2 where we kept 3; the guide's
2/3 line ("one or two steps" against "single- or multi-step ... applies or interprets a formula")
needs a clearer rule before the other strands are re-pitched.

| Item     | Ours | Model | Model's reason                                                                                                           |
| -------- | ---- | ----- | ------------------------------------------------------------------------------------------------------------------------ |
| R1-0102  | 3    | 2     | A routine unit conversion using one known fact twice for squared units (m to cm, then square the scale factor).          |
| R1-0105  | 3    | 2     | A routine unit conversion in one or two steps: convert km to m and hours to seconds.                                     |
| R1-0108  | 4    | 2     | One routine conversion from m/s to km/h, using recall of 1 m/s = 3.6 km/h.                                               |
| R10-0103 | 3    | 2     | It’s a routine proportion calculation in one or two steps using a constant rate.                                         |
| R10-0106 | 3    | 2     | One routine proportional step using identical rates: more pipes means less time.                                         |
| R10-0109 | 3    | 2     | It asks for a routine check of proportionality from a small table by spotting the constant ratio y/x = 2.5.              |
| R10-0112 | 1    | 2     | Routine two-step calculation: find the cost of 1 apple, then scale up to 6.                                              |
| R11-0103 | 3    | 2     | A routine two-step calculation: use time = distance ÷ speed, then convert hours to minutes.                              |
| R11-0109 | 3    | 2     | It needs a routine comparison of unit prices in one or two steps.                                                        |
| R12-0102 | 4    | 3     | Uses a standard similarity/volume scale-factor procedure: find the linear scale factor then cube it and apply it to the  |
| R12-0105 | 4    | 3     | Uses a standard similarity fact: convert volume ratio to linear scale factor by cube root, then apply it to the height.  |
| R12-0108 | 2    | 1     | This is simple recall of a basic fact about similar right-angled triangles and trig ratios, with no calculation needed.  |
| R12-0111 | 2    | 1     | Simple recall of the square-root relationship between area and length scale factors in one routine step.                 |
| R13-0106 | 3    | 2     | Use the inverse proportion form y = k/x, then substitute one pair of values to find k and write the formula.             |
| R14-0103 | 3    | 2     | It’s a routine two-step slope calculation from two points on a straight-line graph: find the change in volume and divide |
| R14-0106 | 2    | 1     | Simple recall of the defining graph for direct proportion: a straight line through the origin.                           |
| R15-0107 | 2    | 1     | Recall of a single fact: the gradient of a tangent on a distance-time graph gives instantaneous speed.                   |
| R16-0105 | 4    | 3     | It needs a routine multi-step percentage increase, applying repeated multipliers over two years.                         |
| R16-0108 | 3    | 2     | Three routine repeated multiplications by 0.9; a straightforward procedure with no method choice or interpretation.      |
| R16-0111 | 1    | 2     | A routine two-step percentage increase: apply 10% growth twice to £100.                                                  |
| R2-0110  | 1    | 2     | One routine scale-calculation step: multiply 3 cm by 50 to get the real height.                                          |
| R3-0102  | 3    | 2     | A routine two-step conversion and simplification: convert 2 hours to 120 minutes, then write 35/120 and simplify.        |
| R5-0109  | 3    | 2     | Routine ratio problem: use 1:4, so 30 kg is 4 parts, find 1 part then total 5 parts.                                     |
| R5-0112  | 1    | 2     | Routine two-step ratio question: find total parts, then the larger share.                                                |
| R6-0108  | 4    | 2     | It’s a routine one- or two-step algebra setup and solve: use r = 3/4b and r + b = 35 to find b.                          |

### Second pass under the step-count rule, 2026-12-01

The lead adopted a countable 2 / 3 line (see "Counting steps" in [the guide](DIFFICULTY.md)) and
the Ratio strand was pitched again against it. 55 items changed from the first pass
(R12-0105 by two steps: the volume ratio is given, so it is a cube root and one multiplication;
R11-0105 and R11-0107 up one, because they use density with a different subject).

| Item     | Before | Step rule |
| -------- | ------ | --------- |
| R1-0102  | 3      | 2         |
| R1-0104  | 3      | 2         |
| R1-0106  | 4      | 3         |
| R1-0108  | 4      | 3         |
| R2-0102  | 3      | 2         |
| R2-0108  | 3      | 2         |
| R3-0102  | 3      | 2         |
| R3-0104  | 3      | 2         |
| R3-0108  | 3      | 2         |
| R4-0104  | 3      | 2         |
| R5-0105  | 3      | 2         |
| R5-0107  | 3      | 2         |
| R5-0108  | 3      | 2         |
| R5-0109  | 3      | 2         |
| R6-0104  | 3      | 2         |
| R6-0107  | 4      | 3         |
| R6-0108  | 4      | 3         |
| R7-0104  | 3      | 2         |
| R7-0108  | 3      | 2         |
| R8-0102  | 3      | 2         |
| R8-0104  | 3      | 2         |
| R8-0105  | 3      | 2         |
| R9-0106  | 3      | 2         |
| R9-0107  | 3      | 2         |
| R10-0102 | 3      | 2         |
| R10-0103 | 3      | 2         |
| R10-0104 | 3      | 2         |
| R10-0105 | 3      | 2         |
| R10-0106 | 3      | 2         |
| R10-0108 | 3      | 2         |
| R10-0109 | 3      | 2         |
| R11-0105 | 2      | 3         |
| R11-0107 | 2      | 3         |
| R12-0102 | 4      | 3         |
| R12-0103 | 4      | 3         |
| R12-0105 | 4      | 2         |
| R13-0102 | 3      | 2         |
| R13-0103 | 3      | 2         |
| R13-0104 | 3      | 2         |
| R13-0105 | 3      | 2         |
| R13-0106 | 3      | 2         |
| R14-0102 | 3      | 2         |
| R14-0103 | 3      | 2         |
| R14-0104 | 3      | 2         |
| R14-0105 | 3      | 2         |
| R14-0108 | 3      | 2         |
| R15-0103 | 3      | 2         |
| R16-0101 | 3      | 2         |
| R16-0102 | 3      | 2         |
| R16-0103 | 3      | 2         |
| R16-0104 | 3      | 2         |
| R16-0105 | 4      | 3         |
| R16-0106 | 3      | 2         |
| R16-0108 | 3      | 2         |
| R16-0110 | 3      | 2         |

**Independent check, second pass.** The same 50-item sample (offset 1) and a fresh 50 (offset 2),
rated blind by `openai:gpt-5.4-2026-03-05` against the updated guide: exact agreement 29 of 50
and 30 of 50, within one step 50 of 50 in both, nothing two steps apart. Of the 41
disagreements, 32 are on the 1 / 2 line and 9 on the 2 / 3 line. The 1 / 2 line is not yet a
step count ("one routine step with simple numbers" against "at most two steps"): the model rates
single-step and recall items 1 where we tag 2, and some two-step flashcards 2 where we tag 1. Taken
to the lead before the other strands are re-pitched.

### Third pass: the 1 / 2 line counted too, 2026-12-01

The lead made the 1 / 2 line a step count as well (1 = recall or exactly one step; 2 = two steps, or
one step needing a recalled formula or one unit conversion) and ruled that this is the last tuning
round: where the written rule and another rater disagree, the item keeps its rule-based tag.
61 items changed.

| Item     | Before | 1 / 2 rule |
| -------- | ------ | ---------- |
| R1-0110  | 2      | 1          |
| R2-0103  | 2      | 1          |
| R2-0106  | 2      | 1          |
| R2-0107  | 2      | 1          |
| R3-0101  | 2      | 1          |
| R3-0105  | 2      | 1          |
| R3-0106  | 2      | 1          |
| R3-0107  | 2      | 1          |
| R4-0102  | 2      | 1          |
| R4-0103  | 2      | 1          |
| R4-0104  | 2      | 1          |
| R4-0106  | 2      | 1          |
| R4-0107  | 2      | 1          |
| R4-0108  | 2      | 1          |
| R4-0109  | 2      | 1          |
| R5-0105  | 2      | 1          |
| R5-0107  | 2      | 1          |
| R5-0112  | 1      | 2          |
| R5-0113  | 2      | 1          |
| R6-0101  | 2      | 1          |
| R6-0102  | 2      | 1          |
| R6-0103  | 2      | 1          |
| R6-0104  | 2      | 1          |
| R6-0106  | 2      | 1          |
| R6-0111  | 2      | 1          |
| R8-0101  | 2      | 1          |
| R8-0102  | 2      | 1          |
| R8-0103  | 2      | 1          |
| R8-0104  | 2      | 1          |
| R8-0105  | 2      | 1          |
| R8-0106  | 2      | 1          |
| R8-0107  | 2      | 1          |
| R9-0101  | 2      | 1          |
| R10-0107 | 2      | 1          |
| R10-0111 | 2      | 1          |
| R10-0112 | 1      | 2          |
| R11-0108 | 2      | 1          |
| R11-0110 | 2      | 1          |
| R12-0101 | 2      | 1          |
| R12-0104 | 2      | 1          |
| R12-0106 | 2      | 1          |
| R12-0107 | 2      | 1          |
| R12-0108 | 2      | 1          |
| R12-0111 | 2      | 1          |
| R13-0101 | 2      | 1          |
| R13-0107 | 2      | 1          |
| R13-0108 | 2      | 1          |
| R13-0112 | 2      | 1          |
| R14-0106 | 2      | 1          |
| R14-0107 | 2      | 1          |
| R14-0108 | 2      | 1          |
| R14-0110 | 2      | 1          |
| R14-0111 | 1      | 2          |
| R15-0107 | 2      | 1          |
| R15-0108 | 2      | 1          |
| R15-0109 | 1      | 2          |
| R15-0111 | 1      | 2          |
| R16-0108 | 2      | 1          |
| R16-0109 | 2      | 1          |
| R16-0111 | 1      | 2          |
| R16-0112 | 1      | 2          |

**Independent check, third pass.** Same two samples, same model, updated guide: exact agreement
40 of 50 (offset 1) and 42 of 50 (offset 2), within one step 49 of 50 and 50 of 50.

Note on the one item two steps apart: R16-0108 ("a value of 2000 is multiplied by 0.9 every year;
the value after 3 years") is ours 1, model 3. The model counts three multiplications; the rule
takes the shortest routine method, one line (2000 × 0.9³, with the multiplier given), so it is a 1
and keeps that tag.

### Correction: repeated multipliers, 2026-12-01

The lead ruled that applying the same multiplier n times is at least two steps (forming the power,
then multiplying), and that a "recalled formula" is only one on the guide's closed list. Under that
line R16-0108 moves 1 → 2, and the compound-change items that also have to find the multiplier
from a percentage move 2 → 3: R16-0101, R16-0102, R16-0103, R16-0104, R16-0106 and R16-0110. No
other Ratio item used a formula outside the list.

## Probability (P1 to P9), 2026-12-01

Pitched against the guide as it stands after the Ratio rounds (counted 1 / 2 / 3 lines, the closed
list of recalled formulas, repeated multipliers). 67 of 113 items changed: 66 down, one up
(P6-0101, a three-step Venn count). Most of the drop is one-step questions on basic facts
(P(not A), expected frequency, relative frequency, counting outcomes), which are 1s under the
closed list. The four 4s (P8-0104, P8-0107, P9-0107, P9-0115) are taught tree or complement
routines, not a choice of method, so they are 3s.

| Item    | Old | New |
| ------- | --- | --- |
| P1-0101 | 2   | 1   |
| P1-0102 | 2   | 1   |
| P1-0103 | 3   | 1   |
| P1-0105 | 2   | 1   |
| P1-0106 | 3   | 2   |
| P1-0107 | 3   | 2   |
| P2-0102 | 2   | 1   |
| P2-0105 | 3   | 1   |
| P2-0106 | 3   | 1   |
| P2-0107 | 2   | 1   |
| P2-0111 | 3   | 1   |
| P3-0103 | 2   | 1   |
| P3-0106 | 2   | 1   |
| P3-0107 | 3   | 1   |
| P3-0108 | 2   | 1   |
| P3-0112 | 3   | 2   |
| P4-0106 | 2   | 1   |
| P4-0112 | 2   | 1   |
| P5-0101 | 2   | 1   |
| P5-0102 | 2   | 1   |
| P5-0103 | 3   | 1   |
| P5-0105 | 2   | 1   |
| P5-0106 | 2   | 1   |
| P6-0101 | 2   | 3   |
| P6-0102 | 2   | 1   |
| P6-0103 | 2   | 1   |
| P6-0104 | 3   | 1   |
| P6-0106 | 2   | 1   |
| P6-0107 | 2   | 1   |
| P6-0108 | 2   | 1   |
| P6-0109 | 2   | 1   |
| P6-0112 | 2   | 1   |
| P6-0113 | 2   | 1   |
| P6-0114 | 3   | 1   |
| P7-0103 | 3   | 2   |
| P7-0104 | 3   | 2   |
| P7-0105 | 2   | 1   |
| P7-0106 | 3   | 2   |
| P7-0108 | 3   | 2   |
| P8-0101 | 2   | 1   |
| P8-0102 | 2   | 1   |
| P8-0103 | 3   | 2   |
| P8-0104 | 4   | 3   |
| P8-0106 | 3   | 1   |
| P8-0107 | 4   | 3   |
| P8-0108 | 3   | 1   |
| P8-0111 | 2   | 1   |
| P8-0112 | 3   | 1   |
| P8-0113 | 2   | 1   |
| P9-0101 | 3   | 2   |
| P9-0102 | 3   | 1   |
| P9-0103 | 3   | 1   |
| P9-0104 | 3   | 1   |
| P9-0105 | 3   | 1   |
| P9-0106 | 4   | 3   |
| P9-0107 | 4   | 3   |
| P9-0108 | 2   | 1   |
| P9-0109 | 2   | 1   |
| P9-0110 | 2   | 1   |
| P9-0111 | 2   | 1   |
| P9-0112 | 3   | 2   |
| P9-0113 | 2   | 1   |
| P9-0114 | 2   | 1   |
| P9-0115 | 4   | 3   |
| P9-0116 | 3   | 1   |
| P9-0117 | 3   | 1   |
| P9-0118 | 3   | 2   |

**Independent check.** Two samples (offset 1 and offset 2), rated blind by
`openai:gpt-5.4-2026-03-05` against the guide: exact agreement 36 of 50 and 37 of 50, within one
step 49 of 50 and 48 of 50, before the four 4s were moved to 3. With those moved, P8-0104 is
within one step and P8-0107 agrees.

Nearly all the remaining disagreements are the model counting a line with two operations as one
step ("1 − 0.3 − 0.25", "add the frequencies and subtract from 200"); the guide counts each
operation, so those items keep 2. One item stays two steps apart: P4-0104 (probabilities 0.1, 0.3,
x and x; find x) is ours 3, model 1. Forming 0.4 + 2x = 1, subtracting and dividing is three steps
under the rule, so it keeps 3 (lead ruling: the written rule wins).

## Statistics (S1 to S6), 2026-12-01

Pitched against the guide. 51 of 89 items changed (47 down, 4 up).
Most of the drop is recall and reading-off questions (choosing a chart, sampling bias, correlation, reading a quartile), which are 1s. The remaining disagreements are the model counting a line with two operations (add, then divide for a mean) as one step; the guide counts each operation, so those items keep their tags. Nothing is two steps apart.

| Item    | Old | New |
| ------- | --- | --- |
| S1-0101 | 2   | 1   |
| S1-0102 | 2   | 1   |
| S1-0103 | 2   | 1   |
| S1-0104 | 2   | 1   |
| S1-0109 | 1   | 2   |
| S1-0111 | 2   | 1   |
| S1-0112 | 2   | 1   |
| S2-0102 | 3   | 2   |
| S2-0107 | 2   | 1   |
| S2-0108 | 2   | 1   |
| S2-0112 | 2   | 1   |
| S2-0115 | 2   | 1   |
| S2-0117 | 2   | 1   |
| S3-0102 | 3   | 2   |
| S3-0103 | 3   | 1   |
| S3-0104 | 2   | 1   |
| S3-0105 | 2   | 1   |
| S3-0106 | 3   | 1   |
| S3-0107 | 3   | 1   |
| S3-0108 | 2   | 1   |
| S3-0111 | 2   | 1   |
| S3-0112 | 2   | 1   |
| S3-0113 | 3   | 1   |
| S4-0101 | 1   | 2   |
| S4-0106 | 4   | 3   |
| S4-0107 | 2   | 1   |
| S4-0108 | 3   | 1   |
| S4-0109 | 3   | 1   |
| S4-0110 | 3   | 2   |
| S4-0111 | 1   | 2   |
| S4-0114 | 2   | 1   |
| S4-0115 | 3   | 1   |
| S4-0116 | 3   | 2   |
| S4-0117 | 3   | 2   |
| S4-0118 | 4   | 3   |
| S4-0119 | 2   | 1   |
| S5-0101 | 3   | 1   |
| S5-0102 | 2   | 1   |
| S5-0105 | 2   | 3   |
| S5-0106 | 2   | 1   |
| S5-0107 | 2   | 1   |
| S5-0111 | 2   | 1   |
| S5-0112 | 3   | 1   |
| S6-0103 | 2   | 1   |
| S6-0104 | 3   | 1   |
| S6-0107 | 3   | 2   |
| S6-0108 | 3   | 1   |
| S6-0109 | 2   | 1   |
| S6-0113 | 3   | 1   |
| S6-0114 | 3   | 1   |
| S6-0115 | 3   | 1   |

**Independent check.** Two samples (offset 1 and offset 2), rated blind by
`openai:gpt-5.4-2026-03-05` against the guide: exact agreement 41 of 50 and 41 of 50, within one
step 50 of 50 and 50 of 50.

## Geometry and measures (G1 to G25), 2026-12-01

Pitched against the guide. 168 of 289 items changed (157 down, 11 up).
Most of the drop is recall (names, symmetry, congruence conditions, circle and angle facts used in one step), which are 1s. The guide's closed list gains arc length and sector area, the sine and cosine rules and ½ab sin C, and its rearrangement line now says which uses of Pythagoras, trigonometry and the sector formulas are rearrangements. Remaining disagreements are mostly the model counting a two-operation line as one step, or treating a formula printed in the question as recalled; the guide's rule decides both. Two items are two steps apart and keep their tags: G25-0107 (OM for the midpoint of AB; ours 3, model 1) is three steps as taught (AB, half of it, add to OA), and G23-0104 (area of an equilateral triangle from its side; ours 4, model 2) needs the student to choose a method (½ab sin C, or the height by Pythagoras), which is what makes a 4.

| Item     | Old | New |
| -------- | --- | --- |
| G1-0101  | 2   | 1   |
| G1-0102  | 2   | 1   |
| G1-0103  | 2   | 1   |
| G1-0104  | 2   | 1   |
| G1-0105  | 2   | 1   |
| G1-0106  | 2   | 1   |
| G1-0111  | 2   | 1   |
| G2-0101  | 2   | 1   |
| G2-0102  | 2   | 1   |
| G2-0103  | 3   | 1   |
| G2-0104  | 2   | 1   |
| G2-0105  | 2   | 1   |
| G2-0106  | 2   | 1   |
| G2-0107  | 3   | 1   |
| G2-0108  | 2   | 1   |
| G2-0109  | 2   | 1   |
| G2-0110  | 3   | 1   |
| G3-0104  | 2   | 1   |
| G3-0105  | 3   | 1   |
| G3-0106  | 1   | 2   |
| G3-0107  | 2   | 1   |
| G3-0108  | 3   | 2   |
| G3-0109  | 3   | 1   |
| G3-0114  | 2   | 1   |
| G4-0101  | 2   | 1   |
| G4-0102  | 3   | 1   |
| G4-0103  | 3   | 1   |
| G4-0104  | 3   | 1   |
| G4-0105  | 2   | 1   |
| G4-0107  | 3   | 1   |
| G4-0108  | 3   | 1   |
| G4-0111  | 2   | 1   |
| G5-0101  | 2   | 1   |
| G5-0102  | 2   | 1   |
| G5-0103  | 3   | 1   |
| G5-0104  | 3   | 1   |
| G5-0105  | 3   | 1   |
| G5-0106  | 4   | 1   |
| G5-0109  | 2   | 1   |
| G6-0103  | 3   | 2   |
| G6-0104  | 3   | 1   |
| G6-0106  | 3   | 1   |
| G6-0107  | 4   | 1   |
| G6-0108  | 4   | 3   |
| G6-0111  | 2   | 1   |
| G7-0101  | 2   | 1   |
| G7-0102  | 2   | 1   |
| G7-0103  | 3   | 1   |
| G7-0104  | 3   | 1   |
| G7-0105  | 2   | 1   |
| G7-0106  | 2   | 1   |
| G7-0107  | 3   | 1   |
| G7-0108  | 4   | 1   |
| G7-0109  | 3   | 1   |
| G8-0102  | 3   | 2   |
| G8-0104  | 3   | 2   |
| G8-0105  | 4   | 2   |
| G8-0106  | 2   | 1   |
| G8-0107  | 3   | 1   |
| G8-0108  | 3   | 1   |
| G8-0109  | 2   | 1   |
| G8-0110  | 2   | 1   |
| G9-0102  | 2   | 1   |
| G9-0103  | 2   | 1   |
| G9-0107  | 2   | 1   |
| G10-0101 | 3   | 1   |
| G10-0102 | 3   | 2   |
| G10-0103 | 3   | 1   |
| G10-0104 | 3   | 1   |
| G10-0105 | 3   | 2   |
| G10-0106 | 2   | 1   |
| G10-0107 | 4   | 1   |
| G10-0109 | 2   | 1   |
| G11-0103 | 2   | 1   |
| G11-0107 | 2   | 1   |
| G11-0108 | 2   | 1   |
| G11-0110 | 1   | 2   |
| G12-0102 | 2   | 1   |
| G12-0103 | 2   | 1   |
| G12-0104 | 3   | 1   |
| G12-0105 | 3   | 1   |
| G12-0108 | 2   | 1   |
| G13-0101 | 2   | 1   |
| G13-0102 | 2   | 1   |
| G13-0103 | 3   | 1   |
| G13-0104 | 2   | 1   |
| G13-0106 | 3   | 1   |
| G14-0101 | 1   | 2   |
| G14-0102 | 1   | 2   |
| G14-0104 | 3   | 2   |
| G14-0106 | 3   | 2   |
| G14-0109 | 1   | 2   |
| G15-0101 | 3   | 1   |
| G15-0102 | 3   | 1   |
| G15-0104 | 2   | 1   |
| G15-0105 | 2   | 1   |
| G15-0106 | 3   | 2   |
| G15-0107 | 3   | 2   |
| G16-0101 | 1   | 2   |
| G16-0105 | 1   | 2   |
| G16-0106 | 3   | 2   |
| G16-0107 | 3   | 2   |
| G16-0109 | 2   | 1   |
| G16-0110 | 1   | 2   |
| G16-0111 | 1   | 2   |
| G16-0112 | 1   | 2   |
| G17-0105 | 4   | 3   |
| G17-0106 | 3   | 1   |
| G17-0107 | 3   | 1   |
| G17-0108 | 3   | 1   |
| G17-0109 | 3   | 1   |
| G17-0110 | 4   | 3   |
| G17-0114 | 4   | 3   |
| G18-0101 | 3   | 2   |
| G18-0102 | 3   | 2   |
| G18-0103 | 3   | 2   |
| G18-0104 | 4   | 3   |
| G18-0105 | 4   | 3   |
| G18-0106 | 4   | 3   |
| G18-0107 | 2   | 1   |
| G18-0111 | 4   | 3   |
| G18-0112 | 3   | 2   |
| G18-0113 | 2   | 1   |
| G18-0114 | 3   | 1   |
| G18-0115 | 3   | 2   |
| G19-0102 | 3   | 2   |
| G19-0103 | 3   | 2   |
| G19-0105 | 4   | 3   |
| G19-0106 | 4   | 2   |
| G19-0107 | 2   | 1   |
| G19-0109 | 2   | 1   |
| G19-0110 | 2   | 1   |
| G19-0111 | 2   | 1   |
| G19-0112 | 3   | 1   |
| G20-0103 | 3   | 2   |
| G20-0104 | 4   | 3   |
| G20-0107 | 4   | 3   |
| G20-0108 | 4   | 3   |
| G21-0104 | 2   | 1   |
| G21-0105 | 2   | 1   |
| G21-0106 | 2   | 1   |
| G21-0107 | 2   | 1   |
| G21-0109 | 3   | 1   |
| G22-0101 | 4   | 3   |
| G22-0102 | 4   | 3   |
| G22-0104 | 4   | 3   |
| G22-0105 | 4   | 3   |
| G22-0107 | 2   | 1   |
| G22-0108 | 2   | 1   |
| G22-0109 | 2   | 1   |
| G22-0111 | 2   | 1   |
| G22-0112 | 2   | 1   |
| G22-0113 | 4   | 3   |
| G23-0101 | 3   | 2   |
| G23-0102 | 3   | 2   |
| G23-0103 | 4   | 2   |
| G23-0105 | 4   | 3   |
| G23-0106 | 4   | 3   |
| G23-0107 | 2   | 1   |
| G23-0108 | 1   | 2   |
| G23-0111 | 4   | 3   |
| G24-0102 | 2   | 1   |
| G24-0105 | 3   | 2   |
| G24-0106 | 3   | 2   |
| G25-0105 | 3   | 1   |
| G25-0106 | 3   | 1   |
| G25-0107 | 4   | 3   |
| G25-0108 | 3   | 1   |

**Independent check.** Two samples (offset 1 and offset 2), rated blind by
`openai:gpt-5.4-2026-03-05` against the guide: exact agreement 37 of 50 and 41 of 50, within one
step 49 of 50 and 49 of 50.

## Number (N1 to N16), 2026-12-01

Pitched against the guide. 97 of 172 items changed (92 down, 5 up).
The lead ruled on two gaps the Number pass found, now in the guide: times-table facts up to 10 × 10 and the powers of 2, 3, 4 and 5 the DfE content expects pupils to recognise (up to 1000) are not steps on their own; and a closed list of named procedures (prime factorisation, HCF/LCM, long multiplication and division, ordering after conversion) counts two steps per number, so one application is a 2. Two clarifications were also agreed: applying an index law is a step, and rounding to an accuracy is a step. N3-0007 and N6-0001 take the lead's tags (2). Most remaining disagreements are the model counting a two-operation line as one step, or a named procedure as one step; the guide decides both. Two items are two steps apart and keep their tags: N10-0006 (0.1666…, which needs 10x and 100x, a choice of method) and N16-0005 (choosing the upper bound of a and the lower bound of b), both 4s against the model's 2.

| Item     | Old | New |
| -------- | --- | --- |
| N1-0002  | 3   | 2   |
| N1-0003  | 3   | 2   |
| N1-0007  | 3   | 2   |
| N1-0008  | 3   | 1   |
| N2-0002  | 3   | 2   |
| N2-0003  | 4   | 3   |
| N2-0005  | 2   | 1   |
| N2-0006  | 2   | 1   |
| N2-0007  | 2   | 1   |
| N2-0008  | 3   | 1   |
| N2-0009  | 3   | 1   |
| N2-0010  | 3   | 1   |
| N2-0011  | 3   | 2   |
| N3-0001  | 2   | 3   |
| N3-0003  | 3   | 2   |
| N3-0004  | 2   | 1   |
| N3-0006  | 3   | 2   |
| N3-0009  | 3   | 2   |
| N4-0003  | 3   | 2   |
| N4-0004  | 3   | 2   |
| N4-0007  | 4   | 2   |
| N4-0010  | 4   | 3   |
| N4-0012  | 2   | 1   |
| N5-0002  | 3   | 2   |
| N5-0003  | 4   | 3   |
| N5-0004  | 2   | 1   |
| N5-0005  | 3   | 1   |
| N5-0006  | 3   | 1   |
| N6-0002  | 2   | 1   |
| N6-0003  | 3   | 1   |
| N6-0005  | 3   | 1   |
| N6-0006  | 3   | 2   |
| N6-0007  | 2   | 1   |
| N7-0002  | 3   | 2   |
| N7-0003  | 4   | 3   |
| N7-0004  | 4   | 2   |
| N7-0005  | 4   | 3   |
| N7-0006  | 3   | 2   |
| N7-0007  | 3   | 2   |
| N7-0008  | 4   | 3   |
| N8-0001  | 3   | 1   |
| N8-0002  | 3   | 1   |
| N8-0003  | 4   | 3   |
| N8-0004  | 4   | 2   |
| N8-0005  | 4   | 2   |
| N8-0006  | 4   | 2   |
| N8-0007  | 4   | 2   |
| N8-0008  | 3   | 2   |
| N8-0009  | 3   | 2   |
| N8-0010  | 4   | 2   |
| N8-0011  | 2   | 1   |
| N8-0012  | 2   | 1   |
| N8-0013  | 2   | 1   |
| N8-0014  | 4   | 2   |
| N8-0015  | 4   | 2   |
| N9-0001  | 2   | 1   |
| N9-0002  | 2   | 1   |
| N9-0003  | 2   | 1   |
| N9-0006  | 3   | 2   |
| N9-0007  | 2   | 1   |
| N10-0004 | 4   | 3   |
| N10-0005 | 4   | 3   |
| N10-0006 | 5   | 4   |
| N11-0001 | 2   | 1   |
| N11-0002 | 2   | 1   |
| N11-0003 | 2   | 1   |
| N11-0004 | 3   | 1   |
| N11-0005 | 3   | 2   |
| N11-0006 | 3   | 2   |
| N12-0001 | 2   | 1   |
| N12-0002 | 3   | 1   |
| N12-0003 | 3   | 2   |
| N12-0004 | 2   | 1   |
| N12-0005 | 3   | 1   |
| N12-0006 | 3   | 1   |
| N13-0001 | 1   | 2   |
| N13-0002 | 1   | 2   |
| N13-0004 | 3   | 2   |
| N13-0005 | 3   | 2   |
| N13-0006 | 4   | 2   |
| N14-0004 | 3   | 2   |
| N14-0005 | 3   | 2   |
| N14-0006 | 4   | 2   |
| N14-0007 | 1   | 2   |
| N14-0008 | 1   | 2   |
| N15-0001 | 2   | 1   |
| N15-0002 | 2   | 1   |
| N15-0004 | 3   | 2   |
| N15-0005 | 4   | 1   |
| N15-0006 | 3   | 2   |
| N15-0007 | 4   | 2   |
| N16-0001 | 2   | 1   |
| N16-0002 | 2   | 1   |
| N16-0003 | 3   | 1   |
| N16-0004 | 4   | 3   |
| N16-0006 | 5   | 4   |
| N16-0012 | 2   | 1   |

**Independent check.** Two samples (offset 1 and offset 2), rated blind by
`openai:gpt-5.4-2026-03-05` against the guide: exact agreement 36 of 50 and 41 of 50, within one
step 48 of 50 and 50 of 50.

### Times-table facts (rule (a), reading 2), 2026-12-01

The lead's ruling on the Number pass (times-table facts and recognised powers add no step as
plain arithmetic, but an operation on the problem always counts, and evaluating two or more
separate facts then combining them is two steps) moves one Geometry item: G21-0109
("4 sin 90° − 2 cos 0°") 1 → 2. In Number it moves N3-0002, N4-0007, N5-0001, N5-0002, N5-0008, N6-0006,
N11-0005 and N11-0006 from 1 to 2, and N4-0010 and N5-0003 from 2 to 3 (each against the
first reading of the rule; the table above shows the change from the original tag).

## Algebra (A1 to A25), 2026-12-01

Pitched against the guide. 129 of 280 items changed (111 down, 18 up).
Pitched under the guide as closed by the lead after the Number pass (rule (a), reading 2: an operation on the problem always counts, even with times-table arithmetic). Most of the drop is recall and one-operation questions (notation, graph shapes, transformations of graphs, reading a turning point), which are 1s. The main remaining difference is the model counting a whole linear equation, expansion or substitution written on one line as one step ("solve 3(2x − 1) = 21" as a 1), where the guide counts each operation; per the lead, differences with the model are now recorded, not ruled on. Two items are two steps apart: A7-0104 ("f(x) = 4x + 9; find a with f(a) = 1", ours 3, model 1: form the equation, subtract, divide) and A22-0108 ("solve (x − 1)(x − 5) < 0", ours 2, model 4: read the roots, then take the region between them, the taught routine).

| Item     | Old | New |
| -------- | --- | --- |
| A1-0104  | 2   | 1   |
| A1-0107  | 2   | 1   |
| A1-0108  | 2   | 1   |
| A2-0101  | 1   | 2   |
| A2-0103  | 2   | 1   |
| A2-0104  | 3   | 1   |
| A2-0107  | 2   | 1   |
| A2-0111  | 2   | 1   |
| A2-0112  | 2   | 1   |
| A3-0104  | 2   | 1   |
| A3-0107  | 2   | 1   |
| A3-0108  | 2   | 1   |
| A4-0101  | 2   | 3   |
| A4-0103  | 4   | 3   |
| A4-0104  | 3   | 2   |
| A4-0105  | 2   | 1   |
| A4-0106  | 2   | 1   |
| A4-0108  | 2   | 1   |
| A4-0110  | 2   | 1   |
| A4-0111  | 2   | 1   |
| A4-0112  | 2   | 1   |
| A5-0104  | 5   | 4   |
| A5-0105  | 1   | 2   |
| A6-0103  | 3   | 2   |
| A6-0104  | 3   | 2   |
| A7-0102  | 2   | 1   |
| A7-0103  | 2   | 1   |
| A7-0108  | 3   | 2   |
| A7-0109  | 3   | 2   |
| A7-0110  | 3   | 2   |
| A7-0113  | 2   | 1   |
| A8-0103  | 2   | 1   |
| A8-0105  | 2   | 1   |
| A8-0107  | 3   | 1   |
| A9-0104  | 3   | 2   |
| A9-0105  | 2   | 3   |
| A9-0106  | 2   | 1   |
| A9-0107  | 3   | 1   |
| A9-0108  | 3   | 1   |
| A9-0109  | 2   | 1   |
| A9-0112  | 2   | 1   |
| A10-0101 | 2   | 1   |
| A10-0102 | 2   | 1   |
| A10-0103 | 3   | 2   |
| A10-0104 | 2   | 3   |
| A10-0105 | 2   | 1   |
| A10-0106 | 2   | 1   |
| A10-0107 | 2   | 1   |
| A11-0102 | 2   | 1   |
| A11-0104 | 3   | 2   |
| A11-0105 | 2   | 1   |
| A11-0106 | 4   | 3   |
| A11-0110 | 2   | 1   |
| A12-0104 | 2   | 1   |
| A12-0105 | 2   | 1   |
| A12-0106 | 2   | 1   |
| A12-0107 | 2   | 1   |
| A12-0108 | 3   | 1   |
| A12-0111 | 2   | 1   |
| A13-0101 | 2   | 1   |
| A13-0102 | 3   | 1   |
| A13-0103 | 3   | 1   |
| A13-0104 | 2   | 1   |
| A13-0105 | 3   | 2   |
| A13-0106 | 2   | 1   |
| A13-0107 | 3   | 1   |
| A13-0108 | 3   | 1   |
| A13-0109 | 2   | 1   |
| A13-0110 | 2   | 1   |
| A13-0111 | 2   | 1   |
| A14-0102 | 3   | 2   |
| A14-0103 | 2   | 1   |
| A14-0104 | 3   | 2   |
| A14-0105 | 2   | 1   |
| A14-0106 | 3   | 2   |
| A14-0110 | 2   | 1   |
| A15-0103 | 3   | 2   |
| A15-0105 | 3   | 2   |
| A15-0106 | 4   | 3   |
| A15-0109 | 2   | 1   |
| A16-0103 | 2   | 1   |
| A16-0105 | 3   | 2   |
| A16-0111 | 2   | 1   |
| A17-0101 | 1   | 2   |
| A17-0102 | 2   | 3   |
| A17-0103 | 2   | 3   |
| A17-0104 | 2   | 3   |
| A17-0107 | 4   | 3   |
| A18-0105 | 4   | 3   |
| A18-0106 | 3   | 2   |
| A18-0109 | 4   | 3   |
| A18-0111 | 2   | 1   |
| A18-0112 | 2   | 1   |
| A19-0101 | 2   | 3   |
| A19-0103 | 1   | 2   |
| A19-0104 | 2   | 3   |
| A19-0106 | 4   | 3   |
| A19-0107 | 4   | 3   |
| A19-0108 | 1   | 2   |
| A19-0109 | 1   | 2   |
| A20-0101 | 2   | 1   |
| A20-0102 | 3   | 2   |
| A20-0104 | 4   | 2   |
| A20-0106 | 3   | 2   |
| A20-0108 | 2   | 1   |
| A21-0101 | 2   | 3   |
| A21-0103 | 2   | 3   |
| A21-0105 | 3   | 2   |
| A21-0106 | 4   | 3   |
| A21-0107 | 4   | 3   |
| A22-0102 | 3   | 2   |
| A22-0105 | 3   | 2   |
| A22-0107 | 4   | 3   |
| A22-0111 | 2   | 1   |
| A22-0112 | 2   | 1   |
| A23-0101 | 2   | 3   |
| A23-0103 | 3   | 2   |
| A23-0104 | 3   | 2   |
| A23-0105 | 1   | 2   |
| A23-0108 | 3   | 2   |
| A24-0103 | 2   | 1   |
| A24-0107 | 2   | 1   |
| A24-0108 | 3   | 1   |
| A24-0109 | 3   | 2   |
| A25-0102 | 3   | 2   |
| A25-0104 | 4   | 3   |
| A25-0106 | 4   | 3   |
| A25-0107 | 4   | 3   |
| A25-0110 | 2   | 1   |

**Independent check.** Two samples (offset 1 and offset 2), rated blind by
`openai:gpt-5.4-2026-03-05` against the guide: exact agreement 34 of 50 and 37 of 50, within one
step 49 of 50 and 49 of 50 (after the region rule below).

### Rounding is a step (Codex on #556)

A16-0102 (√20, then round to 3 significant figures) and A5-0106 (9π from a given formula, then round
to 1 decimal place) were first lowered to 1, but the guide counts rounding to an accuracy as a step,
so both are two steps and keep their original 2. They are no longer in the table above. No other
Algebra item with a rounded answer is at 1.

### Region, interval or case (lead ruling 2026-12-01)

Deciding a region, interval or case by reasoning (the sign of a quadratic, which root is valid,
which case applies) is a step and puts the item at 3 or above. Applied across every strand: it
moves A22-0106 and A22-0108 (quadratic inequalities, 2 → 3), A20-0105 (a change of sign shows an
interval holds a root, 1 → 3) and A11-0107 (maximum or minimum from the sign of the squared term,
1 → 3). A21-0106 and A21-0107 (reject the root that does not fit the context) were already 3.
Items that say which root to give, error intervals and bounds (a fixed rule, not a case split), and
statistical judgements ("is the dice fair?", "which average is best?") are unchanged. With this,
nothing in Algebra is two steps from the model but A7-0104 and A17-0102 (ours 3, model 1: the
counting difference, recorded).

## Hard items: floor (b), 2026-12-01

Lead ruling: every topic with Higher-only content (a Higher-only learning point, or a DfE statement
that mixes bold and plain text) has at least 2 live items at difficulty 4 or 5. Before this, 32 of
the 37 such topics had fewer than 2 (only 22 items in the whole bank sat at 4 or 5). S4 wrote 71
new items (`<topic>-02xx`), all original, each with a DfE quote and a Pearson location; the floor is
now a test (`scripts/content/tiers.test.mjs`).

Six of them (a19-0201, a22-0202, a24-0202, n8-0201, n8-0202 and n8-0203) are held back in their own draft pull request (lead ruling 2026-12-01 on #587): their answers are a surd or a pair of inequalities, which the app compares as text, so a correct equivalent form ("-2 + 6√5" for "6√5 - 2") would be marked wrong. They wait for equivalence-aware marking in `packages/core`. Until then a19, a22 and a24 have 1 hard item and n8 has none; the floor test lists these four topics as held and fails once any of them meets the floor again.

**How they were pitched.** Each was rated blind by `openai:gpt-5.4-2026-03-05` against this guide,
never seeing our tag, and anything it put below 4 was looked at again under the written rule.

- Round 1 (61 items): the model put 38 below 4. Most were routine chains with the method given, so
  all 38 were rewritten to need a method choice or two connected ideas.
- Round 2 (38 rewrites): the model put 18 below 4. Ten are level 3 under the rule (one idea,
  routine steps) and stay in the bank at 3: a14-0201, a25-0202, g7-0201, n6-0201, n7-0201,
  n7-0202, n8-0201, r16-0202, s4-0201 and s4-0202. Seven tags of 5 came down to 4
  (a19-0201, g19-0202, g25-0202, r13-0201, r15-0201, r16-0201 and n8-0202: none is a long chain).
- Round 3 (10 new items for the gaps): the model agreed on 6.

**Recorded differences (the rule wins).** Twelve items stay at 4 where the model said 3, because
each connects two ideas under the guide's level 4 ("chooses the method or connects two ideas"):

| Item     | Ours | Model | Why it is a 4 under the rule                                          |
| -------- | ---- | ----- | --------------------------------------------------------------------- |
| a12-0202 | 4    | 3     | the range of the cosine graph, then simultaneous equations            |
| a13-0202 | 4    | 3     | completing the square, then the direction of a translation            |
| g19-0201 | 4    | 3     | spots that the cut-off cone and the whole cone are similar, subtracts |
| g20-0202 | 4    | 3     | Pythagoras in the plane, then trigonometry in a vertical triangle     |
| g23-0201 | 4    | 3     | the area formula rearranged for a side, then the cosine rule          |
| n6-0203  | 4    | 3     | chooses a common power to compare three roots                         |
| n7-0204  | 4    | 3     | index laws, then simultaneous equations                               |
| n8-0202  | 4    | 3     | rationalises a denominator, then uses it for a perimeter              |
| n8-0203  | 4    | 3     | matches rational and surd parts of an expansion                       |
| r12-0202 | 4    | 3     | same metal so mass follows volume, then the volume scale factor       |
| r15-0202 | 4    | 3     | average rate as an expression in t, then solves for t                 |
| s4-0204  | 4    | 3     | the median and the mean linked by an equation                         |

Final: 61 items at 4 and 10 at 3; the model rates 49 of the 61 at 4 or above.

### Blind-answer triage of the hard items (lead ruling 2026-12-01)

42 of the 71 hard items failed the blind answer (one run each, by OpenAI). Every run is kept as recorded; none was re-run for a pass. Each failing item was solved again by hand, and every item with a `verify` calculation now carries a `maths-engine` record naming the calculation the engine checked (63 items, all pass), so an individual reviewer can confirm the answer quickly.

| Finding                                                                  | Items                                                                                                                                                                                                                                                                                                                                                          | Action                                                                                                                                                                                                                    |
| ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Item correct, blind model wrong (engine-checked)                         | a11-0201, a14-0203, a15-0201, a18-0201, a18-0202, a19-0201, a19-0202, a22-0201, a24-0202, a25-0202, a25-0203, a4-0201, a4-0202, a7-0201, a9-0201, a9-0202, g19-0202, g20-0201, g22-0201, g23-0201, n5-0201, n5-0202, n7-0201, n7-0204, n8-0201, n8-0202, p9-0202, r12-0201, r16-0201, r16-0202, r16-0203, s3-0201, s3-0202, s4-0201, s4-0202, s4-0203, s4-0204 | None; the blind fail stands, for individual review                                                                                                                                                                        |
| Item correct, blind model wrong (no engine calculation; checked by hand) | g7-0202 (centre (3, 1) from A' = C + k(A − C), k = −2), n6-0202 (30⁴ = 810 000 > 80³ = 512 000, so ∛30 is larger)                                                                                                                                                                                                                                              | None; for individual review                                                                                                                                                                                               |
| Model answer correct, the check could not read it                        | a22-0202 (answer written in LaTeX), n8-0203 (answer "2 + sqrt(3) cm" not accepted with its unit)                                                                                                                                                                                                                                                               | None to the item; the n8-0203 unit case was a blind-check gap, now fixed in `scripts/verify/blind-answer.mjs` (the item's own unit is dropped before an exact compare)                                                    |
| Wording invited a different answer form                                  | n7-0202 ("write as a single power of 2" invited 2^(…), the answer is the power)                                                                                                                                                                                                                                                                                | Reworded to "8x^2/√y = 2^k. Work out k in terms of p and q." (answer subject k); blind answer re-run on the new wording passes; its two-run review split (one run flags the index laws as unbacked) and is recorded as is |

The hard items have no wrong answers. Most blind failures are the blind model getting a hard question wrong, which is what level 4 and 5 items are expected to do now and then; they go to individual review rather than batches.

a20-0201 (iterates corrected to 2.0801, 2.1105, 2.1218) was checked again on the corrected version: the blind answer passes; both review runs flag "a root near x = 2.1" in the question as an unbacked claim. It now declares that root as a fact proved by the engine's `sign_change` kind (a root between 2.05 and 2.15, engine pass). The review was run again, once, and both runs still fail: run 1 calls the claim that x = (x^3 + 1)/5 "moves to the other root near 0.2" a factual error, but that iteration settles at 0.2016397, which is the root of x^3 - 5x + 1 = 0 (sympy nsolve: 0.2016397), so that finding is wrong; both runs also flag the iterate values and "all four are rearrangements" as unbacked computations. a20-0201 goes to individual review with these notes.
