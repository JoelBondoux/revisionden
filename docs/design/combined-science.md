# Design note: GCSE Combined Science alongside the three separate sciences

Status: **proposal; the content part is built** (S8, 2026-12-09: the subject entry and the one
Combined-only biology leaf; the schema is S5's, #712; the app's views are not built). It follows the owner's
decision of 2026-12-08, recorded by the lead: **"Offer combined and separate."** So RevisionDen
offers GCSE Combined Science and GCSE Biology, Chemistry and Physics. The standing limits of
decision 0014 still hold: DfE first, no AQA document is read, no paid checks on science items.

## What exists today

- Three topic trees built from the DfE subject content: Physics, Chemistry, Biology
  (`content/topic-trees/gcse-*-aqa.json`). Each leaf, and each learning point, that is in the DfE
  single-science document but not in the DfE combined-science document carries
  `separate_only: true`.
- Onboarding already lists Combined Science as a tiered GCSE (`packages/core/src/onboarding.ts`,
  id `combined-science`). There is no content subject for it, and the app does not read
  `separate_only`.

| Tree      | Leaves | In Combined | Separate only | Higher-only leaves in Combined |
| --------- | ------ | ----------- | ------------- | ------------------------------ |
| Physics   | 123    | 87          | 36            | 12                             |
| Chemistry | 161    | 118         | 43            | 15                             |
| Biology   | 143    | 107         | 36            | 8                              |
| Total     | 427    | 312         | 115           | 35                             |

The table counts the single-science document's bullets. Since 2026-12-09 the Biology tree has a
144th leaf, the Combined-only one described below, so the Combined view is 313 leaves.

Two leaves stay in Combined but lose a learning point (one in Physics, DfE-P3.3.3; one in
Chemistry, DfE-C2.5.4). Thirty-five sections or sub-sections are wholly separate only (for example Space physics
and Organic chemistry), so they vanish from the Combined view rather than showing empty.

One known gap: the DfE combined document has one biology maths bullet (percentiles, under
Ecosystems) with no twin in the single-science document. The Combined view needs that one leaf
added to the Biology tree, marked as Combined's own, or left out on purpose. Proposal: add it as
a leaf with a new flag `combined_only: true`, cited to the DfE combined document. Done on
2026-12-09: leaf `gcse-biology-6-6-7`.

## Proposal

### 1. How a pupil picks

No new question. The parent (or pupil) already picks subjects in onboarding. They pick **either**
Combined Science **or** any of Biology, Chemistry, Physics. The app should stop them picking both
at once, with one plain line: "Combined Science already covers Biology, Chemistry and Physics.
Pick it, or pick the separate sciences." Switching later is a normal subject change.

Progress should survive a switch: a pupil who moves from Combined to separate sciences (or back)
keeps their history on the shared topics, because both views use the same topics and items.

### 2. How the Combined view is made

One rule, applied wherever the app lists topics, learning points or items for a Combined pupil:

> Take the three science trees. Drop every leaf marked `separate_only`. Drop every learning point
> marked `separate_only`. Drop any section left with no leaves. Keep the DfE order: Biology, then
> Chemistry, then Physics, each as a top-level group.

An item belongs to the Combined view when its topic is kept and its learning point (if it names
one) is kept. Nothing is copied: there is no fourth tree, no duplicate items and no second set of
checks. A question checked once serves both courses.

This mirrors how Higher-only content already works (`tierMarks` in
`apps/api/src/learning/content-sync.ts` turns tree flags into a per-item mark), so the same shape
can carry a "separate only" mark per item.

Shared facts follow the same rule. Five of the 28 physics equations are not in the DfE
combined-science appendix (moment, pressure, transformer turns ratio, gas pressure × volume,
liquid column pressure). Their items sit on separate-only leaves, so the rule already hides them;
the equation sheet shown to a Combined pupil should hide them too.

### 3. The subject entry

Proposed `content/subjects/gcse-combined-science.json`:

```json
{
  "id": "gcse-combined-science",
  "name": "Combined Science",
  "level": "GCSE",
  "draws_on": ["gcse-biology", "gcse-chemistry", "gcse-physics"],
  "boards": [{ "board": "aqa", "spec_code": "8464", "tiers": ["foundation", "higher"] }]
}
```

- `draws_on` is new. It says "this subject has no tree of its own; build its view from these
  subjects' trees with the rule above".
- **The specification code is 8464 and the AQA course is "Combined Science: Trilogy".** Both were
  supplied by the owner by hand on 2026-12-08 ("Combined Science: Trilogy, 8464 is correct", given
  to the lead). No AQA document was read by any session to get them, the same way AQA section
  numbers are handled. The subject keeps the plain name "Combined Science" in the product; the
  course name is recorded here so it is clear which AQA combined course is meant.
- Tiers: Foundation and Higher, as onboarding already says.

### 4. Grades and tiers: what Ofqual says

