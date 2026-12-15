# 0015: fact-table rows may be verified as "curriculum-cited, human-approved"

- Status: owner decision, recorded by the lead from the owner's own words in the lead session.
- Date: 2026-12-08 (about 16:35Z)

## Context

GCSE Biology is built as fact tables (decision 0010, `docs/design/biology-fact-tables.md`). Of
the 176 rows the owner confirmed correct on 2026-12-08, only about a third are stated in so many
words by a source we are permitted to quote; the DfE subject content says what is on the course
but rarely states the fact itself. The lead's first ruling was that a row with no stating source
stays draft. The owner was given three routes and chose: "go with 1 and 2, but I am interested in
option 3", and then, shown the rule and the cost, "Yes to both. But use 'curriculum-cited,
human-approved'".

## Decision

- **Two routes, labelled.** A fact-table row is either "official source states it" (a permitted
  source states the fact and the quote is attached) or "curriculum-cited, human-approved".
- **Curriculum-cited, human-approved** needs all of: a citation to the DfE GCSE subject content
  statement the fact falls under, marked as showing scope; a human-approval check from the
  owner; and two model checks from two different providers, neither the one that drafted the
  row (OpenAI and Google at present), each answering "correct" and "in scope" without being told
  of the owner's approval. Anything else from either model sends the row back to the owner. A
  reworded row is checked again from the start.
- **A stating source wins.** Where a permitted source states the fact it is attached and the row
  takes the stronger label. A partly stating quote never counts as stating.
- **Scope.** Fact-table rows only, GCSE Biology at first. Never calculable facts, standard
  results or hand-written questions.
- **Curriculum changes.** When the DfE replaces a cited document, rows citing the old file are
  flagged for re-review and stay in use until re-reviewed.
- **Spend.** Model checks for biology rows are capped at US$5 in total, a hard stop.
- **Later (option 3).** Asking education bodies for permission to quote is the owner's to
  pursue; nothing depends on it.

## Consequences

- `docs/VERIFICATION.md` sections 2 and 3 and rule 7 of `CLAUDE.md` and `AGENTS.md` carry the
  rule. Design: `docs/design/biology-curriculum-cited-rows.md`.
- This replaces the lead's ruling of the same day that rows with no permitted source stay draft
  with no owner-attested route.
- The check tool is `pnpm content:fact-rows` (dry run by default). No row is verified until its
  approval and both model checks are recorded.
- Rows whose only stating source is an NHS page still wait for the solicitor's review of the NHS
  terms before they ship.
