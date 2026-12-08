# Design note: GCSE Combined Science alongside the three separate sciences

Status: **proposal, docs only** (S8, 2026-12-08). Nothing here is built. It follows the owner's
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

Two leaves stay in Combined but lose a learning point (one in Physics, DfE-P3.3.3; one in
Chemistry, DfE-C2.5.4). Thirty-five sections or sub-sections are wholly separate only (for example Space physics
and Organic chemistry), so they vanish from the Combined view rather than showing empty.

One known gap: the DfE combined document has one biology maths bullet (percentiles, under
Ecosystems) with no twin in the single-science document. The Combined view needs that one leaf
added to the Biology tree, marked as Combined's own, or left out on purpose. Proposal: add it as
a leaf with a new flag `combined_only: true`, cited to the DfE combined document.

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
  "boards": [{ "board": "aqa", "spec_code": "TO CONFIRM", "tiers": ["foundation", "higher"] }]
}
```

- `draws_on` is new. It says "this subject has no tree of its own; build its view from these
  subjects' trees with the rule above".
- **The specification code is not filled in.** The schema needs one, and the only place it is
  stated is AQA's own material, which no session reads. The owner (or the lead, from the owner)
  supplies it by hand, the same way AQA section numbers are handled. The owner should also say
  which AQA combined course is meant, since the earlier notes say "Trilogy".
- Tiers: Foundation and Higher, as onboarding already says.

### 4. Not decided here (needs a source or the owner)

- **Grades.** Combined Science is graded differently from a single GCSE. The two DfE documents do
  not say how. Target grades for Combined need an Ofqual document on gov.uk (readable, not yet
  read) before `packages/core/src/target-grades.ts` gets a Combined scale. Until then, no target
  grade for Combined.
- **Tier per science.** Whether a Combined pupil takes one tier across all three sciences is a
  board rule. Proposal: one tier for the whole subject, as onboarding does now; the owner confirms.
- **The specification code** and course name, as above.

## What others would need to change (not done here)

Listed for the lead to route. None of this is in S8's lane.

| Area                                                          | Change                                                                                                                                                         |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Content schemas and validator (S5)                            | Allow `draws_on` on a subject and `combined_only` on a leaf; a subject with `draws_on` needs no tree of its own; refuse an item on a tree-less subject.        |
| API content sync (F)                                          | Carry a "separate only" mark per topic, learning point and item, like the Higher-only mark; serve the Combined view by filtering with the rule in section 2.   |
| API enrolment (F)                                             | Map the onboarding id `combined-science` to `gcse-combined-science`; refuse Combined together with a separate science for the same child.                      |
| Web onboarding and subject picker (W)                         | Show the "pick one or the other" line; grey out the clashing choices.                                                                                          |
| Web map, practice, equation sheet (W)                         | Group a Combined pupil's map as Biology, Chemistry, Physics; hide separate-only topics, learning points, items and equations.                                  |
| Target grades (owner of `packages/core/src/target-grades.ts`) | Add a Combined scale once the Ofqual source is read and cited.                                                                                                 |
| S8 (after the above is agreed)                                | Add the subject entry, the one Combined-only biology leaf, and tests that the Combined view has 312 leaves plus that one and never shows a separate-only item. |

## Checks to add when it is built

- The Combined view of each tree has exactly the leaf counts in the table above.
- No item on a `separate_only` leaf or learning point is ever returned for a Combined pupil.
- A pupil cannot hold Combined Science and a separate science at once.
- Progress on a shared topic is the same record under either course.
