# 0013: Pearson documents are cited by location only; quotes come from DfE subject content

- Status: accepted (owner decision, relayed by the lead, 2026-11-27)
- Date: 2026-11-27

## Context

Pearson's published terms (`docs/research/pearson-terms-2026-11.md`) give permission to copy or
make its materials available electronically only to exam centres, in closed settings. Its
website terms reserve "text and data mining and training of artificial intelligence and similar
technologies". RevisionDen is a public repository and app, and its citations quoted short
excerpts of the Pearson Edexcel 1MA1 specification, checked by a tool that downloaded the PDF.
The owner chose option 3 in that research note: cite by location only.

## Decision

- **Pearson by location only.** A citation to a Pearson-owned document has the source type
  `location`, a code-and-section `location` (for example `1MA1 N7`, or `9MA0 Pure 2.3`) and no
  `quote`, `retrieved_at` or `sha256`. The schema and the validator refuse anything else, judging
  a citation Pearson's by its publisher or by a `pearson.com` web address.
- **No fetching or machine processing of Pearson documents.** `qualifications.pearson.com` is not
  an allowed host for the quote checker; location citations are never downloaded. Cached copies
  are deleted. Test fixtures hold no text extracted from Pearson documents.
- **The quoted source is the DfE subject content.** For GCSE Mathematics this is "Mathematics: GCSE
  subject content and assessment objectives" (DFE-00233-2013), whose statements use the same
  numbering as 1MA1 (N1 to N16, A1 to A25, R1 to R16, G1 to G25, P1 to P9, S1 to S6). It is
  published under the Open Government Licence, so its words are quoted and quote-checked as
  normal. A-Level teams use the DfE "Mathematics AS and A level subject content" and its further
  mathematics equivalent the same way.
- **Attribution.** The DfE document gives no attribution statement of its own, so the OGL v3.0
  default applies, word for word: "Contains public sector information licensed under the Open
  Government Licence v3.0." It goes on the app's About or credits page, with a link to the
  licence (routed to workstream L).
- **No DfE match.** An item whose topic has no DfE statement keeps the Pearson location only, sets
  `needs_human_approval: true` and is reviewed individually. Its quote check passes with the note
  "location only: individual review", so it reaches the review queue; it is never batch-sampled.
- **Guard.** `scripts/content/pearson-sources.test.mjs` fails if any item, topic tree, mark scheme
  or diagram carries a quote from a Pearson source, or a Pearson citation that is not a location.

## Consequences

- Every existing 1MA1 citation was re-cited (2026-11-27): the Pearson citation became a location
  and gained a DfE citation quoting the same statement; all entries pass the quote check against
  the DfE PDF. Where Pearson's wording differed from DfE's, the DfE wording is quoted.
- Git history still holds the earlier Pearson quotes. History is not rewritten; the owner can
  decide later whether to do so.
- Topic tree titles and statements are RevisionDen's own wording or DfE wording, keeping the
  1MA1 codes.
