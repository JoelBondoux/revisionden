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
  trees is proposed in `docs/design/combined-science.md` (not built).
- Done by S5 the same day (#636): the validator rejects a quoted AQA citation and `aqa.org.uk`
  is not among the quote checker's hosts.

## Update, 2026-12-08: the owner offers both courses

Owner decision, given in the lead session and relayed to S8: **"Offer combined and separate."**
RevisionDen offers GCSE Combined Science and GCSE Biology, Chemistry and Physics. This replaces
"build for both until the owner says which the family takes": both are products. The rest of
this decision stands (DfE first, no AQA document read, section numbers empty, Higher-only flags
provisional). How the Combined view is derived, how Combined is graded and tiered (from Ofqual's documents),
and the course name and code, are in `docs/design/combined-science.md`. The AQA course is
"Combined Science: Trilogy", specification code 8464: the owner supplied both by hand on
2026-12-08, and no session read an AQA document to get them.
