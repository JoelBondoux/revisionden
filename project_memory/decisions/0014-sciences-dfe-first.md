# 0014: GCSE sciences are built from the DfE subject content first; no AQA document is read

- Status: lead ruling, 2026-12-08 (relayed to workstream S8). Not an owner decision: the owner
  may later ask AQA for permission or supply AQA's section numbers by hand.
- Date: 2026-12-08

## Context

The target board for GCSE Biology, Chemistry, Physics and Combined Science is AQA. AQA's terms
(`docs/research/aqa-terms-2026-12.md`, read 2026-12-08) forbid AQA material in or on a work any
part of which is AI-generated, permit no reproduction without written permission, and allow
downloading only for personal non-commercial or school use. RevisionDen's content is written in
AI working sessions. Whether citing section numbers alone counts as use of AQA material is a
legal question that is still open (`project_memory/operations/contradictions.md`).

## Decision

- **No AQA document.** No session downloads, reads, quotes, stores or machine-processes any AQA
  specification, question paper or mark scheme.
- **DfE first.** The science topic trees are built from the DfE GCSE subject content (Open
  Government Licence v3.0): one leaf per DfE bullet, RevisionDen's own titles, and the DfE bullet
  as the quoted citation. `spec_ref` is our own numbering of the DfE document order (for example
  `DfE-P3.2.2`), never a board number.
- **AQA section numbers stay empty.** Each leaf has an optional `board_spec_ref` list, empty for
  now. Only a person fills it (the owner, by hand or after AQA's answer).
- **Combined or separate.** A leaf, or a learning point, that is in the DfE single-science
  document but not in the DfE combined-science document is marked `separate_only`. The separate
  science trees are the full set. Build for both until the owner says which the family takes.
- **Higher-only flags are provisional.** They come from the DfE's underlining, read from the
  page drawings. Every flag is listed in `docs/SCIENCE_TIER_SIGNOFF.md` for a person's check.
  Until then the tree says `tier_flags: "provisional"` and the validator refuses a verified item
  in that tree.

## Consequences

- `content/schemas/topic-tree.schema.json` gains `tier_flags`, `separate_only` (leaf and learning
  point) and `board_spec_ref`; `scripts/content/validate.mjs` enforces the draft-only rule.
- `scripts/content/gcse-sciences.test.mjs` fails if a science tree cites anything but the DfE
  document, fills `board_spec_ref`, or mentions an AQA web address.
- The app does not yet read `separate_only`; a Combined Science subject that draws on the three
  trees still needs designing (not built).
- Still to do outside S8: the validator's location-only rule and the quote checker's host list do
  not yet name AQA (routed to S5 by the lead).