Read on gov.uk on 2026-12-08 (Open Government Licence v3.0). These are Ofqual's rules for every
exam board, so they hold whatever AQA's own document says.

**One tier for the whole qualification.** A Combined Science pupil sits Foundation or Higher
across all of it, never a mix:

> "An awarding organisation must ensure that each Learner is permitted to take assessments in
> either the foundation tier or the higher tier only."

**Paired grades, different ranges by tier.**

> "A Learner who takes foundation tier assessments must be awarded a grade within the range of
> 1-1 to 5-5, or be unclassified."
>
> "A Learner who takes higher tier assessments must be awarded a grade within the range of 4-4
> to 9-9, or be unclassified. However, if the mark achieved by such a Learner is a small number
> of marks below the lower 4-4 grade boundary, that Learner may be awarded a grade 4-3."

Source for the three quotes: Ofqual, "GCSE Subject Level Conditions and Requirements for
Combined Science", Ofqual/15/5685, July 2015, "Tiering requirements – GCSE Qualifications in
Combined Science", paragraphs 3, 6 and 7 (printed page 18; PDF page 19).
<https://assets.publishing.service.gov.uk/media/5d35b71aed915d0d083f29b7/gcse-subject-level-conditions-and-requirements-for-combined-science.pdf>
(SHA-256 `ff58cd4e87e3501baf741f8467caa345993d01d0afc2a219c96c0ced105880bd`).

**The full scale has 17 grades.**

> "9-9, 9-8, 8-8, 8-7, 7-7, 7-6, 6-6, 6-5, 5-5, 5-4, 4-4, 4-3, 3-3, 3-2, 2-2, 2-1, 1-1"

Source: Ofqual, "GCSE (9 to 1) Qualification Level Conditions and Requirements" (web page,
updated 14 July 2026), "Specified levels of attainment for GCSE double award qualifications".
<https://www.gov.uk/government/publications/gcse-9-to-1-qualification-level-conditions/gcse-9-to-1-qualification-level-conditions-and-requirements>
That section is about "GCSE double award qualifications". The Combined Science document does
not use the words "double award", but it gives Combined Science grades in exactly this paired
form, so this is the scale they come from.

What follows for RevisionDen:

| Tier       | Grades a pupil can get (highest first)                                                                    |
| ---------- | --------------------------------------------------------------------------------------------------------- |
| Foundation | 5-5, 5-4, 4-4, 4-3, 3-3, 3-2, 2-2, 2-1, 1-1, or unclassified                                              |
| Higher     | 9-9, 9-8, 8-8, 8-7, 7-7, 7-6, 6-6, 6-5, 5-5, 5-4, 4-4, or unclassified; 4-3 only as the allowed near miss |

- Onboarding's single tier for Combined Science is right; no per-science tier is needed.
- Target grades for Combined need the paired scale above, not the 9 to 1 scale. The Foundation
  and Higher lists in the table are read off Ofqual's ranges and its 17-grade list.
- Higher-tier questions are aimed at grades 4 to 9 and Foundation at grades 1 to 5 (paragraphs 4
  and 5 of the same tiering requirements).

### 5. Still not known

- Nothing about the course name or code: the owner supplied both by hand (section 3).
- **AQA section numbers** stay empty until the owner supplies them by hand (decision 0014).

## What others would need to change (not done here)

Listed for the lead to route. None of this is in S8's lane.

| Area                                                          | Change                                                                                                                                                         |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Content schemas and validator (S5)                            | Allow `draws_on` on a subject and `combined_only` on a leaf; a subject with `draws_on` needs no tree of its own; refuse an item on a tree-less subject.        |
| API content sync (F)                                          | Carry a "separate only" mark per topic, learning point and item, like the Higher-only mark; serve the Combined view by filtering with the rule in section 2.   |
| API enrolment (F)                                             | Map the onboarding id `combined-science` to `gcse-combined-science`; refuse Combined together with a separate science for the same child.                      |
| Web onboarding and subject picker (W)                         | Show the "pick one or the other" line; grey out the clashing choices.                                                                                          |
| Web map, practice, equation sheet (W)                         | Group a Combined pupil's map as Biology, Chemistry, Physics; hide separate-only topics, learning points, items and equations.                                  |
| Target grades (owner of `packages/core/src/target-grades.ts`) | Add the Combined paired scale by tier (section 4), cited to the two Ofqual documents.                                                                          |
| S8 (after the above is agreed)                                | Add the subject entry, the one Combined-only biology leaf, and tests that the Combined view has 312 leaves plus that one and never shows a separate-only item. |

## Checks to add when it is built

- The Combined view of each tree has exactly the leaf counts in the table above.
- No item on a `separate_only` leaf or learning point is ever returned for a Combined pupil.
- A pupil cannot hold Combined Science and a separate science at once.
- Progress on a shared topic is the same record under either course.
