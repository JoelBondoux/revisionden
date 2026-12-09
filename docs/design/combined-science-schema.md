# Design note: content schema for Combined Science

Status: **agreed design, docs only** (S5, 2026-12-08; lead rulings 2026-12-08 in section 6). Sections 1 and 2 (schema and validator rules) are built in #712 (`content/schemas`, `scripts/content/validate.mjs`); the views (section 3) and sections 4 and 5 are for F, W and S8. It answers the S5 row of
"What others would need to change" in `docs/design/combined-science.md` (S8, #678 and #681), which
this note assumes: one Combined view drawn from the three science trees, Trilogy 8464 shown as
"Combined Science", one tier for the whole qualification, paired grades 1-1 to 9-9, and Combined
or separate sciences, never both.

## Summary

Two new optional fields and one new optional block. No existing file changes until S8 adds the
Combined subject and its one Combined-only leaf.

| Where                  | New field                | Meaning                                                                            |
| ---------------------- | ------------------------ | ---------------------------------------------------------------------------------- |
| Subject                | `draws_on`               | This subject has no tree of its own; its view is built from these subjects' trees. |
| Subject                | `award` (optional)       | `"single"` (default) or `"double"`; tells grading code to use the paired scale.    |
| Topic tree             | `combined_specification` | The DfE combined-science document, which Combined-only topics cite.                |
| Topic node (any level) | `combined_only`          | In Combined Science but in no separate science; hidden from the separate view.     |

## 1. Subject: `draws_on`

```json
{
  "id": "gcse-combined-science",
  "name": "Combined Science",
  "level": "GCSE",
  "award": "double",
  "draws_on": ["gcse-biology", "gcse-chemistry", "gcse-physics"],
  "boards": [{ "board": "aqa", "spec_code": "8464", "tiers": ["foundation", "higher"] }]
}
```

Schema: `draws_on` is an array of subject ids, at least 2, no repeats. Its order is the display
order of the top-level groups (Biology, Chemistry, Physics, as the DfE orders them).

Validator rules (`scripts/content/validate.mjs`, link checks):

1. Every id in `draws_on` is an existing subject, at the same `level`, and is not the subject
   itself.
2. No chains: a subject named in `draws_on` has no `draws_on` of its own. One level only, so the
   view rule stays one filter and there are no cycles to detect.
3. A subject with `draws_on` has **no topic tree**. A tree whose `subject` has `draws_on` is an
   error. Items point at topics, not subjects, so this also means no item can sit on the Combined
   subject directly; every Combined item is an item of one of the three trees.
4. For each board the subject lists, every drawn-on subject has a tree for that board.
5. Tiers: each board's `tiers` on the Combined subject is a subset of the drawn-on subjects'
   `tiers` for that board. (All four list Foundation and Higher today.)

`award: "double"` is optional and only says which grade scale applies; the scale itself stays
with the owner of `packages/core/src/target-grades.ts`, cited to Ofqual as the design note says.
Lead ruling: keep `award` as an explicit field, and never key behaviour off a subject id.

The AQA course title ("Combined Science: Trilogy") is not a field. It is recorded in the design note and
the subject's `name` stays "Combined Science". If the product ever needs to show it, a
`boards[].course` string is the natural place; not proposed now.

## 2. Topic node: `combined_only`

The DfE combined document has one biology maths bullet with no twin in the single-science
document (design note, "One known gap"). It goes into the Biology tree as a node with
`combined_only: true`.

Schema: `combined_only` is an optional boolean on a topic node at any level, as `separate_only`
already is. It is not added to learning points (no case needs it yet).

Validator rules:

1. `combined_only` and `separate_only` never both apply to a node: not on the same node, and not
   with one on a node and the other on an ancestor.
2. A tree may hold `combined_only` nodes only if its subject is named in some subject's
   `draws_on`.
3. A tree with any `combined_only` node must carry `combined_specification` (same shape as
   `specification`: code, title, url, version), and every `combined_only` leaf has at least one
   citation whose `url` is that document. The quote check then verifies the bullet against the
   combined document, not the single-science one.
4. A learning point under a `combined_only` node may not be `separate_only`.

## 3. The two views, stated once

The design note gives the Combined rule. Adding `combined_only` needs its mirror for the separate
view, or a separate Biology pupil would start seeing the new leaf.

- **Combined view** of a drawn-on tree: drop every `separate_only` node and learning point, drop
  sections left empty.
- **Separate view** of a tree: drop every `combined_only` node, drop sections left empty.
- An item is in a view when its topic and, if it names one, its learning point are in that view.

Topic ids, item ids and progress records are the same in both views. A topic keeps its own
subject (`gcse-biology`, and so on) even when shown under Combined, which is what lets progress
survive a switch.

## 4. Migration impact

- **Content files:** none until S8 adds the subject file and the leaf. Both schemas have
  `additionalProperties: false`, so the schema change must land first.
- **Order matters:** schema and validator (S5), then F's separate-view filter for `combined_only`,
  then S8's leaf. If the leaf lands before F filters, separate Biology shows a Combined-only topic.
- **Database:** no new topic rows for Combined; one new subject row if content sync writes
  subjects (F to confirm). Topics under Combined keep their existing `subject_id`.
- **Validator counts:** a test that the Combined view has 87 Physics, 118 Chemistry and 107
  Biology leaves (312), plus the one Combined-only leaf once added, and that the separate view
  of Biology loses exactly that leaf. These numbers come from the design note's table.

## 5. What F and W need from it

**F (API):**

- Read `draws_on`. For a Combined enrolment, list topics, learning points and items from the
  drawn-on subjects' trees with the Combined filter; for a separate enrolment, apply the separate
  filter.
- Carry per-topic and per-learning-point marks in content sync, as `tierMarks` does for Higher:
  `separateOnly` (topic or any ancestor, or the learning point) and `combinedOnly` (topic or any
  ancestor).
- Map onboarding id `combined-science` to `gcse-combined-science`; refuse an enrolment that holds
  a subject with `draws_on` together with any subject in its `draws_on`. The rule reads from the
  data, so a later combined course needs no new code.
- One tier per Combined enrolment, applied to all three trees.

**W (web):**

- Group a Combined map by `draws_on` order, one top-level group per drawn-on subject, using each
  subject's `name`.
- Picker: disable the clashing choices using the same `draws_on` relation, with the design note's
  line.
- Equation sheet: hide equations whose items sit only on separate-only topics. That needs an
  equation-to-topic link, which is not in the schema today; S8's equation list is the place, not
  this change.
- Target grades: use the paired scale when `award` is `"double"`.

## 6. Lead rulings (2026-12-08)

1. Keep the explicit, optional `award: "double"`. Code never keys behaviour off a subject id.
2. `combined_only` stays on topic nodes only; it is added to learning points later, when a case
   needs it.
3. Keep the rule that every subject, one with `draws_on` included, lists at least one board.

Nothing in #678 or #681 blocks this. One thing I could not check from here: the design note
places the Combined-only biology bullet under Ecosystems. That is S8's to confirm against the
DfE combined document when adding the leaf.
