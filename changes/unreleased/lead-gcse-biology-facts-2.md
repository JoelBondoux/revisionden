### Added

- Ten new GCSE Biology fact rows, in wording approved by the owner. They stay draft, and no question
  may use them, until both model checks pass.

### Changed

- Three GCSE Biology fact rows (starch, fat molecules, humid air) carry the owner's tighter wording;
  the earlier versions are kept on each row. They are draft until both model checks pass.
- `pnpm content:fact-rows --provider openai|gemini` runs one of the two model checks, for when the
  other provider is unavailable. A row still needs both before it can be verified.
