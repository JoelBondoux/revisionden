### Changed

- S5: the review queue offers a draft to a person only when its adversarial review is a two-run pass (lead ruling 2026-12-01); a review that passed in a single run counts as missing until it is run again under the two-run rule. `TWO_RUN_PASS` and `isTwoRunReviewPass` now have one definition, in `packages/core/src/review-readiness.ts`, which `scripts/verify/record.mjs` re-exports. When this landed, 916 drafts showed as ready for a person and all 916 had single-run passes, so the queue is empty until they are reviewed again.
