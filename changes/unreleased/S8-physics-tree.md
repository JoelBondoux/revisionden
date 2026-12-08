### Added

- GCSE Physics topic tree (S8): `content/topic-trees/gcse-physics-aqa.json`, 123 leaves built
  from the DfE subject content (decision 0014), each quoting its DfE bullet, with Higher-only
  and separate-only flags. Draft; Higher flags are provisional until a person checks
  `docs/SCIENCE_TIER_SIGNOFF.md`.
- Topic tree schema: `tier_flags`, `separate_only` and `board_spec_ref`; the validator refuses a
  verified item in a tree whose tier flags are provisional.

### Changed

- `docs/CONTENT_PLAN.md` lists GCSE Combined Science in the subject set.
