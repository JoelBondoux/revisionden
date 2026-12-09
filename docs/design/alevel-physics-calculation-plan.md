# A-Level Physics: which calculation question types to build first (plan, S9)

> Plan only (S9, 2026-12-09). Nothing here is built. `services/maths` is not changed: answer-marking
> code is on a review hold until the usual reviewer is back (about 07:30Z on 2026-12-10). Line
> numbers are those of `docs/drafts/alevel-physics-equations-constants.md`; references are leaves
> of `content/topic-trees/alevel-physics-aqa.json`.

## What is reused as it stands

The GCSE physics templates (`services/maths/app/templates/gcse_physics.py`, `docs/TEMPLATES.md`)
already give everything a first A-Level batch needs:

- **One relation, three questions.** A `Relation` of the form y = a × b makes three templates:
  find y (substitute) and find a or b (rearrange). Five items per template.
- **The equation is never typed in a template.** Each item names a standard result in
  `relies_on`, so it cannot be verified before the result is.
- **Two independent answers.** The maths engine works the item's `verify` expression; `recheck`
  reads the numbers back out of the question text and works the answer by another route.
- **Exact arithmetic.** Whole numbers or one decimal place held as fractions; no floats, no
  rounding; every draw is walked, so no question can divide by zero.
- **The units check** (`scripts/verify/exact/units.mjs`) and the quote check on every item.
- The A-Level Maths engine checks, where they have merged, for the later batches (several of
  S6's are still in review).

## What must exist before any batch

1. **Standard results for A-Level Physics** (`content/standard-results/alevel-physics.json`),
   made from the equation list once the lead has recorded the owner's sign-off. Until then
   every item would be a draft with nothing to rely on.
2. **The lead's rulings** on the open questions in the equation list (GCSE citation for Part B,
   the definition route for Part D, rounding of constants).
3. **The review hold lifted** for any change in `services/maths`.

## Order of building

Chosen so that each batch needs one new thing at most, and the first batches rest only on
equations the DfE A-level document writes out (Part A).

| Batch | Question type                                       | Equations (list line)                        | Leaves                                      | Level   | New engine work                                                                                                     |
| ----- | --------------------------------------------------- | -------------------------------------------- | ------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------- |
| 0     | Unit prefix conversions (mm to m, kJ to J, µC to C) | none; prefixes from BIPM SI Brochure Table 7 | DfE-A3.37.1, DfE-A6c.C.0.1                  | AS      | None for whole-number results; a "prefix" result per prefix, cited to BIPM                                          |
| 1     | y = a × b, three ways each                          | F = ma (1), p = mv (10), I = Δq/Δt (5)       | DfE-A3.39.2.1, 39.4.3, 41.1.1, C.2.2, C.2.3 | AS      | None. Same `Relation` class, a new course `alevel-physics`, A-Level contexts and number ranges                      |
| 2     | Constant-acceleration equations                     | v = u + at (11), s = ut + ½at² (12)          | DfE-A3.39.1.1, C.2.4                        | AS      | A relation with a sum (v = u + at) and one with a square; finding t in line 12 is a quadratic, left to a later step |
| 3     | Three factors                                       | energy = mcΔθ (7)                            | DfE-A3.43.2.2                               | A-Level | y = a × b × c (already planned for GCSE's "three factors"); share that work                                         |
| 4     | Squares and division                                | F = mv²/r = mrω² (2), a = −ω²x (3)           | DfE-A3.39.5.2, 39.6.2                       | A-Level | Squared terms with answers kept exact by choosing numbers; the sign in line 3 asked as a direction                  |
| 5     | Standard form and constants                         | pV = NkT (6), E = mc² (8)                    | DfE-A3.43.1.1, 44.3.2, C.0.2                | A-Level | Numbers in standard form, and **answers to a stated number of significant figures**: a new rule                     |
| 6     | Exponentials and cosine                             | N = N₀e^(−λt) (13), x = A cos ωt (4)         | DfE-A3.44.2.4, 39.6.2, C.0.5, C.0.6         | A-Level | Rounded answers from a calculator function; radians                                                                 |

Rough size: batches 0 and 1 are about 15 templates and 75 draft items, with no new engine code
beyond registering the course. Batches 2 to 4 are about 20 templates. Batches 5 and 6 wait for
the rounding rule.

## Decisions the later batches need (for the lead)

1. **Rounding.** GCSE physics items are exact and never rounded. From batch 5, A-Level answers
   are long decimals. A rule is needed: how many significant figures a question asks for, and
   what range of typed answers is marked right. This is marking behaviour, so it needs the
   usual code review and an owner-visible rule in `docs/PRODUCT_RULES.md`.
2. **Constants in questions.** Proposal: the question states the value to use ("Use
   k = 1.38 × 10⁻²³ J K⁻¹"), as GCSE does for g, and relies on the constant's standard result
   for the value. No template types a constant.
3. **Units for new quantities.** The units checker would need kinds for angular velocity,
   specific heat capacity and a few others. That file is outside S9's paths; it is a request to
   its owner when batch 3 is planned in detail.
4. **AS or A-Level only.** Items inherit their leaf's level from the tree's `a_level_only`
   flag (S5, #754). The tree does not set it yet, and a person must check the flags first
   (`docs/design/alevel-physics-topic-map.md`).

## Not in the first batches

- Anything in Part D of the equation list (fields, capacitors, materials, photons), until the
  lead rules on the definition route and the owner approves each line.
- Graph questions (lines 15 and 16, and most of the C.3 skills): they need diagrams.
- Uncertainties (C.1.5) and estimation: no equation to rest on; a separate design.
- Practical-skills and recall or explain questions: not calculations.
- Board-specific content and optional topics: not in the topic map.

## Checks on every item, as for GCSE

Grounded-writing, maths engine, recheck, units, quote check (the leaf's DfE line and the
equation's citation). The blind-answer and adversarial review model checks cost money and run
only on the lead's go-ahead. Nothing is released without the owner's template approval.
