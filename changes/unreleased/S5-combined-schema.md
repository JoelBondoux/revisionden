### Added

- Content schema and validator for Combined Science (design in
  `docs/design/combined-science-schema.md`): a subject may set `draws_on` (at least two subjects,
  no repeats) and `award` (`single` or `double`); a topic node at any level may set
  `combined_only`; a topic tree may carry `combined_specification`. The validator checks that
  drawn-on subjects exist, are at the same level, are not the subject itself and draw on nothing
  themselves; that a subject with `draws_on` has no topic tree; that each drawn-on subject has a
  tree for every board and offers every tier the Combined subject lists; that `combined_only`
  and `separate_only` never both apply to a topic or its ancestors; that only a drawn-on
  subject's tree has `combined_only` topics; that such a tree has `combined_specification` and
  each `combined_only` leaf cites it; and that no learning point under a `combined_only` topic is
  `separate_only`. No content uses the new fields yet.
